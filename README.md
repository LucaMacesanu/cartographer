# Cartographer project page

Static site served by GitHub Pages at https://lucamacesanu.github.io/cartographer/ (branch `main`, root).
Plain HTML, CSS and JavaScript; no build step. Style follows the Embodied at Sea page.

- `index.html`: the page
- `assets/css/site.css`, `assets/js/site.js`: style and interactions (method tabs, charts, BibTeX copy, lightbox)
- `assets/img/`: figures, generated
- `data/results.js`, `data/traces.js`: chart data, generated

## Regenerate figures and chart data

From the paper repository (which holds `figures/` and `output_figures/`), with this repo checked out as `website/` inside it:

    python3 website/tools/build_assets.py

or `python3 tools/build_assets.py /path/to/paper-repo` from here. It needs Pillow.

## Preview locally

    python3 -m http.server 8000    # then open http://localhost:8000
