/* Turns content into HTML. Shared by the browser (main.js) and the static build
   (scripts/build.mjs), so crawlers and visitors get the same markup. No DOM here. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const url = u => { const s = String(u ?? '').trim(); return /^https?:\/\//i.test(s) ? s : ''; };
const isImage = u => /\.(png|jpe?g|webp|gif|avif|svg)(\?|#|$)/i.test(u) || /(githubusercontent|supabase\.co\/storage|imgur|unsplash|cloudinary)/i.test(u);

/* The dashboard stores names and statuses in capitals; show them as words. */
const KEEP = new Set(['AI', 'UI', 'UX', '3D', 'API']);
const NAMES = { PROOFCHECK: 'ProofCheck', ECHO: 'ECHO' };
const title = s => String(s || '').replace(/\b[A-Z][A-Z0-9]+\b/g, w => NAMES[w] || (KEEP.has(w) ? w : w[0] + w.slice(1).toLowerCase()));
const sentence = s => { const t = String(s || '').trim().toLowerCase(); return t ? t[0].toUpperCase() + t.slice(1) : ''; };
const list = a => new Intl.ListFormat('en', { type: 'conjunction' }).format(a);

/* Each project gets its own colour world; extra projects cycle through them. */
const TONES = ['festora', 'mewwo', 'echo', 'lumen', 'proofcheck'];
const shapeKey = p => TONES.find(t => `${p.slug} ${p.title}`.toLowerCase().includes(t));

