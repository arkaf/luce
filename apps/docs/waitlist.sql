-- The Pro waitlist's table, in Luce's own Cloudflare D1 database
-- (luce-waitlist), bound to the Pages project `luce` as WAITLIST.
-- Written only by functions/api/waitlist.ts. Read it in the D1 console:
--   select * from waitlist order by created_at desc;
create table if not exists waitlist (
  email text primary key,
  interest text,
  created_at text not null default (datetime('now'))
);
