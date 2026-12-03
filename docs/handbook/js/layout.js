/* Bismillah */

/*

OzdenUI Game Handbook Website - Layout - v26.11

- The frame of the page: the bar (the logo of OzdenUI GAME, the search, the main page, the
  language), the chapter list on the left and the content box that scrolls.
- Under CONFIG.drawerBreakpoint the chapter list is a drawer opened with the menu button.
- The search: comp/search-results.js, under the box in the bar. "/" or Ctrl (Cmd) + K goes to it. On a phone the bar
  has a search button: the box opens over the bar and an empty one closes when it loses the focus.
- The chapter list is made at once from js/config.js: it is there while the chapters are read.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Layout = {

    header: null,
    headerRow: null,
    sidebar: null,          // the outer box (it moves: the drawer)
    sidebarScroll: null,    // the box inside it that scrolls
    backdrop: null,
    navItems: {},           // { chapterId: group }
    activeId: "",
    isDrawerOpen: 0,
    isSearchOpen: 0,        // a phone: the search box over the bar

    searchBox: null,
    inpSearch: null,
    results: null,
    searchCloseTimer: null,

};

// The layers of the frame (z-index): the drawer over its shade, the bar over all
Layout.Z_INDEX = {
    backdrop: 15,
    sidebar: 20,
    header: 30,
};

Layout.LOGO_RATIO = 382 / 131; // the logo of OzdenUI GAME
Layout.SEARCH_WIDTH = 300;
Layout.RESULTS_WIDTH = 480;

// *** BUILD:
Layout.build = function () {

    // BOX: The content (it scrolls). Made first: the drawer and the bar are over it.
    DocView.box = startBox(0, 0, 100, 100, { color: SITE.BG, scrollY: 1 });
    endBox();
    DocView.box.on("scroll", DocView.onScroll);
    SITE.addScrollBar(DocView.box);

    // BOX: The shade behind the open drawer
    Layout.backdrop = Box(0, 0, "100%", "100%", { color: SITE.BACKDROP, visible: 0, zIndex: Layout.Z_INDEX.backdrop });
    Layout.backdrop.on("click", Layout.closeDrawer);

    Layout.createSidebar();
    Layout.createHeader();

    page.on("keydown", Layout.onKeyDown);

    Layout.relayout();

};

// *** HEADER:
Layout.createHeader = function () {

    const T = SITE.T;

    Layout.header = startBox(0, 0, "100%", CONFIG.headerHeight, { color: SITE.HEADER, zIndex: Layout.Z_INDEX.header });
    Layout.header.css = { borderBottom: "1px solid " + SITE.LINE, backdropFilter: "blur(8px)" };
    Layout.header.clipContent = 0;

        Layout.headerRow = HGroup({ width: "100%", height: "100%", align: "left center", gap: 10, padding: [20, 0] });
        Layout.headerRow.clipContent = 0;

            // The menu (the drawer)
            Layout.btnMenu = SITE.button({ icon: "menu", kind: "plain", height: 38, hint: T.menu, onClick: Layout.toggleDrawer });

            Layout.brand = Layout.createBrand();

            Layout.headerSpacer = SITE.spacer();

            Layout.createSearch();

            // A phone: the search box opens over the bar
            Layout.btnSearch = SITE.button({ icon: "search", kind: "plain", height: 38, hint: T.searchPlaceholder, onClick: Layout.openSearch });

            // The main page of the site (the same tab: it is this site)
            Layout.btnSite = SITE.button({ text: T.navSite, icon: "home", kind: "plain", hint: T.navSiteHint, onClick: SiteApp.openSite });

            // WHY hidden without an address: CONFIG.githubURL "" hides it (the repository is not opened yet)
            Layout.btnGithub = SITE.button({
                icon: "github",
                kind: "plain",
                hint: T.navGithub,
                onClick: function () { window.open(CONFIG.githubURL, "_blank", "noopener"); },
            });

            Layout.btnLanguage = SITE.button({
                text: T.languageButton,
                kind: "ghost",
                height: 34,
                fontSize: 12,
                hint: T.languageHint,
                onClick: SiteApp.toggleLanguage,
            });

        endGroup();

    endBox();

};

// GROUP: The logo of OzdenUI GAME and the version (the brand of the bar of the main page).
// A click opens the start of the handbook.
Layout.createBrand = function () {

    const brand = HGroup({ width: "auto", height: "auto", align: "left center", gap: 10 });
    brand.shrink = 0;
    brand.cursor = "pointer";
    brand.role = "link";
    brand.tabIndex = 0;
    brand.aria = { label: SITE.T.navStart };
    brand.setFocusRing(SITE.FOCUS_RING);

        // ICON: The logo of OzdenUI GAME (382 x 131; the drawing is taller than the words), its version for a dark ground
        Layout.imgLogo = Icon({ width: 140, height: 48, color: "transparent", alt: CONFIG.brandName });
        Layout.imgLogo.load(CONFIG.logoFile);
        Layout.imgLogo.shrink = 0;

        // LABEL: The version of the package
        Layout.lblVersion = Label({ text: "v" + CONFIG.version, fontSize: 11, textColor: SITE.TEXT_SOFT, color: SITE.VERSION_BG, round: 100, fontFamily: SITE.MONO });
        Layout.lblVersion.css = { padding: "3px 8px", whiteSpace: "nowrap" };

    endGroup();

    const openStart = function () { SiteApp.openChapter(SiteApp.chapters[0].id); };
    brand.on("click", openStart);
    SITE.onEnterKey(brand, openStart);

    return brand;

};

// GROUP: The search box + SearchResults
Layout.createSearch = function () {

    const T = SITE.T;

    Layout.searchBox = HGroup({
        width: Layout.SEARCH_WIDTH,
        height: 38,
        align: "left center",
        gap: 8,
        padding: [12, 0],
        color: SITE.SEARCH_BG,
        round: 10,
        border: 1,
        borderColor: SITE.LINE_STRONG,
    });
    Layout.searchBox.css = { minWidth: "0px" };
    Layout.searchBox.setMotion("border-color 0.15s, box-shadow 0.15s");

        SITE.icon("search", SITE.TEXT_FAINT, 16);

        // INPUT: The text to find
        Layout.inpSearch = Input({
            width: 100,
            height: 34,
            color: "transparent",
            border: 0,
            round: 0,
            fontSize: 14,
            textColor: SITE.TEXT,
            placeholder: T.searchPlaceholder,
        });
        Layout.inpSearch.aria = { label: T.searchPlaceholder };
        Layout.inpSearch.css = { flex: "1 1 0px", minWidth: "0px" };
        Layout.prepareSearchInput(Layout.inpSearch.inputElement);

        // LABEL: The "/" key
        Layout.lblSlash = Label({ text: "/", width: 20, height: 20, fontSize: 11, textColor: SITE.TEXT_FAINT, round: 5, border: 1, borderColor: SITE.LINE_STRONG, fontFamily: SITE.MONO });
        Layout.lblSlash.css = { display: "flex", alignItems: "center", justifyContent: "center" };
        Layout.lblSlash.shrink = 0;

        // A phone: closes the search over the bar
        Layout.btnCloseSearch = SITE.button({ icon: "close", kind: "plain", height: 30, hint: T.closeSearch, onClick: Layout.closeSearch });

    endGroup();

    Layout.createResults();

    Layout.inpSearch.on("input", Layout.showResults);
    Layout.inpSearch.on("focus", Layout.onSearchFocus);
    Layout.inpSearch.on("blur", Layout.onSearchBlur);

};

// The <input> of the search: no look of basic.css, no help of the browser.
Layout.prepareSearchInput = function (input) {

    // WHY: basic.css gives an input a picture as its ground and an inner space; the box around it has the frame.
    input.style.backgroundImage = "none";
    input.style.backgroundColor = "transparent";
    input.style.border = "0px";
    input.style.padding = "0px 2px";
    input.style.outline = "none";
    input.classList.add("hb-search"); // the color of the placeholder (SITE.injectCss)
    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");
    input.title = SITE.T.searchHint;

};

// SEARCH RESULTS: the list that opens under the box
Layout.createResults = function () {

    const T = SITE.T;

    Layout.results = SearchResults({
        anchor: Layout.searchBox,
        anchorAlign: "left",
        maxWidth: Layout.RESULTS_WIDTH,
        emptyText: T.searchEmpty,
        hintText: T.searchKeys,
        ariaLabel: T.searchResults,
        styleName: "dark",
        style: {
            box: { color: SITE.CARD, borderColor: SITE.LINE_STRONG },
            item: { activeColor: SITE.ACCENT_SOFT },
        },
        onSelect: function (self, item) {
            Layout.inpSearch.blur();
            Layout.closeDrawer();
            Layout.closeSearch();
            location.hash = item.hash;
        },
    });
    Layout.results.attachTo(Layout.inpSearch.inputElement);

};

Layout.showResults = function () {
    const query = Layout.inpSearch.value;
    Layout.results.setItems(SiteSearch.find(query), query);
};

Layout.onSearchFocus = function () {
    Layout.searchBox.borderColor = SITE.ACCENT;
    Layout.searchBox.boxShadow = SITE.SEARCH_FOCUS_SHADOW;
    Layout.lblSlash.visible = 0;
};

Layout.onSearchBlur = function () {

    Layout.searchBox.borderColor = SITE.LINE_STRONG;
    Layout.searchBox.boxShadow = "none";
    Layout.lblSlash.visible = SITE.L.mobile ? 0 : 1;

    // WHY a delay: a click that took the focus (the close button, a result) does its own work first.
    Layout.searchCloseTimer = waitAndRun(Layout.searchCloseTimer, function () {
        if (!Layout.inpSearch.value) Layout.closeSearch();
    }, CONFIG.searchCloseDelay);

};

// A phone: the search box over the bar
Layout.openSearch = function () {

    Layout.isSearchOpen = 1;
    Layout.relayout();
    Layout.inpSearch.focus();

};

Layout.closeSearch = function () {

    if (!Layout.isSearchOpen) return;
    Layout.isSearchOpen = 0;
    Layout.relayout();

};

// "/" and Ctrl (Cmd) + K
Layout.focusSearch = function () {

    if (SITE.L.mobile) Layout.openSearch();
    Layout.inpSearch.focus();
    Layout.inpSearch.select();

};

// *** SIDEBAR:
Layout.createSidebar = function () {

    const T = SITE.T;
    const top = CONFIG.headerHeight;

    // BOX: The outer box (the drawer moves it; its ScrollBar is inside it)
    Layout.sidebar = startBox(0, top, CONFIG.sidebarWidth, "calc(100% - " + top + "px)", { color: SITE.SIDEBAR, zIndex: Layout.Z_INDEX.sidebar });
    Layout.sidebar.css = { borderRight: "1px solid " + SITE.LINE };
    Layout.sidebar.setMotion("left 0.25s, box-shadow 0.25s");

        // BOX: The list that scrolls
        Layout.sidebarScroll = startBox(0, 0, "100%", "100%", { color: "transparent", scrollY: 1 });

            const list = VGroup({ width: "100%", height: "auto", align: "left top", gap: 2, padding: [14, 16] });
            list.role = "navigation";

                let lastGroup = "";

                SiteApp.chapters.forEach(function (chapter) {

                    if (chapter.group !== lastGroup) {
                        lastGroup = chapter.group;
                        Layout.createGroupTitle(T.groups[chapter.group]);
                    }

                    Layout.createNavItem(chapter);

                });

                // The main page of the site, at the end of the list (the bar shows it only on a wide screen)
                Layout.createSidebarLink(CONFIG.brandName, SiteApp.openSite);

            endGroup();

        endBox();

        SITE.addScrollBar(Layout.sidebarScroll);

    endBox();

};

// LABEL: The title of a group of chapters
Layout.createGroupTitle = function (text) {

    const label = Label({ text: text, fontSize: 11, textColor: SITE.TEXT_FAINT, bold: 1 });
    label.css = { letterSpacing: "1.2px", textTransform: "uppercase", padding: "16px 12px 6px 12px" };

    return label;

};

// GROUP: A chapter in the menu
Layout.createNavItem = function (chapter) {

    const item = HGroup({ width: "100%", height: "auto", align: "left center", gap: 8, padding: [12, 7], round: 8, color: "transparent" });
    item.cursor = "pointer";
    item.role = "link";
    item.tabIndex = 0;
    item.setFocusRing(SITE.FOCUS_RING);
    item.setMotion("background-color 0.12s");

        item.lblTitle = Label({ text: "", width: "100%", fontSize: 14, textColor: SITE.TEXT, lineHeight: "1.4" });
        item.lblTitle.plainText = chapter.shortTitle;

    endGroup();

    const open = function () {
        Layout.closeDrawer();
        SiteApp.openChapter(chapter.id);
    };

    item.on("mouseenter", function () {
        if (Layout.activeId !== chapter.id) item.color = SITE.HOVER;
    });
    item.on("mouseleave", function () {
        if (Layout.activeId !== chapter.id) item.color = "transparent";
    });
    item.on("click", open);
    SITE.onEnterKey(item, open);

    Layout.navItems[chapter.id] = item;

    return item;

};

// GROUP: A link at the end of the menu (the main page of the site)
Layout.createSidebarLink = function (text, onClick) {

    const item = HGroup({ width: "100%", height: "auto", align: "left center", gap: 8, padding: [12, 7], round: 8, color: "transparent" });
    item.css = { marginTop: "18px" };
    item.cursor = "pointer";
    item.role = "link";
    item.tabIndex = 0;
    item.setFocusRing(SITE.FOCUS_RING);
    item.setMotion("background-color 0.12s");

        SITE.icon("left", SITE.TEXT_FAINT, 14);
        const label = Label({ text: "", fontSize: 13, textColor: SITE.TEXT_SOFT });
        label.plainText = text;

    endGroup();

    item.on("mouseenter", function () { item.color = SITE.HOVER; });
    item.on("mouseleave", function () { item.color = "transparent"; });
    item.on("click", onClick);
    SITE.onEnterKey(item, onClick);

    return item;

};

Layout.setActive = function (chapterId) {

    Layout.activeId = chapterId;

    for (let id in Layout.navItems) {
        const item = Layout.navItems[id];
        const isActive = (id === chapterId);
        item.color = isActive ? SITE.ACCENT_SOFT : "transparent";
        item.lblTitle.textColor = isActive ? SITE.ACCENT : SITE.TEXT;
        item.lblTitle.bold = isActive ? 1 : 0;
        item.aria = { current: isActive ? "page" : null };
    }

    // The chosen row is in view.
    const active = Layout.navItems[chapterId];
    if (active) active.elem.scrollIntoView({ block: "nearest" });

};

// *** DRAWER:

Layout.toggleDrawer = function () {
    if (Layout.isDrawerOpen) Layout.closeDrawer();
    else Layout.openDrawer();
};

Layout.openDrawer = function () {
    if (!SITE.L.drawer) return;
    Layout.isDrawerOpen = 1;
    Layout.relayout();
};

Layout.closeDrawer = function () {
    if (!Layout.isDrawerOpen) return;
    Layout.isDrawerOpen = 0;
    Layout.relayout();
};

// *** KEYBOARD:
Layout.onKeyDown = function (self, event) {

    const target = event.target;
    const isTyping = target && (target.tagName == "INPUT" || target.tagName == "TEXTAREA" || target.isContentEditable);
    const isSearchKey = (event.key == "/" && !isTyping) || (event.key.toLowerCase() == "k" && (event.ctrlKey || event.metaKey));

    if (isSearchKey) {
        event.preventDefault();
        Layout.focusSearch();
        return;
    }

    if (event.key != "Escape") return;
    if (Layout.isDrawerOpen) Layout.closeDrawer();
    if (Layout.isSearchOpen && !Layout.inpSearch.value) Layout.closeSearch();

};

// *** LAYOUT:
Layout.relayout = function () {

    const L = SITE.L;
    const top = CONFIG.headerHeight;
    const contentLeft = L.drawer ? 0 : CONFIG.sidebarWidth;

    if (!L.drawer) Layout.isDrawerOpen = 0;
    if (!L.mobile) Layout.isSearchOpen = 0;

    // The content
    DocView.box.left = contentLeft;
    DocView.box.top = top;
    DocView.box.width = "calc(100% - " + contentLeft + "px)";
    DocView.box.height = "calc(100% - " + top + "px)";

    // The chapter list
    const isDrawerShown = (L.drawer && Layout.isDrawerOpen) ? 1 : 0;
    Layout.sidebar.left = (!L.drawer || Layout.isDrawerOpen) ? 0 : -(CONFIG.sidebarWidth + 10);
    Layout.sidebar.boxShadow = isDrawerShown ? SITE.DRAWER_SHADOW : "none";
    Layout.backdrop.top = top;
    Layout.backdrop.height = "calc(100% - " + top + "px)";
    Layout.backdrop.visible = isDrawerShown;

    Layout.relayoutHeader();

    if (Layout.results) {
        Layout.results.setMatchAnchorWidth(L.mobile ? 1 : 0);
        Layout.results.refresh();
    }

};

// The bar: a phone with its search open shows only the search box.
Layout.relayoutHeader = function () {

    const L = SITE.L;
    const isPhoneSearch = (L.mobile && Layout.isSearchOpen) ? 1 : 0;
    const isBarShown = isPhoneSearch ? 0 : 1;
    const logoHeight = L.mobile ? 38 : 48;

    Layout.headerRow.padding = [L.mobile ? 10 : 20, 0];
    Layout.headerRow.gap = L.mobile ? 6 : 10;

    Layout.btnMenu.visible = (L.drawer && isBarShown) ? 1 : 0;
    Layout.brand.visible = isBarShown;
    Layout.imgLogo.height = logoHeight;
    Layout.imgLogo.width = Math.round(logoHeight * Layout.LOGO_RATIO);
    Layout.lblVersion.visible = (L.w >= CONFIG.versionBreakpoint) ? 1 : 0;
    Layout.headerSpacer.visible = isBarShown;

    Layout.searchBox.visible = (!L.mobile || isPhoneSearch) ? 1 : 0;
    Layout.searchBox.width = isPhoneSearch ? "auto" : Layout.SEARCH_WIDTH;
    Layout.searchBox.css = { flex: isPhoneSearch ? "1 1 auto" : "0 1 " + Layout.SEARCH_WIDTH + "px" };
    Layout.lblSlash.visible = L.mobile ? 0 : 1;
    Layout.btnCloseSearch.visible = isPhoneSearch;

    Layout.btnSearch.visible = (L.mobile && isBarShown) ? 1 : 0;
    Layout.btnSite.visible = (L.w >= CONFIG.siteButtonBreakpoint) ? 1 : 0;
    Layout.btnGithub.visible = (!L.mobile && CONFIG.githubURL) ? 1 : 0;
    Layout.btnLanguage.visible = isBarShown;

};
