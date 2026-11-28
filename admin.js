/* Portfolio dashboard. Talks to Supabase's Auth and REST APIs directly.
   Access is enforced by Row-Level Security in the database, not by this file.
   The session lives in memory only: reloading the page signs you out. */
import { SUPABASE_URL, SUPABASE_KEY } from './js/content.js?v=50';

const $ = s => document.querySelector(s);

/* Build elements without innerHTML, so database text can never become markup. */
function el(tag, props = {}, ...children){
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)){
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== 'list') node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return node;
}

/* ── What can be edited ─────────────────────────────────────────────── */
const f = (key, label, extra = {}) => ({ key, label, ...extra });
const order = f('sort_order', 'Position', { type: 'number', hint: 'Lower numbers show first.' });

const SECTIONS = {
  projects: { label: 'Projects', one: 'project', title: r => r.title, sub: r => [r.status, r.category].filter(Boolean).join(', '), fields: [
    f('title', 'Title', { required: true }),
    f('category', 'Category', { options: ['WEB', 'GAME', 'WRITING', 'CONCEPT'], value: 'WEB' }),
    f('status', 'Status', { options: ['IN DEVELOPMENT', 'LIVE', 'CONCEPT'], value: 'IN DEVELOPMENT' }),
    order,
    f('description', 'Short description', { type: 'textarea', wide: true }),
    f('details', 'Full details', { type: 'textarea', wide: true, rows: 6 }),
    f('technologies', 'Technologies', { type: 'list', wide: true, hint: 'Separate with commas.' }),
    f('live_url', 'Live link', { type: 'url' }),
    f('github_url', 'Code link', { type: 'url' }),
    f('image_url', 'Image link', { type: 'url', wide: true, hint: 'Optional. A picture here replaces the dot emblem.' })
  ]},
  skills: { label: 'Skills', one: 'skill', title: r => r.name, sub: r => r.label, fields: [
    f('name', 'Name', { required: true }),
    f('label', 'Group', { options: ['Using', 'Learning', 'Exploring'], value: 'Learning' }),
    order
  ]},
  experiments: { label: 'Now', one: 'item', title: r => r.title, sub: r => [r.status, r.description].filter(Boolean).join(': '), fields: [
    f('title', 'Title', { required: true }),
    f('status', 'Status', { options: ['EXPLORING', 'BUILDING', 'CLASSIFIED'], value: 'EXPLORING' }),
    f('description', 'Description', { type: 'textarea', wide: true }),
    order
  ]},
  posts: { label: 'Notes', one: 'note', title: r => r.title, sub: r => r.excerpt, badge: r => r.published ? 'Published' : 'Draft', query: 'order=created_at.desc', fields: [
    f('title', 'Title', { required: true, wide: true }),
    f('excerpt', 'Summary', { wide: true }),
    f('content', 'Text', { type: 'textarea', wide: true, rows: 12 }),
    f('tags', 'Tags', { type: 'list', hint: 'Separate with commas.' }),
    f('cover_url', 'Cover image link', { type: 'url' }),
    f('published', 'Published on the site', { type: 'checkbox', wide: true })
  ]},
  faq: { label: 'Questions', one: 'question', title: r => r.question, sub: r => r.answer, fields: [
    f('question', 'Question', { required: true, wide: true }),
    f('answer', 'Answer', { type: 'textarea', required: true, wide: true }),
    order
  ]}
};

const PROFILE = [
  f('name', 'Name'), f('email', 'Public email', { type: 'email' }),
  f('bio', 'About me', { type: 'textarea', wide: true, rows: 10, hint: 'Each new line starts a paragraph. The first two show before "Read the rest".' }),
  f('github', 'GitHub link', { type: 'url' }), f('instagram', 'Instagram link', { type: 'url' }),
  f('linkedin', 'LinkedIn link', { type: 'url' }), f('youtube', 'YouTube link', { type: 'url' })
];

const TABS = { overview: 'Overview', profile: 'Profile', ...Object.fromEntries(Object.entries(SECTIONS).map(([k, s]) => [k, s.label])), messages: 'Inbox' };

