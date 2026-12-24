# The Creevey Story

A React and Vite family-history site, drawing on the 24 December 2026 evidence report and civil-record addendum. The story, pedigree, map, evidence catalogue and ongoing research are kept separate so new findings need not rewrite the narrative.

## Run

Requires Node 20.19+ (or 22.12+).

```sh
npm ci
npm run sync-memory
npm run build
npm start
```

The production server listens on `PORT` (default 4173) and binds to all interfaces. Run `npm run dev` for local development or `npm test` for content and tooling checks.

## Refresh the research notebook

`npm run sync-memory` scans `/home/ubuntu/memory/creev_d8bda6/files/family-history/` recursively; set `FAMILY_HISTORY_MEMORY` to override it. A missing or empty directory produces an empty feed. It handles Markdown, JSON and CSV and sorts notes by last modified time.

The source area can contain private research. Only add a publication marker to a note after checking that its title, filename and contents are suitable for the entire audience:

- Markdown: a leading YAML-style block containing `publish: true`, then a heading and the note.
- JSON: an object with `"publish": true`, optional `"title"` and a text `"content"`.
- CSV: first line `# publish: true`, followed by the CSV text.

Build and redeploy after syncing. The generated feed is deliberately not committed. No service worker is installed. No-index headers and tags discourage indexing but are not access controls; configure audience access on the hosting service before sharing private materials.

## Update the archive

`src/data/editorial.js` contains the chapter copy, research questions and map pins. The pins mark localities or street areas, not exact home addresses or land plots.

Run `python3 scripts/prepare-archive.py /path/to/extracted-report.txt /path/to/extracted-addendum /path/to/family-history` with PyMuPDF available to refresh the 12 PNG scans and generated profiles and document catalogue. The third argument is the research directory containing `tree.json` and `evidence.json`. The unrelated correction page for the 1888 lock-keeper entry is not included. Living-family dates and certain personal details are withheld. After regenerating, review the data for both evidence quality and privacy before staging it.
