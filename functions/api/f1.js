// TRAVELSPORT V9 - Formule 1 Cloudflare

export async function onRequest() {
  try {
    const year = new Date().getUTCFullYear();
    const races = [];

    // Saison actuelle et saison suivante
    for (const season of [year, year + 1]) {

      const url =
        `https://api.jolpi.ca/ergast/f1/${season}/races/?limit=100`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`API F1 : HTTP ${response.status}`);
      }

      const data = await response.json();
      const calendar = data.MRData?.RaceTable?.Races || [];

      for (const race of calendar) {

        if (!race.date) continue;

        const utcDate =
          race.date + "T" + (race.time || "00:00:00Z");

        const timestamp = new Date(utcDate).getTime();

        if (!Number.isFinite(timestamp) ||
            timestamp < Date.now()) {
          continue;
        }

        races.push({
          season: race.season,
          round: race.round,
          name: race.raceName,
          circuit: race.Circuit?.circuitName || "",
          country: race.Circuit?.Location?.country || "",
          city: race.Circuit?.Location?.locality || "",
          utcDate: utcDate
        });
      }
    }

    races.sort(
      (a, b) => new Date(a.utcDate) - new Date(b.utcDate)
    );

    return Response.json(
      { races },
      {
        headers: {
          "Cache-Control": "public, max-age=900"
        }
      }
    );

 } catch (error) {
 console.error("ERREUR F1 TRAVELSPORT:", error);

 return Response.json(
  { error: "Calendrier F1 indisponible." },
  { status: 502 }
 );
}
}
