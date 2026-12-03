/* Bismillah */

/*

types.test.js - OzdenUI Game v0.1 (the checks of src/game-ui.d.ts: it compiles, it fits the examples, it names the API)

node test/types/types.test.js     (test/run.js types runs it)
- tsc --noEmit over test/types/usage.ts (a module that uses every part of the API, with the mistakes the types must
  catch under @ts-expect-error) and global.ts (a classic script: the global GameUI), strict (test/types/tsconfig.json).
- THE PACKAGE: test/types/package/ imports "ozdenui-game" as a user does (through package.json "exports"): import.mts
  and bundler.ts get dist/game-ui.d.mts (export default), require.cts and require.cjs dist/game-ui.d.ts (export =).
- tsc --checkJs over the JavaScript of every example (its .js files and the inline scripts of its index.html, at their
  own line numbers), with the d.ts and engines.d.ts (the engines as any): an error of the API there (its words name a
  type of the d.ts, or a wrong number of arguments on a line that calls the API) fails; the other notes of tsc on the
  game's own code (the DOM of plain JavaScript) are only counted.
- THE NAMES: every name the d.ts declares on GameUI, ui, ui.hud, the objects the makers return, the settings, a screen,
  core, the kit, the themes, the texts and the events is there at run time (dist/game-ui.js in Chrome), and every
  public name there at run time is declared. The option names of every maker (the lists of src/screens.js, hud.js,
  dialogue.js and of the core) are the members of their interface, both ways.
It prints "ok <name>" / "not ok <name> - <problem>" and exits 1 on a failure. It needs typescript (npm install) and,
for the names, dist/ (npm run build) and Chrome.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const os = require("os");
const vm = require("vm");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const TYPES_FILE = path.join(ROOT, "src", "game-ui.d.ts");
const ENGINES_FILE = path.join(__dirname, "engines.d.ts");
const TSC = path.join(ROOT, "node_modules", "typescript", "bin", "tsc");
const EXAMPLES_FOLDER = path.join(ROOT, "examples");
const TSC_TIMEOUT_MS = 120000;
const SHOWN_ERRORS = 6;
// WHY not strict: the examples are plain JavaScript; what is checked is their use of the API, not the nulls of the DOM
const CHECK_JS_OPTIONS = ["--noEmit", "--allowJs", "--checkJs", "--strict", "false", "--target", "ES2022", "--lib", "ES2022,DOM",
    "--module", "ESNext", "--moduleResolution", "bundler", "--types", "", "--pretty", "false"];
// An error with no type in its words that is still of the API: a wrong number of arguments on a line that calls it
const API_CALL_CODES = ["TS2554", "TS2555"];
const API_CALL_LINE = /\bGameUI\b|\bui\.|\.hud\./;

let failures = 0;
const report = function (name, problems) {
    const list = problems.filter(Boolean);
    if (list.length) {
        failures++;
        console.log("not ok " + name + " - " + list.join("; ").replace(/\s+/g, " "));
    } else {
        console.log("ok " + name);
    }
};

const runTsc = function (args) {
    const result = spawnSync(process.execPath, [TSC].concat(args), { cwd: ROOT, encoding: "utf8", timeout: TSC_TIMEOUT_MS });
    const output = (String(result.stdout || "") + String(result.stderr || "") + (result.error ? result.error.message : "")).trim();
    return { code: result.status, lines: output ? output.split(/\r?\n/) : [] };
};

const shownErrors = function (lines, rename) {
    const errors = lines.filter(function (line) { return /error TS\d+/.test(line); }).map(rename || function (line) { return line; });
    const shown = errors.slice(0, SHOWN_ERRORS);
    if (errors.length > shown.length) shown.push("... " + (errors.length - shown.length) + " more");
    return shown.length ? shown : lines.slice(0, SHOWN_ERRORS);
};

// *** THE D.TS AS THE EDITOR READS IT

if (!fs.existsSync(TSC)) {
    report("typescript is installed", ["node_modules/typescript is missing: npm install"]);
    process.exit(1);
}

const usage = runTsc(["-p", path.join("test", "types", "tsconfig.json"), "--pretty", "false"]);
report("tsc --noEmit (strict): test/types/usage.ts and global.ts use every part of the API, the mistakes are caught", usage.code === 0 ? [] : shownErrors(usage.lines));

// *** THE TYPES OF THE PACKAGE: "ozdenui-game" resolved through package.json "exports" (the name of the package from
// inside it), to dist/game-ui.d.mts for an import and dist/game-ui.d.ts for require(). WHY: one d.ts with export default
// told a require() user GameUI.default, which is undefined (module.exports = GameUI)

const PACKAGE_TYPES = path.join("test", "types", "package");
const STRICT_OPTIONS = ["--noEmit", "--strict", "--target", "ES2022", "--lib", "ES2022,DOM", "--types", "", "--pretty", "false"];
if (!fs.existsSync(path.join(ROOT, "dist", "game-ui.d.mts"))) {
    report("the types of the package: dist/ has game-ui.d.ts and game-ui.d.mts", ["dist/game-ui.d.mts is missing: npm run build"]);
} else {
    const nodeModules = runTsc(STRICT_OPTIONS.concat(["--module", "nodenext", "--moduleResolution", "nodenext", "--allowJs", "--checkJs",
        path.join(PACKAGE_TYPES, "import.mts"), path.join(PACKAGE_TYPES, "require.cts"), path.join(PACKAGE_TYPES, "require.cjs")]));
    report("the package in Node (module nodenext): import GameUI from, import GameUI = require(), and const GameUI = require() in JavaScript",
        nodeModules.code === 0 ? [] : shownErrors(nodeModules.lines));
    const bundler = runTsc(STRICT_OPTIONS.concat(["--module", "esnext", "--moduleResolution", "bundler", path.join(PACKAGE_TYPES, "bundler.ts")]));
    report("the package in a bundler (moduleResolution bundler): import GameUI from \"ozdenui-game\"", bundler.code === 0 ? [] : shownErrors(bundler.lines));
}

// *** THE EXAMPLES (checkJs)

// The inline scripts of a page as .js files whose lines are the lines of the page (blank lines before them)
const inlineScriptsOf = function (pageFile, folder) {
    const text = fs.readFileSync(pageFile, "utf8");
    const files = [];
    const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let match;
    while ((match = pattern.exec(text))) {
        const attributes = match[1];
        if (/\bsrc\s*=/.test(attributes) || !match[2].trim()) continue;
        const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attributes) || [])[1];
        if (type && !/^(module|text\/javascript|application\/javascript)$/i.test(type)) continue;
        const bodyStart = match.index + match[0].indexOf(">") + 1;
        const linesBefore = text.slice(0, bodyStart).split("\n").length - 1;
        const file = path.join(folder, "inline-" + files.length + ".js");
        fs.writeFileSync(file, "\n".repeat(linesBefore) + match[2]);
        files.push(file);
    }
    return files;
};

const exampleScripts = function (exampleFolder) {
    const found = [];
    const walk = function (folder) {
        fs.readdirSync(folder, { withFileTypes: true }).forEach(function (entry) {
            const full = path.join(folder, entry.name);
            if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules") walk(full);
            else if (/\.m?js$/.test(entry.name)) found.push(full);
        });
    };
    walk(exampleFolder);
    return found.sort();
};

// The names of the types of the d.ts: an error that names one of them is an error of the API
const API_TYPE_NAMES = (function () {
    const text = fs.readFileSync(TYPES_FILE, "utf8");
    const names = new Set(["GameUICore"]);
    (text.match(/^\s*(?:interface|type)\s+\w+/gm) || []).forEach(function (line) { names.add(line.trim().split(/\s+/)[1]); });
    return Array.from(names);
})();
const API_TYPE_IN_WORDS = new RegExp("'(?:[^']*[ |(<])?(?:keyof )?(?:GameUI\\.)?(?:" + API_TYPE_NAMES.join("|") + ")(?:<[^']*>)?(?:[ |)>\\[][^']*)?'");

// The diagnostics of tsc: { file, line, code, text } (the indented lines under one belong to it)
const readDiagnostics = function (lines) {
    const found = [];
    lines.forEach(function (line) {
        const match = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/.exec(line);
        if (match) found.push({ file: path.resolve(ROOT, match[1]), line: Number(match[2]), column: Number(match[3]), code: match[4], text: match[5] });
        else if (found.length && /^\s/.test(line)) found[found.length - 1].text += " " + line.trim();
        else if (line.trim()) found.push({ file: "", line: 0, column: 0, code: "", text: line.trim() });
    });
    return found;
};

const isOfTheApi = function (diagnostic, sourceLines) {
    if (!diagnostic.file) return true; // WHY: an error of tsc itself (an option, a missing file)
    if (API_TYPE_IN_WORDS.test(diagnostic.text)) return true;
    return API_CALL_CODES.includes(diagnostic.code) && API_CALL_LINE.test(sourceLines(diagnostic) || "");
};

const examples = fs.existsSync(EXAMPLES_FOLDER) ? fs.readdirSync(EXAMPLES_FOLDER).filter(function (name) {
    return fs.existsSync(path.join(EXAMPLES_FOLDER, name, "index.html"));
}).sort() : [];
const inlineFolder = fs.mkdtempSync(path.join(os.tmpdir(), "ozdenui-game-types-"));
examples.forEach(function (name) {
    const folder = path.join(EXAMPLES_FOLDER, name);
    const ownFolder = path.join(inlineFolder, name);
    fs.mkdirSync(ownFolder);
    const pageFile = path.join(folder, "index.html");
    const inline = inlineScriptsOf(pageFile, ownFolder);
    const files = exampleScripts(folder).concat(inline);
    if (!files.length) return;
    const checked = runTsc(CHECK_JS_OPTIONS.concat([TYPES_FILE, ENGINES_FILE]).concat(files));
    // WHY by the name: tsc prints the temp folder by another path (/var or /private/var on macOS)
    const shownFile = function (file) {
        return /^inline-\d+\.js$/.test(path.basename(file)) ? pageFile : file;
    };
    const sourceLines = function (diagnostic) {
        try {
            return fs.readFileSync(shownFile(diagnostic.file), "utf8").split(/\r?\n/)[diagnostic.line - 1];
        } catch (error) {
            return "";
        }
    };
    const diagnostics = readDiagnostics(checked.lines);
    const ofTheApi = diagnostics.filter(function (diagnostic) { return isOfTheApi(diagnostic, sourceLines); });
    const others = diagnostics.length - ofTheApi.length;
    const shown = ofTheApi.slice(0, SHOWN_ERRORS).map(function (diagnostic) {
        if (!diagnostic.file) return diagnostic.text;
        return path.relative(ROOT, shownFile(diagnostic.file)) + ":" + diagnostic.line + ":" + diagnostic.column + " " + diagnostic.code + " " + diagnostic.text;
    });
    if (ofTheApi.length > shown.length) shown.push("... " + (ofTheApi.length - shown.length) + " more");
    const counts = files.length + (files.length === 1 ? " script" : " scripts") + (others ? "; " + others + " other notes of tsc on the game's own code, not of the API" : "");
    report("tsc --checkJs examples/" + name + ": the API is used as the d.ts says (" + counts + ")", shown);
});

// THE SELF-TEST of the check of the examples: the mistakes of a probe are errors of the API, the DOM is not
const PROBE_LINES = [
    "const ui = GameUI.attach(document.getElementById(\"game\"), { widht: 1280 });",
    "ui.storage.lod(\"best\");",
    "ui.menu(\"title\", { items: [\"quit\"] });",
    "ui.hud.bar({ corner: \"middle\" });",
    "ui.on(\"paused\", function () {});",
    "ui.confirm(\"Quit?\", 2);",
    "document.getElementById(\"game\").getContext(\"2d\");",
];
const probeFile = path.join(inlineFolder, "probe.js");
fs.writeFileSync(probeFile, PROBE_LINES.join("\n") + "\n");
const probeDiagnostics = readDiagnostics(runTsc(CHECK_JS_OPTIONS.concat([TYPES_FILE, ENGINES_FILE, probeFile])).lines);
const probeOfTheApi = probeDiagnostics.filter(function (diagnostic) {
    return isOfTheApi(diagnostic, function (found) { return PROBE_LINES[found.line - 1]; });
}).map(function (diagnostic) { return diagnostic.line; });
const probeProblems = [];
[1, 2, 3, 4, 5, 6].forEach(function (line) {
    if (!probeOfTheApi.includes(line)) probeProblems.push("the mistake of line " + line + " (" + PROBE_LINES[line - 1] + ") is not an error of the API");
});
if (probeOfTheApi.includes(7)) probeProblems.push("a note on the DOM (line 7) was taken for an error of the API");
report("the check of the examples finds the mistakes of the API and leaves the DOM out (self-test)", probeProblems);
fs.rmSync(inlineFolder, { recursive: true, force: true });

// *** THE NAMES THE D.TS DECLARES (its interfaces: one member per line, comments on their own lines)

// -> { Name: { bases, members } }; an interface it can not read (its brace not at the end of its line) is in unread
const readInterfaces = function (text) {
    const code = text.replace(/\/\*[\s\S]*?\*\//g, function (comment) { return comment.replace(/[^\n]/g, " "); }).replace(/\/\/[^\n]*/g, "");
    const interfaces = {};
    const unread = [];
    let current = null;
    let depth = 0;
    code.split("\n").forEach(function (line) {
        if (!current) {
            const start = /^\s*interface\s+(\w+)(?:<[^>]*>)?(?:\s+extends\s+([^{]+))?\s*\{\s*$/.exec(line);
            if (!start && /^\s*interface\s+\w+/.test(line)) unread.push(line.trim().split(/\s+/)[1]);
            if (!start) return;
            const bases = start[2] ? start[2].split(",").map(function (base) { return base.trim().replace(/<.*$/, "").replace(/^GameUI\./, ""); }) : [];
            current = { bases: bases, members: [] };
            interfaces[start[1]] = current;
            depth = 1;
            return;
        }
        if (depth === 1) {
            const member = /^\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)\??\s*[:(<]/.exec(line);
            if (member && !current.members.includes(member[1])) current.members.push(member[1]);
        }
        depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
        if (depth <= 0) current = null;
    });
    Object.defineProperty(interfaces, "unread", { value: unread });
    return interfaces;
};

const interfaces = readInterfaces(fs.readFileSync(TYPES_FILE, "utf8"));
const declared = function (name) {
    const found = interfaces[name];
    if (!found) throw new Error("the d.ts has no interface " + name);
    return found.bases.reduce(function (all, base) {
        if (!interfaces[base]) return all;
        return all.concat(declared(base).filter(function (member) { return !all.includes(member); }));
    }, found.members.slice());
};

// THE SELF-TEST of the reader: members, members of a base, a generic member, no member of an inline object type
const readerProblems = [];
const probeInterfaces = readInterfaces([
    "interface Base {",
    "    /** a { brace } in a comment */",
    "    shared: number;",
    "}",
    "interface OneLine { lost: number; }",
    "interface Probe<T = string> extends Base, Other<T> {",
    "    /** One { */",
    "    plain: number;",
    "    readonly fixed?: string;",
    "    method<K extends string>(name: K): void;",
    "    nested: { inner: number; deeper: { deepest: string } };",
    "    [key: string]: any;",
    "}",
].join("\n"));
const probeMembers = (probeInterfaces.Probe || { members: [] }).members.join(",");
if (probeMembers !== "plain,fixed,method,nested") readerProblems.push("the members of a probe are " + JSON.stringify(probeMembers));
if (!probeInterfaces.Base || probeInterfaces.Probe.bases.join(",") !== "Base,Other") readerProblems.push("the bases of a probe are wrong");
if (probeInterfaces.unread.join(",") !== "OneLine") readerProblems.push("an interface on one line is not told");
if (interfaces.unread.length) readerProblems.push("the d.ts has interfaces on one line (write one member per line): " + interfaces.unread.join(", "));
if (declared("UI").length < 40 || !declared("Hud").includes("elem") || !declared("ScreenOptions").includes("onOpen")) readerProblems.push("the d.ts read wrong: UI has " + declared("UI").length + " members");
report("the reader of the d.ts finds members, bases and nothing of an inline type (self-test)", readerProblems);

const compare = function (what, declaredNames, runtimeNames, isRuntimeOnlyExtra) {
    const missing = declaredNames.filter(function (name) { return !runtimeNames.all.includes(name); });
    const undeclared = (isRuntimeOnlyExtra ? runtimeNames.own : runtimeNames.all).filter(function (name) { return !declaredNames.includes(name); });
    report(what, [
        missing.length ? "declared, not at run time: " + missing.join(", ") : "",
        undeclared.length ? "at run time, not declared: " + undeclared.join(", ") : "",
    ]);
};

// *** THE OPTION NAMES OF THE MAKERS (the lists of src/, read by running their constants in a sandbox)

const constantsOf = function (file) {
    const text = fs.readFileSync(path.join(ROOT, "src", file), "utf8");
    const sandbox = {};
    vm.createContext(sandbox);
    const pattern = /^ {4}const ([A-Z][A-Z0-9_]*) = ([\s\S]*?);\s*(?:\/\/[^\n]*)?\n/gm;
    let match;
    while ((match = pattern.exec(text))) {
        try {
            sandbox[match[1]] = vm.runInContext("(" + match[2] + ")", sandbox);
        } catch (error) {
            // WHY: a constant made from a function of the layer; the lists of option names are plain values
        }
    }
    return sandbox;
};

const OPTION_LISTS = [
    { file: "screens.js", list: "MENU_KEYS", type: "MenuOptions" },
    { file: "screens.js", list: "PAUSE_KEYS", type: "PauseMenuOptions" },
    { file: "screens.js", list: "ITEM_KEYS", type: "MenuItemObject" },
    { file: "screens.js", list: "ITEM_WORDS", type: "MenuItemWord", isWords: true },
    { file: "screens.js", list: "SETTINGS_KEYS", type: "SettingsOptions" },
    { file: "screens.js", list: "ROW_KEYS.slider", type: "SliderRow" },
    { file: "screens.js", list: "ROW_KEYS.toggle", type: "ToggleRow" },
    { file: "screens.js", list: "ROW_KEYS.choice", type: "ChoiceRow" },
    { file: "screens.js", list: "ROW_KEYS.fullscreen", type: "FullscreenRow" },
    { file: "screens.js", list: "ROW_KEYS.button", type: "ButtonRow" },
    { file: "screens.js", list: "ROW_KEYS.heading", type: "HeadingRow" },
    { file: "screens.js", list: "OPTION_KEYS", type: "ChoiceOption" },
    { file: "screens.js", list: "CONFIRM_KEYS", type: "ConfirmOptions" },
    { file: "screens.js", list: "TEXT_KEYS", type: "TextOptions" },
    { file: "screens.js", list: "BUTTON_KEYS", type: "ButtonOptions" },
    { file: "screens.js", list: "SLIDER_KEYS", type: "SliderOptions" },
    { file: "screens.js", list: "TOGGLE_KEYS", type: "ToggleOptions" },
    { file: "screens.js", list: "CHOICE_KEYS", type: "ChoiceOptions" },
    { file: "hud.js", list: "BAR_OPTIONS", type: "HudBarOptions" },
    { file: "hud.js", list: "COUNTER_OPTIONS", type: "HudCounterOptions" },
    { file: "hud.js", list: "TIMER_OPTIONS", type: "HudTimerOptions" },
    { file: "hud.js", list: "RING_OPTIONS", type: "HudRingOptions" },
    { file: "hud.js", list: "TEXT_OPTIONS", type: "HudTextOptions" },
    { file: "hud.js", list: "BUTTON_OPTIONS", type: "HudButtonOptions" },
    { file: "hud.js", list: "NOTICE_OPTIONS", type: "HudNoticeOptions" },
    { file: "hud.js", list: "CORNER_NAMES", type: "Corner", isWords: true },
    { file: "hud.js", list: "TONES", type: "HudNoticeOptions.tone", isWords: true },
    { file: "dialogue.js", list: "OPTIONS", type: "DialogueOptions" },
    { file: "dialogue.js", list: "PAGE_KEYS", type: "DialoguePage" },
    { file: "dialogue.js", list: "CHOICE_KEYS", type: "DialogueChoice" },
];

// The words of a union type of the d.ts ("a" | "b"), or of the type of a member (Interface.member)
const wordsOf = function (typeName) {
    const text = fs.readFileSync(TYPES_FILE, "utf8");
    const [owner, member] = typeName.split(".");
    const pattern = member
        ? new RegExp("interface " + owner + "\\b[\\s\\S]*?\\n\\s*" + member + "\\??: ([^;]+);")
        : new RegExp("type " + owner + "\\b[^=]*= ([^;]+);");
    const found = pattern.exec(text);
    return found ? (found[1].match(/"[^"]*"/g) || []).map(function (word) { return word.slice(1, -1); }) : [];
};

const sources = {};
OPTION_LISTS.forEach(function (entry) {
    sources[entry.file] = sources[entry.file] || constantsOf(entry.file);
    const value = entry.list.split(".").reduce(function (object, key) { return object && object[key]; }, sources[entry.file]);
    const names = Array.isArray(value) ? value : (value && typeof value === "object" ? Object.keys(value) : null);
    const what = "the options of src/" + entry.file + " " + entry.list + " are " + entry.type + " (both ways)";
    if (!names) {
        report(what, ["src/" + entry.file + " has no list " + entry.list + " (renamed? change OPTION_LISTS)"]);
        return;
    }
    let declaredNames;
    try {
        declaredNames = entry.isWords ? wordsOf(entry.type) : declared(entry.type);
    } catch (error) {
        report(what, [error.message]);
        return;
    }
    compare(what, declaredNames, { all: names, own: names }, false);
});

// *** THE NAMES AT RUN TIME (dist/game-ui.js in Chrome)

// In the page: the names of every public object. all: every name it has (with its prototypes); own: the names the
// layer added to an object of basic.js (beyond a plain Box or group)
const runtimeNamesInPage = function () {
    const namesOf = function (object) {
        const names = new Set();
        for (let current = object; current && current !== Object.prototype && current !== Function.prototype; current = Object.getPrototypeOf(current)) {
            Object.getOwnPropertyNames(current).forEach(function (name) { names.add(name); });
        }
        return Array.from(names).filter(function (name) { return name !== "constructor"; });
    };
    const plain = function (object) {
        const names = Object.keys(object);
        return { all: names, own: names };
    };
    const added = function (object, base) {
        const baseNames = new Set(namesOf(base));
        const all = namesOf(object);
        return { all: all, own: all.filter(function (name) { return !baseNames.has(name); }) };
    };
    let core = null;
    GameUI.extend(function (ui, givenCore) { core = givenCore; });
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    document.body.appendChild(canvas);
    const ui = GameUI.attach(canvas, { id: "types-check" });
    const kit = GameUI.kit;
    const box = kit.createIn(ui.stage, function () { return kit.Box(0, 0, 10, 10); });
    const group = kit.createIn(ui.stage, function () {
        const made = kit.HGroup({ width: 10, height: 10 });
        kit.endGroup();
        return made;
    });
    const settings = ui.settings({ items: [{ type: "toggle", key: "shake", text: "Shake" }] });
    ui.menu("types-menu", { items: [] });
    const screen = ui.open("types-menu", { score: 1 });
    let parts = null;
    ui.screen("types-parts", function () {
        parts = { slider: ui.slider({ text: "S" }), toggle: ui.toggle({ text: "T" }), choice: ui.choice({ text: "C", options: ["a", "b"] }) };
    });
    ui.open("types-parts");
    const result = {
        Static: plain(GameUI),
        UI: plain(ui),
        Hud: added(ui.hud, box),
        KitObject: { all: namesOf(box), own: [] }, // WHY no own: its index signature declares every prop of basic.js
        HudBar: plain(ui.hud.bar({})),
        HudCounter: plain(ui.hud.counter({})),
        HudTimer: plain(ui.hud.timer({})),
        HudRing: plain(ui.hud.ring({})),
        HudText: plain(ui.hud.text({})),
        HudButton: plain(ui.hud.button({ text: "B" })),
        Settings: plain(settings),
        Screen: plain(screen),
        Storage: plain(ui.storage),
        Fullscreen: plain(ui.fullscreen),
        Point: plain(ui.toDesign(0, 0)),
        GameUICore: plain(core),
        Kit: plain(GameUI.kit),
        "Theme (ui.theme)": plain(ui.theme),
        "Theme (GameUI.THEMES.dark)": plain(GameUI.THEMES.dark),
        "Theme (GameUI.THEMES.light)": plain(GameUI.THEMES.light),
        "Texts (ui.texts)": plain(ui.texts),
        "Texts (GameUI.TEXTS.en)": plain(GameUI.TEXTS.en),
        "Texts (GameUI.TEXTS.tr)": plain(GameUI.TEXTS.tr),
        "Events (GameUI.EVENTS)": { all: GameUI.EVENTS.slice(), own: GameUI.EVENTS.slice() },
        "AttachOptions (GameUI.OPTIONS)": plain(GameUI.OPTIONS),
        "ScreenOptions (GameUI.SCREEN_OPTIONS)": plain(GameUI.SCREEN_OPTIONS),
        "SliderPart": added(parts.slider, group),
        "TogglePart": added(parts.toggle, group),
        "ChoicePart": added(parts.choice, group),
    };
    ui.detach();
    return result;
};

// The names the layer adds to an object of basic.js that are not the API: the private names of basic.js (_name)
const isPrivateName = function (name) {
    return name.startsWith("_");
};

// Objects of basic.js: only the names the layer added must be declared
const OWN_ONLY = new Set(["Hud", "SliderPart", "TogglePart", "ChoicePart"]);

const checkRuntimeNames = async function () {
    const bundle = path.join(ROOT, "dist", "game-ui.js");
    if (!fs.existsSync(bundle)) {
        report("the names at run time: dist/game-ui.js is there", ["it is missing: npm run build"]);
        return;
    }
    const puppeteer = require("puppeteer-core");
    const { findBrowser } = require(path.join(ROOT, "bin", "game-ui.js"));
    const { startServer } = require(path.join(ROOT, "test", "server.js"));
    const server = await startServer({ root: ROOT });
    const args = (process.platform === "linux") ? ["--no-sandbox"] : [];
    const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true, args: args });
    const pageProblems = [];
    let runtime = null;
    try {
        const page = await browser.newPage();
        page.on("console", function (message) {
            // WHY: the browser asks for /favicon.ico by itself
            if (/\/favicon\.ico$/.test(message.location().url || "")) return;
            if (message.type() === "error" || message.type() === "warn") pageProblems.push("console." + message.type() + ": " + message.text());
        });
        page.on("pageerror", function (error) { pageProblems.push("page error: " + error.message); });
        await page.goto(server.url + "test/server.js", { waitUntil: "load" }); // WHY: any page of the server (its origin for localStorage)
        await page.setContent("<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head><body></body></html>");
        await page.addScriptTag({ url: server.url + "dist/game-ui.js" });
        runtime = await page.evaluate(runtimeNamesInPage);
    } finally {
        await browser.close().catch(function () {});
        await server.close();
    }
    report("the page of the names gives no error or warning", pageProblems);
    Object.keys(runtime).forEach(function (key) {
        const typeName = key.split(" ")[0];
        let declaredNames;
        try {
            declaredNames = declared(typeName);
        } catch (error) {
            report("the names of " + key, [error.message]);
            return;
        }
        const names = runtime[key];
        const own = names.own.filter(function (name) { return !isPrivateName(name); });
        compare("the names of " + key + ": declared = at run time", declaredNames, { all: names.all, own: own }, OWN_ONLY.has(typeName) || typeName === "KitObject");
    });
};

checkRuntimeNames().catch(function (error) {
    report("the names at run time", [error && error.message ? error.message : String(error)]);
}).then(function () {
    process.exitCode = failures ? 1 : 0;
});
