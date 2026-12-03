/* Bismillah */

/*

OzdenUI Game Handbook Website - Site Controller - v26.11

- Builds the page, reads the chapter files, opens the chapter of the address and prepares the search.
- The menu is made at once from js/config.js, with a loading text in the page; the chapters follow.
- A chapter whose file is not there (404) is a short "not here yet" page; the search skips it.
- Addresses: index.htm (the introduction), index.htm#/screens (a chapter), index.htm#/screens/the-stack (a heading).

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const SiteApp = {
    chapters: [],       // { id, file, group, shortTitle, missing, doc, title }
    isLoaded: 0,
    resizeTimer: null,
    lastWidth: 0,
};

SiteApp.FETCH_RETRY_DELAY = 300; // ms

// *** FIRST RUNNING FUNCTION:
const start = function () {

    SITE.lang = SiteApp.loadLanguage();
    SITE.T = TEXTS[SITE.lang];
    SITE.L = SITE.createMetrics();
    SiteApp.lastWidth = SITE.L.w;

    SiteApp.applyDocumentInfo();

    page.color = SITE.BG;

    SITE.injectCss();
    CodeHighlight.injectCss();

    if (typeof Toast === "function") {
        Toast.setOptions({ position: "bottom-center", theme: "dark" });
    }

    SiteApp.prepareChapters();

    Layout.build();
    DocView.showMessage(SITE.T.loading);

    window.addEventListener("hashchange", SiteApp.route);
    SiteApp.route();

    SiteApp.load();

    page.onResize(SiteApp.onPageResize);

};

// *** CHAPTERS:

// The chapters from js/config.js, before their files are read: the menu needs only their names.
SiteApp.prepareChapters = function () {

    SiteApp.chapters = CONFIG.chapters.map(function (item) {
        const shortTitle = SiteApp.menuTitle(item);
        return { id: item.id, file: item.file, group: item.group, shortTitle: shortTitle, missing: 0, doc: null, title: shortTitle };
    });

    Markdown.resolveFile = function (fileName) {
        const chapter = SiteApp.chapters.find(function (item) { return item.file === fileName; });
        return chapter ? chapter.id : null;
    };

};

// "01-first-layer.md" + "The first layer" -> "1. The first layer"; "README.md" -> "Introduction"
SiteApp.menuTitle = function (item) {

    const title = item.title[SITE.lang];
    const numbered = /^(\d+)-/.exec(item.file);

    return numbered ? Number(numbered[1]) + ". " + title : title;

};

// *** LOAD:

SiteApp.load = function () {

    const folder = CONFIG.handbookPath + CONFIG.languageFolders[SITE.lang] + "/";

    const tasks = SiteApp.chapters.map(function (chapter) {
        return function () {
            return SiteApp.fetchText(folder + chapter.file);
        };
    });

    SiteApp.runLimited(tasks, CONFIG.loadConcurrency).then(SiteApp.onLoad).catch(SiteApp.onLoadError);

};

SiteApp.onLoad = function (texts) {

    texts.forEach(function (text, index) {
        const chapter = SiteApp.chapters[index];
        const markdown = (text === null) ? SiteApp.missingChapterText(chapter) : text;
        chapter.doc = Markdown.parse(markdown, chapter.id);
        // "OzdenUI Game — The Handbook" -> "The Handbook"
        chapter.title = chapter.doc.title.replace(/^OzdenUI Game\s*[—–:-]\s*/, "") || chapter.shortTitle;
    });

    SiteSearch.build(SiteApp.chapters.filter(function (chapter) { return !chapter.missing; }));

    SiteApp.isLoaded = 1;
    SiteApp.route();

};

SiteApp.onLoadError = function (error) {

    console.error(error);

    const T = SITE.T;
    const isFile = (location.protocol == "file:");
    const detail = (error && error.message) ? "\n" + error.message : "";
    const message = isFile ? T.fileProtocol : T.loadError + detail;

    DocView.showMessage(message, T.retry, function () { location.reload(); });

};

// The Markdown of a chapter whose file is not there yet (404): its name and a short note, drawn as any chapter.
// WHY: the chapters are written one by one, the Turkish ones after the English ones; the page shows the others and
//     keeps its menu, instead of an error for the whole handbook.
SiteApp.missingChapterText = function (chapter) {
    chapter.missing = 1;
    return "# " + chapter.shortTitle + "\n\n> " + SITE.T.chapterMissing + "\n";
};

