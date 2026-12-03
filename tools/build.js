/* Bismillah */

/*

build.js - OzdenUI Game v0.1 (makes dist/ from kit/ and src/)

npm run build                  writes dist/
node tools/build.js --check    builds in memory; exit 1 when dist/ differs from it (for CI)

THE FILES:
- dist/game-ui.js       THE BUNDLE: basic.js, the components of the kit and the layer (src/) in one function; readable.
                        A classic <script> sets window.GameUI; under CommonJS module.exports = GameUI.
- dist/game-ui.mjs      the same code as an ES module (export default GameUI; export { GameUI }).
- dist/game-ui.min.js   the bundle, minified (terser): only the Bismillah line and the notice line stay.
- dist/game-ui-layer.js only src/: for a page that loads basic.js and the components itself (no isolation).
- dist/game-ui.d.ts     src/game-ui.d.ts for require() and the classic script: its module exports end in
                        "export = GameUI" (module.exports = GameUI, so a require() user sees no .default).
- dist/game-ui.d.mts    the types for import: export default GameUI and { GameUI } (the declarations are the ones of
                        game-ui.d.ts, by a reference: one program with both has them once).
Where there is no window (Node, server rendering) the bundle loads without an error and exports a GameUI whose
attach() throws "GameUI needs a browser".

THE ISOLATION OF THE BUNDLE (_notes-v0.1-spec.md, section 2). In the function, in this order:
1. var start, loop: basic.js calls a global start() / loop(); the bundle gives it these empty names instead.
2. that, prevThat, previousThat, page as locals: window.that... in the kit are rewritten to them (counted).
3. Every other name the kit gives to window (window.NAME = ...: found in the sources) is rewritten, wherever the kit
   names it (window.NAME), to GAME_UI_GLOBALS.NAME: the kit never writes or reads such a name on window. WHY not a
   snapshot of window given back after the kit ran: a global of the page that can not be written (a const property,
   a getter without a setter) made the kit throw, and a setter of the page was called with the objects of the kit.
4. basic.js, then "const NAME = GAME_UI_GLOBALS.NAME" for each of them (the components and src/ use these),
   basic.start() guarded (it runs once), GAME_UI_KIT_CSS (basic.css under .game-ui-root), the components, src/.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const vm = require("vm");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const KIT = path.join(ROOT, "kit");
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");

const KIT_BASIC = "basic/basic.js";
const KIT_CSS = "basic/basic.css";
const KIT_COMPONENTS = ["comp/smart-button.js", "comp/slider.js", "comp/toggle.js"];
const SRC_ORDER = ["game-ui.js", "screens.js", "hud.js", "dialogue.js"]; // the order of GameUI.extend()
const SRC_TYPES = "game-ui.d.ts";
const DYNAMIC_NAMES = ["that", "prevThat", "previousThat", "page"];
const MUST_REWRITE = ["that", "page"]; // in basic.js: 0 means the kit changed the way it sets them
// WHY: the kit asks "typeof Tooltip" (SmartButton) and the P0 core "typeof Dialog"; the bundle has neither, so a
//      Tooltip or a Dialog of the page must never be taken for one of the kit
const NOT_BUNDLED = ["Tooltip", "Dialog"];
const GLOBALS_OBJECT = "GAME_UI_GLOBALS";
const BUNDLE_NAMES = [GLOBALS_OBJECT, "GAME_UI_KIT_START", "GAME_UI_KIT_CSS"];
const KIT_EXPORTS = ["Box", "Label", "Button", "Icon", "Input", "HGroup", "VGroup", "endGroup", "startBox", "endBox",
    "createIn", "Black", "White", "Alpha", "basic", "SmartButton", "SmartButtonDefaults", "Slider", "SliderDefaults",
    "Toggle", "ToggleDefaults"];

const ROOT_CLASS = "game-ui-root";
const FONT_VARIABLE = "--game-ui-font";
const DEFAULT_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const BOLD_WEIGHT = 700;
const WEBPAGE = "https://bug7a.github.io/ozdenui-game/";
const COPYRIGHT = "Copyright 2020-2026 Bugra Ozden";
const COPYRIGHT_LINE = COPYRIGHT + " <bugra.ozden@gmail.com> (https://bug7a.github.io/)";
const GZIP_LEVEL = 9;
const KB = 1024;

// *** ERRORS:

class BuildError extends Error {}

const fail = function (message) {
    throw new BuildError(message);
};

// *** FILES:

const readText = function (file, hint) {
    if (!fs.existsSync(file)) fail("missing " + path.relative(ROOT, file) + (hint ? " (" + hint + ")" : ""));
    return fs.readFileSync(file, "utf8");
};

const readKit = function (relativePath) {
    return readText(path.join(KIT, relativePath), "./update-kit.sh --commit HEAD makes kit/");
};

// The git blob id of a text: the copy in kit/ is the one of the commit when it has the same id
const gitBlobId = function (text) {
    const content = Buffer.from(text, "utf8");
    return crypto.createHash("sha1").update("blob " + content.length + "\0").update(content).digest("hex");
};

// kit/VERSION: the commit and the blob of every file. A file that differs was edited by hand.
const readKitVersion = function () {
    const text = readKit("VERSION");
    const commit = (/^commit: ([0-9a-f]{40})$/m.exec(text) || [])[1];
    if (!commit) fail("kit/VERSION has no commit: ./update-kit.sh --commit HEAD makes it again");
    const blobs = {};
    text.split(/\r?\n/).forEach(function (line) {
        const match = /^([0-9a-f]{40}) (\S+)$/.exec(line);
        if (match) blobs[match[2]] = match[1];
    });
    [KIT_BASIC, KIT_CSS].concat(KIT_COMPONENTS).forEach(function (file) {
        if (!blobs[file]) fail("kit/VERSION does not list " + file + ": ./update-kit.sh --commit HEAD makes it again");
        if (gitBlobId(readKit(file)) !== blobs[file]) {
            fail("kit/" + file + " is not the copy of the commit " + commit.slice(0, 7) + ": never edit kit/ by hand "
                + "(a fix goes into the js-components repository, then ./update-kit.sh --commit <commit>)");
        }
    });
    return { commit: commit, short: commit.slice(0, 7) };
};

const readSources = function () {
    const present = fs.existsSync(SRC) ? fs.readdirSync(SRC) : [];
    const unknown = present.filter(function (name) {
        return name.endsWith(".js") && !SRC_ORDER.includes(name);
    });
    if (unknown.length) fail("src/" + unknown.join(", src/") + " is not in SRC_ORDER of tools/build.js (the order of the bundle)");
    const files = SRC_ORDER.filter(function (name) { return present.includes(name); });
    if (!files.includes("game-ui.js")) fail("missing src/game-ui.js");
    return files.map(function (name) {
        return { name: "src/" + name, text: readText(path.join(SRC, name)) };
    });
};

// *** A SCANNER OF JAVASCRIPT: the code without its comments, strings, template texts and regular expressions.
// The result has the length of the source (newlines kept), so a match in it is at the same place in the source.

const WORDS_BEFORE_A_VALUE = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw",
    "case", "do", "else", "yield", "await"]);
const OPENERS = { "(": ")", "[": "]", "{": "}" };

const maskNonCode = function (source, fileName) {
    const out = source.split("");
    const length = source.length;
    const stack = []; // the open brackets; "${" for an expression inside a template
    let index = 0;
    let isValueBefore = false; // a "/" after a value divides, else it starts a regular expression

    const lineOf = function (at) {
        return source.slice(0, at).split("\n").length;
    };
    const lost = function (what, at) {
        fail("tools/build.js can not read " + fileName + " safely: " + what + " (line " + lineOf(at) + ")");
    };
    const blank = function (from, to) {
        for (let i = from; i < to; i++) {
            if (out[i] !== "\n" && out[i] !== "\r") out[i] = " ";
        }
    };
    const skipQuoted = function (from, quote) {
        let i = from + 1;
        while (i < length) {
            const char = source[i];
            if (char === "\\") {
                i += 2;
                continue;
            }
            if (char === quote) return i + 1;
            if (char === "\n") lost("a string without its end", from);
            i++;
        }
        return lost("a string without its end", from);
    };
    // From inside a template: to its end (returns after the backtick) or into an expression (after "${")
    const scanTemplate = function (from) {
        let i = from;
        while (i < length) {
            const char = source[i];
            if (char === "\\") {
                i += 2;
                continue;
            }
            if (char === "`") {
                blank(from, i + 1);
                isValueBefore = true;
                return i + 1;
            }
            if (char === "$" && source[i + 1] === "{") {
                blank(from, i + 2);
                stack.push("${");
                isValueBefore = false;
                return i + 2;
            }
            i++;
        }
        return lost("a template without its end", from);
    };
    const skipRegex = function (from) {
        let i = from + 1;
        let isInClass = false;
        while (i < length) {
            const char = source[i];
            if (char === "\n") lost("a regular expression without its end", from);
            if (char === "\\") {
                i += 2;
                continue;
            }
            if (char === "[") isInClass = true;
            else if (char === "]") isInClass = false;
            else if (char === "/" && !isInClass) break;
            i++;
        }
        i++;
        while (i < length && /[a-z]/i.test(source[i])) i++;
        return i;
    };

    if (source.startsWith("#!")) {
        index = source.indexOf("\n");
        blank(0, index);
    }
    while (index < length) {
        const char = source[index];
        const next = source[index + 1];
        if (char === "/" && next === "/") {
            const end = source.indexOf("\n", index);
            const stop = (end < 0) ? length : end;
            blank(index, stop);
            index = stop;
            continue;
        }
        if (char === "/" && next === "*") {
            const end = source.indexOf("*/", index + 2);
            if (end < 0) lost("a comment without its end", index);
            blank(index, end + 2);
            index = end + 2;
            continue;
        }
        if (char === "'" || char === "\"") {
            const end = skipQuoted(index, char);
            blank(index, end);
            index = end;
            isValueBefore = true;
            continue;
        }
        if (char === "`") {
            out[index] = " ";
            index = scanTemplate(index + 1);
            continue;
        }
        if (char === "/") {
            if (isValueBefore) {
                isValueBefore = false;
                index++;
                continue;
            }
            const end = skipRegex(index);
            blank(index, end);
            index = end;
            isValueBefore = true;
            continue;
        }
        if (/[A-Za-z_$]/.test(char)) {
            const word = /^[A-Za-z_$][\w$]*/.exec(source.slice(index, index + 64))[0];
            isValueBefore = !WORDS_BEFORE_A_VALUE.has(word);
            index += word.length;
            continue;
        }
        if (/[0-9]/.test(char)) {
            const number = /^[0-9][\w.]*/.exec(source.slice(index, index + 64))[0];
            isValueBefore = true;
            index += number.length;
            continue;
        }
        if (OPENERS[char]) {
            stack.push(char);
            isValueBefore = false;
            index++;
            continue;
        }
        if (char === ")" || char === "]" || char === "}") {
            const open = stack.pop();
            if (open === "${" && char === "}") {
                out[index] = " ";
                index = scanTemplate(index + 1);
                continue;
            }
            if (!open || OPENERS[open] !== char) lost("a \"" + char + "\" that closes nothing", index);
            // WHY "}" is not a value: after a block a regular expression may start a statement
            isValueBefore = (char !== "}");
            index++;
            continue;
        }
        if (!/\s/.test(char)) isValueBefore = false;
        index++;
    }
    if (stack.length) lost("\"" + stack[stack.length - 1] + "\" never closed", length);
    return out.join("");
};

