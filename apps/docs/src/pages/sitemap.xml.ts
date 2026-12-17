import type { APIRoute } from 'astro';
import { COMPONENTS, SITE } from '../site';

// Every page the site builds, at the address its canonical link gives (no
// .html, see Base.astro): the top-level pages by their files, the component
// pages from the catalogue, as [slug].astro builds them. robots.txt points
// search engines here.
const top = Object.keys(import.meta.glob('./*.astro')).map((file) =>
  file.replace(/^\.\//, '/').replace(/\.astro$/, '').replace(/^\/index$/, '/'),
);
const pages = [...top.sort(), ...COMPONENTS.map((c) => `/components/${c.slug}`)];

export const GET: APIRoute = () =>
  new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...pages.map((path) => `  <url><loc>${new URL(path, SITE.url).href}</loc></url>`),
      '</urlset>',
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