// Reads a file; after a broken connection it tries once more. A file that is not there (404) gives null.
SiteApp.fetchText = function (url, retries = 1) {

    return fetch(url).then(function (response) {
        if (response.status == 404) return null;
        if (!response.ok) throw new Error(url + ": " + response.status + " " + response.statusText);
        return response.text();
    }).catch(function (error) {
        if (retries <= 0 || /: \d{3}/.test(error.message)) throw error;
        return basic.sleep(SiteApp.FETCH_RETRY_DELAY).then(function () { return SiteApp.fetchText(url, retries - 1); });
    });

};

// Runs at most "limit" jobs at the same time; the results come back in their order.
// WHY: some servers (python -m http.server) drop connections when too many come at once.
SiteApp.runLimited = function (tasks, limit) {

    return new Promise(function (resolve, reject) {

        const results = new Array(tasks.length);
        let next = 0;
        let done = 0;
        let hasFailed = 0;

        if (!tasks.length) {
            resolve(results);
            return;
        }

        const runNext = function () {
            if (hasFailed || next >= tasks.length) return;
            const index = next++;
            tasks[index]().then(function (value) {
                results[index] = value;
                done++;
                if (done === tasks.length) resolve(results);
                else runNext();
            }, function (error) {
                hasFailed = 1;
                reject(error);
            });
        };

        for (let i = 0; i < Math.min(limit, tasks.length); i++) runNext();

    });

};

// *** ROUTING:

// "#/screens" -> { id: "screens", section: "" }, "#/screens/the-stack" -> { id: "screens", section: "the-stack" }
SiteApp.parseHash = function () {

    const match = /^#\/([\w-]+)(?:\/([\w-]+))?/.exec(location.hash);
    if (!match) return { id: "", section: "" };

    return { id: match[1], section: match[2] || "" };

};

// The chapter of the address (the introduction when the address names none)
SiteApp.targetChapter = function () {
    return SiteApp.findChapter(SiteApp.parseHash().id) || SiteApp.chapters[0];
};

SiteApp.route = function () {

    const target = SiteApp.parseHash();
    const chapter = SiteApp.targetChapter();

    Layout.closeDrawer();

    // WHY: while the chapters are read, the menu already shows the chapter of the address.
    if (!SiteApp.isLoaded) {
        Layout.setActive(chapter.id);
        return;
    }

    if (chapter !== DocView.chapter) {
        DocView.render(chapter);
        Layout.setActive(chapter.id);
        // WHY: the introduction is the page itself ("The Handbook – ... Handbook" said it twice)
        document.title = (chapter === SiteApp.chapters[0]) ? SITE.T.pageTitle : chapter.title + " – " + SITE.T.siteTitle;
    }

    if (target.section) {
        // WHY: a chapter drawn just now has its layout after this frame.
        requestAnimationFrame(function () {
            DocView.scrollToSection(target.section, 0);
        });
    }

};

SiteApp.findChapter = function (id) {
    return SiteApp.chapters.find(function (chapter) { return chapter.id === id; }) || null;
};

SiteApp.openChapter = function (id) {

    const hash = "#/" + id;

    if (location.hash === hash) {
        DocView.box.elem.scrollTo({ top: 0, behavior: "smooth" });
        return;
    }

    location.hash = hash;

};

// In the same chapter the address changes (not in the history) and the page scrolls to the heading.
SiteApp.openSection = function (chapterId, sectionId) {

    if (DocView.chapter && DocView.chapter.id === chapterId) {
        history.replaceState(history.state, "", "#/" + chapterId + "/" + sectionId);
        DocView.scrollToSection(sectionId);
        return;
    }

    location.hash = "#/" + chapterId + "/" + sectionId;

};

// The main page of the site, in the language of this page (the same tab: it is this site)
SiteApp.openSite = function () {
    location.href = SiteApp.siteAddress();
};

// *** LANGUAGE:

