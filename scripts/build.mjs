/* Writes the content into static HTML so search engines and AI crawlers can read
   it without running JavaScript.

     node scripts/build.mjs             read the public tables, then build
     node scripts/build.mjs --offline   build from js/snapshot.js

   Updates index.html, js/snapshot.js, projects/<slug>/index.html and sitemap.xml.
   Reads the database only. No packages needed (Node 20 or newer). */
import { readFile, writeFile, mkdir, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sections, esc, url, list, slugOf, headOf, kindOf, toneOf, projectState, paragraphs, isImage } from '../js/render.js';
import { SNAPSHOT } from '../js/snapshot.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SITE = 'https://farixhere.github.io/faris-portfolio/';
const NAME = 'Salmanul Faris';
const V = 60;

/* Facts about identity that search engines are told. Add a profile here only
   after checking it is really yours. */
const SAME_AS = ['https://github.com/farixhere', 'https://www.instagram.com/farixhere/'];

const HOME = {
  title: 'Salmanul Faris (farixhere): Sociology Student Building with AI',
  description: 'Portfolio of Salmanul Faris (farixhere), a BA Sociology student building web projects with AI tools, including Festora, Mewwo and ECHO.',
  image: 'assets/previews/salmanul-faris-portfolio.jpg',
  imageAlt: 'The name Faris spelled out in dots on a blue background'
};
/* Search titles for known projects. Others get a plain one. */
const TITLES = {
  festora: 'Festora: College Arts Festival Management Platform',
  mewwo: 'Mewwo: Raise a Virtual Cat Together in 3D',
  'echo-the-world-remembers': 'ECHO: The World Remembers, a Browser Mystery Game'
};

const read = f => readFile(ROOT + f, 'utf8');
const ld = graph => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
const clip = (s, n = 158) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '') + '…'; };

async function content(){
  if (process.argv.includes('--offline')) return SNAPSHOT;
  const { loadLive } = await import('../js/content.js');
  const live = await loadLive();
  const missing = Object.keys(SNAPSHOT).filter(k => !(k in live));
  /* never publish a half-updated site */
  if (missing.length) throw new Error(`Could not read: ${missing.join(', ')}. Nothing was changed.`);
  return live;
}

/* Keep only the fields the site shows, so ids and unused columns stay out. */
const FIELDS = {
  profile: ['name', 'email', 'bio', 'instagram', 'github', 'linkedin', 'youtube'],
  projects: ['title', 'slug', 'category', 'status', 'description', 'details', 'technologies', 'image_url', 'live_url', 'github_url'],
  skills: ['name', 'label'], experiments: ['title', 'description', 'status'], faq: ['question', 'answer'],
  posts: ['title', 'excerpt', 'content', 'published_at']
};
const pick = (row, keys) => Object.fromEntries(keys.filter(k => row[k] != null).map(k => [k, row[k]]));

function meta({ title, description, path, image, imageAlt, type = 'website' }){
  const link = SITE + path;
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="${NAME}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://zrcfulryxnwffdlpudxo.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="${link}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${link}">
<meta property="og:image" content="${SITE + image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE + image}">
<meta name="twitter:image:alt" content="${esc(imageAlt)}">`;
}

const person = () => ({ '@type': 'Person', '@id': SITE + '#person', name: NAME, alternateName: ['Faris', 'farixhere'], url: SITE,
  description: 'A BA Sociology student exploring AI and building web projects with AI tools.', sameAs: SAME_AS });
const website = () => ({ '@type': 'WebSite', '@id': SITE + '#website', url: SITE, name: NAME, alternateName: ['Faris', 'farixhere'], inLanguage: 'en', publisher: { '@id': SITE + '#person' } });
const work = (p, slug, hasPage) => ({ '@type': 'CreativeWork', '@id': hasPage ? `${SITE}projects/${slug}/#project` : `${SITE}#project-${slug}`, name: headOf(p), description: p.description,
  url: hasPage ? `${SITE}projects/${slug}/` : `${SITE}#${slug}`, creator: { '@id': SITE + '#person' },
  ...(p.status && { creativeWorkStatus: p.status.toLowerCase() }),
  ...(p.technologies?.length && !/concept/i.test(p.status) && { keywords: p.technologies.join(', ') }),
  ...([url(p.live_url), url(p.github_url)].filter(Boolean).length && { sameAs: [url(p.live_url), url(p.github_url)].filter(Boolean) }) });

