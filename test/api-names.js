/* Bismillah */

/*

api-names.js - OzdenUI Game v0.1 (the check of the API names of a document against src/game-ui.d.ts)

Used by test/agents.test.js (AGENTS.md) and test/static.js (README.md): one check, so both documents are held to the
same rule. Every name in backticks that looks like the API must exist in src/game-ui.d.ts: a path ui.x / GameUI.x
(each step in the interface of the step before), the keys of the options object of a call (ui.menu(name, { ... })
against MenuOptions, the objects inside it against every name of the d.ts), the keys of an object or of a
"key: value", and a camelCase name (the web names given excepted). In the inline scripts of every complete page (an
```html block that starts with <!DOCTYPE html>): the paths and the options of the calls.

USAGE:
const { checkDocumentNames } = require("./api-names.js");
const names = checkDocumentNames(markdownText, ["requestAnimationFrame"]); // { count, problems }

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const TYPES_FILE = path.join(ROOT, "src", "game-ui.d.ts");
const ROOT_INTERFACES = { ui: "UI", GameUI: "Static" };
const FENCED_BLOCK = /^```(\w*)\n([\s\S]*?)^```$/gm;
const INLINE_SCRIPT = /<script>([\s\S]*?)<\/script>/g;

// *** THE D.TS: the interfaces, their members and the options object of every method

const parseTypes = function (text) {
    const interfaces = {};
    const aliases = {};
    const lines = text.split(/\r?\n/);
    let current = null;
    lines.forEach(function (line) {
        const alias = /^\s*type\s+(\w+)\s*=\s*(\w+)\s*;/.exec(line);
        if (alias) aliases[alias[1]] = alias[2];
        const start = /^(\s*)interface\s+(\w+)(?:<[^{]*?>)?(?:\s+extends\s+([^{]+))?\s*\{/.exec(line);
        if (start) {
            const parents = (start[3] || "").split(",").map(function (parent) { return parent.replace(/<.*$/, "").trim(); }).filter(Boolean);
            current = { name: start[2], indent: start[1], parents: parents, members: {} };
            interfaces[current.name] = current;
            return;
        }
        if (!current) return;
        if (line === current.indent + "}") {
            current = null;
            return;
        }
        const method = /^\s*(\w+)(?:<[^(]*>)?\s*\((.*)\)\s*:/.exec(line);
        if (method) {
            current.members[method[1]] = { isMethod: true, params: method[2] };
            return;
        }
        const property = /^\s*(?:readonly\s+)?(\w+)\??\s*:\s*([^;]+);/.exec(line);
        if (property) current.members[property[1]] = { isMethod: false, type: property[2].trim() };
    });
    return { interfaces: interfaces, aliases: aliases };
};

const types = parseTypes(fs.readFileSync(TYPES_FILE, "utf8"));

const resolveName = function (name) {
    let resolved = name;
    while (types.aliases[resolved]) resolved = types.aliases[resolved];
    return types.interfaces[resolved] ? resolved : null;
};

// Every member of an interface, its parents' too (name -> member)
const membersOf = function (interfaceName) {
    const own = types.interfaces[interfaceName];
    if (!own) return {};
    const all = {};
    own.parents.forEach(function (parent) {
        const resolved = resolveName(parent);
        if (resolved) Object.assign(all, membersOf(resolved));
    });
    return Object.assign(all, own.members);
};

const ALL_NAMES = new Set();
Object.keys(types.interfaces).forEach(function (name) {
    Object.keys(types.interfaces[name].members).forEach(function (member) { ALL_NAMES.add(member); });
});

// The interface of the options object of a method: a type of its params whose name ends with "Options"
const optionsOf = function (member) {
    if (!member || !member.isMethod) return null;
    const names = member.params.match(/\b\w+Options\b/g) || [];
    return names.map(resolveName).find(Boolean) || null;
};

// *** READING JAVASCRIPT TEXT (enough for the calls and the objects of the rules)

const skipString = function (text, index) {
    const quote = text[index];
    let at = index + 1;
    while (at < text.length && text[at] !== quote) at += (text[at] === "\\") ? 2 : 1;
    return at + 1;
};

const CLOSERS = { "(": ")", "[": "]", "{": "}" };

// The index of the bracket that closes text[openIndex] (text.length when none)
const matchClose = function (text, openIndex) {
    const stack = [];
    let at = openIndex;
    while (at < text.length) {
        const char = text[at];
        if (char === "\"" || char === "'" || char === "`") {
            at = skipString(text, at);
            continue;
        }
        if (CLOSERS[char]) stack.push(CLOSERS[char]);
        else if (char === stack[stack.length - 1]) stack.pop();
        if (!stack.length) return at;
        at++;
    }
    return text.length;
};

// The outermost object literals of text ({ start, end, body }); a block after => is skipped, not an object
const findObjects = function (text) {
    const found = [];
    let at = 0;
    while (at < text.length) {
        const char = text[at];
        if (char === "\"" || char === "'" || char === "`") {
            at = skipString(text, at);
            continue;
        }
        if (char !== "{") {
            at++;
            continue;
        }
        const close = matchClose(text, at);
        const isBlock = /=>\s*$/.test(text.slice(0, at));
        if (!isBlock) found.push({ start: at, end: close, body: text.slice(at + 1, close) });
        at = close + 1;
    }
    return found;
};

// The parts of text split at the commas outside strings and brackets
const splitTopLevel = function (text) {
    const parts = [];
    let from = 0;
    let at = 0;
    while (at < text.length) {
        const char = text[at];
        if (char === "\"" || char === "'" || char === "`") {
            at = skipString(text, at);
            continue;
        }
        if (CLOSERS[char]) {
            at = matchClose(text, at) + 1;
            continue;
        }
        if (char === ",") {
            parts.push(text.slice(from, at));
            from = at + 1;
        }
        at++;
    }
    parts.push(text.slice(from));
    return parts.map(function (part) { return part.trim(); }).filter(Boolean);
};

// The keys of an object body: against the members of an interface, or against every name of the d.ts (null)
const checkObject = function (body, interfaceName, where, problems) {
    const known = interfaceName ? membersOf(interfaceName) : null;
    splitTopLevel(body).forEach(function (entry) {
        if (entry.startsWith("...")) return;
        const keyed = /^(?:"([^"]+)"|([A-Za-z_$][\w$]*))\s*:([\s\S]*)$/.exec(entry);
        const shorthand = /^[A-Za-z_$][\w$]*$/.test(entry) ? entry : null;
        const key = keyed ? (keyed[1] || keyed[2]) : shorthand;
        if (key) {
            const isKnown = known ? Object.prototype.hasOwnProperty.call(known, key) : ALL_NAMES.has(key);
            if (!isKnown) problems.push(where + ": \"" + key + "\" is not " + (interfaceName ? "in " + interfaceName : "a name of the d.ts"));
        }
        const value = keyed ? keyed[3] : entry;
        findObjects(value).forEach(function (object) { checkObject(object.body, null, where, problems); });
    });
};

// The paths ui.x.y / GameUI.x.y of text, each step in its interface; the options of their calls. Returns the
// ranges of the arguments of the calls (their objects are checked here, not again as loose objects).
const PATH_PATTERN = /(?<![\w$.\/-])(ui|GameUI)((?:\.[A-Za-z_$][\w$]*)+)(\s*\()?/g;

const checkPaths = function (text, where, problems) {
    const callRanges = [];
    let match;
    PATH_PATTERN.lastIndex = 0;
    while ((match = PATH_PATTERN.exec(text))) {
        const steps = match[2].slice(1).split(".");
        let interfaceName = ROOT_INTERFACES[match[1]];
        let member = null;
        let shown = match[1];
        for (const step of steps) {
            shown += "." + step;
            if (!interfaceName) break; // a value the d.ts does not type as an interface: not followed
            member = membersOf(interfaceName)[step];
            if (!member) {
                problems.push(where + ": " + shown + " (\"" + step + "\" is not in " + interfaceName + ")");
                break;
            }
            interfaceName = member.isMethod ? null : resolveName(member.type);
        }
        if (!match[3]) continue;
        const open = match.index + match[0].length - 1;
        const close = matchClose(text, open);
        callRanges.push([open, close]);
        const options = optionsOf(member);
        if (!options) continue;
        findObjects(text.slice(open + 1, close)).forEach(function (object) {
            checkObject(object.body, options, where + ": " + match[1] + match[2] + "()", problems);
        });
    }
    return callRanges;
};

// A name in backticks: a path, a call, an object, a "key: value" or a camelCase name
const checkSpan = function (span, problems, webNames = []) {
    const where = "`" + span.replace(/\s+/g, " ") + "`";
    if (span.includes("://")) return;
    const callRanges = checkPaths(span, where, problems);
    const isInCall = function (object) {
        return callRanges.some(function (range) { return object.start > range[0] && object.end < range[1]; });
    };
    if (/^[a-z][\w$]*\s*:/.test(span)) {
        checkObject(span, null, where, problems);
        return;
    }
    findObjects(span).filter(function (object) { return !isInCall(object); }).forEach(function (object) {
        checkObject(object.body, null, where, problems);
    });
    const bare = /^([A-Za-z_$][\w$]*)(\(.*\))?$/.exec(span.trim());
    if (!bare) return;
    const isCamel = /^[a-z][a-z0-9]*[A-Z]/.test(bare[1]);
    if (!isCamel && !bare[2]) return;
    if (!/^[a-z]/.test(bare[1]) || webNames.includes(bare[1])) return;
    if (!ALL_NAMES.has(bare[1])) problems.push(where + ": \"" + bare[1] + "\" is not a name of the d.ts");
};

// *** A DOCUMENT: the names in backticks of its prose, and the inline scripts of its complete pages

const checkDocumentNames = function (markdown, webNames = []) {
    const text = markdown.replace(/\r\n/g, "\n");
    const pages = [];
    const prose = text.replace(FENCED_BLOCK, function (whole, language, code) {
        if (language === "html" && /^<!DOCTYPE html>/i.test(code)) pages.push(code);
        return "";
    });
    const problems = [];
    const spans = prose.match(/`[^`]+`/g) || [];
    spans.forEach(function (span) { checkSpan(span.slice(1, -1), problems, webNames); });
    pages.forEach(function (page) {
        page.replace(INLINE_SCRIPT, function (whole, code) {
            const withoutComments = code.replace(/(^|\s)\/\/.*$/gm, "$1");
            checkPaths(withoutComments, "the page", problems);
            return whole;
        });
    });
    return { count: spans.length, problems: problems };
};

module.exports = { checkDocumentNames, checkSpan, checkPaths };