SiteApp.toggleLanguage = function () {

    const lang = (SITE.lang == "tr") ? "en" : "tr";
    basic.storage.save(CONFIG.languageStorageKey, lang);

    // WHY: every text and every chapter is read in the language; the shortest way is to open the page again in it.
    //     The new language is in the address (the hash stays), so the page opens in it.
    const address = SiteApp.languageAddress(lang);
    if (address == location.href) location.reload();
    else location.replace(address);

};

// The address first (?lang=tr), then the saved language; with neither, Turkish for a Turkish browser, else the default.
SiteApp.loadLanguage = function () {

    // WHY the address first: a shared link or a search engine asks for this language.
    const asked = new URLSearchParams(location.search).get("lang");
    if (asked == "tr" || asked == "en") return asked;

    const saved = basic.storage.load(CONFIG.languageStorageKey);
    if (saved && TEXTS[saved]) return saved;

    const browserLanguage = (navigator.language || "").toLowerCase();
    if (browserLanguage.indexOf("tr") === 0) return "tr";

    return CONFIG.defaultLanguage;

};

// *** RESIZE:
SiteApp.onPageResize = function () {

    SiteApp.resizeTimer = waitAndRun(SiteApp.resizeTimer, function () {

        SITE.L = SITE.createMetrics();
        if (!Layout.header) return;

        Layout.relayout();

        // WHY: only the height changed (the address bar of a phone): the chapter is not drawn again.
        if (SITE.L.w !== SiteApp.lastWidth) {
            SiteApp.lastWidth = SITE.L.w;
            DocView.relayout();
        }

    }, CONFIG.resizeDelay);

};

// *** DOCUMENT:
SiteApp.applyDocumentInfo = function () {

    const T = SITE.T;

    document.title = T.pageTitle;
    document.documentElement.setAttribute("lang", T.htmlLang);

    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", T.pageDescription);

    SiteApp.applySeo();

};

// *** SEO:
// The language is in the address: the default language is the address itself, the other one has ?lang=.
// So a search engine reads both languages, and a shared link opens in the same language.
// canonical, hreflang, og:url and og:image come only from here, with CONFIG.siteURL (the published address); while it
// is "" the page has none of them (index.htm has no canonical: it is different for each language).

// The address of the main page of the site (one folder up), in the language of this page.
SiteApp.siteAddress = function () {
    return SiteApp.languageAddress(SITE.lang, CONFIG.siteRootURL);
};

// The address of a language. base: an address without a hash, or the current address (its hash is kept).
SiteApp.languageAddress = function (lang, base) {
    const url = new URL(base || location.href);
    if (lang == CONFIG.defaultLanguage) url.searchParams.delete("lang");
    else url.searchParams.set("lang", lang);
    if (base) url.hash = "";
    return url.href;
};

// The link preview texts of the language, and the links that need the published address.
// WHY: the texts in <head> are in one language; Google reads the page after the code, so they are set here too.
SiteApp.applySeo = function () {

    const T = SITE.T;

    SiteApp.setSeoTag("meta", "property", "og:title", "content", T.pageTitle);
    SiteApp.setSeoTag("meta", "property", "og:description", "content", T.pageDescription);
    SiteApp.setSeoTag("meta", "property", "og:locale", "content", (SITE.lang == "tr") ? "tr_TR" : "en_US");

    if (!CONFIG.siteURL) return;

    SiteApp.setSeoTag("link", "rel", "canonical", "href", SiteApp.languageAddress(SITE.lang, CONFIG.siteURL));
    ["en", "tr", "x-default"].forEach(function (lang) {
        const href = SiteApp.languageAddress((lang == "x-default") ? CONFIG.defaultLanguage : lang, CONFIG.siteURL);
        SiteApp.setSeoTag("link", "hreflang", lang, "href", href, { rel: "alternate" });
    });
    SiteApp.setSeoTag("meta", "property", "og:url", "content", SiteApp.languageAddress(SITE.lang, CONFIG.siteURL));
    // WHY the root of the site: the picture is the one of the main page (images/), one folder up
    SiteApp.setSeoTag("meta", "property", "og:image", "content", new URL(CONFIG.ogImage, CONFIG.siteURL.replace(/handbook\/$/, "")).href);

};

