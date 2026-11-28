/* Content comes from Supabase (public-read tables, edited in admin.html).
   SNAPSHOT is a copy of that content so the page is complete on first paint
   and still works if the database can't be reached. */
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

export const SNAPSHOT = {
 "profile": {
  "name": "Faris",
  "email": "farisdomain@gmail.com",
  "instagram": "https://www.instagram.com/farixhere/",
  "github": "https://github.com/dupekingsam-code",
  "linkedin": "https://www.linkedin.com/in/farishere",
  "youtube": "",
  "bio": "Hey! I'm Salmanul Faris, a BA Sociology student with a growing curiosity about AI and technology.\n\nI enjoy exploring AI tools, experimenting with new ideas, and using what I learn to build digital projects. For me, technology is a space to be creative, try new things, and discover possibilities I hadn't considered before.\n\nI'm naturally curious, creative, and always learning. I don't have everything figured out yet, and that's part of the journey. Every project gives me an opportunity to explore something new, learn from the process, and improve along the way.\nThis portfolio is a collection of that journey — the ideas I explore, the things I build, and the progress I make as I discover where curiosity can take me.\nI'm here to keep exploring, keep creating, and see what's possible."
 },
 "projects": [
  {
   "title": "FESTORA",
   "slug": "festora",
   "category": "WEB",
   "status": "IN DEVELOPMENT",
   "description": "A festival management platform for running college arts festivals, from organiser workflows and registrations to programmes, schedules, results and public event pages.",
   "details": "Festora is an independent, full-stack festival management platform built for college arts festivals. It brings event creation, role-based access, participant and team management, programme scheduling, results, certificates, announcements and public event experiences into one system. The frontend is deployed on Vercel and connects to a separate Node.js API backed by Neon PostgreSQL. The platform is actively being refined; email verification still needs production hardening.",
   "technologies": [
    "Next.js",
    "React",
    "Node.js",
    "Neon PostgreSQL",
    "Vercel",
    "REST API",
    "TypeScript",
    "Role-based access"
   ],
   "live_url": "https://festoraa.vercel.app",
   "github_url": "https://github.com/farixhere/festora"
  },
  {
   "title": "MEWWO",
   "slug": "mewwo",
   "category": "WEB",
   "status": "IN DEVELOPMENT",
   "description": "A shared 3D virtual world where two people raise one little cat together, care for it, play and watch it grow.",
   "details": "Mewwo is a shared virtual pet experience centred on two people caring for the same cat. The world includes needs, autonomous behaviour, growth stages, a living home with day and night, furniture placement and shared memories. Its stack includes a Next.js and React Three Fiber client, server-authoritative game actions, and Neon PostgreSQL. The repository documents a first complete draft; visual and browser QA are still in progress.",
   "technologies": [
    "Next.js",
    "React",
    "TypeScript",
    "Three.js",
    "React Three Fiber",
    "Neon PostgreSQL",
    "Drizzle ORM",
    "Zustand"
   ],
   "live_url": "https://mewwo.vercel.app",
   "github_url": "https://github.com/farixhere/Mewwo"
  },
  {
   "title": "ECHO — The World Remembers",
   "slug": "echo-the-world-remembers",
   "category": "GAME",
   "status": "IN DEVELOPMENT",
   "description": "An atmospheric browser mystery where choices leave traces, memories persist and the story reveals multiple endings.",
   "details": "ECHO is an interactive narrative game built around exploration, meaningful choices and persistent consequences. Its current playable experience, The Room That Remembers, includes memory-driven interactions, branching outcomes, local save and resume, an ending archive, run history and New Game+. It is designed for desktop and mobile, with progress stored locally in the browser.",
   "technologies": [
    "Next.js",
    "React",
    "TypeScript",
    "Interactive Narrative",
    "Branching Story",
    "Browser Storage",
    "Vercel"
   ],
   "live_url": "https://echo-dupekingsam-7855.vercel.app",
   "github_url": "https://github.com/farixhere/echo"
  },
  {
   "title": "LUMEN",
   "slug": "lumen",
   "category": "WRITING",
   "status": "CONCEPT",
   "description": "A personal journal and literary publication for thoughtful notes, essays and ideas.",
   "details": "Lumen is a planned independent writing space with a warm, literary editorial direction. The intended platform uses Astro and Sanity, with a content dashboard and an AI-assisted publishing workflow that keeps human review before publication. It is currently a concept in planning, not a launched website.",
   "technologies": [
    "Astro",
    "Sanity",
    "Content Publishing",
    "Editorial Design"
   ],
   "live_url": null,
   "github_url": null
  },
  {
   "title": "PROOFCHECK",
   "slug": "proofcheck",
   "category": "CONCEPT",
   "status": "CONCEPT",
   "description": "A concept for a trust and evidence platform that helps people judge products and services through real experiences, discussions and verifiable context.",
   "details": "ProofCheck explores a more evidence-led way to evaluate products and services by bringing together owner experiences, reviews, discussions and supporting context. It is an early product concept, not a launched service.",
   "technologies": [
    "Product Research",
    "Trust & Evidence",
    "Community Reviews"
   ],
   "live_url": null,
   "github_url": null
  }
 ],
 "skills": [
  {
   "name": "AI",
   "label": "Exploring"
  },
  {
   "name": "HTML / CSS",
   "label": "Learning"
  },
  {
   "name": "Supabase",
   "label": "Exploring"
  },
  {
   "name": "GitHub",
   "label": "Using"
  },
  {
   "name": "Web Development",
   "label": "Learning"
  }
 ],
 "experiments": [
  {
   "title": "Artificial Intelligence",
   "description": "Learning, testing and figuring out what AI can actually do.",
   "status": "EXPLORING"
  },
  {
   "title": "Web Development",
   "description": "Building instead of only watching tutorials.",
   "status": "BUILDING"
  },
  {
   "title": "The next weird idea",
   "description": "Classified for now.",
   "status": "CLASSIFIED"
  }
 ],
 "faq": [
  {
   "question": "What are you currently studying?",
   "answer": "I am currently pursuing my degree while exploring technology, AI and the web."
  },
  {
   "question": "What are you interested in?",
   "answer": "AI, web development, technology and whatever interesting thing comes next."
  },
  {
   "question": "Are you open to collaborations?",
   "answer": "Absolutely. If you have an interesting idea, feel free to get in touch."
  },
  {
   "question": "Why does the website have so many interactions?",
   "answer": "Because a portfolio should be something you explore, not something you scroll past."
  }
 ],
 "posts": []
};
