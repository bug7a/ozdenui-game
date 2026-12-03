/* Bismillah */

/*

OzdenUI Game Handbook Website - Config - v26.11

The settings of the handbook page in one place. Texts: js/texts.js. Colors: js/theme.js.
The chapters are the Markdown files of the handbook of the package (ozdenui-game/handbook), copied into english/
and turkce/ by tools/update-handbook.sh of the site. The page reads them with fetch: open it with a web server.
A chapter whose file is not there yet is shown as a short "not here yet" page (js/site.js), with its name given here.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const CONFIG = {

    // *** BRAND:
    brandName: "OzdenUI Game",
    version: "0.1.0", // the version of the package (js/config.js of the main page has it too)

    // *** PATHS:
    // The root of the site (its main page) from the address of this page: this page is always <site>/handbook/.
    // WHY from the address and not a parent path written here: a copy of the site (published, or made by
    //     _make-standalone.sh) keeps its logo, its picture and its main page without a path to change.
    siteRootURL: new URL(".", location.href).href.replace(/handbook\/$/, ""),
    logoFile: "", // written below: the logo of OzdenUI GAME for a dark ground (382 x 131), in assets/ of the site
    // The chapters (Markdown), relative to this page; a folder for each language
    handbookPath: "./",
    languageFolders: {
        en: "english",
        tr: "turkce",
    },

    // *** CHAPTERS: (the order of the menu; group: js/texts.js -> groups)
    // title: the name in the menu (a numbered file adds its number: "01-..." -> "1. ..."), also the name of a chapter
    //     whose file is not there yet. The chapter itself shows the title of its file.
    chapters: [
        { id: "start", file: "README.md", group: "start", title: { en: "Introduction", tr: "Giriş" } },
        { id: "first-layer", file: "01-first-layer.md", group: "basics", title: { en: "The first layer", tr: "İlk katman" } },
        { id: "screens", file: "02-screens.md", group: "basics", title: { en: "Screens", tr: "Ekranlar" } },
        { id: "settings", file: "03-settings.md", group: "basics", title: { en: "Settings", tr: "Ayarlar" } },
        { id: "hud", file: "04-hud.md", group: "play", title: { en: "The HUD", tr: "HUD" } },
        { id: "dialogue", file: "05-dialogue.md", group: "play", title: { en: "Dialogue", tr: "Konuşma kutusu" } },
        { id: "input", file: "06-input.md", group: "play", title: { en: "Every input", tr: "Her girdi" } },
        { id: "looks", file: "07-looks.md", group: "yours", title: { en: "Looks", tr: "Görünüş" } },
        { id: "engines", file: "08-engines.md", group: "yours", title: { en: "Engines", tr: "Motorlar" } },
        { id: "your-own-screen", file: "09-your-own-screen.md", group: "yours", title: { en: "A screen of your own", tr: "Kendi ekranın" } },
        { id: "going-further", file: "10-going-further.md", group: "more", title: { en: "Going further", tr: "Daha ileri" } },
    ],

    // *** LINKS:
    githubURL: "https://github.com/bug7a/ozdenui-game", // the repository of the package ("": not opened yet, the GitHub button is hidden)

    // *** LOADING:
    loadConcurrency: 4, // chapters read at the same time

    // *** LAYOUT:
    sidebarWidth: 280,
    headerHeight: 60,
    articleMaxWidth: 780,
    tocWidth: 220,
    drawerBreakpoint: 960, // under it the chapter list is a drawer opened with the menu button
    tocBreakpoint: 1280, // over it the "On this page" list is shown on the right
    phoneBreakpoint: 640, // under it the search opens over the bar, from its button
    siteButtonBreakpoint: 760, // over it the bar has the button of the main page (under it: the end of the menu)
    versionBreakpoint: 1024, // over it the version is shown after the logo

    // *** LANGUAGE:
    defaultLanguage: "en", // "tr", "en"
    languageStorageKey: "bjsgame_lang", // WHY the key of the main page of the site: a language chosen on either page holds on both

    // *** SEO:
    // The published address of this page (<site>/handbook/): canonical, hreflang, og:url and og:image come from it
    // (js/site.js). "": not known yet, as siteURL of the main page (js/config.js one folder up): none of them then.
    siteURL: "https://bug7a.github.io/ozdenui-game/handbook/",
    ogImage: "images/play.jpg", // the link preview picture: the one of the main page (the root of the site)

    // *** BEHAVIOR:
    resizeDelay: 120,
    searchCloseDelay: 200, // ms: on a phone an empty search closes after the click that took its focus

};

CONFIG.logoFile = CONFIG.siteRootURL + "assets/ozdenui-game-dark.svg";
