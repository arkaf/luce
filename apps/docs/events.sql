-- What people do on the site that says they mean to use Luce, as a total
-- per day (UTC), gesture and page. Written only by functions/api/event.ts,
-- in Luce's own D1 database (luce-waitlist), bound to the Pages project
-- `luce` as WAITLIST. Nothing about who: no address, no cookie.
--   event: prompt (Copy prompt), code (Copy code), install (an install
--          command copied), tab (the Install tab opened), snack (the Snack opened),
--          claude, chatgpt, cursor (a component opened in that tool with its prompt)
--   target: the component's slug, or home, pro, custom
-- Read it in the D1 console:
--   select * from events order by day desc, n desc;
--   select event, sum(n) from events group by event;
create table if not exists events (
  day text not null,
  event text not null,
  target text not null,
  n integer not null default 0,
  primary key (day, event, target)
);
