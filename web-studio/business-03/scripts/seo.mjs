// Post-build SEO files for a LAUNCH build (PREVIEW=false + SITE_URL set).
// Writes dist/sitemap.xml and an indexable dist/robots.txt.
// Preview builds keep the "Disallow: /" robots.txt and get no sitemap.
import { writeFileSync, existsSync } from 'node:fs';

const preview = process.env.PREVIEW !== 'false';
const site = (process.env.SITE_URL || '').replace(/\/$/, '');
if (preview || !site) {
  console.log('[seo] preview build or SITE_URL missing — robots.txt stays "Disallow: /", no sitemap.');
  process.exit(0);
}
if (!existsSync('dist')) { console.error('[seo] run vite build first'); process.exit(1); }
const pages = ['', 'services.html', 'visit.html', 'privacy.html', 'accessibility.html'];
const today = new Date().toISOString().slice(0, 10);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${site}/${p}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`;
writeFileSync('dist/sitemap.xml', xml);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
console.log(`[seo] sitemap.xml + robots.txt written for ${site}`);