// Finds (or adds) <tag key="value"> in <head> and sets one of its attributes.
SiteApp.setSeoTag = function (tag, key, value, attr, content, extra) {
    let elem = document.head.querySelector(tag + "[" + key + "=\"" + value + "\"]");
    if (!elem) {
        elem = document.createElement(tag);
        elem.setAttribute(key, value);
        if (extra) Object.keys(extra).forEach(function (name) { elem.setAttribute(name, extra[name]); });
        document.head.appendChild(elem);
    }
    elem.setAttribute(attr, content);
};


// *** SEARCH:

const SiteSearch = {
    sections: [],   // { chapter, id, heading, text, search, headingSearch, chapterSearch }
};

SiteSearch.RESULTS_PER_CHAPTER = 6;
SiteSearch.MAX_RESULTS = 40;
SiteSearch.SNIPPET_BEFORE = 40; // characters before the word that was found
SiteSearch.SNIPPET_LENGTH = 110;

// Every heading, with the text under it, is a record of the search.
SiteSearch.build = function (chapters) {

    SiteSearch.sections = [];

    chapters.forEach(function (chapter) {

        let current = null;

        const addBlock = function (block) {

            if (block.type == "heading") {
                current = {
                    chapter: chapter,
                    id: (block.level == 1) ? "" : block.id,
                    heading: (block.level == 1) ? chapter.title : block.text,
                    text: "",
                };
                SiteSearch.sections.push(current);
                return;
            }

            if (!current) {
                current = { chapter: chapter, id: "", heading: chapter.title, text: "" };
                SiteSearch.sections.push(current);
            }

            current.text += " " + Markdown.blockText(block);

        };

        chapter.doc.blocks.forEach(addBlock);

    });

    SiteSearch.sections.forEach(function (section) {
        section.text = section.text.replace(/\s+/g, " ").trim();
        section.search = SiteSearch.normalize(section.chapter.title + " " + section.heading + " " + section.text);
        section.headingSearch = SiteSearch.normalize(section.heading);
        section.chapterSearch = SiteSearch.normalize(section.chapter.title);
    });

};

SiteSearch.normalize = function (text) {
    return String(text).toLocaleLowerCase(SITE.lang == "tr" ? "tr" : "en");
};

// For SearchResults: [{ text, description, group, hash }]
SiteSearch.find = function (query) {

    const words = SiteSearch.normalize(query).split(/\s+/).filter(function (word) { return word; });
    if (!words.length) return [];

    const hasAll = function (text) {
        return words.every(function (word) { return text.indexOf(word) > -1; });
    };

    // By chapter, the best chapter first
    const byChapter = new Map();

    SiteSearch.sections.forEach(function (section, order) {

        if (!hasAll(section.search)) return;

        let score = 1;
        if (hasAll(section.headingSearch)) score += 10;
        if (hasAll(section.chapterSearch)) score += 3;

        if (!byChapter.has(section.chapter)) byChapter.set(section.chapter, { best: 0, items: [] });
        const group = byChapter.get(section.chapter);
        group.best = Math.max(group.best, score);
        group.items.push({ section: section, score: score, order: order });

    });

    const groups = Array.from(byChapter.values()).sort(function (a, b) { return b.best - a.best; });
    const results = [];

    groups.forEach(function (group) {

        group.items
            .sort(function (a, b) { return (b.score - a.score) || (a.order - b.order); })
            .slice(0, SiteSearch.RESULTS_PER_CHAPTER)
            .forEach(function (item) {
                const section = item.section;
                results.push({
                    text: section.heading,
                    description: SiteSearch.snippet(section.text, words[0]),
                    group: section.chapter.shortTitle,
                    hash: "#/" + section.chapter.id + (section.id ? "/" + section.id : ""),
                });
            });

    });

    return results.slice(0, SiteSearch.MAX_RESULTS);

};

// The text around the word that was found.
SiteSearch.snippet = function (text, word) {

    if (!text) return "";

    const index = SiteSearch.normalize(text).indexOf(word);
    const start = Math.max(0, index - SiteSearch.SNIPPET_BEFORE);
    let snippet = text.slice(start, start + SiteSearch.SNIPPET_LENGTH).trim();

    if (start > 0) snippet = "…" + snippet;
    if (start + SiteSearch.SNIPPET_LENGTH < text.length) snippet += "…";

    return snippet;

};