// *** WHAT THE KIT DOES TO WINDOW:

const ASSIGNMENT = "\\s*(?:[-+*/%&|^]|\\*\\*|<<|>>>?|&&|\\|\\||\\?\\?)?=(?![=>])";
const NAME = "[A-Za-z_$][\\w$]*";

const findWindowAssignments = function (masked) {
    const names = [];
    const pattern = new RegExp("(?<![\\w$.])window\\s*\\.\\s*(" + NAME + ")" + ASSIGNMENT, "g");
    let match;
    while ((match = pattern.exec(masked))) {
        if (!names.includes(match[1])) names.push(match[1]);
    }
    return names;
};

// WHY: the build knows a name only from "window.NAME ="; a computed or another global object would leak
const checkNoHiddenGlobals = function (masked, fileName) {
    const computed = /(?<![\w$.])window\s*\[/.exec(masked);
    if (computed) fail(fileName + " uses window[...] (line " + masked.slice(0, computed.index).split("\n").length + "): the build can not follow a computed name");
    const other = new RegExp("(?<![\\w$.])globalThis\\s*(?:\\[|\\.\\s*" + NAME + ASSIGNMENT + ")").exec(masked);
    if (other) fail(fileName + " assigns through globalThis (line " + masked.slice(0, other.index).split("\n").length + "): the build follows only window.NAME =");
};

// window.that, window.prevThat, window.previousThat, window.page -> the locals of the bundle; window.NAME of the other
// names the kit gives to window -> GAME_UI_GLOBALS.NAME (read or written: the kit never touches them on window)
const rewriteWindowNames = function (source, masked, windowNames) {
    const counts = {};
    DYNAMIC_NAMES.forEach(function (name) { counts[name] = 0; });
    const names = DYNAMIC_NAMES.concat(windowNames);
    const pattern = new RegExp("(?<![\\w$.])window\\s*\\.\\s*(" + names.join("|") + ")(?![\\w$])", "g");
    let result = "";
    let last = 0;
    let match;
    while ((match = pattern.exec(masked))) {
        const isDynamic = DYNAMIC_NAMES.includes(match[1]);
        result += source.slice(last, match.index) + (isDynamic ? match[1] : GLOBALS_OBJECT + "." + match[1]);
        last = match.index + match[0].length;
        counts[match[1]] = (counts[match[1]] || 0) + 1;
    }
    return { text: result + source.slice(last), counts: counts };
};

// The names a file declares at its top level (they start a line: the kit and src/ indent everything else)
const findTopLevelNames = function (masked) {
    const names = [];
    const pattern = new RegExp("^(?:const|let|var|class|function\\*?|async\\s+function)\\s+(" + NAME + ")", "gm");
    let match;
    while ((match = pattern.exec(masked))) names.push(match[1]);
    return names;
};

const readKitScript = function (relativePath) {
    const fileName = "kit/" + relativePath;
    const source = readKit(relativePath);
    const masked = maskNonCode(source, fileName);
    checkNoHiddenGlobals(masked, fileName);
    return {
        name: fileName,
        source: source,
        masked: masked,
        assigned: findWindowAssignments(masked).filter(function (name) { return !DYNAMIC_NAMES.includes(name); }),
        declared: findTopLevelNames(masked),
    };
};

// The names every script of the kit gives to window, in the order they come
const windowNamesOf = function (scripts) {
    const names = [];
    scripts.forEach(function (file) {
        file.assigned.forEach(function (name) {
            if (!names.includes(name)) names.push(name);
        });
    });
    return names;
};

const rewriteKitScript = function (file, windowNames) {
    const rewritten = rewriteWindowNames(file.source, file.masked, windowNames);
    file.text = rewritten.text;
    file.counts = rewritten.counts;
    // WHY: a window.NAME left in the text would read the page's global, or write one
    const left = new RegExp("(?<![\\w$.])window\\s*\\.\\s*(" + DYNAMIC_NAMES.concat(windowNames).join("|") + ")(?![\\w$])")
        .exec(maskNonCode(file.text, file.name));
    if (left) fail(file.name + ": window." + left[1] + " was not rewritten");
    return file;
};

// *** BASIC.CSS FOR THE LAYER: every selector under .game-ui-root (inside @media too), no body rule, no @font-face
// (no font files are shipped), font-family: opensans -> the font of the layer. Anything else fails the build.

const indexOutside = function (text, wanted, from, to) {
    let quote = "";
    for (let i = from; i < to; i++) {
        const char = text[i];
        if (quote) {
            if (char === "\\") i++;
            else if (char === quote) quote = "";
            continue;
        }
        if (char === "\"" || char === "'") quote = char;
        else if (char === wanted) return i;
    }
    return -1;
};

const splitOutside = function (text, separator) {
    const parts = [];
    let depth = 0;
    let quote = "";
    let start = 0;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (quote) {
            if (char === "\\") i++;
            else if (char === quote) quote = "";
            continue;
        }
        if (char === "\"" || char === "'") quote = char;
        else if (char === "(" || char === "[") depth++;
        else if (char === ")" || char === "]") depth--;
        else if (char === separator && depth === 0) {
            parts.push(text.slice(start, i));
            start = i + 1;
        }
    }
    parts.push(text.slice(start));
    return parts.map(function (part) { return part.trim(); }).filter(Boolean);
};

