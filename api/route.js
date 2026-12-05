// Vercel serverless function: keeps your Google API key on the server.
// GET  /api/route  -> { live: true|false }  (is a key configured?)
// POST /api/route  -> { minutes: [...] }    body: { origin, destination, departures: [ISO, ...] }
const cache = new Map(); // best-effort, per warm instance; saves API calls on repeat requests

module.exports = async (req, res) => {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (req.method === "GET") return res.status(200).json({ live: !!key });
  if (!key) return res.status(501).json({ error: "Live traffic is not configured." });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  const { origin, destination, departures } = req.body || {};
  const ok = (s) => typeof s === "string" && s.length > 2 && s.length < 200;
  if (!ok(origin) || !ok(destination) || !Array.isArray(departures) ||
      departures.length < 1 || departures.length > 24) {
    return res.status(400).json({ error: "Invalid request." });
  }
  const now = Date.now();
  try {
    const minutes = await Promise.all(departures.map(async (iso) => {
      const t = new Date(iso).getTime();
      if (!Number.isFinite(t) || t < now - 60000 || t > now + 7 * 864e5) throw new Error("Bad departure time.");
      const ck = [origin, destination, Math.round(t / 9e5)].join("|").toLowerCase();
      const hit = cache.get(ck);
      if (hit && now - hit.at < 6e5) return hit.v;
      const r = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": "routes.duration"
        },
        body: JSON.stringify({
          origin: { address: origin }, destination: { address: destination },
          travelMode: "DRIVE", routingPreference: "TRAFFIC_AWARE_OPTIMAL",
          departureTime: new Date(Math.max(t, now + 30000)).toISOString()
        })
      });
      if (!r.ok) throw new Error("Google returned " + r.status);
      const j = await r.json();
      if (!j.routes || !j.routes[0]) throw new Error("No route found.");
      const v = parseInt(j.routes[0].duration, 10) / 60;
      cache.set(ck, { at: now, v });
      return v;
    }));
    res.status(200).json({ minutes });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
