import fs from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { everyPage, fullTitle, SITE, type PageInfo } from '../src/app/pages';
import type { GuideSection } from '../src/data/guides';

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cells = (tag: string, row: string[]) => `<tr>${row.map(cell => `<${tag}>${safe(cell)}</${tag}>`).join('')}</tr>`;
const section = (part: GuideSection) => `<h2>${safe(part.heading)}</h2>${(part.text ?? []).map(text => `<p>${safe(text)}</p>`).join('')}${part.table ? `<table>${cells('th', part.table.head)}${part.table.rows.map(row => cells('td', row)).join('')}</table>` : ''}${part.list ? `<ul>${part.list.map(item => `<li>${safe(item)}</li>`).join('')}</ul>` : ''}`;

/** What search engines may read about the page as data. */
function facts(page: PageInfo) {
  const url = SITE + page.path;
  if (page.path === '/') return { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite', name: 'TypingHorse', url }, { '@type': 'WebApplication', name: 'TypingHorse', url, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', description: page.description, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }] };
  if (page.guide) return { '@context': 'https://schema.org', '@type': 'Article', headline: page.title, description: page.description, mainEntityOfPage: url, image: `${SITE}/og/${page.image}.jpg`, dateModified: page.guide.updated, publisher: { '@type': 'Organization', name: 'TypingHorse', url: SITE } };
  return null;
}

/** The app's own page with the words of this address in it. Browsers without scripts, and simple crawlers, get the text as well. */
export function fill(shell: string, page: PageInfo, links: PageInfo[]) {
  const url = SITE + page.path, title = safe(fullTitle(page)), description = safe(page.description), data = facts(page), image = `${SITE}/og/${page.image}.jpg`;
  const head = [
    `<title>${title}</title>`, `<meta name="description" content="${description}" />`, page.found ? `<link rel="canonical" href="${url}" />` : '<meta name="robots" content="noindex" />',
    `<meta property="og:type" content="${page.guide ? 'article' : 'website'}" />`, '<meta property="og:site_name" content="TypingHorse" />', `<meta property="og:title" content="${title}" />`, `<meta property="og:description" content="${description}" />`, `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`, '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />', '<meta name="twitter:card" content="summary_large_image" />',
    ...(data ? [`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`] : []),
  ].join('\n    ');
  const text = `<h1>${safe(page.title)}</h1><p>${description}</p>${page.guide ? page.guide.sections.map(section).join('') : ''}<p>TypingHorse needs JavaScript to follow what you type.</p><ul>${links.map(link => `<li><a href="${link.path}">${safe(link.title)}</a></li>`).join('')}</ul>`;
  return shell.replace(/<!-- page -->[\s\S]*<!-- \/page -->/, () => head).replace(/<noscript>[\s\S]*?<\/noscript>/, () => `<noscript>${text}</noscript>`);
}

/** After the build: one file for every address, a list of them for search engines, and a page for wrong addresses. */
export function pageFiles(): Plugin {
  let folder = 'dist';
  return {
    name: 'page-files', apply: 'build',
    configResolved(config) { folder = path.resolve(config.root, config.build.outDir); },
    async closeBundle() {
      const shell = await fs.readFile(path.join(folder, 'index.html'), 'utf8'), pages = everyPage(), found = pages.filter(page => page.found);
      for (const page of pages) {
        const file = path.join(folder, page.path, 'index.html');
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, fill(shell, page, found));
      }
      await fs.writeFile(path.join(folder, '404.html'), fill(shell, { path: '/404', title: 'Page not found', description: 'There is no page at this address.', found: false, image: 'home' }, found));
      await fs.writeFile(path.join(folder, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${found.map(page => `  <url><loc>${SITE}${page.path}</loc>${page.guide ? `<lastmod>${page.guide.updated}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
      await fs.writeFile(path.join(folder, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
    },
  };
}
