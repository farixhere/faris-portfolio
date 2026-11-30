# Faris: portfolio

The personal portfolio of Salmanul Faris, a BA Sociology student exploring AI and building web projects with AI tools.

**Live site: https://farixhere.github.io/faris-portfolio/**

[![The name Faris spelled out in dots, beside the name Salmanul Faris](assets/previews/salmanul-faris-portfolio.jpg)](https://farixhere.github.io/faris-portfolio/)

## Contents

- [The idea](#the-idea)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Editing content](#editing-content)
- [Customising the design](#customising-the-design)
- [Database](#database)
- [Deployment](#deployment)
- [Testing checklist](#testing-checklist)
- [Troubleshooting](#troubleshooting)
- [Security](#security)
- [Known limitations](#known-limitations)
- [Credits](#credits)
- [Contact](#contact)

## The idea

Sociology studies people in groups, so the site is built around a crowd. Hundreds of dots gather to spell the name, then regroup into an emblem for each project as you scroll. Each project also has its own colour.

| Project | Emblem | Colour |
| --- | --- | --- |
| Festora | A stage, lights and an audience | Marigold |
| Mewwo | One cat and two carers | Pink |
| ECHO | A sound and its returns | Deep teal |
| Lumen | An open book under a light | Lilac |
| ProofCheck | A tick inside a circle | Green |

## Features

- **Interactive crowd.** Dots move away from the cursor or a finger, and a tap or click pushes harder.
- **Colour chapters.** The page changes colour to match the section in the middle of the screen.
- **Live content.** Projects, bio, skills, current interests, notes and questions come from a database and are edited in a dashboard.
- **Readable without JavaScript.** All content is written into the HTML, so search engines and AI crawlers can read it.
- **Project pages** for projects in development, each with its own address, title and preview image.
- **Works without the database.** The built-in copy stays if the database can't be reached.
- **Contact form** with input checks. If sending fails, it offers the email address instead.
- **Phone friendly.** Fewer dots on narrow screens and layouts that stack.
- **Accessibility.** Skip link, visible keyboard focus, labelled form fields, and still dots for people who prefer reduced motion.
- **Light on third parties.** The public page loads no external scripts or fonts.

## Tech stack

| Layer | Choice |
| --- | --- |
| Page | HTML, CSS, JavaScript modules |
| Animation | Canvas 2D, written by hand |
| Data | Supabase (Postgres, REST API, Auth) |
| Fonts | Bricolage Grotesque and Instrument Sans, self-hosted |
| Hosting | GitHub Pages |

There is no framework or package to install. One small Node script writes the content into the pages (see [Rebuild after editing](#rebuild-after-editing)).

## Run it locally

You need Git, Python 3 (or any static file server) and a current browser.

```bash
git clone https://github.com/farixhere/faris-portfolio.git
cd faris-portfolio
python3 -m http.server 8000
```

Open http://localhost:8000. On Windows, use `python` if `python3` isn't found.

Opening `index.html` directly from your files won't work, because browsers block JavaScript modules there.

> A local copy talks to the **live** database. A test message from the contact form, or an edit in the local dashboard, changes real data.

## Project structure

```text
faris-portfolio/
├── index.html          Page markup and metadata
├── styles.css          Layout, type and colour chapters
├── js/
│   ├── main.js         Live updates, colours and the contact form
│   ├── render.js       Turns content into HTML (browser and build)
│   ├── snapshot.js     Generated copy of the content
│   ├── project.js      Dots on project pages
│   ├── crowd.js        Dot engine and project shapes
│   └── content.js      Database reads and message sending
├── projects/           Generated project pages
├── scripts/build.mjs   Builds the pages from the content
├── package.json        Shortcuts for the build
├── .github/workflows/  "Rebuild pages from content" action
├── admin.html          Content dashboard
├── admin.js            Dashboard logic
├── admin.css           Dashboard styles
├── control.html        Redirects to admin.html
├── 404.html            Not-found page
├── assets/             Icons, preview images, fonts and font licences
├── robots.txt          Crawler rules (ignored while the site is in a sub-folder)
├── sitemap.xml         Generated sitemap
├── googlee5b5f3bc0c2bbc7c.html   Google site verification
└── .nojekyll           Tells GitHub Pages to serve files as they are
```

## How it works

**Loading**

1. The HTML already contains the content, written by the build.
2. Once the display font is ready, the crowd starts.
3. Each database table is requested separately, with an 8-second limit.
4. Only sections that differ from `snapshot.js` are redrawn. A table that fails keeps the built-in content.

**The crowd** (`crowd.js`)

1. Every element with a `data-shape` attribute is a *stage*.
2. The shape is drawn on a hidden canvas, and its filled pixels become dot positions. Red pixels become accent-coloured dots.
3. The stage showing the most of itself takes the dots.
4. Each dot is pulled toward its position like a weak spring, and pushed away by the pointer.
5. The animation pauses when no stage is on screen or the tab is hidden.

There are 620 dots on screens up to 800px wide and 1300 on wider ones, set by `COUNT`.

**Colour** comes from `data-tone` on each section. CSS defines the colours, and `main.js` applies the tone of the section crossing the middle of the screen.

## Editing content

Open [`admin.html`](https://farixhere.github.io/faris-portfolio/admin.html) and sign in with the admin account. Reload the public page to see changes.

| Dashboard tab | What it changes |
| --- | --- |
| Overview | Counts of projects, notes, messages and skills |
| Profile | Name, email, bio and social links |
| Skills | "My toolbox" |
| Now | "On my mind now" |
| Projects | Project chapters and the project list |
| Blog | "Notes" (hidden until one is published) |
| FAQ | "Questions people ask" |
| Inbox | Messages from the contact form |

### Writing rules

- **Bio:** each new line starts a paragraph. The first two show; the rest sit behind "Read the rest".
- **Skills:** the *Label* groups them. `Using`, `Learning` and `Exploring` appear in that order, followed by any other labels.
- **Project order:** lower numbers show first.
- **Project category:** `WEB`, `GAME`, `WRITING` and `CONCEPT` have friendly names. Others show as typed.
- **Project status:** text containing `concept` changes the tech list from "Built with" to "Planned with".
- **Project title:** capitals are turned into normal words. Text after a dash or colon followed by a space becomes a subtitle.
- **Technologies:** separate with commas.
- **Links:** must start with `http://` or `https://`.
- **Image URL:** replaces the dot emblem. It must end in an image extension (`.png`, `.jpg`, `.webp`, `.gif`, `.avif`, `.svg`) or come from GitHub user content, Supabase Storage, Imgur, Unsplash or Cloudinary.

### Fields the public page ignores

The dashboard still has **Hero image URL** and the skill **Icon**. The current design shows neither.

### Text that lives in the code

The headline, introduction, education line, beginner note, section headings and contact invitation are in `index.html`. Don't edit anything between `<!--build:…-->` markers: the build overwrites it. Search titles, the home description and the confirmed profile links are at the top of `scripts/build.mjs`. The short factual questions are in `js/render.js`.

### Rebuild after editing

Dashboard edits show to visitors straight away, but search engines read the built HTML. After editing:

- **On GitHub:** Actions → **Rebuild pages from content** → **Run workflow**.
- **Or on your computer** (Node 20 or newer): `npm run build`, then commit the changes. `npm run build:offline` rebuilds from `snapshot.js` without reading the database.

The build stops without changing anything if a table can't be read. A project gets its own page when its status isn't a concept and **Details** has more than 150 characters. Changing a slug changes that page's address, so avoid it once the page is published.

For a new project's preview image, add `assets/previews/<slug>-project-by-salmanul-faris.jpg` (1200 × 630) and rebuild. Without one, the home preview is used.

## Customising the design

### Change a colour

Each chapter has one line near the top of `styles.css`:

| Variable | Used for |
| --- | --- |
| `--ground` | Background |
| `--ink` | Text and buttons |
| `--dot` | Main dots |
| `--spark` | Accent dots and highlights |

Keep `--ink` easy to read on `--ground` (a contrast ratio of at least 4.5:1).

### Give a new project its own emblem

A new project is drawn as its first letter. To give a project called *Orbita* its own shape and colour:

1. In `js/crowd.js`, add a shape to `SHAPES`. Draw inside a 100 × 100 box:

   ```js
   orbita(g){
     dot(g, 50, 50, 14, ACCENT);   // planet
     ring(g, 50, 50, 38, 5);       // orbit
     dot(g, 88, 50, 7);            // moon
   },
   ```

2. In `js/render.js`, add the name to `TONES`. For its project page, also add it to the list in `projectPage` in `scripts/build.mjs`:

   ```js
   const TONES = ['festora', 'mewwo', 'echo', 'lumen', 'proofcheck', 'orbita'];
   ```

3. In `styles.css`, add its colours:

   ```css
   :root[data-tone=orbita],#probe[data-tone=orbita]{--ground:#101437;--ink:#f2f3ff;--dot:#c9ceff;--spark:#ffb347}
   ```

The name must appear in the project's title or slug, in lower case in the code.

## Database

The site uses these Supabase tables:

| Table | Main columns | Visitors can |
| --- | --- | --- |
| `profile` | `name`, `email`, `bio`, `instagram`, `github`, `linkedin`, `youtube`, `hero_image`, `admin_email` | Read |
| `projects` | `title`, `slug`, `category`, `status`, `description`, `details`, `technologies`, `image_url`, `live_url`, `github_url`, `sort_order` | Read |
| `skills` | `name`, `label`, `icon`, `sort_order` | Read |
| `experiments` | `title`, `description`, `status`, `sort_order` | Read |
| `faq` | `question`, `answer`, `sort_order` | Read |
| `posts` | `title`, `excerpt`, `content`, `cover_url`, `tags`, `published`, `published_at` | Read published rows |
| `messages` | `name`, `email`, `message`, `read` | Send only |

Row-Level Security allows changes only to the signed-in account whose email matches `profile.admin_email`.

**Using your own Supabase project:** this repository has no database setup script. Create the tables and policies above (each table also needs an `id`; `profile` uses the row with `id = 1`), then replace the project URL and publishable key in both `js/content.js` and `admin.js`. Replace the admin username and email at the top of `admin.js`, then run `npm run build`.

## Deployment

The site is served by GitHub Pages at the address above.

1. Make changes on a branch.
2. If you edited CSS or JavaScript, raise the version number (`?v=60`): search the project for it, change `V` in `scripts/build.mjs`, and rebuild.
3. Open a pull request and merge it into `main`.
4. Wait a few minutes, then reload the live site.

To publish your own copy, enable Pages under the repository's **Settings → Pages**. Then update the site address in `404.html`, `robots.txt` and `scripts/build.mjs`, rebuild, and replace or remove the Google verification file.

## Testing checklist

There are no automated tests in the repository. Check these before merging:

- [ ] The page loads with no errors in the browser console
- [ ] Every project emblem forms, on a phone and a computer
- [ ] No sideways scrolling on a narrow screen
- [ ] Project links open the right pages
- [ ] The contact form rejects empty fields, and a real message reaches the Inbox
- [ ] The keyboard alone can reach every link and button
- [ ] With reduced motion on, the dots stay still
- [ ] Dashboard sign-in, edit and save still work

## Troubleshooting

| Problem | Likely cause and fix |
| --- | --- |
| Blank sections or no dots locally | You opened the file directly. Use a local server. |
| Old content flashes before new | The pages are out of date. Rebuild them. |
| Dashboard edits never appear | The database request is failing. Check the browser's Network tab and that the Supabase project is active. |
| Style or script changes don't show | Cached files. Raise the version number or hard-refresh. |
| A project image is ignored | The URL doesn't match the image rules above. |
| A new emblem doesn't appear | The name in `SHAPES` and `TONES` doesn't match the title or slug. |

## Security

- The Supabase key in the browser is a **publishable** key. It is meant to be visible, so Row-Level Security is what protects the data.
- Never commit a service-role key, database password or other secret.
- Use a strong, unique password for the admin account.
- Text from the database is escaped before display, and project links must be web addresses.
- A `noindex` tag keeps the dashboard out of search results. It does not restrict access.

## Known limitations

- The `profile` table is publicly readable, including `admin_email`, and `admin.js` contains the admin sign-in name and email.
- The contact form has no spam protection.
- The dashboard loads the Supabase library and its fonts from outside services.
- The dots need JavaScript. Without it, all text and links still show.
- The pages are only as fresh as the last rebuild.

## Credits

- **Faris:** owner and content, built with AI tools as collaborators.
- **Fonts:** [Bricolage Grotesque](assets/fonts/BricolageGrotesque-OFL.txt) and [Instrument Sans](assets/fonts/InstrumentSans-OFL.txt), under the SIL Open Font License.

The repository has no licence file for the site's own code and content.

## Contact

- Email: farisdomain@gmail.com
- Instagram: [@farixhere](https://www.instagram.com/farixhere/)
- GitHub: [farixhere](https://github.com/farixhere)
