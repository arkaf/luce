// How many people mean to use Luce, from what they do on the site: copy a
// component's prompt or code, copy an install command, open the Install
// tab, open the Snack, open a component in Claude, ChatGPT or Cursor.
// POST /api/event with { e, t } (see apps/docs/src/count.ts).
// Only a total per day, gesture and page is kept, in Luce's own D1 database
// (the one bound to the Pages project as WAITLIST; schema in
// apps/docs/events.sql): no address, no cookie, nothing about who. Read it
// in the D1 console:
//   select * from events order by day desc, n desc;

interface Env {
  WAITLIST?: {
    prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } };
  };
}

const EVENTS = new Set(['prompt', 'code', 'install', 'tab', 'snack', 'claude', 'chatgpt', 'cursor']);
const TARGET = /^[a-z0-9-]{1,40}$/;
// The live site only: the branch previews are where the site is tested.
const HOST = 'luceui.dev';
// Crawlers, link previews and headless browsers (our own Playwright checks
// among them) do not count.
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|python|curl|wget/i;

const done = () => new Response(null, { status: 204 });

// Sent by the site's own pages: the Origin header where the browser gives
// it, else the Fetch Metadata it sends with every request.
const fromSite = (request: Request) => {
  const origin = request.headers.get('Origin');
  if (origin && origin !== 'null') return origin === `https://${HOST}`;
  return request.headers.get('Sec-Fetch-Site') === 'same-origin';
};

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  if (!env.WAITLIST) return done();
  if (new URL(request.url).hostname !== HOST || !fromSite(request)) return done();
  if (ROBOT.test(request.headers.get('User-Agent') ?? '')) return done();
  let body: { e?: unknown; t?: unknown };
  try {
    body = JSON.parse(await request.text());
  } catch {
    return done();
  }
  const e = typeof body.e === 'string' && EVENTS.has(body.e) ? body.e : null;
  const t = typeof body.t === 'string' && TARGET.test(body.t) ? body.t : null;
  if (!e || !t) return done();
  const day = new Date().toISOString().slice(0, 10);
  try {
    await env.WAITLIST.prepare(
      'insert into events (day, event, target, n) values (?, ?, ?, 1) on conflict (day, event, target) do update set n = n + 1',
    )
      .bind(day, e, t)
      .run();
  } catch {
    // No table yet, or D1 busy: a count lost is not worth an error on the page.
  }
  return done();
};
