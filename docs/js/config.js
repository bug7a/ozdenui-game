/* Bismillah */

/*

OzdenUI Game Website - Config - v26.12 (2026-12-02)

The values of the site in one place: the brand, the links, the facts and the state of the package.
The site is the sister of the site of basicjs for Python (the same theme, header and build).
NOTE (the user, 2026-11-04): the page is written as if v0.1 were ready; it is published only when the package has
every feature the page tells (webpage-game-ui/plan.md: "Before it is published").

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const CONFIG = {

    // *** BRAND:
    brandName: "OzdenUI Game",
    logoFile: "assets/ozdenui-game-dark.svg", // the logo of OzdenUI GAME (382 x 131), its version for the dark bar

    // *** PATHS: (relative to this page)
    rootPath: "./",
    imagesPath: "images/",
    demoPath: "demo/index.html", // the example Star Courier of the package with its bundle (tools/update-demo.sh)

    // *** THE PACKAGE:
    packageName: "ozdenui-game",
    version: "0.1.0",
    // The addresses of the package once it is published (npm and its CDN)
    npmURL: "https://www.npmjs.com/package/ozdenui-game",
    isOnNpm: false, // true: the npm link of the footer shows (_make-repo.sh --on-npm writes it into the published copy)
    cdnScript: "https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js",
    githubURL: "https://github.com/bug7a/ozdenui-game", // the repository ("": not opened yet, the GitHub button is hidden)

    // *** LINKS:
    basicjsURL: "https://bug7a.github.io/basic.js/", // the site of basic.js
    handbookURL: "handbook/", // the handbook page of this site (handbook/index.htm)
    componentsURL: "https://bug7a.github.io/js-components/",
    authorURL: "https://bug7a.github.io/",

    // *** FACTS:
    // WHY  : a number and its unit stay on one line
    // The size of the one file (dist/game-ui.min.js) gzipped (-9), in KB of 1024 bytes as tools/build.js prints it:
    // v0.1.0 is 160.5 KiB, 51,058 bytes (49.9 KiB) gzipped (2026-12-02). Measure it again at every version.
    bundleSize: "50 KB",
    license: "Apache 2.0",

    // *** THE SECTIONS OF THE HEADER:
    navKeys: ["demo", "features", "code", "engines", "start"],

    // *** LANGUAGE:
    defaultLanguage: "en", // "tr", "en"
    languageStorageKey: "bjsgame_lang",

    // *** SEO:
    // The published address of this page (https://bug7a.github.io/ozdenui-game/). "" in the source: js/site.js adds no
    // canonical / hreflang / og:url (index.htm has them written); _make-repo.sh writes it into the published copy.
    siteURL: "https://bug7a.github.io/ozdenui-game/",
    ogImage: "assets/og-image.jpg", // 1200 x 630, the first screen of the page (test/screenshot.js --og)

    // *** BEHAVIOR:
    rebuildOnResizeDelay: 180, // ms: the page is built again when the width changes

};
