# MAMBA

Portfolio website for a model & content creator — built with SvelteKit, with all content loaded from Supabase.

## Run it locally

```sh
npm install
cp .env.example .env   # then fill in the Supabase URL and publishable key
npm run dev
```

The site runs at http://localhost:5173.

## Routes

```
/                                → home
/digitals                        → digitals
/portfolio                       → portfolio
/work                            → choice: modelling / content creation
/work/modelling                  → modelling grid (?type=brand|campaign|runway|magazine)
/work/modelling/[slug]           → modelling detail
/work/content-creation           → content creation grid (?type=brand|concept)
/work/content-creation/[slug]    → content creation detail
/admin                           → admin: edit every text, photo and video
                                   (sign in, forgot password, create account)
```

## Folder overview

```
src/
  app.html           page shell — links the global stylesheet, preloads fonts
  hooks.server.js    signed-in Supabase client for /admin only
  routes/            pages (see Routes above); data loads in +page.server.js
  lib/
    components/      Svelte components (Header, ProjectGrid, ProjectDetail, …)
      admin/         the admin's building blocks (fields, uploads, preview)
      portfolio/     the graffiti wall and the magazine
    server/admin.js  admin helpers: sign-in check, saving fields, uploads
    supabase.js      the Supabase client (server only)
    api.js           data functions, shared load helpers, resized photos
    texts.js         every text on the site with its default
    adminUpload.js   uploads from the admin straight to Supabase storage
    color.js         light or dark check for project colours
    reveal.js        fade-in on scroll and when a photo has loaded
    spray.js         spray paint animations (menu, filter word)
    video.js         videos that only play on screen and wait on slow wifi
    sound.js         the small Portfolio sounds (spray, page flip)
    pageCurl.js      page turning maths for the Portfolio magazine
    types.js         shapes of the magazine data (for editor hints)
  env.js             environment variable definitions
static/
  stylesheet.css     design tokens, fonts, base styles
  fonts/             Pointer, Vtks Absurdo, Telegraf (woff2)
  icons/             menu and arrow scribbles
supabase/
  schema.sql         database tables, security policies, storage bucket
  migrations/        changes to run on an existing database, in date order
```
