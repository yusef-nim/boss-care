# Boss Care

A private period tracker with cycle logging, a calendar with next-period predictions, insights and summary reports.

All entries are stored in your browser's localStorage. Nothing is sent to a server.

## Develop

```bash
npm install
npm run dev
```

## Deploy

Pushing to `main` builds the site and publishes it with GitHub Pages (see `.github/workflows/deploy.yml`).

`legacy-server/` holds the original Express file from the exported project. It is not used by the static site.
