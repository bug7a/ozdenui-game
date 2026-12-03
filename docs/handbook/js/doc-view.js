/* Bismillah */

/*

OzdenUI Game Handbook Website - Document View - v26.11

- Draws the chosen chapter: the Markdown blocks become basic.js objects (a heading, a paragraph, a list, a note, a
  table, a code block: js/code-block.js).
- On the right the "On this page" list (on a wide screen), at the end the previous / next chapter.
- Before the chapters are read it shows a short message (loading, or an error with a button).

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const DocView = {

    box: null,          // the content box that scrolls (js/layout.js makes it)
    flow: null,         // the content of the chapter (made again for each chapter)
    article: null,
    toc: null,
    chapter: null,
    layoutKey: "",
    headings: [],       // { id, level, label }
    tocItems: [],       // { id, label }
    activeTocId: "",
    scrollTimer: null,

};

DocView.TOC_TOP = 24; // px: where the sticky "On this page" list stays
DocView.TOC_ACTIVE_LINE = 110; // px: a heading over this line of the box is the one being read
DocView.SECTION_MARGIN = 20; // px over a heading that a link brought into view
DocView.MESSAGE_WIDTH = 520;

// *** RENDER:

DocView.render = function (chapter) {

    const L = SITE.L;

    DocView.clear();
    DocView.chapter = chapter;
    DocView.layoutKey = DocView.currentLayoutKey();

    createIn(DocView.box, function () {

        // GROUP: The flow of the page
        DocView.flow = VGroup({ width: "100%", height: "auto", align: "center top", gap: 0, padding: [L.pad, L.mobile ? 24 : 44] });
        DocView.flow.clipContent = 0; // WHY: the "On this page" list is sticky; the boxes over it must not cut it.

            // GROUP: The text + "On this page"
            const row = HGroup({ width: "auto", height: "auto", align: "left top", gap: 48 });
            row.clipContent = 0;

                // GROUP: The text
                DocView.article = VGroup({ width: L.article, height: "auto", align: "left top", gap: 18 });
                DocView.article.clipContent = 0;

                    DocView.createEyebrow(chapter);
                    DocView.renderBlocks(chapter.doc.blocks);
                    DocView.createPager(chapter);
                    DocView.createFooter();

                endGroup();

                if (L.toc) DocView.createToc();

            endGroup();

        endGroup();

    });

    DocView.box.elem.scrollTop = 0;
    DocView.updateActiveToc();

};

DocView.clear = function () {

    if (DocView.flow) {
        DocView.flow.remove();
        DocView.flow = null;
    }

    DocView.headings = [];
    DocView.tocItems = [];
    DocView.toc = null;
    DocView.activeTocId = "";

};

DocView.currentLayoutKey = function () {
    const L = SITE.L;
    return [L.article, L.toc, L.mobile, L.pad].join(",");
};

// LABEL: The group of the chapter, over its title
DocView.createEyebrow = function (chapter) {

    const label = Label({ text: SITE.T.groups[chapter.group], fontSize: 11, textColor: SITE.ACCENT, bold: 1 });
    label.css = { letterSpacing: "1.3px", textTransform: "uppercase", marginBottom: "-8px" };

    return label;

};

DocView.renderBlocks = function (blocks, inQuote = 0) {

    blocks.forEach(function (block) {
        DocView.renderBlock(block, inQuote);
    });

};

DocView.renderBlock = function (block, inQuote) {

    switch (block.type) {

        case "heading":
            DocView.createHeading(block);
            break;

        case "p":
        case "list":
        case "table":
            DocView.createText(block.html, inQuote);
            break;

        case "quote":
            DocView.createQuote(block);
            break;

        case "hr":
            DocView.createLine();
            break;

        case "code":
            CodeBlock.create(block);
            break;

    }

};

// LABEL: A heading
DocView.createHeading = function (block) {

    const L = SITE.L;
    const sizes = { 1: L.h1, 2: L.h2, 3: L.h3 };

    const label = Label({
        text: block.html,
        width: "100%",
        fontSize: sizes[block.level] || L.body + 1,
        textColor: SITE.INK,
        bold: 1,
        lineHeight: (block.level == 1) ? "1.15" : "1.3",
        selectable: 1,
    });
    label.elem.classList.add("hb-text", "hb-heading");
    label.elem.id = "hb-" + block.id;
    label.css = {
        overflow: "visible", // WHY: the letters of a large text (Ö, Ş, ğ, g) go out of the line box; basic.css cuts a label.
        letterSpacing: (block.level == 1) ? "-0.6px" : "-0.2px",
        borderRadius: "6px",
    };
    if (block.level == 2) label.css = { marginTop: "10px" };

    // SEO: a Label is a <div>; the role makes it a heading for search engines and screen readers.
    label.role = "heading";
    label.aria = { level: block.level };

    DocView.headings.push({ id: block.id, level: block.level, label: label });

    return label;

};

// LABEL: A paragraph, a list or a table (inline HTML)
DocView.createText = function (html, inQuote = 0) {

    const label = Label({
        text: html,
        width: "100%",
        fontSize: SITE.L.body,
        textColor: inQuote ? SITE.QUOTE_TEXT : SITE.TEXT,
        lineHeight: "1.75",
        selectable: 1,
    });
    label.elem.classList.add("hb-text");

    return label;

};

// GROUP: > A note
DocView.createQuote = function (block) {

    const group = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, padding: [20, 14], color: SITE.NOTE_BG, round: 10 });
    group.css = { borderLeft: "3px solid " + SITE.ACCENT };
    group.shrink = 0;

        DocView.renderBlocks(block.blocks, 1);

    endGroup();

    return group;

};

// BOX: ---
DocView.createLine = function () {

    const margin = SITE.L.mobile ? 8 : 14;
    const line = Box(0, 0, "100%", 1, { color: SITE.LINE });
    line.shrink = 0;
    line.css = { margin: margin + "px 0px" };

    return line;

};

// LABEL: The end of the page
DocView.createFooter = function () {

    const label = Label({ text: SITE.T.footerText, width: "100%", fontSize: 12, textColor: SITE.TEXT_FAINT, lineHeight: "1.6" });
    label.css = { marginTop: "8px" };

    return label;

};

// *** PAGER: (the previous / next chapter)
DocView.createPager = function (chapter) {

    const index = SiteApp.chapters.indexOf(chapter);
    const previous = SiteApp.chapters[index - 1];
    const next = SiteApp.chapters[index + 1];

    const pager = HGroup({ width: "100%", height: "auto", align: "left top", gap: 14, wrap: SITE.L.mobile ? 1 : 0 });
    pager.css = { marginTop: "28px" };
    pager.clipContent = 0;

        if (previous) DocView.createPagerCard(previous, SITE.T.previous, "left");
        else SITE.spacer();

        if (next) DocView.createPagerCard(next, SITE.T.next, "right");
        else SITE.spacer();

    endGroup();

    return pager;

};

DocView.createPagerCard = function (chapter, text, side) {

    const isRight = (side == "right");
    const isMobile = SITE.L.mobile;

    const card = VGroup({
        width: isMobile ? "100%" : "auto",
        height: "auto",
        align: isRight ? "right top" : "left top",
        gap: 4,
        padding: [18, 14],
        color: SITE.CARD,
        round: 12,
        border: 1,
        borderColor: SITE.LINE,
    });
    card.css = { flex: isMobile ? "1 1 100%" : "1 1 0px" };
    card.cursor = "pointer";
    card.role = "link";
    card.tabIndex = 0;
    card.aria = { label: text + ": " + chapter.shortTitle };
    card.setFocusRing(SITE.FOCUS_RING);

        // GROUP: The arrow + "Previous"
        HGroup({ width: "auto", height: "auto", align: "left center", gap: 4 });
            if (!isRight) SITE.icon("left", SITE.TEXT_FAINT, 14);
            SITE.label(text, { fontSize: 12, textColor: SITE.TEXT_FAINT });
            if (isRight) SITE.icon("right", SITE.TEXT_FAINT, 14);
        endGroup();

        // LABEL: The name of the chapter (it wraps on a phone)
        const title = Label({ text: "", width: "100%", fontSize: 16, textColor: SITE.INK, bold: 1, lineHeight: "1.35", textAlign: isRight ? "right" : "left" });
        title.plainText = chapter.shortTitle;

    endGroup();

    card.setMotion("border-color 0.15s, box-shadow 0.15s");
    card.on("mouseenter", function () {
        card.borderColor = SITE.ACCENT;
        card.boxShadow = SITE.CARD_SHADOW;
    });
    card.on("mouseleave", function () {
        card.borderColor = SITE.LINE;
        card.boxShadow = "none";
    });
    card.on("click", function () { SiteApp.openChapter(chapter.id); });
    SITE.onEnterKey(card, function () { SiteApp.openChapter(chapter.id); });

    return card;

};

// *** TABLE OF CONTENTS: ("On this page", on the right of a wide screen)
DocView.createToc = function () {

    const items = DocView.headings.filter(function (heading) { return heading.level == 2; });
    if (items.length < 2) return;

    DocView.toc = VGroup({ width: CONFIG.tocWidth, height: "auto", align: "left top", gap: 2 });
    DocView.toc.css = { position: "sticky", top: DocView.TOC_TOP + "px" };
    DocView.toc.shrink = 0;

        // LABEL: The title of the list
        const title = Label({ text: SITE.T.onThisPage, fontSize: 11, textColor: SITE.TEXT_FAINT, bold: 1 });
        title.css = { letterSpacing: "1.2px", textTransform: "uppercase", marginBottom: "8px" };

        items.forEach(DocView.createTocItem);

    endGroup();

};

// LABEL: A heading in "On this page"
DocView.createTocItem = function (heading) {

    const label = Label({ text: heading.label.text, width: "100%", fontSize: 13, textColor: SITE.TEXT_SOFT, lineHeight: "1.45" });
    label.elem.classList.add("hb-text");
    label.css = { padding: "5px 0px 5px 12px", borderLeft: "2px solid " + SITE.LINE };
    label.cursor = "pointer";
    label.role = "link";
    label.tabIndex = 0;
    label.setFocusRing(SITE.FOCUS_RING);
    label.setMotion("color 0.15s, border-color 0.15s");

    const open = function () { SiteApp.openSection(DocView.chapter.id, heading.id); };
    label.on("click", open);
    SITE.onEnterKey(label, open);

    DocView.tocItems.push({ id: heading.id, label: label });

    return label;

};

// Marks in "On this page" the heading at the top of the screen.
DocView.updateActiveToc = function () {

    if (!DocView.tocItems.length) return;

    const boxTop = DocView.box.elem.getBoundingClientRect().top;
    let activeId = DocView.tocItems[0].id;

    DocView.headings.forEach(function (heading) {
        if (heading.level != 2) return;
        if (heading.label.elem.getBoundingClientRect().top - boxTop <= DocView.TOC_ACTIVE_LINE) activeId = heading.id;
    });

    // At the end of the page: the last heading
    const elem = DocView.box.elem;
    if (elem.scrollTop + elem.clientHeight >= elem.scrollHeight - 4) {
        activeId = DocView.tocItems[DocView.tocItems.length - 1].id;
    }

    if (activeId === DocView.activeTocId) return;
    DocView.activeTocId = activeId;

    DocView.tocItems.forEach(function (item) {
        const isActive = (item.id === activeId);
        item.label.textColor = isActive ? SITE.ACCENT : SITE.TEXT_SOFT;
        item.label.css = { borderLeftColor: isActive ? SITE.ACCENT : SITE.LINE };
    });

};

DocView.onScroll = function () {
    DocView.scrollTimer = waitAndRun(DocView.scrollTimer, DocView.updateActiveToc, 40);
};

// *** SECTIONS:

// The heading of an id; an anchor written for GitHub ("#uimenu") is found without the dashes too ("ui-menu").
DocView.findHeading = function (id) {

    const exact = DocView.headings.find(function (item) { return item.id === id; });
    if (exact) return exact;

    const compact = id.replace(/-/g, "");
    return DocView.headings.find(function (item) { return item.id.replace(/-/g, "") === compact; }) || null;

};

// Scrolls to a heading and lights it for a moment.
DocView.scrollToSection = function (id, smooth = 1) {

    const heading = DocView.findHeading(id);
    if (!heading) return;

    const boxElem = DocView.box.elem;
    const top = heading.label.elem.getBoundingClientRect().top - boxElem.getBoundingClientRect().top + boxElem.scrollTop - DocView.SECTION_MARGIN;

    boxElem.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });

    heading.label.elem.classList.remove("hb-flash");
    void heading.label.elem.offsetWidth; // WHY: the light starts again when the same heading is chosen again.
    heading.label.elem.classList.add("hb-flash");

};

// *** MESSAGE: (loading, an error)
DocView.showMessage = function (text, buttonText = "", onClick = null) {

    DocView.clear();
    DocView.chapter = null;
    DocView.layoutKey = "";

    createIn(DocView.box, function () {

        DocView.flow = VGroup({ width: "100%", height: "100%", align: "center center", gap: 16, padding: 30 });

            const width = Math.min(DocView.MESSAGE_WIDTH, SITE.L.contentWidth - 60);
            const label = Label({ text: "", width: width, fontSize: 15, textColor: SITE.TEXT_SOFT, textAlign: "center", lineHeight: "1.6" });
            label.plainText = text;
            label.css = { whiteSpace: "pre-line" }; // WHY: an error has its message on a line of its own

            if (buttonText) SITE.button({ text: buttonText, kind: "ghost", onClick: onClick });

        endGroup();

    });

};

// *** RESIZE:
DocView.relayout = function () {

    if (!DocView.chapter) return;

    // WHY: the width of the text and the "On this page" list follow the screen: the chapter is drawn again and keeps
    //      its place. When these sizes did not change, it is not drawn again.
    const key = DocView.currentLayoutKey();
    if (key === DocView.layoutKey) return;

    const scrollTop = DocView.box.elem.scrollTop;
    DocView.render(DocView.chapter);
    DocView.box.elem.scrollTop = scrollTop;
    DocView.updateActiveToc();

};
