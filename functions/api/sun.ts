// Where the visitor roughly is, for the theme that follows the sun:
// GET /api/sun answers { lat, lon } to one decimal (about 10 km), from the
// location Cloudflare already gives each request (request.cf). Nothing is
// stored or logged here; the page works out sunrise and sunset itself and
// keeps the answer for a week.

type Cf = { latitude?: string; longitude?: string };

export const onRequestGet = async ({ request }: { request: Request & { cf?: Cf } }) => {
  const lat = Number(request.cf?.latitude);
  const lon = Number(request.cf?.longitude);
  const known = Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0);
  const body = known ? { lat: Math.round(lat * 10) / 10, lon: Math.round(lon * 10) / 10 } : {};
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
  });
};