/* ── Server ─────────────────────────────────────────────────────────── */
let session = null, data = {}, tab = 'overview';

async function auth(path, body, token){
  const r = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body || {})
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json.error_description || json.msg || json.message || `Sign-in failed (${r.status}).`);
  return json;
}

const keep = s => { session = { access: s.access_token, refresh: s.refresh_token, expires: Date.now() + (s.expires_in - 60) * 1000 }; };

let renewing = null;
async function token(){
  if (!session) throw new Error('Sign in again.');
  if (Date.now() > session.expires){
    renewing ||= auth('token?grant_type=refresh_token', { refresh_token: session.refresh })
      .then(keep, () => { signOut('Your session ended. Sign in again.'); throw new Error('Sign in again.'); })
      .finally(() => { renewing = null; });
    await renewing;
  }
  return session.access;
}

async function api(path, { method = 'GET', body } = {}){
  const access = await token();
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method,
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${access}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: body && JSON.stringify(body)
    });
  } catch { throw new Error("Can't reach the database. Check your connection and try again."); }
  const json = await r.json().catch(() => null);
  if (r.status === 401){ signOut('Your session ended. Sign in again.'); throw new Error('Sign in again.'); }
  if (!r.ok) throw new Error(json?.message || `The database refused the request (${r.status}).`);
  /* Row-Level Security rejects some writes silently: no error, no rows. */
  if (method !== 'GET' && !json?.length) throw new Error('Nothing changed. This account may not have permission.');
  return json;
}

const PATHS = {
  profile: 'profile?select=name,email,bio,github,instagram,linkedin,youtube&id=eq.1',
  messages: 'messages?select=*&order=created_at.desc',
  ...Object.fromEntries(Object.entries(SECTIONS).map(([k, s]) => [k, `${k}?select=*&${s.query || 'order=sort_order'}`]))
};
const load = async name => { data[name] = await api(PATHS[name]); };

/* ── Interface helpers ──────────────────────────────────────────────── */
let toastTimer;
function toast(text, bad = false){
  const t = $('#toast'); t.textContent = text; t.className = bad ? 'show bad' : 'show';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = ''; }, bad ? 6000 : 2500);
}

function field(spec, value){
  const id = 'f-' + spec.key;
  let input;
  if (spec.type === 'textarea') input = el('textarea', { rows: spec.rows || 3, value: value ?? '' });
  else if (spec.type === 'checkbox') input = el('input', { type: 'checkbox', checked: !!value });
  else {
    input = el('input', { type: spec.type === 'list' ? 'text' : spec.type || 'text', value: Array.isArray(value) ? value.join(', ') : value ?? spec.value ?? '' });
    if (spec.options) input.setAttribute('list', id + '-options');
  }
  Object.assign(input, { id, name: spec.key, required: !!spec.required });
  const classes = ['field', spec.wide && 'wide', spec.type === 'checkbox' && 'check'].filter(Boolean).join(' ');
  return el('div', { className: classes },
    el('label', { htmlFor: id }, spec.label), input,
    spec.options && el('datalist', { id: id + '-options' }, spec.options.map(o => el('option', { value: o }))),
    (spec.hint || spec.options) && el('small', {}, spec.hint || 'Clear the box to see suggestions, or type your own.'));
}

function values(form, specs){
  return Object.fromEntries(specs.map(s => {
    const input = form.elements[s.key];
    if (s.type === 'checkbox') return [s.key, input.checked];
    if (s.type === 'number') return [s.key, Math.trunc(+input.value || 0)];
    if (s.type === 'list') return [s.key, input.value.split(',').map(x => x.trim()).filter(Boolean)];
    return [s.key, s.type === 'textarea' ? input.value.replace(/\s+$/, '') : input.value.trim()];
  }));
}

/* Run a button's job once, with the button disabled meanwhile. */
async function busy(button, job, onError = m => toast(m, true)){
  button.disabled = true;
  try { await job(); } catch (e){ onError(e.message); } finally { button.disabled = false; }
}

