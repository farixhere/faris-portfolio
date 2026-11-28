# Faris — portfolio

Personal portfolio of Salmanul Faris: https://farixhere.github.io/faris-portfolio/

A crowd of dots forms the name, then regroups into an emblem for each project as you scroll.

## Run it

Static site, no build step.

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Where things live

| Path | Purpose |
| --- | --- |
| `index.html`, `styles.css` | Page and design (one colour world per `data-tone`) |
| `js/main.js` | Renders content, colours, contact form |
| `js/crowd.js` | The dot engine and project shapes |
| `js/content.js` | Supabase reads, plus a snapshot used on first paint and offline |
| `admin.html`, `admin.js` | Content dashboard |

## Editing content

Use `admin.html`. Changes appear on the site without touching code.

- A project with an image URL shows that picture instead of dots.
- A new project without a custom shape is drawn as its first letter. To give it a shape, add a function to `SHAPES` in `js/crowd.js`, a tone name to `TONES` in `js/main.js`, and its colours in `styles.css`.
- The Notes section appears once a post is published.
- After a big content change, update `SNAPSHOT` in `js/content.js`.

## Security

The Supabase key in the browser is publishable. Row-Level Security must enforce all access. Never commit service-role keys or passwords.

Fonts: Bricolage Grotesque and Instrument Sans, SIL Open Font License (see `assets/fonts/`).
