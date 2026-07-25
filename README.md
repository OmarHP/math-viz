# Math & AI Visualizations

A personal collection of interactive math visualizations, each one a small
self-contained web app. Open `index.html` (or serve the folder statically)
to browse the gallery.

## Structure

```
├── index.html              Gallery page — links to every app
├── apps.js                 App registry (metadata) — EDIT THIS to add an app
├── shared/
│   ├── style.css           Shared look: gallery + every app's shell
│   └── gallery.js          Gallery rendering logic (rarely needs changes)
└── apps/
    └── <slug>/
        ├── index.html      The app — always the entry point
        └── (optional) app.js, style.css, assets/, README.md
```

## Adding a new app

1. Create `apps/<slug>/index.html`. The slug is the app's permanent identity —
   never rename it, so shared links never break.
2. Add an entry to `APPS` in `apps.js` (title, description, topics, sources,
   date). The gallery, filters, and grouping views update automatically.
3. Link `../../shared/style.css` and reuse the shell classes
   (`app-header`, `app-layout`, `panel`, `plot-card`, `step-bar`) so every app
   has the same navigation and layout.

## Conventions

- **Apps are self-contained.** Libraries (e.g. Plotly) come from a CDN; no
  build step, no package manager. Single-file apps are fine; when an app
  grows, split into `app.js` / `style.css` / `assets/` inside its folder.
- **Folders are for identity, metadata is for relationships.** Don't create
  folders per book/course — use `topics` and `sources` in `apps.js` and let
  the gallery generate those views. Tags can change freely; URLs never do.
- **Explain the math.** Each app should carry an "About the math" section
  (`<details class="about">`) with the model, formulas, and things to try.

## Deploying

Any static host works — GitHub Pages, Netlify, Vercel. The site root is this
folder; `index.html` is the landing page and each app lives at
`apps/<slug>/`.
