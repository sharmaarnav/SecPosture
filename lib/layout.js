// Page shell shared by the arnav.au tools: head tags, header, footer.
'use strict';

const TOOLS = [
  ['CyberCerts', 'https://cybercerts.arnav.au/', 'cybersecurity certifications'],
  ['CloudCerts', 'https://cloudcerts.arnav.au/', 'Azure, AWS and Google Cloud exams'],
  ['AI Security Risks', 'https://aisecrisks.arnav.au/', 'AI risk register mapped to frameworks'],
  ['AI Security Layers', 'https://aisecurity.arnav.au/', 'securing the AI stack, layer by layer'],
  ['Learn AI', 'https://learnai.arnav.au/', 'AI explained, with a glossary'],
  ['SecFrame', 'https://secframe.arnav.au/', 'security framework explorer'],
  ['SecPolicy', 'https://secpolicy.arnav.au/', 'security policy templates'],
  ['SecPosture', 'https://secposture.arnav.au/', 'security posture self-assessment'],
];

const AUTHOR = { '@type': 'Person', name: 'Arnav Sharma', url: 'https://arnav.au/' };

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function trail(site, crumbs) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: site.base + path,
    })),
  };
}

// site: { name, base, nav: [[label, path]], foot }
// page: { path, title, description, crumbs, body, nav, schema, noindex, scripts }
function page(site, p) {
  // Leave the site name off when the title would be cut in search results
  const title = p.title.length > 62 ? p.title.replace(` | ${site.name}`, '') : p.title;
  const up = '../'.repeat(p.path.split('/').length - 1);
  const url = site.base + p.path.replace(/(^|\/)index\.html$/, '$1');
  const link = (path) => (up + path) || './';
  const crumbs = p.crumbs && p.crumbs.length > 1 ? p.crumbs : null;
  const graph = (p.schema || []).concat(crumbs ? [trail(site, crumbs)] : []);
  const ld = graph.length
    ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>\n`
    : '';
  const robots = p.noindex ? '<meta name="robots" content="noindex">\n' : `<link rel="canonical" href="${esc(url)}">\n`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(p.description)}">
${robots}<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${site.base}assets/share.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}assets/icon.svg" type="image/svg+xml">
<link rel="preload" href="${up}assets/fonts/ibm-plex-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<script src="${up}assets/theme.js"></script>
<link rel="stylesheet" href="${up}assets/site.css">
${ld}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap">
<a class="brand" href="${link('')}">${esc(site.name)} <small>by Arnav Sharma</small></a>
<nav class="site-nav" aria-label="Main">${site.nav.map(([l, h]) => `<a href="${link(h)}"${p.nav === h ? ' aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>
<button class="theme-btn" type="button" hidden>Dark mode</button>
</div></header>
<main id="main"><div class="wrap">
${crumbs ? `<nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([n, h], i) => (i === crumbs.length - 1 ? esc(n) : `<a href="${link(h)}">${esc(n)}</a> / `)).join('')}</nav>\n` : ''}${p.body}
</div></main>
<footer class="site-foot"><div class="wrap foot-grid">
<div>${site.foot}</div>
<div><h2>More tools from arnav.au</h2><ul>${TOOLS.filter((t) => t[1] !== site.base).map(([n, h, d]) => `<li><a href="${h}">${n}</a>: ${d}</li>`).join('')}</ul></div>
</div></footer>
${(p.scripts || []).map((s) => `<script src="${up}${s}" defer></script>\n`).join('')}</body>
</html>
`;
}

function sitemap(site, paths, lastmod) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + paths.map((x) => `  <url><loc>${esc(site.base + x.replace(/(^|\/)index\.html$/, '$1'))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>\n`).join('')
    + '</urlset>\n';
}

module.exports = { AUTHOR, TOOLS, esc, page, sitemap };
