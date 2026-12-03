/* Bismillah */

/*

OzdenUI Game Handbook Website - Texts - v26.11

The texts of the handbook page in English and Turkish (the same keys). The chapters come from the Markdown files;
their names in the menu are in js/config.js. The Turkish texts speak to "sen", as the main page of the site.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const TEXTS = {

    en: {
        htmlLang: "en",
        siteTitle: "OzdenUI Game Handbook",
        pageTitle: "OzdenUI Game – The Handbook",
        pageDescription: "Learn OzdenUI Game step by step: the first layer, screens, settings, the HUD, dialogue, every input, looks, engines and a screen of your own. Ten short chapters for people who make web games in JavaScript.",
        languageButton: "TR",
        languageHint: "Türkçe",

        // HEADER
        searchPlaceholder: "Search the handbook",
        searchShort: "Search", // the search button of a phone
        searchHint: "Press / to search",
        searchEmpty: "Nothing found for \"{query}\"",
        searchKeys: "↑ ↓ to move · Enter to open · Esc to close",
        searchResults: "Search results",
        closeSearch: "Close the search",
        menu: "Menu",
        navSite: "Home",
        navSiteHint: "The main page of OzdenUI Game",
        navStart: "The start of the handbook",
        navGithub: "GitHub",

        // SIDEBAR GROUPS
        groups: {
            start: "Start here",
            basics: "The basics",
            play: "During play",
            yours: "Your game",
            more: "Further",
        },

        // ARTICLE
        onThisPage: "On this page",
        previous: "Previous",
        next: "Next",
        loading: "Loading the handbook…",
        loadError: "The handbook could not be loaded.",
        fileProtocol: "The chapters are read with fetch, which does not work when the page is opened as a file (file://). Open this folder with a web server, for example VS Code Live Server.",
        retry: "Try again",
        chapterMissing: "This chapter is not here yet: it is being written. The other chapters are in the menu.",

        // CODE BLOCKS
        terminal: "terminal", // the name of a block of commands (or of a block with no language)
        copy: "Copy",
        copied: "The code is copied.",
        copyFailed: "The code could not be copied.",

        // FOOTER
        footerText: "OzdenUI Game is open source (Apache 2.0). This page is made with basic.js and reads the handbook from its Markdown files; the same files are in the handbook folder of the package.",
    },

    tr: {
        htmlLang: "tr",
        siteTitle: "OzdenUI Game El Kitabı",
        pageTitle: "OzdenUI Game – El Kitabı",
        pageDescription: "OzdenUI Game'i adım adım öğren: ilk katman, ekranlar, ayarlar, HUD, konuşma kutusu, her girdi, görünüş, motorlar ve kendi ekranın. JavaScript ile web oyunu yapanlar için on kısa bölüm.",
        languageButton: "EN",
        languageHint: "English",

        // HEADER
        searchPlaceholder: "El kitabında ara",
        searchShort: "Ara",
        searchHint: "Aramak için / tuşuna bas",
        searchEmpty: "\"{query}\" için bir sonuç yok",
        searchKeys: "↑ ↓ ile gez · Enter ile aç · Esc ile kapat",
        searchResults: "Arama sonuçları",
        closeSearch: "Aramayı kapat",
        menu: "Menü",
        navSite: "Ana sayfa",
        navSiteHint: "OzdenUI Game'in ana sayfası",
        navStart: "El kitabının başı",
        navGithub: "GitHub",

        // SIDEBAR GROUPS
        groups: {
            start: "Buradan başla",
            basics: "Temeller",
            play: "Oyun sırasında",
            yours: "Senin oyunun",
            more: "İleri",
        },

        // ARTICLE
        onThisPage: "Bu sayfada",
        previous: "Önceki",
        next: "Sonraki",
        loading: "El kitabı yükleniyor…",
        loadError: "El kitabı yüklenemedi.",
        fileProtocol: "Bölümler fetch ile okunur; sayfa dosya olarak (file://) açılınca bu çalışmaz. Bu klasörü bir web sunucusuyla aç, örneğin VS Code Live Server.",
        retry: "Tekrar dene",
        chapterMissing: "Bu bölüm henüz burada değil: yazılıyor. Diğer bölümler menüde.",

        // CODE BLOCKS
        terminal: "terminal",
        copy: "Kopyala",
        copied: "Kod kopyalandı.",
        copyFailed: "Kod kopyalanamadı.",

        // FOOTER
        footerText: "OzdenUI Game açık kaynaktır (Apache 2.0). Bu sayfa basic.js ile yapıldı ve el kitabını Markdown dosyalarından okur; aynı dosyalar paketin handbook klasöründe.",
    },

};