/* ── Views ──────────────────────────────────────────────────────────── */
const heading = (text, action) => el('div', { className: 'heading' }, el('h1', {}, text), action);
const empty = text => el('p', { className: 'empty' }, text);
const unread = () => (data.messages || []).filter(m => !m.read).length;

const VIEWS = {
  overview(){
    const count = k => data[k]?.length ?? 0;
    const cards = [
      ['messages', unread(), 'unread messages'],
      ['projects', count('projects'), 'projects'],
      ['posts', (data.posts || []).filter(p => p.published).length, 'published notes'],
      ['skills', count('skills'), 'skills'],
      ['experiments', count('experiments'), 'current items'],
      ['faq', count('faq'), 'questions']
    ];
    return [heading('Overview'), el('div', { className: 'cards' }, cards.map(([to, n, what]) =>
      el('button', { type: 'button', onclick: () => go(to) }, el('b', {}, String(n)), el('span', {}, what))))];
  },

  profile(){
    const row = data.profile?.[0];
    if (!row) return [heading('Profile'), empty('No profile row was found in the database.')];
    const save = el('button', { className: 'button primary' }, 'Save profile');
    const form = el('form', { className: 'panel fields' }, PROFILE.map(s => field(s, row[s.key])), el('div', { className: 'wide' }, save));
    form.addEventListener('input', () => { dirty = true; });
    form.addEventListener('submit', e => {
      e.preventDefault();
      busy(save, async () => {
        data.profile = await api('profile?id=eq.1', { method: 'PATCH', body: values(form, PROFILE) });
        dirty = false; toast('Profile saved');
      });
    });
    return [heading('Profile'), form];
  },

  messages(){
    const rows = data.messages || [];
    const refresh = el('button', { type: 'button', className: 'button' }, 'Refresh');
    refresh.onclick = () => busy(refresh, async () => { await load('messages'); show(); toast('Inbox updated'); });
    return [heading('Inbox', refresh), rows.length ? el('ul', { className: 'rows' }, rows.map(m => {
      const mark = el('button', { type: 'button', className: 'button' }, m.read ? 'Mark unread' : 'Mark read');
      mark.onclick = () => busy(mark, async () => { await api(`messages?id=eq.${m.id}`, { method: 'PATCH', body: { read: !m.read } }); await load('messages'); show(); });
      const mail = `mailto:${encodeURIComponent(m.email).replace('%40', '@')}?subject=${encodeURIComponent('Re: your message')}`;
      return el('li', { className: m.read ? 'message' : 'message unread' },
        el('div', { className: 'info' },
          el('h2', {}, m.name, !m.read && el('span', { className: 'badge' }, 'New')),
          el('small', {}, `${m.email}, ${new Date(m.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`),
          el('p', {}, m.message)),
        el('div', { className: 'actions' }, el('a', { className: 'button', href: mail }, 'Reply'), mark, remove('messages', m, `the message from ${m.name}`)));
    })) : empty('No messages yet. Messages from your contact form appear here.')];
  }
};

function list(name){
  const s = SECTIONS[name], rows = data[name] || [];
  const add = el('button', { type: 'button', className: 'button primary', onclick: () => edit(name) }, `Add ${s.one}`);
  return [heading(s.label, add), rows.length ? el('ul', { className: 'rows' }, rows.map(r => el('li', {},
    el('div', { className: 'info' }, el('h2', {}, s.title(r) || 'Untitled', s.badge && el('span', { className: 'badge' }, s.badge(r))), el('p', { className: 'clip' }, s.sub(r) || '')),
    el('div', { className: 'actions' },
      el('button', { type: 'button', className: 'button', onclick: () => edit(name, r) }, 'Edit'),
      remove(name, r, `"${s.title(r)}"`))))) : empty(`Nothing here yet. Use "Add ${s.one}" to create the first.`)];
}

