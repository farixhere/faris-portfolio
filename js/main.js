import { SNAPSHOT, PAGES } from './snapshot.js?v=60';
import { loadLive, sendMessage } from './content.js?v=60';
import { sections } from './render.js?v=60';
import { createCrowd } from './crowd.js?v=60';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* The page arrives already filled in by the build. This only redraws what the
   database has changed since then. */
function draw(key, data){
  const { html, hidden = {} } = sections[key](data[key], data, PAGES);
  for (const [id, markup] of Object.entries(html)) document.getElementById(id).innerHTML = markup;
  for (const [id, off] of Object.entries(hidden)) document.getElementById(id).hidden = off;
}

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
  contactForm(() => data.profile.email);

  /* the display font must be ready before it is turned into dots */
  try { await document.fonts.load('700 100px Display'); } catch { /* fallback face is fine */ }
  /* let the text paint and respond before the dots start */
  await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
  const crowd = createCrowd($('#crowd'));
  const retone = watchTones(crowd);
  const refresh = () => { crowd.setStages($$('[data-shape]')); retone(); };
  refresh();

  const live = await loadLive();
  /* only repaint what actually changed, so open details and scroll stay put */
  const changed = new Set();
  for (const [k, v] of Object.entries(live)){
    if (visible(k, v) === visible(k, data[k])) continue;
    data[k] = v; changed.add(k);
  }
  /* the built-in answers draw on projects and profile */
  if (changed.has('projects') || changed.has('profile')) changed.add('faq');
  changed.forEach(k => draw(k, data));
  if (changed.size) refresh();
}
start();