function fill(html, key, markup){
  const re = new RegExp(`(<!--build:${key}-->)[\\s\\S]*?(<!--/build:${key}-->)`);
  if (!re.test(html)) throw new Error(`index.html has no build:${key} markers`);
  return html.replace(re, (_, a, b) => a + markup + b);
}

function projectPage(p, i, all, pages){
  const slug = slugOf(p), head = headOf(p), tone = toneOf(p, i), path = `projects/${slug}/`;
  const title = `${TITLES[slug] || `${head}: ${kindOf(p)}`} | ${NAME}`;
  const live = url(p.live_url), code = url(p.github_url), img = url(p.image_url), concept = /concept/i.test(p.status);
  const preview = existsSync(`${ROOT}assets/previews/${slug}-project-by-salmanul-faris.jpg`);
  const others = all.filter(x => x !== p);
  const graph = [website(), person(),
    { '@type': 'WebPage', '@id': SITE + path + '#page', url: SITE + path, name: title, description: clip(p.description), isPartOf: { '@id': SITE + '#website' }, mainEntity: { '@id': SITE + path + '#project' }, breadcrumb: { '@id': SITE + path + '#breadcrumb' }, inLanguage: 'en' },
    work(p, slug, true),
    { '@type': 'BreadcrumbList', '@id': SITE + path + '#breadcrumb', itemListElement: [
      { '@type': 'ListItem', position: 1, name: NAME, item: SITE },
      { '@type': 'ListItem', position: 2, name: head, item: SITE + path }] }];
  return `<!doctype html>
<!-- Generated by scripts/build.mjs. Edit content in admin.html instead. -->
<html lang="en" data-tone="${tone}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${meta({ title, description: clip(p.description), path, image: preview ? `assets/previews/${slug}-project-by-salmanul-faris.jpg` : HOME.image, imageAlt: preview ? `Dot emblem for ${head}` : HOME.imageAlt, type: 'article' })}
<link rel="icon" href="../../assets/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="../../assets/apple-touch-icon.png">
<link rel="preload" href="../../assets/fonts/display-700.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="../../styles.css?v=${V}">
${ld(graph)}
<noscript><style>.stage[data-shape]{display:none}</style></noscript>
</head>
<body class="page">
<a class="skip" href="#story">Skip to the project details</a>
<canvas id="crowd" aria-hidden="true"></canvas>
<header>
  <a class="brand" href="../../">Faris</a>
  <nav aria-label="Main"><a href="../../#work">Work</a><a href="../../#about">About</a><a href="../../#contact">Contact</a></nav>
</header>
<main>
  <div class="project" data-tone="${tone}">
    ${img && isImage(img) ? `<div class="stage shot"><img src="${esc(img)}" alt="Screenshot of ${esc(head)}" referrerpolicy="no-referrer"></div>` : `<div class="stage" data-shape="${esc(['festora', 'mewwo', 'echo', 'lumen', 'proofcheck'].includes(tone) && slug.includes(tone) ? tone : head)}" aria-hidden="true"></div>`}
    <div class="words">
      <nav aria-label="Breadcrumb"><ol class="crumbs"><li><a href="../../">${NAME}</a></li><li aria-current="page">${esc(head)}</li></ol></nav>
      <h1>${esc(head)}</h1>
      ${p.title.split(/\s+[—–:]\s+/)[1] ? `<p class="subtitle">${esc(p.title.split(/\s+[—–:]\s+/).slice(1).join(' '))}</p>` : ''}
      <p class="lede">${esc(p.description)}</p>
      <p>${esc(projectState(p))}</p>
      <div class="actions">
        ${live ? `<a class="button" href="${esc(live)}" target="_blank" rel="noopener noreferrer">Visit ${esc(head)}</a>` : ''}
        ${code ? `<a class="button quiet" href="${esc(code)}" target="_blank" rel="noopener noreferrer">View the code</a>` : ''}
      </div>
    </div>
  </div>
  <div class="story" id="story">
    ${p.details ? `<section><h2>What is ${esc(head)}?</h2>${paragraphs(p.details)}</section>` : ''}
    ${p.technologies?.length ? `<section><h2>What is ${esc(head)} ${concept ? 'planned with' : 'built with'}?</h2><ul>${p.technologies.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
    <section><h2>Who is behind ${esc(head)}?</h2><p>${esc(head)} is a project by <a href="../../#about">${NAME}</a> (farixhere), a BA Sociology student and beginner coder who builds with AI tools as collaborators.</p></section>
    ${others.length ? `<section><h2>Other projects</h2><ul>${others.map(o => { const s = slugOf(o); return `<li><a href="${pages.includes(s) ? `../${esc(s)}/` : `../../#${esc(s)}`}">${esc(headOf(o))}</a></li>`; }).join('')}</ul></section>` : ''}
  </div>
</main>
<footer><p>© ${new Date().getFullYear()} ${NAME}</p><a href="../../#contact">Contact Faris</a></footer>
<script type="module" src="../../js/project.js?v=${V}"></script>
</body>
</html>
`;
}

/* ── Build ── */
const raw = await content();
const data = Object.fromEntries(Object.entries(FIELDS).map(([k, keys]) => [k, k === 'profile' ? pick(raw[k] || {}, keys) : (raw[k] || []).map(r => pick(r, keys))]));
/* A project earns its own page once it is more than a concept and has details to show. */
const withPage = data.projects.filter(p => slugOf(p) && !/concept/i.test(p.status) && p.details?.length > 150);
const pages = withPage.map(slugOf);

let index = await read('index.html');
for (const [key, section] of Object.entries(sections)){
  const { html, hidden = {} } = section(data[key], data, pages);
  for (const [id, markup] of Object.entries(html)) index = fill(index, id, markup);
  for (const [id, off] of Object.entries(hidden)) index = index.replace(new RegExp(`(<[^>]*\\bid="${id}"[^>]*?)( hidden)?>`), (_, tag) => `${tag}${off ? ' hidden' : ''}>`);
}
index = fill(index, 'head', `\n${meta({ ...HOME, path: '' })}\n${ld([website(),
  { '@type': 'ProfilePage', '@id': SITE + '#profile', url: SITE, name: HOME.title, isPartOf: { '@id': SITE + '#website' }, mainEntity: { '@id': SITE + '#person' }, inLanguage: 'en',
    hasPart: data.projects.map(p => ({ '@id': work(p, slugOf(p), pages.includes(slugOf(p)))['@id'] })) },
  person(), ...data.projects.map(p => work(p, slugOf(p), pages.includes(slugOf(p))))])}\n`);

/* sitemap dates move only when a page's content does */
const oldMap = existsSync(ROOT + 'sitemap.xml') ? await read('sitemap.xml') : '';
const today = new Date().toISOString().slice(0, 10);
const entries = [];
async function emit(path, file, html){
  const before = existsSync(ROOT + file) ? await read(file) : null;
  const old = oldMap.match(new RegExp(`<loc>${SITE}${path}</loc>\\s*<lastmod>([^<]+)`))?.[1];
  if (before !== html) await writeFile(ROOT + file, html);
  entries.push([SITE + path, before === html && old ? old : today]);
}
await emit('', 'index.html', index);
for (const p of withPage){
  const slug = slugOf(p);
  await mkdir(`${ROOT}projects/${slug}`, { recursive: true });
  await emit(`projects/${slug}/`, `projects/${slug}/index.html`, projectPage(p, data.projects.indexOf(p), data.projects, pages));
}
if (existsSync(ROOT + 'projects')) for (const dir of await readdir(ROOT + 'projects')) if (!pages.includes(dir)) await rm(`${ROOT}projects/${dir}`, { recursive: true });

await writeFile(ROOT + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(([l, d]) => `  <url>\n    <loc>${l}</loc>\n    <lastmod>${d}</lastmod>\n  </url>`).join('\n')}\n</urlset>\n`);
await writeFile(ROOT + 'js/snapshot.js', `/* Generated by scripts/build.mjs. Edit content in admin.html instead. */\nexport const PAGES = ${JSON.stringify(pages)};\n\nexport const SNAPSHOT = ${JSON.stringify(data, null, 1)};\n`);
console.log(`Built the home page and ${pages.length} project pages: ${list(pages) || 'none'}.`);
