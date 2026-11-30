/* Content comes from Supabase (public-read tables, edited in admin.html).
   snapshot.js holds the copy built into the pages. */
import { SNAPSHOT } from './snapshot.js?v=60';
export const SUPABASE_URL = 'https://zrcfulryxnwffdlpudxo.supabase.co';
/* Publishable key: meant to be public. Row-Level Security protects the data. */
export const SUPABASE_KEY = 'sb_publishable_4KcOsFvIRvjgI0JMMjZRqA_8uDrjodc';

const headers = { apikey: SUPABASE_KEY };

async function read(path){
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers, signal: ctl.signal });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

/* Each table loads on its own: one failure keeps that part of the snapshot. */
export async function loadLive(){
  const queries = {
    profile: 'profile?select=name,email,bio,instagram,github,linkedin,youtube,hero_image&id=eq.1',
    projects: 'projects?select=*&order=sort_order',
    skills: 'skills?select=*&order=sort_order',
    experiments: 'experiments?select=*&order=sort_order',
    faq: 'faq?select=*&order=sort_order',
    posts: 'posts?select=*&published=eq.true&order=published_at.desc'
  };
  const out = {};
  await Promise.all(Object.entries(queries).map(async ([k, q]) => {
    try { const rows = await read(q); if (Array.isArray(rows)) out[k] = rows; } catch { /* keep snapshot */ }
  }));
  if (out.profile){
    const row = out.profile[0];
    if (row) out.profile = { ...SNAPSHOT.profile, ...Object.fromEntries(Object.entries(row).filter(([, v]) => v != null)) };
    else delete out.profile;
  }
  return out;
}

export async function sendMessage(body){
  const r = await fetch(`${SUPABASE_URL}/rest/v1/messages`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ ...body, read: false })
  });
  if (!r.ok) throw new Error(r.status);
}
