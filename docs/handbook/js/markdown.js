/* Bismillah */

/*

OzdenUI Game Handbook Website - Markdown - v26.11

- A small, dependency-free Markdown parser for the chapters of the handbook. It splits the text into blocks; the
  blocks are drawn with basic.js objects (js/doc-view.js).
- It reads what the chapters of a JavaScript handbook have: # headings, paragraphs, - * + and 1. lists (nested),
  > notes, ``` and ~~~ code blocks (```js game.js: a file name after the language), ---, tables (:-: alignment),
  **bold**, *italic*, `code` and ``code with a ` inside``, a | inside the code of a table cell (a || b) or written
  as \|, \* (a backslash before a sign), [links](02-screens.md#the-stack), bare https:// addresses, <!-- comments -->.
- A numbered list that a code block cuts in two goes on with its own number (2., 3.), and a code block written
  under a list item stays under its text (its indent).

BLOCKS:
{ type: "heading", level, html, text, id }
{ type: "p", html }
{ type: "list", html }
{ type: "quote", blocks }
{ type: "code", language, fileName, indent, code }
{ type: "table", html }
{ type: "hr" }

USAGE:
const doc = Markdown.parse(text, "screens");   // { blocks, title }; "screens": the chapter of the text (its own #links)
Markdown.resolveFile = function (fileName) { return chapterId or null; }; // "02-screens.md" -> "screens"

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Markdown = {
    chapterId: "", // the chapter being read: a link to a heading of the same page ("#the-stack") goes into it
};

// Given by the site: "02-screens.md" -> "screens" (null when it is not a chapter)
Markdown.resolveFile = function (fileName) { return null; };

// *** BLOCKS:

Markdown.parse = function (text, chapterId = "") {

    Markdown.chapterId = chapterId;

    const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
    const usedIds = {};
    const blocks = Markdown.parseBlocks(lines, usedIds);
    const first = blocks.find(function (block) { return block.type == "heading" && block.level == 1; });

    return {
        blocks: blocks,
        title: first ? first.text : "",
    };

};

Markdown.RE = {
    heading: /^(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/,
    hr: /^\s*(?:\*\s*){3,}$|^\s*(?:-\s*){3,}$|^\s*(?:_\s*){3,}$/,
    quote: /^\s*>/,
    listItem: /^(\s*)([-*+]|\d+[.)])\s+(.*)$/,
    listContinuation: /^\s{2,}\S/,
    tableDivider: /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/,
    commentStart: /^\s*<!--/,
    fence: /^([ \t]*)(`{3,}|~{3,})(.*)$/,
    fenceEnd: /^[ \t]*(`{3,}|~{3,})\s*$/,
    escape: /\\([!-\/:-@\[-`{-~])/g, // a backslash before a sign of ASCII: the sign itself
};

Markdown.parseBlocks = function (lines, usedIds) {

    const RE = Markdown.RE;
    const blocks = [];
    let i = 0;

    const isBlockStart = function (line) {
        return !!Markdown.readFence(line) || RE.heading.test(line) || RE.hr.test(line) || RE.quote.test(line)
            || RE.listItem.test(line) || RE.commentStart.test(line);
    };

    while (i < lines.length) {

        const line = lines[i];

        // An empty line
        if (!line.trim()) {
            i++;
            continue;
        }

        // <!-- a comment --> (one line or more): not shown
        if (RE.commentStart.test(line)) {
            while (i < lines.length && lines[i].indexOf("-->") < 0) i++;
            i++;
            continue;
        }

        // ``` a code block
        const fence = Markdown.readFence(line);
        if (fence) {
            const code = [];
            i++;
            while (i < lines.length && !Markdown.isFenceEnd(lines[i], fence)) {
                code.push(Markdown.removeIndent(lines[i], fence.indent));
                i++;
            }
            i++; // the closing line
            blocks.push({ type: "code", language: fence.language, fileName: fence.fileName, indent: fence.indent, code: code.join("\n") });
            continue;
        }

        // # A heading
        let match = RE.heading.exec(line);
        if (match) {
            blocks.push(Markdown.headingBlock(match[1].length, match[2], usedIds));
            i++;
            continue;
        }

        // ---
        if (RE.hr.test(line)) {
            blocks.push({ type: "hr" });
            i++;
            continue;
        }

        // > A note
        if (RE.quote.test(line)) {
            const inner = [];
            while (i < lines.length && RE.quote.test(lines[i])) {
                inner.push(lines[i].replace(/^\s*>\s?/, ""));
                i++;
            }
            blocks.push({ type: "quote", blocks: Markdown.parseBlocks(inner, usedIds) });
            continue;
        }

        // - A list (a code block written right under an item ends it: the block is drawn on its own)
        if (RE.listItem.test(line)) {
            const items = [];
            while (i < lines.length && lines[i].trim() && !Markdown.readFence(lines[i])
                && (RE.listItem.test(lines[i]) || RE.listContinuation.test(lines[i]))) {
                items.push(lines[i]);
                i++;
            }
            blocks.push({ type: "list", html: Markdown.listHtml(items) });
            continue;
        }

        // | A table |
        if (line.indexOf("|") > -1 && i + 1 < lines.length && RE.tableDivider.test(lines[i + 1])) {
            const rows = [line];
            const divider = lines[i + 1];
            i += 2;
            while (i < lines.length && lines[i].indexOf("|") > -1 && lines[i].trim()) {
                rows.push(lines[i]);
                i++;
            }
            blocks.push({ type: "table", html: Markdown.tableHtml(rows, divider) });
            continue;
        }

        // A paragraph
        const paragraph = [];
        while (i < lines.length && lines[i].trim() && !(paragraph.length && isBlockStart(lines[i]))) {
            paragraph.push(lines[i]);
            i++;
        }
        blocks.push({ type: "p", html: Markdown.paragraphHtml(paragraph) });

    }

    return blocks;

};

Markdown.headingBlock = function (level, raw, usedIds) {

    const text = Markdown.plain(raw);
    let id = Markdown.slug(text) || "section";

    if (usedIds[id]) {
        usedIds[id]++;
        id += "-" + usedIds[id];
    } else {
        usedIds[id] = 1;
    }

    return { type: "heading", level: level, html: Markdown.inline(raw), text: text, id: id };

};

// WHY <br>: a line that ends with two spaces or a backslash is a line break, the others join with a space.
Markdown.paragraphHtml = function (lines) {

    return lines.map(function (line, index) {
        const isLast = (index == lines.length - 1);
        const hasBackslashBreak = /\\$/.test(line) && !isLast;
        const hasSpaceBreak = / {2,}$/.test(line) && !isLast;
        const text = hasBackslashBreak ? line.trim().slice(0, -1) : line.trim();
        const isBreak = hasBackslashBreak || hasSpaceBreak;
        return Markdown.inline(text) + (isBreak ? "<br>" : "");
    }).join(" ").replace(/<br> /g, "<br>");

};

// *** CODE BLOCKS:

// "```js game.js" -> { indent: 0, marker: "```", language: "js", fileName: "game.js" }; not a fence -> null
Markdown.readFence = function (line) {

    const match = Markdown.RE.fence.exec(line);
    if (!match) return null;

    const marker = match[2];
    const info = match[3].trim();

    // WHY: ```a``` on one line is code inside a paragraph, not a code block (a ``` fence has no ` after it).
    if (marker[0] == "`" && info.indexOf("`") > -1) return null;

    const words = info ? info.split(/\s+/) : [];

    return {
        indent: Markdown.indentOf(match[1]),
        marker: marker,
        language: (words[0] || "").toLowerCase(),
        fileName: Markdown.fenceFileName(words.slice(1).join(" ")),
    };

};

// The closing line: the same sign, at least as many times as the opening one.
Markdown.isFenceEnd = function (line, fence) {

    const match = Markdown.RE.fenceEnd.exec(line);
    if (!match) return false;

    return match[1][0] == fence.marker[0] && match[1].length >= fence.marker.length;

};

// "game.js", title="game.js" -> "game.js"
Markdown.fenceFileName = function (text) {
    const titled = /^title=(["']?)(.*)\1$/.exec(text);
    return titled ? titled[2] : text;
};

Markdown.indentOf = function (spaces) {
    return spaces.replace(/\t/g, "    ").length;
};

// WHY: the lines of a code block written under a list item have the indent of the item; it is not a part of the code.
Markdown.removeIndent = function (line, count) {
    let index = 0;
    while (index < count && line[index] == " ") index++;
    return line.slice(index);
};

// *** LISTS:

// A nested list (by the indent)
Markdown.listHtml = function (lines) {

    const items = [];

    lines.forEach(function (line) {
        const match = Markdown.RE.listItem.exec(line);
        if (match) {
            items.push({
                indent: Markdown.indentOf(match[1]),
                ordered: /\d/.test(match[2]),
                number: parseInt(match[2], 10),
                text: match[3],
            });
        } else if (items.length) {
            items[items.length - 1].text += " " + line.trim();
        }
    });

    let position = 0;

    const render = function (indent) {
        const first = items[position];
        const tag = first.ordered ? "ol" : "ul";
        // WHY start: a list that a code block cut in two goes on with its own numbers, not from 1 again
        const start = (first.ordered && first.number !== 1) ? ' start="' + first.number + '"' : "";
        let html = "<" + tag + start + ">";
        while (position < items.length && items[position].indent === indent) {
            html += "<li>" + Markdown.inline(items[position].text);
            position++;
            if (position < items.length && items[position].indent > indent) {
                html += render(items[position].indent);
            }
            html += "</li>";
        }
        return html + "</" + tag + ">";
    };

    let out = "";
    while (position < items.length) out += render(items[position].indent);

    return out;

};

// *** TABLES:

Markdown.tableHtml = function (rows, divider) {

    const aligns = Markdown.splitCells(divider).map(function (cell) {
        const mark = cell.trim();
        if (/^:-+:$/.test(mark)) return "center";
        if (/-:$/.test(mark)) return "right";
        return "";
    });

    const cellHtml = function (tag, cell, index) {
        const style = aligns[index] ? ' style="text-align: ' + aligns[index] + ';"' : "";
        return "<" + tag + style + ">" + Markdown.inline(cell.trim()) + "</" + tag + ">";
    };

    let html = "<table><thead><tr>";
    Markdown.splitCells(rows[0]).forEach(function (cell, index) { html += cellHtml("th", cell, index); });
    html += "</tr></thead><tbody>";

    rows.slice(1).forEach(function (row) {
        html += "<tr>";
        Markdown.splitCells(row).forEach(function (cell, index) { html += cellHtml("td", cell, index); });
        html += "</tr>";
    });

    return html + "</tbody></table>";

};

// "| `a || b` | c \| d |" -> ["`a || b`", "c | d"]
// WHY: a | inside `code` (a || b) or written as \| is a part of the cell, not the edge of one.
Markdown.splitCells = function (row) {

    const text = row.trim();
    const cells = [];
    let cell = "";
    let endsWithEdge = false;
    let i = 0;

    while (i < text.length) {

        const char = text[i];
        endsWithEdge = false;

        if (char == "\\" && text[i + 1] == "|") {
            cell += "|";
            i += 2;
            continue;
        }

        const codeSpan = (char == "`") ? Markdown.codeSpanAt(text, i) : "";
        if (codeSpan) {
            cell += codeSpan.replace(/\\\|/g, "|");
            i += codeSpan.length;
            continue;
        }

        if (char == "|") {
            cells.push(cell);
            cell = "";
            endsWithEdge = true;
            i++;
            continue;
        }

        cell += char;
        i++;

    }

    if (!endsWithEdge) cells.push(cell);
    if (text[0] == "|") cells.shift();

    return cells;

};

// *** INLINE:

Markdown.escape = function (text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
};

Markdown.inline = function (text) {

    // The `code` parts first: nothing inside them is read as Markdown.
    const codes = [];
    let html = Markdown.cutCodeSpans(String(text), codes);

    // \* \_ \[ ...: the sign itself, not a mark
    const signs = [];
    html = html.replace(Markdown.RE.escape, function (all, sign) {
        signs.push(sign);
        return "\u0001" + (signs.length - 1) + "\u0001";
    });

    html = Markdown.escape(html);

    // A bare address: https://...
    html = html.replace(/(^|\s)(https?:\/\/[^\s<]+[^\s<.,;:)!?])/g, function (all, before, url) {
        return before + Markdown.link(url, url);
    });

    // **bold**, __bold__, *italic*
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/(^|[^\w])__(.+?)__(?!\w)/g, "$1<strong>$2</strong>");
    html = html.replace(/(^|[^*\w])\*(?![\s*])(.+?)\*(?!\*)/g, "$1<em>$2</em>");

    // [text](address)
    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (all, label, url) {
        return Markdown.link(url.replace(/&amp;/g, "&"), label, 1);
    });

    html = html.replace(/\u0001(\d+)\u0001/g, function (all, index) {
        return Markdown.escape(signs[Number(index)]);
    });

    html = html.replace(/\u0000(\d+)\u0000/g, function (all, index) {
        return Markdown.codeSpan(codes[Number(index)]);
    });

    return html;

};

// Takes the code spans out of a text (into codes) and leaves a mark for each.
// A run of backticks opens a code span and the next run of the same length closes it: ``a ` b`` is "a ` b".
// A run with no partner is a plain backtick.
Markdown.cutCodeSpans = function (text, codes) {

    let out = "";
    let index = 0;

    while (index < text.length) {

        const open = text.indexOf("`", index);
        if (open < 0) break;

        const isEscaped = (open > 0 && text[open - 1] == "\\");
        const span = isEscaped ? "" : Markdown.codeSpanAt(text, open);
        const run = /^`+/.exec(text.slice(open))[0];

        if (!span) {
            out += text.slice(index, open + run.length);
            index = open + run.length;
            continue;
        }

        codes.push(Markdown.trimCodeSpan(span.slice(run.length, span.length - run.length)));
        out += text.slice(index, open) + "\u0000" + (codes.length - 1) + "\u0000";
        index = open + span.length;

    }

    return out + text.slice(index);

};

// The whole code span that starts at a backtick (its backticks too), or "" when it has no end.
Markdown.codeSpanAt = function (text, start) {

    const run = /^`+/.exec(text.slice(start))[0];
    const runs = /`+/g;
    runs.lastIndex = start + run.length;

    let close;
    while ((close = runs.exec(text))) {
        if (close[0].length === run.length) return text.slice(start, close.index + close[0].length);
    }

    return "";

};

// WHY: one space at both ends is taken away, so a code can start or end with a backtick: `` `a` `` is `a`.
Markdown.trimCodeSpan = function (code) {
    const isPadded = code.length > 2 && code[0] == " " && code[code.length - 1] == " " && code.trim() !== "";
    return isPadded ? code.slice(1, -1) : code;
};

// <a>: the addresses of the handbook open in the page, the others in a new tab.
Markdown.link = function (url, labelHtml, labelIsHtml = 0) {

    const href = Markdown.resolveHref(url);
    const label = labelIsHtml ? labelHtml : Markdown.escape(labelHtml);
    const external = /^https?:/.test(href);

    return '<a href="' + Markdown.escape(href) + '"' + (external ? ' target="_blank" rel="noopener"' : "") + ">" + label + "</a>";

};

// "02-screens.md" -> "#/screens", "02-screens.md#the-stack" -> "#/screens/the-stack", "#the-stack" -> its own chapter
Markdown.resolveHref = function (url) {

    if (/^#[^\/]/.test(url)) return Markdown.sectionHref(Markdown.chapterId, url.slice(1));

    // WHY README: the introduction of the handbook
    const fileMatch = /^(?:\.\/)?((?:\d\d-[\w-]+|README)\.md)(?:#(.*))?$/.exec(url);
    if (!fileMatch) return url;

    const chapterId = Markdown.resolveFile(fileMatch[1]);
    if (!chapterId) return url;

    return Markdown.sectionHref(chapterId, fileMatch[2] || "");

};

// WHY the slug of the page: an anchor of GitHub keeps the Turkish letters ("#köşeler"); the headings here have
//     "koseler" (js/doc-view.js finds an anchor without its dashes too: "#uimenu" is "ui-menu").
Markdown.sectionHref = function (chapterId, anchor) {

    const section = anchor ? Markdown.slug(Markdown.decode(anchor)) : "";
    if (!chapterId) return "#" + section;

    return "#/" + chapterId + (section ? "/" + section : "");

};

Markdown.decode = function (text) {
    try {
        return decodeURIComponent(text);
    } catch (error) {
        return text;
    }
};

// The name of a chapter file in code (`02-screens.md`) is a link to that chapter.
Markdown.codeSpan = function (code) {

    const html = "<code>" + Markdown.escape(code) + "</code>";

    if (/^(?:\d\d-[\w-]+|README)\.md$/.test(code)) {
        const chapterId = Markdown.resolveFile(code);
        if (chapterId) return '<a href="#/' + chapterId + '">' + html + "</a>";
    }

    return html;

};

// *** TEXT:

// The text without the marks of Markdown (for the search and a heading).
Markdown.plain = function (text) {
    return String(text)
        .replace(Markdown.RE.escape, "$1")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[`*]/g, "")
        .replace(/(^|\s)_+|_+(\s|$)/g, "$1$2")
        .replace(/\s+/g, " ")
        .trim();
};

Markdown.slug = function (text) {
    const map = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" };
    return String(text)
        .toLocaleLowerCase("tr")
        .replace(/[çğıöşüâîû]/g, function (char) { return map[char]; })
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);
};

// The plain text of a block (for the search index).
Markdown.blockText = function (block) {
    if (block.type == "p" || block.type == "list" || block.type == "table") {
        return block.html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, "\"").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    }
    if (block.type == "quote") return block.blocks.map(Markdown.blockText).join(" ");
    if (block.type == "code") return block.code;
    return "";
};