const scopeSelector = function (selector) {
    if (!/^[.#[]/.test(selector)) fail("basic.css: a selector tools/build.js does not scope: \"" + selector + "\"");
    // WHY the second form: the layer and page.mainBox ARE .basic_box elements; under the descendant form alone they
    //      would lose pointer-events: none and take every click of the game
    return "." + ROOT_CLASS + " " + selector + ", ." + ROOT_CLASS + selector;
};

const processDeclarations = function (body, selectorText) {
    const declarations = [];
    splitOutside(body, ";").forEach(function (declaration) {
        const colon = declaration.indexOf(":");
        if (colon < 1) fail("basic.css: a declaration tools/build.js does not read in \"" + selectorText + "\": " + declaration);
        const property = declaration.slice(0, colon).trim().toLowerCase();
        const value = declaration.slice(colon + 1).trim().replace(/\s+/g, " ");
        if (property === "font") fail("basic.css: the font shorthand in \"" + selectorText + "\" (tools/build.js maps only font-family)");
        if (property !== "font-family") {
            declarations.push(property + ": " + value);
            return;
        }
        if (value === "opensans") {
            declarations.push("font-family: var(" + FONT_VARIABLE + ")");
        } else if (value === "opensans-bold") {
            declarations.push("font-family: var(" + FONT_VARIABLE + ")", "font-weight: " + BOLD_WEIGHT);
        } else {
            fail("basic.css: font-family \"" + value + "\" in \"" + selectorText + "\" (tools/build.js maps only opensans and opensans-bold)");
        }
    });
    return declarations;
};

const processCssBlock = function (text, from, to, isInMedia, rules) {
    let index = from;
    while (index < to) {
        while (index < to && /\s/.test(text[index])) index++;
        if (index >= to) break;
        const open = indexOutside(text, "{", index, to);
        if (open < 0) fail("basic.css: text outside a rule: \"" + text.slice(index, to).trim().slice(0, 60) + "\"");
        const head = text.slice(index, open).trim();
        if (head.startsWith("@")) {
            const name = (/^@([\w-]+)/.exec(head) || [])[1] || "";
            const close = findClosingBrace(text, open, to);
            if (head.includes(";")) fail("basic.css: an at-rule without a block: \"" + head.split(";")[0] + "\"");
            if (name === "font-face") {
                index = close + 1;
                continue;
            }
            if (name !== "media" || isInMedia) fail("basic.css: an at-rule tools/build.js does not handle: \"" + head + "\"");
            const inner = [];
            processCssBlock(text, open + 1, close, true, inner);
            if (inner.length) rules.push(head.replace(/\s+/g, " ") + " {\n" + inner.map(function (rule) { return "    " + rule; }).join("\n") + "\n}");
            index = close + 1;
            continue;
        }
        const close = indexOutside(text, "}", open + 1, to);
        if (close < 0) fail("basic.css: a rule without its end: \"" + head + "\"");
        const body = text.slice(open + 1, close);
        if (indexOutside(body, "{", 0, body.length) >= 0) fail("basic.css: a block inside the rule \"" + head + "\"");
        index = close + 1;
        const selectors = splitOutside(head, ",");
        if (selectors.includes("body")) {
            if (selectors.length > 1) fail("basic.css: body together with other selectors: \"" + head + "\"");
            continue; // WHY: the styles of the body belong to the page of the game
        }
        const declarations = processDeclarations(body, head);
        if (!declarations.length) continue;
        rules.push(selectors.map(scopeSelector).join(", ") + " { " + declarations.join("; ") + "; }");
    }
};

const findClosingBrace = function (text, open, to) {
    let depth = 0;
    let quote = "";
    for (let i = open; i < to; i++) {
        const char = text[i];
        if (quote) {
            if (char === "\\") i++;
            else if (char === quote) quote = "";
            continue;
        }
        if (char === "\"" || char === "'") quote = char;
        else if (char === "{") depth++;
        else if (char === "}") {
            depth--;
            if (depth === 0) return i;
        }
    }
    return fail("basic.css: a block without its end");
};

const FONT_RULES = [
    "." + ROOT_CLASS + " { " + FONT_VARIABLE + ": " + DEFAULT_FONT + "; }",
    "." + ROOT_CLASS + ", ." + ROOT_CLASS + " * { font-family: var(" + FONT_VARIABLE + "); }",
    // WHY !important: basic.js writes font-family: opensans / opensans-bold inline, and no font file is shipped
    "." + ROOT_CLASS + "[style*=\"opensans\"], ." + ROOT_CLASS + " [style*=\"opensans\"] { font-family: var(" + FONT_VARIABLE + ") !important; }",
    "." + ROOT_CLASS + "[style*=\"opensans-bold\"], ." + ROOT_CLASS + " [style*=\"opensans-bold\"] { font-weight: " + BOLD_WEIGHT + " !important; }",
];

const processKitCss = function (css) {
    const text = css.replace(/\/\*[\s\S]*?\*\//g, " ");
    if (text.includes("/*")) fail("basic.css: a comment without its end");
    const rules = [];
    processCssBlock(text, 0, text.length, false, rules);
    if (!rules.length) fail("basic.css: no rules");
    return rules.concat(FONT_RULES);
};

// *** THE PARTS OF THE OUTPUT:

const readBasicVersion = function (basicSource) {
    const version = (/^basic\.version = "([^"]+)";/m.exec(basicSource) || [])[1];
    if (!version) fail("kit/basic/basic.js has no basic.version");
    return version;
};

const checkLayerVersion = function (gameUiSource, version) {
    const found = (/^GameUI\.version = "([^"]+)";/m.exec(gameUiSource) || [])[1];
    if (!found) fail("src/game-ui.js has no line GameUI.version = \"" + version + "\";");
    if (found !== version) fail("src/game-ui.js says GameUI.version = \"" + found + "\" but package.json says " + version);
};

const part = function (title, text) {
    return "// ---- " + title + " ----\n\n" + text.replace(/\s+$/, "") + "\n\n";
};

const makeHeader = function (fileName, version, what, lines) {
    return [
        "/* Bismillah */",
        "",
        "/*",
        "",
        fileName + " - OzdenUI Game v" + version + " (" + what + ")",
        "",
    ].concat(lines, [
        "Made by tools/build.js: never edit this file.",
        "",
        "Started Date: November 2026",
        "Webpage: " + WEBPAGE,
        "",
        COPYRIGHT_LINE,
        "Licensed under the Apache License, Version 2.0",
        "SPDX-License-Identifier: Apache-2.0",
        "",
        "*/",
        "",
    ]).join("\n") + "\n";
};

const LINE_WIDTH = 110;

// A list of names as the lines of an array: "name", "name", ... at most LINE_WIDTH wide
const wrapNames = function (names) {
    const lines = [];
    let line = "   ";
    names.forEach(function (name) {
        const item = " " + JSON.stringify(name) + ",";
        if (line.length + item.length > LINE_WIDTH) {
            lines.push(line);
            line = "   ";
        }
        line += item;
    });
    lines.push(line);
    return lines.join("\n");
};

// The body of the function that makes GameUI in the bundle
const makeFactory = function (kit, sources, cssRules) {
    const kitScripts = [kit.basic].concat(kit.components);
    const declared = new Set();
    kit.components.concat(sources).forEach(function (file) {
        findTopLevelNames(maskNonCode(file.text, file.name)).forEach(function (name) {
            const reserved = DYNAMIC_NAMES.concat(["start", "loop"], NOT_BUNDLED, BUNDLE_NAMES);
            if (reserved.includes(name)) fail(file.name + " declares " + name + ": the bundle keeps that name for itself");
            if (declared.has(name)) fail(file.name + " declares " + name + " again (another file of the bundle has it)");
            declared.add(name);
        });
    });
    const windowNames = windowNamesOf(kitScripts);
    MUST_REWRITE.forEach(function (name) {
        if (!kit.basic.counts[name]) fail("kit/basic/basic.js has no window." + name + " to rewrite: the kit sets it another way now");
    });
    KIT_EXPORTS.forEach(function (name) {
        if (!windowNames.includes(name) && !declared.has(name)) fail("GameUI.kit." + name + " is neither a window name of basic.js nor a name of a component");
    });
    const locals = windowNames.filter(function (name) { return !declared.has(name); });

    return "function () {\n"
        + "\"use strict\";\n\n"
        + "// WHY: basic.js calls a global start() and loop() of the page (its own pages have them); in a game they are the\n"
        + "// game's own, so basic.js finds these empty names first\n"
        + "var start, loop;\n"
        + "// WHY: the kit asks typeof " + NOT_BUNDLED.join(" / typeof ") + "; the bundle has none, and one of the page is not the kit's\n"
        + "var " + NOT_BUNDLED.join(", ") + ";\n\n"
        + "// The dynamic globals of basic.js, kept in the bundle (window.that... of the kit are rewritten to them)\n"
        + "let that = null, prevThat = null, previousThat = null, page;\n\n"
        + "// The names the kit gives to window, kept here instead (window.NAME of the kit is rewritten to " + GLOBALS_OBJECT + ".NAME).\n"
        + "// WHY: the kit never writes or reads a global of the page: one that can not be written (a const property, a getter)\n"
        + "// made the kit throw, and a setter of the page was called with the objects of the kit. The names:\n"
        + wrapNames(windowNames).replace(/,$/, "").split("\n").map(function (line) { return "//" + line.replace(/"/g, ""); }).join("\n") + "\n"
        + "const " + GLOBALS_OBJECT + " = {};\n\n"
        + part(kit.basic.name + " (basic.js v" + kit.basicVersion + "; window." + DYNAMIC_NAMES.join(", window.") + " and window.NAME rewritten)", kit.basic.text)
        + "// The names basic.js gave to " + GLOBALS_OBJECT + ": the components and the layer use these\n"
        + locals.map(function (name) { return "const " + name + " = " + GLOBALS_OBJECT + "." + name + ";"; }).join("\n") + "\n\n"
        + "// basic.js starts once. WHY: attach() starts it when a game attaches before the \"load\" event, and the \"load\"\n"
        + "// listener of basic.js must not make a second page then\n"
        + "const GAME_UI_KIT_START = basic.start;\n"
        + "basic.start = function () {\n"
        + "    if (basic.isReady) return;\n"
        + "    GAME_UI_KIT_START.call(basic);\n"
        + "    // WHY: the main box of basic.js covers the whole window; until the CSS of the layer comes (at the first\n"
        + "    // attach) nothing makes it let the clicks of the page through\n"
        + "    if (page && page.mainBox) page.mainBox.elem.style.pointerEvents = \"none\";\n"
        + "};\n\n"
        + "// basic.css for the layer: every selector under ." + ROOT_CLASS + ", no body rule, no font files (tools/build.js)\n"
        + "const GAME_UI_KIT_CSS = [\n"
        + cssRules.map(function (rule) { return "    " + JSON.stringify(rule) + ","; }).join("\n") + "\n"
        + "].join(\"\\n\");\n\n"
        + kit.components.map(function (file) { return part(file.name, file.text); }).join("")
        + sources.map(function (file) { return part(file.name, file.text); }).join("")
        + "GameUI.bundled = true;\n"
        + "GameUI.kit = {\n"
        + KIT_EXPORTS.map(function (name) { return "    " + name + ": " + name + ","; }).join("\n") + "\n"
        + "};\n"
        + "return GameUI;\n"
        + "}";
};

// WHY: where there is no window (Node, server rendering) basic.js can not run; loading the file must still work
const makeWindowCheck = function (version) {
    return "    const hasWindow = (typeof window === \"object\" && window !== null && typeof document === \"object\");\n"
        + "    const GameUI = hasWindow ? makeGameUI() : {\n"
        + "        version: " + JSON.stringify(version) + ",\n"
        + "        bundled: true,\n"
        + "        kit: null,\n"
        + "        attach: function () { throw new Error(\"GameUI needs a browser\"); },\n"
        + "        extend: function () {},\n"
        + "    };\n";
};

const makeClassicBundle = function (factory, version) {
    return "(function (makeGameUI) {\n"
        + "    \"use strict\";\n"
        + "    // WHY: where there is no window (Node, server rendering) basic.js can not run; loading the file must still work\n"
        + makeWindowCheck(version)
        + "    if (typeof module === \"object\" && module !== null && typeof module.exports === \"object\") module.exports = GameUI;\n"
        + "    if (hasWindow) window.GameUI = GameUI;\n"
        + "})(" + factory + ");\n";
};

const makeModuleBundle = function (factory, version) {
    return "const GameUI = (function (makeGameUI) {\n"
        + "    \"use strict\";\n"
        + "    // WHY: where there is no window (Node, server rendering) basic.js can not run; importing the file must still work\n"
        + makeWindowCheck(version)
        + "    // WHY no window.GameUI: an import gives the name; a module adds no global\n"
        + "    return GameUI;\n"
        + "})(" + factory + ");\n\n"
        + "export default GameUI;\n"
        + "export { GameUI };\n";
};

const makeLayer = function (sources) {
    return "(function () {\n"
        + "\"use strict\";\n\n"
        + sources.map(function (file) { return part(file.name, file.text); }).join("")
        + "// The objects of basic.js and the components of the page (WHY getters: the page may load them after this file)\n"
        + "GameUI.kit = {\n"
        + KIT_EXPORTS.map(function (name) {
            return "    get " + name + "() { return (typeof " + name + " !== \"undefined\") ? " + name + " : undefined; },";
        }).join("\n") + "\n"
        + "};\n"
        + "window.GameUI = GameUI;\n"
        + "GameUI.bundled = false;\n"
        + "})();\n";
};

const minify = async function (code, version, basicVersion) {
    let terser;
    try {
        terser = require("terser");
    } catch (error) {
        fail("terser is not installed: npm install");
    }
    const preamble = "/* Bismillah */\n/*! ozdenui-game v" + version + " | " + COPYRIGHT + " | Apache-2.0 | " + WEBPAGE
        + " | includes basic.js v" + basicVersion + " */";
    const result = await terser.minify(code, {
        ecma: 2020,
        // WHY pure_getters false: basic.js reads a property for its side effect (void elem.offsetWidth: a reflow)
        compress: { pure_getters: false, passes: 2 },
        mangle: true,
        format: { comments: false, preamble: preamble },
    });
    return result.code + "\n";
};

// WHY: a name declared twice in the one function of the bundle is a SyntaxError only when the page loads it
const checkSyntax = function (fileName, code) {
    try {
        new vm.Script(code, { filename: fileName });
    } catch (error) {
        fail(fileName + " is not valid JavaScript: " + error.message);
    }
};

// *** THE TYPES: src/game-ui.d.ts ends with its module exports (export default...); dist/ gets one file for require()
// and one for import (package.json "exports": types under "require" and under "import")

const TYPES_EXPORTS = [
    "import GameUIExport = GameUI;",
    "export default GameUIExport;",
    "export { GameUIExport as GameUI };",
    "export type { GameUICore };",
].join("\n") + "\n";

const makeTypes = function (source, version) {
    const text = source.replace(/\r\n/g, "\n");
    if (!text.endsWith("\n" + TYPES_EXPORTS)) {
        fail("src/" + SRC_TYPES + " does not end with its module exports as tools/build.js knows them:\n" + TYPES_EXPORTS);
    }
    const declarations = text.slice(0, text.length - TYPES_EXPORTS.length);
    const forRequire = declarations
        + "// WHY export =: dist/game-ui.js sets module.exports = GameUI, so require() gives GameUI itself (the types for\n"
        + "// import are dist/game-ui.d.mts: export default)\n"
        + "import GameUIExport = GameUI;\n"
        + "export = GameUIExport;\n";
    const forImport = makeHeader("game-ui.d.mts", version, "the types for import", [
        "The types of import GameUI from \"ozdenui-game\" (and import { GameUI }). The declarations are in game-ui.d.ts",
        "(the types of require() and of the classic script): a reference, so a program with both has them once.",
        "",
    ]) + "/// <reference path=\"./game-ui.d.ts\" />\n\n" + TYPES_EXPORTS;
    return { "game-ui.d.ts": forRequire, "game-ui.d.mts": forImport };
};

// *** THE BUILD:

const build = async function () {
    const packageInfo = JSON.parse(readText(path.join(ROOT, "package.json")));
    const version = packageInfo.version;
    const kitVersion = readKitVersion();
    const basic = readKitScript(KIT_BASIC);
    const components = KIT_COMPONENTS.map(readKitScript);
    const windowNames = windowNamesOf([basic].concat(components));
    const kit = {
        basic: rewriteKitScript(basic, windowNames),
        basicVersion: readBasicVersion(basic.source),
        components: components.map(function (file) { return rewriteKitScript(file, windowNames); }),
    };
    const sources = readSources();
    checkLayerVersion(sources[0].text, version);
    const cssRules = processKitCss(readKit(KIT_CSS));
    const css = cssRules.join("\n");
    const factory = makeFactory(kit, sources, cssRules);

    const componentNames = KIT_COMPONENTS.map(function (file) { return path.basename(file); }).join(", ");
    const bundleLines = [
        "Menus, pause, settings, a HUD and dialogue boxes for web games, in a layer over the canvas. Mouse, touch,",
        "keyboard and gamepad on every screen.",
        "",
        "This file holds, in one function: basic.js v" + kit.basicVersion + " and the components " + componentNames,
        "of OzdenUI (the js-components repository, commit " + kitVersion.short + "), then the layer (" + sources.map(function (file) { return file.name; }).join(", ") + ").",
        "The kit never writes a global of the page: the only one this file defines is GameUI.",
        "",
    ];
    const bundle = makeHeader("game-ui.js", version, "the bundle", bundleLines) + makeClassicBundle(factory, version);
    const moduleBundle = makeHeader("game-ui.mjs", version, "the bundle as an ES module", bundleLines) + makeModuleBundle(factory, version);
    const layer = makeHeader("game-ui-layer.js", version, "only the layer", [
        "The layer without basic.js and the components: for a page that loads basic.js (v" + kit.basicVersion + " or newer),",
        "smart-button.js, slider.js and toggle.js itself (Ex: a game made with basic.js). It uses the globals of the page.",
        "",
    ]) + makeLayer(sources);

    checkSyntax("dist/game-ui.js", bundle);
    checkSyntax("dist/game-ui-layer.js", layer);
    checkSyntax("dist/game-ui.mjs (as a script)", moduleBundle.replace(/^export .*$/gm, ""));
    const minified = await minify(bundle, version, kit.basicVersion);
    checkSyntax("dist/game-ui.min.js", minified);

    const outputs = {
        "game-ui.js": bundle,
        "game-ui.mjs": moduleBundle,
        "game-ui.min.js": minified,
        "game-ui-layer.js": layer,
    };
    const typesFile = path.join(SRC, SRC_TYPES);
    if (fs.existsSync(typesFile)) Object.assign(outputs, makeTypes(fs.readFileSync(typesFile, "utf8"), version));
    return { outputs: outputs, css: css, kit: kit, kitVersion: kitVersion, version: version };
};

const formatSize = function (bytes) {
    return (bytes / KB).toFixed(1).padStart(7) + " KB";
};

const printReport = function (result) {
    const outputs = result.outputs;
    const counts = result.kit.basic.counts;
    const gzip = zlib.gzipSync(Buffer.from(outputs["game-ui.min.js"]), { level: GZIP_LEVEL }).length;
    console.log("OzdenUI Game v" + result.version + ": basic.js v" + result.kit.basicVersion + " (kit " + result.kitVersion.short + ")");
    console.log("  dist/game-ui.js         " + formatSize(Buffer.byteLength(outputs["game-ui.js"])) + "  (raw)");
    console.log("  dist/game-ui.min.js     " + formatSize(Buffer.byteLength(outputs["game-ui.min.js"])) + "  (min), " + formatSize(gzip).trim() + " (min + gzip)");
    console.log("  dist/game-ui.mjs        " + formatSize(Buffer.byteLength(outputs["game-ui.mjs"])));
    console.log("  dist/game-ui-layer.js   " + formatSize(Buffer.byteLength(outputs["game-ui-layer.js"])));
    console.log("  GAME_UI_KIT_CSS         " + formatSize(Buffer.byteLength(result.css)));
    if (outputs["game-ui.d.ts"]) console.log("  dist/game-ui.d.ts       " + formatSize(Buffer.byteLength(outputs["game-ui.d.ts"])) + "  (+ game-ui.d.mts for import)");
    console.log("  rewritten in basic.js: " + DYNAMIC_NAMES.map(function (name) { return "window." + name + " x" + counts[name]; }).join(", "));
};

const main = async function () {
    const isCheck = process.argv.includes("--check");
    const unknown = process.argv.slice(2).filter(function (arg) { return arg !== "--check"; });
    if (unknown.length) fail("unknown argument " + unknown.join(" ") + " (usage: node tools/build.js [--check])");
    const result = await build();
    const names = Object.keys(result.outputs);
    if (isCheck) {
        const differing = names.filter(function (name) {
            const file = path.join(DIST, name);
            return !fs.existsSync(file) || fs.readFileSync(file, "utf8") !== result.outputs[name];
        });
        if (differing.length) {
            console.log("dist/ is not the build of kit/ and src/: " + differing.map(function (name) { return "dist/" + name; }).join(", ") + " (npm run build)");
            process.exitCode = 1;
            return;
        }
        console.log("dist/ is the build of kit/ and src/ (" + names.length + " files)");
        return;
    }
    fs.mkdirSync(DIST, { recursive: true });
    names.forEach(function (name) {
        fs.writeFileSync(path.join(DIST, name), result.outputs[name]);
    });
    printReport(result);
};

// WHY the exports: the tests read the scanner and the CSS of the build without writing dist/
module.exports = { build, maskNonCode, findWindowAssignments, processKitCss, BuildError };

if (require.main === module) {
    main().catch(function (error) {
        if (error instanceof BuildError) {
            console.error("build.js: " + error.message);
        } else {
            console.error(error);
        }
        process.exitCode = 1;
    });
}
