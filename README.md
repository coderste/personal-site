# Stephen Hinett — personal website

A lightweight, responsive personal site. The homepage uses HTML and CSS, with optional JavaScript for the decorative dot animation. No build step is needed.

## Preview locally

With Bun 1.2.3 or later, run this from the repository root:

```sh
bun run dev
```

Open http://localhost:8000 and refresh after editing. The preview server has no dependencies to install.

If you prefer Python:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Content lives in `index.html`, styling in `styles/styles.css`, and the animation in `styles/network.js`.

## Deployment

Pushing to `master` runs `.github/workflows/deploy-site.yml`. The workflow builds the separate React app in `pot/`, then publishes the homepage, styles, custom domain configuration, and built `/pot` app to GitHub Pages.

The `/pot` app has its own dependencies and scripts; see `pot/package.json`.