function remove(table, row, what){
  const b = el('button', { type: 'button', className: 'button danger' }, 'Delete');
  b.onclick = () => {
    if (!confirm(`Delete ${what}? This can't be undone.`)) return;
    busy(b, async () => { await api(`${table}?id=eq.${row.id}`, { method: 'DELETE' }); await load(table); show(); toast('Deleted'); });
  };
  return b;
}

/* ── Editor dialog ──────────────────────────────────────────────────── */
let editing = null, dirty = false;
const mayLeave = () => !dirty || confirm('Discard your unsaved changes?');

function edit(name, row){
  const s = SECTIONS[name];
  const next = Math.max(0, ...(data[name] || []).map(r => r.sort_order || 0)) + 1;
  editing = { name, row }; dirty = false;
  $('#editorTitle').textContent = `${row ? 'Edit' : 'Add'} ${s.one}`;
  $('#editorStatus').textContent = '';
  $('#editorFields').replaceChildren(...s.fields.map(spec => field(spec, row ? row[spec.key] : spec.key === 'sort_order' ? next : undefined)));
  $('#editor').showModal();
}

function closeEditor(){ if (mayLeave()){ dirty = false; $('#editor').close(); } }

$('#editorCancel').onclick = closeEditor;
$('#editor').addEventListener('cancel', e => { e.preventDefault(); closeEditor(); });
$('#editorForm').addEventListener('input', () => { dirty = true; });
$('#editorForm').addEventListener('submit', e => {
  e.preventDefault();
  const { name, row } = editing, form = e.target;
  busy(e.submitter || form.querySelector('.primary'), async () => {
    const body = values(form, SECTIONS[name].fields);
    /* keep the original publication date when a published note is edited */
    if (name === 'posts') body.published_at = body.published ? row?.published_at || new Date().toISOString() : null;
    await api(row ? `${name}?id=eq.${row.id}` : name, { method: row ? 'PATCH' : 'POST', body });
    dirty = false; $('#editor').close();
    await load(name); show(); toast('Saved');
  }, message => { $('#editorStatus').textContent = message; });
});

/* ── Navigation and sign-in ─────────────────────────────────────────── */
function show(){
  $('#tabs').replaceChildren(...Object.entries(TABS).map(([key, label]) => el('button', {
    type: 'button', onclick: () => go(key), 'aria-current': key === tab ? 'page' : 'false'
  }, label, key === 'messages' && unread() > 0 && el('span', { className: 'badge' }, String(unread())))));
  $('#view').replaceChildren(...(VIEWS[tab] ? VIEWS[tab]() : list(tab)));
  $('#tabs [aria-current=page]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function go(next){
  if (next !== tab && !mayLeave()) return;
  dirty = false; tab = next; show(); scrollTo(0, 0);
}

function signOut(message = ''){
  session = null; data = {}; dirty = false; tab = 'overview';
  if ($('#editor').open) $('#editor').close();
  $('#view').replaceChildren(); $('#editorFields').replaceChildren();
  $('#app').hidden = true; $('#login').hidden = false;
  $('#loginStatus').textContent = message;
}

$('#logout').onclick = () => {
  if (!mayLeave()) return;
  const access = session?.access;
  signOut();
  if (access) auth('logout?scope=local', {}, access).catch(() => {});
};

$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target, button = form.querySelector('button');
  $('#loginStatus').textContent = ''; button.textContent = 'Signing in…';
  busy(button, async () => {
    keep(await auth('token?grant_type=password', { email: form.elements.email.value.trim(), password: form.elements.password.value }));
    const names = Object.keys(PATHS);
    const results = await Promise.allSettled(names.map(load));
    if (!session) return;
    form.reset(); $('#login').hidden = true; $('#app').hidden = false; show();
    const failed = names.filter((_, i) => results[i].status === 'rejected').map(n => TABS[n]);
    if (failed.length) toast(`Couldn't load: ${failed.join(', ')}. Sign out and try again.`, true);
  }, message => { $('#loginStatus').textContent = message === 'Failed to fetch' ? "Can't reach the sign-in service. Check your connection." : message; })
    .finally(() => { button.textContent = 'Sign in'; });
});

addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
