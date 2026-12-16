// TRAVELSPORT V10 - Calendrier Formule 1
// Cloudflare Pages - Cache et protection HTTP 429

const CACHE_SECONDS = 21600;
const STALE_SECONDS = 604800;

export async function onRequest(context) {
  const cache = caches.default;

  const cacheKey = new Request(
    "https://travelsport.pages.dev/api/f1-calendar-cache"
  );

  const cached = await cache.match(cacheKey);

  // Utiliser le calendrier en cache si disponible
  if (cached) {
    return cached;
  }

  try {
    const now = new Date();
    const year = now.getUTCFullYear();
    const races = [];

    // Saison actuelle et saison suivante
    for (const season of [year, year + 1]) {
      const url =
        `https://api.jolpi.ca/ergast/f1/${season}/races/?limit=100`;

      const response = await fetch(url, {
        headers: {
          Accept: "application/json"
        }
      });

      if (response.status === 429) {
        console.error("F1 : limite API atteinte");
        continue;
      }

      if (!response.ok) {
        console.error(
          `F1 : erreur HTTP ${response.status}`
        );
        continue;
      }

      const data = await response.json();
      const calendar =
        data.MRData?.RaceTable?.Races || [];

      for (const race of calendar) {
        if (!race.date) continue;

        const utcDate =
          race.date + "T" +
          (race.time || "00:00:00Z");

        const timestamp =
          new Date(utcDate).getTime();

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
          circuit:
            race.Circuit?.circuitName || "",
          country:
            race.Circuit?.Location?.country || "",
          city:
            race.Circuit?.Location?.locality || "",
          utcDate
        });
      }
    }

    races.sort(
      (a, b) =>
        new Date(a.utcDate) -
        new Date(b.utcDate)
    );

    // Ne jamais mettre en cache une liste vide
    if (races.length === 0) {
      return Response.json(
        {
          error: "Calendrier F1 temporairement indisponible.",
          races: []
        },
        { status: 503 }
      );
    }

    const result = Response.json(
      { races },
      {
        headers: {
          "Cache-Control":
            `public, max-age=${CACHE_SECONDS}`
        }
      }
    );

    context.waitUntil(
      cache.put(cacheKey, result.clone())
    );

    return result;

  } catch (error) {
    console.error(
      "ERREUR F1 TRAVELSPORT V10:",
      error
    );

    return Response.json(
      {
        error: "Calendrier F1 indisponible.",
        races: []
      },
      { status: 502 }
    );
  }
}
