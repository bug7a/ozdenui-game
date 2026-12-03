/* Bismillah */

/*

OzdenUI Game Handbook Website - Theme - v26.11

- The colors, the sizes, the icons and the small pieces of the handbook page.
- The dark look of the main page of the site (js/theme.js one folder up): its grounds, its lines and its accent, the
  yellow of the focus ring of a gamepad (#F1C74A). Every color of the page is a token here; the other files only
  name them.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const SITE = {

    // *** COLORS:
    INK: "#FFFFFF",                             // headings, bold words
    BG: "#0B101A",                              // the page (the text)
    SIDEBAR: "#070B14",                         // the chapter list: the darkest ground of the main page
    HEADER: "rgba(15, 16, 18, 0.92)",           // the bar: the bar of the main page
    CARD: "#121A29",                            // the previous / next cards
    LINE: "rgba(255, 255, 255, 0.09)",
    LINE_STRONG: "rgba(255, 255, 255, 0.18)",
    TEXT: "rgba(232, 238, 245, 0.88)",
    TEXT_SOFT: "rgba(232, 238, 245, 0.64)",
    TEXT_FAINT: "rgba(232, 238, 245, 0.42)",
    ACCENT: "#F1C74A",                          // links, the chosen chapter: the focus ring of a gamepad
    ACCENT_SOFT: "rgba(241, 199, 74, 0.14)",    // the ground of the chosen chapter, of a link with code
    LINK_LINE: "rgba(241, 199, 74, 0.45)",
    HOVER: "rgba(255, 255, 255, 0.05)",         // a row or a button under the mouse
    BACKDROP: "rgba(0, 0, 0, 0.55)",            // behind the open drawer
    DRAWER_SHADOW: "8px 0px 30px rgba(0, 0, 0, 0.5)",
    CARD_SHADOW: "0px 8px 24px rgba(0, 0, 0, 0.35)",
    SEARCH_BG: "rgba(255, 255, 255, 0.04)",
    SEARCH_FOCUS_SHADOW: "0px 0px 0px 3px rgba(241, 199, 74, 0.16)",
    VERSION_BG: "rgba(255, 255, 255, 0.07)",
    FOCUS_RING: "#F1C74A",                      // the keyboard focus (setFocusRing)
    FLASH: "rgba(241, 199, 74, 0.2)",           // a heading that a link brought into view
    SELECTION: "rgba(241, 199, 74, 0.35)",
    NOTE_BG: "rgba(241, 199, 74, 0.06)",        // > a note
    QUOTE_TEXT: "rgba(232, 238, 245, 0.8)",
    INLINE_CODE_BG: "rgba(255, 255, 255, 0.08)",
    INLINE_CODE_TEXT: "#EEF1F6",
    TABLE_HEAD_BG: "rgba(255, 255, 255, 0.04)",
    SCROLL_BAR: "#8A8A86",
    SCROLL_BAR_HOVER: "#BFBFBD",

    // The code blocks: the code panels of the main page
    CODE_BG: "#15171C",
    CODE_BAR: "#1C1F26",
    CODE_TEXT: "#D6DAE0",
    CODE_SOFT: "rgba(255, 255, 255, 0.5)",
    CODE_HOVER: "rgba(255, 255, 255, 0.08)",
    CODE_BUTTON_LINE: "rgba(255, 255, 255, 0.14)",
    WINDOW_DOTS: ["#FF5F57", "#FEBC2E", "#28C840"],

    BOLD: "opensans-bold",
    MONO: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",

    // *** STATE: (js/site.js fills it)
    L: null,    // the sizes (metrics)
    T: null,    // the texts of the language
    lang: "en",

};

// *** METRICS:
SITE.createMetrics = function () {

    const w = page.width;
    const drawer = (w < CONFIG.drawerBreakpoint) ? 1 : 0;
    const toc = (w >= CONFIG.tocBreakpoint) ? 1 : 0;
    const mobile = (w < CONFIG.phoneBreakpoint) ? 1 : 0;

    const contentWidth = drawer ? w : w - CONFIG.sidebarWidth;
    const pad = mobile ? 18 : 40;
    const tocSpace = toc ? CONFIG.tocWidth + 48 : 0;
    const article = Math.max(260, Math.min(CONFIG.articleMaxWidth, contentWidth - (pad * 2) - tocSpace));

    return {
        w: w,
        h: page.height,
        mobile: mobile,
        drawer: drawer,
        toc: toc,
        pad: pad,
        contentWidth: contentWidth,
        article: article,

        h1: mobile ? 30 : 38,
        h2: mobile ? 22 : 25,
        h3: mobile ? 17 : 19,
        body: mobile ? 15 : 16,
        small: 13,
    };

};

// *** ICONS: (inline SVG: no picture files)
SITE.ICON_PATHS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
};

SITE.svg = function (name, color = "currentColor", size = 18, strokeWidth = 2) {
    const paths = SITE.ICON_PATHS[name].replace(/currentColor/g, color);
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="' + color
        + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" stroke-linejoin="round" style="display:block">' + paths + '</svg>';
};

// LABEL: An icon
SITE.icon = function (name, color, size = 18, strokeWidth = 2) {

    const icon = Label({ text: SITE.svg(name, color, size, strokeWidth), width: size, height: size });
    icon.shrink = 0;

    return icon;

};

// *** TEXT PIECES:

// LABEL: One line, as wide as its text
SITE.label = function (text, params = {}) {

    mergeIntoIfMissing(params, {
        fontSize: 15,
        textColor: SITE.TEXT,
        bold: 0,
    });

    const label = Label({ text: text, width: "auto", fontSize: params.fontSize, textColor: params.textColor, bold: params.bold });
    label.css = { whiteSpace: "nowrap" };

    return label;

};

// *** BUTTONS:

SITE.BUTTON_COLORS = {
    ghost: { base: "transparent", hover: SITE.HOVER, text: SITE.INK, border: SITE.LINE_STRONG },
    plain: { base: "transparent", hover: SITE.HOVER, text: SITE.TEXT, border: "" },
    code: { base: "transparent", hover: SITE.CODE_HOVER, text: SITE.CODE_TEXT, border: SITE.CODE_BUTTON_LINE },
};

// GROUP: A button with an icon and / or a text. kind: "ghost" (with a line), "plain" (no ground), "code" (on a code block)
// NOTE: a group and not a Button: a Button can not hold the icon (only a Box holds other objects).
SITE.button = function (params = {}) {

    mergeIntoIfMissing(params, {
        text: "",
        icon: "",
        kind: "ghost",
        height: 36,
        fontSize: 13,
        hint: "",
        onClick: function (self) { },
    });

    const colors = SITE.BUTTON_COLORS[params.kind];

    const btn = HGroup({
        width: "auto",
        height: params.height,
        align: "center center",
        gap: 7,
        padding: [params.text ? 12 : 0, 0],
        color: colors.base,
        round: 8,
    });
    btn.shrink = 0;
    if (!params.text) btn.width = params.height;
    if (colors.border) {
        btn.border = 1;
        btn.borderColor = colors.border;
    }

        if (params.icon) btn.lblIcon = SITE.icon(params.icon, colors.text, 16);

        if (params.text) {
            btn.lblText = Label({ text: params.text, fontSize: params.fontSize, textColor: colors.text, bold: 1 });
            btn.lblText.css = { whiteSpace: "nowrap" };
        }

    endGroup();

    btn.cursor = "pointer";
    btn.role = "button";
    btn.tabIndex = 0;
    btn.setFocusRing(SITE.FOCUS_RING);
    if (params.hint) {
        btn.elem.title = params.hint;
        btn.aria = { label: params.hint };
    }

    btn.setMotion("background-color 0.15s, transform 0.12s");
    btn.on("mouseenter", function () { btn.color = colors.hover; });
    btn.on("mouseleave", function () {
        btn.color = colors.base;
        btn.css = { transform: "scale(1)" };
    });
    btn.on("mousedown", function () { btn.css = { transform: "scale(0.96)" }; });
    btn.on("mouseup", function () { btn.css = { transform: "scale(1)" }; });
    btn.on("click", function () { params.onClick(btn); });
    SITE.onEnterKey(btn, function () { params.onClick(btn); }, 1);

    return btn;

};

// Enter (and Space for a button) does what a click does: the keyboard reaches what the mouse reaches.
SITE.onEnterKey = function (obj, action, withSpace = 0) {

    obj.on("keydown", function (self, event) {
        const isPress = (event.key == "Enter") || (withSpace && event.key == " ");
        if (!isPress) return;
        event.preventDefault();
        action();
    });

};

// *** SMALL PIECES:

// BOX: A flexible space (it takes the room left in its group)
SITE.spacer = function () {

    const spacer = Box(0, 0, 1, 1, { color: "transparent" });
    spacer.css = { flex: "1 1 0px", minWidth: "0px" };

    return spacer;

};

// The scroll bar of a box (silently nothing when scroll-bar.js is not loaded)
SITE.addScrollBar = function (scrollableBox) {

    if (typeof ScrollBar !== "function") return null;

    return ScrollBar({
        scrollableBox: scrollableBox,
        bar_color: SITE.SCROLL_BAR,
        bar_mouseOverColor: SITE.SCROLL_BAR_HOVER,
    });

};

// *** DOCUMENT CSS:
// WHY: the inline HTML of the Markdown (<code>, <a>, <ul>, <table>) is inside a Label; the look of these tags can not be
//      given with the props of an object. A small style sheet, only inside .hb-text.
SITE.injectCss = function () {

    if (document.getElementById("hb-site-css")) return;

    const css = ""
        + ".hb-text strong, .hb-text b { font-family: opensans-bold; font-weight: normal; color: " + SITE.INK + "; }"
        + ".hb-text em { font-style: italic; }"
        + ".hb-text code { font-family: " + SITE.MONO + "; font-size: 0.86em; background: " + SITE.INLINE_CODE_BG + ";"
        + "  border-radius: 5px; padding: 1px 5px; color: " + SITE.INLINE_CODE_TEXT + "; white-space: break-spaces; }"
        + ".hb-text a { color: " + SITE.ACCENT + "; text-decoration: none; border-bottom: 1px solid " + SITE.LINK_LINE + "; }"
        + ".hb-text a:hover { border-bottom-color: " + SITE.ACCENT + "; }"
        + ".hb-text a:focus-visible { outline: 2px solid " + SITE.FOCUS_RING + "; outline-offset: 2px; border-radius: 3px; }"
        + ".hb-text a code { color: inherit; background: " + SITE.ACCENT_SOFT + "; }"
        + ".hb-text ul, .hb-text ol { margin: 0px; padding-left: 24px; }"
        + ".hb-text li { margin: 6px 0px; padding-left: 2px; }"
        + ".hb-text li::marker { color: " + SITE.TEXT_FAINT + "; }"
        // WHY display: block: a table of code wider than a phone scrolls sideways; as a table it left the article
        + ".hb-text table { border-collapse: collapse; width: 100%; font-size: 0.94em; display: block; overflow-x: auto; max-width: 100%; }"
        + ".hb-text th, .hb-text td { border: 1px solid " + SITE.LINE + "; padding: 8px 10px; text-align: left; vertical-align: top; }"
        + ".hb-text th { background: " + SITE.TABLE_HEAD_BG + "; color: " + SITE.INK + "; font-family: opensans-bold; font-weight: normal; }"
        + ".hb-heading code { font-size: 0.82em; }"
        + ".hb-flash { animation: hbFlash 1.4s ease-out; }"
        + "@keyframes hbFlash { 0% { background: " + SITE.FLASH + "; } 100% { background: transparent; } }"
        + ".hb-search::placeholder { color: " + SITE.TEXT_FAINT + "; opacity: 1; }"
        + "::selection { background: " + SITE.SELECTION + "; }";

    const style = document.createElement("style");
    style.id = "hb-site-css";
    style.textContent = css;
    document.head.appendChild(style);

};
