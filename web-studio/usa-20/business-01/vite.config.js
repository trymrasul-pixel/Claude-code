import { defineConfig, loadEnv } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve, basename } from 'node:path';

/*
 * The Custom Edge (Fort Worth) — one-page site + legal pages, static build.
 * A tiny HTML plugin does three jobs at build and dev time:
 *  1. injects shared partials (<!--@include header-->),
 *  2. marks the current page in the navigation (aria-current),
 *  3. switches between PREVIEW mode (noindex + preview ribbon) and launch mode.
 */
const pages = ['index', 'privacy', 'accessibility', '404'];

function tceHtml(env) {
  const preview = env.PREVIEW !== 'false';
  const siteUrl = (env.SITE_URL || '').replace(/\/$/, '');
  return {
    name: 'tce-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = basename(ctx.filename, '.html');
        for (let depth = 0; depth < 4 && html.includes('<!--@include '); depth++) {
          html = html.replace(/<!--@include (\w+)-->/g, (_, name) =>
            readFileSync(resolve(__dirname, 'partials', `${name}.html`), 'utf8')
          );
        }
        html = html.replace(/data-nav="(\w+)"/g, (m, key) =>
          key === page ? `${m} aria-current="page"` : m
        );
        const robots = preview
          ? '<meta name="robots" content="noindex, nofollow, noarchive">'
          : '<meta name="robots" content="index, follow">';
        html = html.replace('<!--@robots-->', robots);
        const canonical =
          !preview && siteUrl
            ? `<link rel="canonical" href="${siteUrl}/${page === 'index' ? '' : page + '.html'}">\n    <meta property="og:url" content="${siteUrl}/${page === 'index' ? '' : page + '.html'}">\n    <meta property="og:image" content="${siteUrl}/og-the-custom-edge.jpg">`
            : '';
        html = html.replace('<!--@canonical-->', canonical);
        html = html.replace(
          '<!--@preview-->',
          preview
            ? '<p class="preview-ribbon" role="note">Independent design preview prepared for The Custom Edge’s review — not yet the business’s official website.</p>'
            : ''
        );
        return html;
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  return {
    base: './',
    plugins: [tceHtml(env)],
    build: {
      target: 'es2019',
      cssCodeSplit: false,
      modulePreload: false,
      // Fonts are inlined into the stylesheet so the site also works when
      // opened straight from disk (file://), where font requests are blocked.
      assetsInlineLimit: (file) => (file.endsWith('.woff2') ? true : undefined),
      rollupOptions: {
        input: Object.fromEntries(pages.map((p) => [p, resolve(__dirname, `${p}.html`)])),
      },
    },
  };
});
