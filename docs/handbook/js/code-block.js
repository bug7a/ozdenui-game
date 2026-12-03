/* Bismillah */

/*

OzdenUI Game Handbook Website - Code Block - v26.11

- The code blocks of the handbook, in the look of the code panels of the main page: the three dots, the name of the
  block (its file: ```js game.js, else its language, else "terminal"), a Copy button and the colored code.
- The code is JavaScript and HTML (a complete game page): it is shown, not run. The colors come from
  js/code-highlight.js of the main page of the site ("js", "html", "css", "text").
- A long line goes on under its own indent (2 characters further), not from the left edge.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const CodeBlock = {};

// The language written after ``` -> the language of js/code-highlight.js. Anything else is plain text: a terminal
// (sh, bash, a block without a language).
CodeBlock.LANGUAGES = {
    javascript: "js",
    js: "js",
    mjs: "js",
    ts: "js",
    json: "js",
    html: "html",
    htm: "html",
    css: "css",
};

CodeBlock.BAR_HEIGHT = 42;
CodeBlock.DOT_SIZE = 10;
CodeBlock.LIST_INDENT = 26; // px: a code block written under a list item starts under the text of the item
CodeBlock.HANG = 2; // characters: a long line goes on this much further than its own indent

CodeBlock.highlightLanguage = function (language) {
    return CodeBlock.LANGUAGES[language] || "text";
};

// The name in the bar: the file of the block, else its language, else "terminal".
CodeBlock.barText = function (block) {
    if (block.fileName) return block.fileName;
    if (CodeBlock.LANGUAGES[block.language]) return block.language;
    return SITE.T.terminal;
};

// *** CREATE:
CodeBlock.create = function (block) {

    const isUnderListItem = (block.indent >= 2);

    // GROUP: The card
    const card = VGroup({ width: "100%", height: "auto", align: "left top", gap: 0, color: SITE.CODE_BG, round: 12, border: 1, borderColor: SITE.LINE });
    card.clipContent = 1;
    card.shrink = 0;
    card.css = { alignItems: "stretch" };
    if (isUnderListItem) {
        card.width = "calc(100% - " + CodeBlock.LIST_INDENT + "px)";
        card.css = { marginLeft: CodeBlock.LIST_INDENT + "px" };
    }

        CodeBlock.createBar(block);

        // BOX: The code (plain HTML: it can be selected)
        card.codeBox = Box({ width: "100%", height: "auto", color: "transparent" });
        card.codeBox.position = "relative";
        card.pre = CodeBlock.createPre(block);
        card.codeBox.elem.appendChild(card.pre);

    endGroup();

    return card;

};

// GROUP: The bar: the three dots, the name of the block and Copy
CodeBlock.createBar = function (block) {

    const bar = HGroup({ width: "100%", height: CodeBlock.BAR_HEIGHT, align: "left center", gap: 10, padding: [14, 0], color: SITE.CODE_BAR });
    bar.shrink = 0;

        // GROUP: The three dots of a window
        const dots = HGroup({ width: "auto", height: "auto", align: "left center", gap: 6 });
        dots.shrink = 0;
            SITE.WINDOW_DOTS.forEach(function (color) {
                Box({ width: CodeBlock.DOT_SIZE, height: CodeBlock.DOT_SIZE, round: CodeBlock.DOT_SIZE / 2, color: color });
            });
        endGroup();

        // LABEL: The name of the block
        const name = Label({ text: "", fontSize: 12, textColor: SITE.CODE_SOFT, fontFamily: SITE.MONO, ellipsis: 1 });
        name.plainText = CodeBlock.barText(block);
        name.css = { minWidth: "0px" };
        name.shrink = 1;

        SITE.spacer();

        SITE.button({ icon: "copy", kind: "code", height: 28, hint: SITE.T.copy, onClick: function () { CodeBlock.copy(block.code); } });

    endGroup();

    return bar;

};

// <pre>: the colored code
// NOTE: basic.css gives the boxes pointer-events: none and the page user-select: none; they are opened here.
CodeBlock.createPre = function (block) {

    const fontSize = SITE.L.mobile ? 12 : 13;
    const pre = document.createElement("pre");

    pre.style.cssText = "margin: 0px; padding: 16px 18px; white-space: pre-wrap; word-break: break-word; tab-size: 4;"
        + "font-family: " + SITE.MONO + "; font-size: " + fontSize + "px; line-height: " + Math.round(fontSize * 1.62) + "px;"
        + "color: " + SITE.CODE_TEXT + "; outline: none;"
        + "pointer-events: auto; user-select: text; -webkit-user-select: text; cursor: text;";
    pre.setAttribute("spellcheck", "false");
    pre.innerHTML = CodeBlock.linesHtml(block.code, CodeBlock.highlightLanguage(block.language));

    return pre;

};

// The colored code, each line in a block of its own (the way of the code panels of the main page).
// WHY: a long line that wraps goes on under its own indent (+2 characters), not from the left edge of the block.
// NOTE: the line ends ("\n") stay in the text: the text of the block is the code itself.
CodeBlock.linesHtml = function (code, language) {

    const html = CodeHighlight.highlight(code, language);
    const indents = String(code).split("\n").map(function (line) {
        return /^[ \t]*/.exec(line)[0].replace(/\t/g, "    ").length;
    });

    const lines = [];
    let current = "";
    let openTag = ""; // WHY: a comment or a string can go over more lines; its <span> is opened again on each line

    html.split(/(<span[^>]*>|<\/span>|\n)/).forEach(function (part) {
        if (part == "\n") {
            lines.push(current + (openTag ? "</span>" : ""));
            current = openTag;
        } else if (/^<span/.test(part)) {
            openTag = part;
            current += part;
        } else if (part == "</span>") {
            openTag = "";
            current += part;
        } else {
            current += part;
        }
    });
    lines.push(current);

    return lines.map(function (line, index) {
        const hang = (indents[index] || 0) + CodeBlock.HANG;
        const end = (index < lines.length - 1) ? "\n" : "";
        return '<span style="display: block; padding-left: ' + hang + 'ch; text-indent: -' + hang + 'ch;">' + line + end + "</span>";
    }).join("");

};

// *** COPY:
CodeBlock.copy = function (text) {

    const T = SITE.T;

    const done = function () {
        if (typeof Toast === "function") Toast.show({ key: "copy", type: "success", messageText: T.copied });
    };

    const fail = function () {
        if (typeof Toast === "function") Toast.show({ key: "copy", type: "error", messageText: T.copyFailed });
    };

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fail);
        return;
    }

    // WHY: without a secure context (an address of the local network) the clipboard API is not there
    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position: fixed; left: -9999px; top: 0px;";
    document.body.appendChild(area);
    area.select();

    let isCopied = false;
    try {
        isCopied = document.execCommand("copy");
    } catch (error) {
        isCopied = false;
    }

    area.remove();
    if (isCopied) done(); else fail();

};
