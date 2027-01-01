# How to update this site

Everything a visitor reads is in a few files. After a change, run the two checks
at the end. Pushing to `main` publishes the site, so push to a branch first and
look at the preview.

## A job, a date, a degree, or the sentence about you

Edit `lib/profile.ts`. The CS page, the resume page, search results and the data
for Google read from it.

- A job ends: replace `current: true` with `end: "Sep 2026"`. Exactly one role
  has to be `current`, so add the new one in the same change.
- A new job: add an entry at the top of `ROLES` with a new `id`. Then copy a line
  in `LOOKS` in `app/cs/content.ts` and give it the same `id`; its `svgDrawing` is
  a name from `lib/drawingPaths.ts`. The title needs chrome too: step 4 below.
- Either way, reread the sentences: `HEADLINE` and `ROLE_LINE` in the same file,
  `ABOUT` in `app/cs/content.ts`, and the four facts (`SPEC`) in
  `components/AboutSheet.tsx`.

## About

`ABOUT` in `app/cs/content.ts`. The photography page's About is in
`app/photography/about/AboutClient.tsx`.

## A project

Edit `PROJECTS` in `lib/projects.ts`. The order there is the order on the page:
the first six are always visible, the rest are behind "Show more projects", and
the first three are also on the resume page.

A new one needs:

1. An entry, copied from a neighbour. Leave out `repo` if the code is private.
2. A picture, 1600 by 900, as `public/projects/<name>.webp`.
3. A drawing. Add a scene to `svgs/draw/plates.py` and its name to `PLATES`, then
   run `python svgs/draw/plates.py <name>` (`plate.py` lists the packages). Or
   trace an image: `python svgs/trace.py <name> <image>`. Then run
   `python svgs/convert.py <name>` and add the name to `lib/drawingPaths.ts`.
   `svgs/specs/STYLE.md` has the details.
4. Its title in chrome:
   `python scripts/liquid-titles/render.py Unbounded-ExtraBold.ttf Unbounded-Bold.ttf cards`.
   The top of that file says where the fonts and packages come from. It redraws
   every word, about 15 minutes. If a test then says the sheet's height changed,
   copy the new one from `scripts/liquid-titles/sizes.json` to `cards-light.webp` in
   `app/globals.css`. Until this is done the title shows in a plain metal style
   and `npm test` fails.

## The resume PDF

Replace `public/Kanaskie_Henry_Resume.pdf` and keep the name. Then set
`RESUME_PDF_FROM` in `lib/site.ts` to `""`, which removes the note about its age.

## A photo

1. Put the JPEG in the chapter's folder in `public/photography/`.
2. Run `npm run optimize-photos`.
3. Describe it in `app/photography/captions.json`, like
   `"astro/FILE.jpg": { "alt": "The Milky Way over a lake." }`. Photos appear in
   roughly the order they have there. Add a `"story"` to show a few words with the
   enlarged photo.

## Checks

Node 22.18 or newer, and once: `npm ci` and `npx playwright install chromium`.

```
npm run typecheck && npm test
npm run build && npm run test:browser
```

The tests fail if a job is both current and over, if a link or a picture is
missing, or if a title has no chrome. They say what to fix.
The build redraws `public/resume-page-*.webp` when the PDF changes; commit those
too. To look at the site yourself, run `npm run start` after each build.
