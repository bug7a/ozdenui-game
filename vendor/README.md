# vendor/

The engines of the examples, copied here so that the examples run without the internet and without a CDN. Each
folder keeps the license of its engine. The package itself (`dist/`) needs none of them.

| Folder | What | Version | License | From |
|---|---|---|---|---|
| `phaser-4.2.1/` | `phaser.min.js`: Phaser, the browser build (the global `Phaser`) | 4.2.1 | MIT (`LICENSE.md`) | npm `phaser@4.2.1` |
| `pixi-8.23.0/` | `pixi.min.js`: PixiJS, the browser build (the global `PIXI`; 912 519 bytes, as `dist/pixi.min.js` of the npm package). Used by `examples/pixi/`. | 8.23.0 | MIT (`LICENSE` of the npm package) | https://cdn.jsdelivr.net/npm/pixi.js@8.23.0/dist/pixi.min.js |
| `three-0.187.0/` | three.js as ES modules: `three.module.min.js` is `build/three.module.js` minified by jsDelivr (its first comment says so: r187 ships no `.min` builds), and it imports `./three.core.js`, the package's own file (not minified). The import map of `examples/three/index.html` names it `"three"`. | r187 (0.187.0) | MIT (`LICENSE` of the npm package) | https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js, https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js |

The examples load them with relative paths (`../../vendor/...`): nothing comes from a CDN at run time, so an example
works offline and as a zip on itch.io (with `dist/` and this folder next to it). A newer engine: download it into a new
folder with its version in the name, change the path in the example, run its play check (`node test/run.js examples`).
