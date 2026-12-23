# henrykanaskie.com

My website: software on one side, photography on the other. Next.js (App Router), React, Tailwind CSS and Framer Motion, deployed on Vercel from `main`.

## Running it

Needs Node 22.18 or newer.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript, no output |
| `npm test` | Contact form and photo checks |
| `npm run optimize-photos` | Fits new photos to 2400px and blanks camera serial numbers |

## Settings

Both forms post to `/api/contact`, which sends through Resend. These go in `.env.local`, and in the Vercel project:

| Variable | For |
|---|---|
| `RESEND_API_KEY` | Sending the contact form's email |
| `CONTACT_SECRET` | A marker in each email showing it came from the site |
| `GITHUB_TOKEN` | Optional. Raises GitHub's request limit for `/api/cards` |

## Adding photos

Put the full-size export in its folder under `public/photography/`, then run `npm run optimize-photos`. Chapters are listed in `app/photography/data.ts`, and the menu in `components/PhotographyFilmStripNav.tsx`.
