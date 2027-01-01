# How to update this site

Everything a visitor reads is in a few files. After a change, run the two checks
at the end. Pushing to `main` publishes the site, so push to a branch first and
look at the preview.

## A job, a date, a degree, or the sentence about you

Edit `lib/profile.ts`. The CS page, the resume page, search results and the data
for Google all read from it.

- A job ends: replace `current: true` with `end: "Sep 2026"`.
- A new job: add an entry at the top of `ROLES` with a new `id`. Then add a line
  with the same `id` to `LOOKS` in `app/cs/content.ts`, which says which drawing
  goes with it.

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
3. A drawing. Add a scene to `svgs/draw/plates.py` or a traced image to
   `svgs/source_art/`, then run `python svgs/convert.py <name>` and add the name
   to `lib/drawingPaths.ts`. `svgs/specs/STYLE.md` has the details.
4. Its title in chrome: `python scripts/liquid-titles/render.py`. The top of that
   file says what it needs. Until then the title shows in a plain metal style.

## The resume PDF

Replace `public/Kanaskie_Henry_Resume.pdf` and keep the name. Then set
`RESUME_PDF_FROM` in `lib/site.ts` to `""`, which removes the note about its age.

## A photo

1. Put the JPEG in the chapter's folder in `public/photography/`.
2. Run `npm run optimize-photos`.
3. Describe it in `app/photography/captions.json`. The order in that file is the
   order on the page. Add a `story` to show a few words beside it.

## Checks

```
npm run typecheck && npm test
npm run build && npm run test:browser
```

The tests fail if a job is both current and over, if a link or a picture is
missing, or if a title has no chrome. They say what to fix.
