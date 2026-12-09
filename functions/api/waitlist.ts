// The Pro waitlist: POST /api/waitlist with { email, interest? }. Rows go
// to Luce's own D1 database, bound to the Pages project `luce` as WAITLIST
// (schema in apps/docs/waitlist.sql). Nothing else reads or writes it.

interface Env {
  WAITLIST?: {
    prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } };
  };
}

const INTERESTS = new Set(['avatar', 'screens', 'studio', 'swiftui']);
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  if (!env.WAITLIST) return json(503, { error: 'not_configured' });
  let body: { email?: unknown; interest?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'bad_json' });
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length < 5 || email.length > 254 || !EMAIL.test(email)) return json(400, { error: 'bad_email' });
  const interest = typeof body.interest === 'string' && INTERESTS.has(body.interest) ? body.interest : null;
  // Signing up twice is not an error: the address is on the list either way.
  await env.WAITLIST.prepare('insert into waitlist (email, interest) values (?, ?) on conflict (email) do nothing')
    .bind(email, interest)
    .run();
  return json(201, { ok: true });
};