export const slugOf = p => String(p.slug || p.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const headOf = p => title(p.title).split(/\s+[—–:]\s+/)[0];
export const kindOf = p => ({ WEB: 'Web app', GAME: 'Game', WRITING: 'Writing project', CONCEPT: 'Idea' }[String(p.category).toUpperCase()] || sentence(p.category) || 'Project');
const stateOf = p => { const s = sentence(p.status).toLowerCase(); return `${kindOf(p)}${s ? `, ${s === 'concept' ? 'still a concept' : s}` : ''}.`; };
export const toneOf = (p, i) => shapeKey(p) || TONES[i % TONES.length];

/* pages: slugs that have their own page. base: path back to the site root. */
export function projectHTML(p, i, pages = []){
  const key = shapeKey(p), name = title(p.title), [head, ...rest] = name.split(/\s+[—–:]\s+/);
  const live = url(p.live_url), code = url(p.github_url), img = url(p.image_url);
  const tech = (p.technologies || []).filter(Boolean);
  const slug = slugOf(p);
  const picture = img && isImage(img);
  return `<article class="project" id="${esc(slug)}" data-tone="${toneOf(p, i)}">
    ${picture
      ? `<div class="stage shot"><img src="${esc(img)}" alt="Screenshot of ${esc(head)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`
      : `<div class="stage" data-shape="${esc(key || head)}" aria-hidden="true"></div>`}
    <div class="words">
      <h3>${esc(head)}</h3>
      ${rest.length ? `<p class="subtitle">${esc(rest.join(' '))}</p>` : ''}
      <p class="lede">${esc(p.description)}</p>
      <p class="state">${esc(stateOf(p))}</p>
      ${pages.includes(slug) ? `<p><a class="more" href="projects/${esc(slug)}/">About the ${esc(head)} project</a></p>` : ''}
      <div class="actions">
        ${live ? `<a class="button" href="${esc(live)}" target="_blank" rel="noopener noreferrer">Visit ${esc(head)}</a>` : ''}
        ${code ? `<a class="button quiet" href="${esc(code)}" target="_blank" rel="noopener noreferrer">View the code</a>` : ''}
      </div>
      ${p.details || tech.length ? `<details><summary>More about ${esc(head)}</summary>
        ${p.details ? `<p>${esc(p.details)}</p>` : ''}
        ${tech.length ? `<p>${/concept/i.test(p.status) ? 'Planned with' : 'Built with'} ${esc(list(tech))}.</p>` : ''}
      </details>` : ''}
    </div>
  </article>`;
}

export const projectState = stateOf;
export { esc, url, isImage, title, sentence, list };

/* Short factual answers built from the content itself, shown before the dashboard's FAQ. */
export function factAnswers({ projects = [], profile = {} }){
  const building = projects.filter(p => !/concept/i.test(p.status)).map(headOf);
  const ideas = projects.filter(p => /concept/i.test(p.status)).map(headOf);
  return [
    { question: 'Who is Salmanul Faris?', answer: 'Salmanul Faris, who also goes by Faris and farixhere, is a BA Sociology student exploring AI and building web projects with AI tools.' },
    building.length && { question: 'What is Salmanul Faris building?', answer: `${list(building)} ${building.length > 1 ? 'are' : 'is'} in the works.${ideas.length ? ` ${list(ideas)} ${ideas.length > 1 ? 'are still concepts' : 'is still a concept'}.` : ''}` },
    { question: 'Is Faris a professional developer?', answer: 'No. Faris is a student and a beginner at coding who builds with AI tools as collaborators and learns from each project.' },
    profile.email && { question: 'How can I contact Faris?', answer: `Use the contact form on this site or email ${profile.email}.` }
  ].filter(Boolean);
}

export const paragraphs = s => String(s || '').split(/\n+/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('');

/* Each section returns the HTML for its containers, and which blocks to hide. */
export const sections = {
  projects: (rows, data, pages) => ({
    html: {
      projects: rows.length ? rows.map((p, i) => projectHTML(p, i, pages)).join('\n') : '<p class="work-head">No projects are listed yet.</p>',
      index: rows.map(p => `<li><a href="#${esc(slugOf(p))}">${esc(headOf(p))}</a></li>`).join('')
    }
  }),
  profile(p){
    const bio = String(p.bio || '').split(/\n+/).filter(x => x.trim());
    const links = [
      p.email && [`mailto:${p.email}`, p.email],
      url(p.github) && [p.github, 'GitHub'],
      url(p.instagram) && [p.instagram, 'Instagram'],
      url(p.linkedin) && [p.linkedin, 'LinkedIn'],
      url(p.youtube) && [p.youtube, 'YouTube']
    ].filter(Boolean);
    return {
      html: {
        bio: paragraphs(bio.slice(0, 2).join('\n')),
        bioRest: paragraphs(bio.slice(2).join('\n')),
        links: links.map(([h, t]) => `<li><a href="${esc(h)}"${h.startsWith('mailto:') ? '' : ' target="_blank" rel="me noopener noreferrer"'}>${esc(t)}</a></li>`).join('')
      },
      hidden: { bioMore: bio.length <= 2 }
    };
  },
  experiments: rows => ({
    html: { now: rows.map(x => `<li><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p>${x.status ? `<span>${esc(sentence(x.status))}</span>` : ''}</li>`).join('') },
    hidden: { nowBlock: !rows.length }
  }),
  skills(rows){
    const groups = new Map();
    rows.forEach(r => { const k = sentence(r.label) || 'Exploring'; groups.set(k, [...(groups.get(k) || []), r.name]); });
    const order = ['Using', 'Learning', 'Exploring'];
    const rank = k => (order.indexOf(k) + 1) || 9;
    return {
      html: { tools: [...groups].sort((a, b) => rank(a[0]) - rank(b[0])).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v.map(esc).join('<br>')}</dd></div>`).join('') },
      hidden: { toolsBlock: !rows.length }
    };
  },
  posts: rows => ({
    html: { posts: rows.map(x => {
      const d = x.published_at ? new Date(x.published_at) : null;
      return `<details><summary>${esc(x.title)}${d && !isNaN(d) ? ` <time datetime="${esc(x.published_at)}">${esc(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))}</time>` : ''}</summary>${paragraphs(x.content || x.excerpt)}</details>`;
    }).join('') },
    hidden: { notes: !rows.length }
  }),
  faq: (rows, data) => ({
    html: { faq: [...factAnswers(data), ...rows].map(x => `<details name="faq"><summary>${esc(x.question)}</summary><p>${esc(x.answer)}</p></details>`).join('') }
  })
};
