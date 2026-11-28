import { SNAPSHOT, loadLive, sendMessage } from './content.js?v=50';
import { createCrowd } from './crowd.js?v=50';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const url = u => { const s = String(u ?? '').trim(); return /^https?:\/\//i.test(s) ? s : ''; };
const isImage = u => /\.(png|jpe?g|webp|gif|avif|svg)(\?|#|$)/i.test(u) || /(githubusercontent|supabase\.co\/storage|imgur|unsplash|cloudinary)/i.test(u);

/* The dashboard stores names and statuses in capitals; show them as words. */
const KEEP = new Set(['AI', 'UI', 'UX', '3D', 'API']);
const NAMES = { PROOFCHECK: 'ProofCheck' };
const title = s => String(s || '').replace(/\b[A-Z][A-Z0-9]+\b/g, w => NAMES[w] || (KEEP.has(w) ? w : w[0] + w.slice(1).toLowerCase()));
const sentence = s => { const t = String(s || '').trim().toLowerCase(); return t ? t[0].toUpperCase() + t.slice(1) : ''; };
const list = a => new Intl.ListFormat('en', { type: 'conjunction' }).format(a);

/* Each project gets its own colour world; extra projects cycle through them. */
const TONES = ['festora', 'mewwo', 'echo', 'lumen', 'proofcheck'];
const shapeKey = p => TONES.find(t => `${p.slug} ${p.title}`.toLowerCase().includes(t));

function projectHTML(p, i){
  const key = shapeKey(p), name = title(p.title), [head, ...rest] = name.split(/\s+[—–:]\s+/);
  const live = url(p.live_url), code = url(p.github_url), img = url(p.image_url);
  const tech = (p.technologies || []).filter(Boolean);
  const kind = { WEB: 'Web app', GAME: 'Game', WRITING: 'Writing project', CONCEPT: 'Idea' }[String(p.category).toUpperCase()] || sentence(p.category) || 'Project';
  const status = sentence(p.status);
  const picture = img && isImage(img);
  return `<article class="project" id="p-${i}" data-tone="${key || TONES[i % TONES.length]}">
    ${picture
      ? `<div class="stage shot"><img src="${esc(img)}" alt="Screenshot of ${esc(head)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`
      : `<div class="stage" data-shape="${esc(key || head)}" aria-hidden="true"></div>`}
    <div class="words">
      <h3>${esc(head)}</h3>
      ${rest.length ? `<p class="subtitle">${esc(rest.join(' '))}</p>` : ''}
      <p class="lede">${esc(p.description)}</p>
      <p class="state">${esc(kind)}${status ? `, ${esc(status.toLowerCase() === 'concept' ? 'still a concept' : status.toLowerCase())}` : ''}.</p>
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

const paragraphs = s => String(s || '').split(/\n+/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('');

const render = {
  projects(rows){
    $('#projects').innerHTML = rows.length ? rows.map(projectHTML).join('') : '<p class="wrap">No projects are listed yet.</p>';
    $('#index').innerHTML = rows.map((p, i) => `<li><a href="#p-${i}">${esc(title(p.title).split(/\s+[—–:]\s+/)[0])}</a></li>`).join('');
  },
  profile(p){
    const bio = String(p.bio || '').split(/\n+/).filter(x => x.trim());
    $('#bio').innerHTML = paragraphs(bio.slice(0, 2).join('\n'));
    $('#bioRest').innerHTML = paragraphs(bio.slice(2).join('\n'));
    $('#bioMore').hidden = bio.length <= 2;
    const links = [
      p.email && [`mailto:${p.email}`, p.email],
      url(p.github) && [p.github, 'GitHub'],
      url(p.instagram) && [p.instagram, 'Instagram'],
      url(p.linkedin) && [p.linkedin, 'LinkedIn'],
      url(p.youtube) && [p.youtube, 'YouTube']
    ].filter(Boolean);
    $('#links').innerHTML = links.map(([h, t]) => `<li><a href="${esc(h)}"${h.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener noreferrer"'}>${esc(t)}</a></li>`).join('');
  },
  experiments(rows){
    $('#nowBlock').hidden = !rows.length;
    $('#now').innerHTML = rows.map(x => `<li><h4>${esc(x.title)}</h4><p>${esc(x.description)}</p>${x.status ? `<span>${esc(sentence(x.status))}</span>` : ''}</li>`).join('');
  },
  skills(rows){
    const groups = new Map();
    rows.forEach(r => { const k = sentence(r.label) || 'Exploring'; groups.set(k, [...(groups.get(k) || []), r.name]); });
    const order = ['Using', 'Learning', 'Exploring'];
    const rank = k => (order.indexOf(k) + 1) || 9;
    $('#toolsBlock').hidden = !rows.length;
    $('#tools').innerHTML = [...groups].sort((a, b) => rank(a[0]) - rank(b[0])).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v.map(esc).join('<br>')}</dd></div>`).join('');
  },
  posts(rows){
    $('#notes').hidden = !rows.length;
    $('#posts').innerHTML = rows.map(x => {
      const d = x.published_at ? new Date(x.published_at) : null;
      return `<details><summary>${esc(x.title)}${d && !isNaN(d) ? ` <time datetime="${esc(x.published_at)}">${esc(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))}</time>` : ''}</summary>${paragraphs(x.content || x.excerpt)}</details>`;
    }).join('');
  },
  faq(rows){
    $('#faqBlock').hidden = !rows.length;
    $('#faq').innerHTML = rows.map(x => `<details name="faq"><summary>${esc(x.question)}</summary><p>${esc(x.answer)}</p></details>`).join('');
  }
};

/* ── Colour: the page takes on the world of whatever is in the middle of the screen ── */
function watchTones(crowd){
  const root = document.documentElement, themeMeta = $('meta[name=theme-color]');
  let tick = 0;
  const apply = () => {
    tick = 0;
    const mid = innerHeight * .5;
    const here = $$('body [data-tone]:not(#probe)').find(s => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    if (!here || root.dataset.tone === here.dataset.tone) return;
    root.dataset.tone = here.dataset.tone;
    /* read the target colours from a probe so dots don't wait for the CSS fade */
    const probe = $('#probe'); probe.dataset.tone = here.dataset.tone;
    const cs = getComputedStyle(probe), v = n => cs.getPropertyValue(n).trim();
    crowd.setColors(v('--dot'), v('--spark'));
    themeMeta.content = v('--ground');
  };
  const queue = () => { tick ||= requestAnimationFrame(apply); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  return () => { delete root.dataset.tone; apply(); };
}

function contactForm(getEmail){
  const form = $('#contactForm'), status = $('#formStatus'), button = $('button', form);
  const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fields = ['name', 'email', 'message'].map(n => form.elements[n]);
    fields.forEach(f => f.removeAttribute('aria-invalid'));
    const bad = fields.find(f => !f.value.trim() || !f.checkValidity());
    if (bad){
      bad.setAttribute('aria-invalid', 'true'); bad.focus();
      say(bad.name === 'email' && bad.value.trim() ? 'That email address looks incomplete. Check it and send again.' : `Add your ${bad.name}, then send again.`, true);
      return;
    }
    button.disabled = true; button.textContent = 'Sending…'; say('');
    try {
      const [name, email, message] = fields.map(f => f.value.trim());
      await sendMessage({ name, email, message });
      form.reset(); say('Message sent. Thank you.');
    } catch {
      say(`The message didn't send. Email ${getEmail()} instead.`, true);
    } finally {
      button.disabled = false; button.textContent = 'Send message';
    }
  });
}

