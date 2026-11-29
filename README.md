This is the Teml.Org website files

TEML stands for 'The Event Modeling Language'.

## Updating from the spec

The specification page and the JSON Schemas are copied from the [Teml-spec](https://github.com/TEML-Org/Teml-spec) repository. The demo page is built by [teml-tools](https://github.com/TEML-Org/teml-tools), from the spec commit that teml-tools pins in its `spec/` submodule. Don't edit any of them here. Change them in their repository, then run:

```sh
python3 scripts/sync-from-spec.py ../Teml-spec ../teml-tools
```

This updates `content/docs/example/specification.md`, `static/schema/` (served at `https://teml.org/schema/`), and `static/demos/` (served at `https://teml.org/demos/`). The demo page is built with Node, so run `npm install` in `teml-tools` once first (and clone it with `--recurse-submodules`).

## Guide screenshots

The screenshots in Getting started (`static/guide/*.png`) are taken with the live viewer at tools.teml.org. To take them again, for example after the viewer changes, run:

```sh
npm install --no-save --no-package-lock puppeteer-core@24   # once
node scripts/shoot-guide.mjs            # all of them, or name some: node scripts/shoot-guide.mjs 08-specs
```

It drives Chrome in light mode and serves the guide's models from this checkout. Check each shot before committing it.

## Deploying

Pushing to `main` builds the site with Hugo and deploys it to GitHub Pages (see `.github/workflows/hugo.yml`).
