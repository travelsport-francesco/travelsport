// TRAVELSPORT V9 - Formule 1 Cloudflare
// Cache 6 heures et gestion des erreurs HTTP 429

const CACHE_SECONDS = 21600;

export async function onRequest(context) {
  const cache = caches.default;
  const cacheKey = new Request(
    "https://travelsport.pages.dev/api/f1-cache"
  );

  try {
    // Lire le calendrier deja en cache
    const cached = await cache.match(cacheKey);

    if (cached) {
      return cached;
    }

    const year = new Date().getUTCFullYear();

    const url =
      `https://api.jolpi.ca/ergast/f1/${year}/races/?limit=100`;

    const response = await fetch(url, {
      headers: {
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(
        `API F1 : HTTP ${response.status}`
      );
    }

    const data = await response.json();

    const calendar =
      data.MRData?.RaceTable?.Races || [];

    const races = [];

    for (const race of calendar) {
      if (!race.date) continue;

      const utcDate =
        race.date + "T" +
        (race.time || "00:00:00Z");

      const timestamp = new Date(utcDate).getTime();

      if (
        !Number.isFinite(timestamp) ||
        timestamp < Date.now()
      ) {
        continue;
      }

      races.push({
        season: race.season,
        round: race.round,
        name: race.raceName,
        circuit: race.Circuit?.circuitName || "",
        country:
          race.Circuit?.Location?.country || "",
        city:
          race.Circuit?.Location?.locality || "",
        utcDate: utcDate
      });
    }

    races.sort(
      (a, b) =>
        new Date(a.utcDate) -
        new Date(b.utcDate)
    );

    const result = Response.json(
      { races },
      {
        headers: {
          "Cache-Control":
            "public, max-age=21600"
        }
      }
    );

    // Enregistrer le calendrier en cache
    context.waitUntil(
      cache.put(cacheKey, result.clone())
    );

    return result;

  } catch (error) {
    console.error(
      "ERREUR F1 TRAVELSPORT:",
      error
    );

    return Response.json(
      {
        error: "Calendrier F1 indisponible."
      },
      {
        status: 502,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }
}