const SHOWN = new Set(['name', 'email', 'bio', 'instagram', 'github', 'linkedin', 'youtube', 'title', 'slug', 'category', 'status', 'description', 'details', 'technologies', 'live_url', 'github_url', 'image_url', 'label', 'question', 'answer', 'content', 'excerpt', 'published_at']);
const visible = (key, value) => JSON.stringify([value].flat().map(row => Object.fromEntries([...SHOWN].filter(f => row?.[f]?.length).map(f => [f, row[f]]))));

async function start(){
  const data = { ...SNAPSHOT };
  Object.keys(render).forEach(k => render[k](data[k]));
  contactForm(() => data.profile.email);

  /* the display font must be ready before it is turned into dots */
  try { await document.fonts.load('700 100px Display'); } catch { /* fallback face is fine */ }
  const crowd = createCrowd($('#crowd'));
  const retone = watchTones(crowd);
  const refresh = () => { crowd.setStages($$('[data-shape]')); retone(); };
  refresh();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();

  const live = await loadLive();
  /* only repaint what actually changed, so open details and scroll stay put */
  let changed = false;
  for (const [k, v] of Object.entries(live)){
    if (visible(k, v) === visible(k, data[k])) continue;
    data[k] = v; render[k](v); changed = true;
  }
  if (changed) refresh();
}
start();
