#!/usr/bin/env node
/* Bismillah */

/*

game-ui.js - OzdenUI Game v0.1 (the command line of the package: agents, look, --version, help)

npx ozdenui-game agents [file] [--print]
    Writes the rules of ozdenui-game for an AI assistant (AGENTS.md of the package, read at run time) into file
    (default AGENTS.md; CLAUDE.md for Claude Code) between two marks. A file that exists keeps every line of its own
    outside the marks; the next run writes only the part between them again. Prints "made", "updated", "added" or
    "the same", with the version. --print: prints the part (with its marks) instead.
npx ozdenui-game look <page.html | http(s)://...> [picture.png] [--size 1280x720] [--wait 1] [--press key]
    [--click "text"] [--pad button] [--theme light|dark] [--mobile]
    Opens the page in a headless Chrome / Edge / Chromium (CHROME_PATH, else the usual places), serves a file with a
    static server of its own, does the presses in their order, saves a picture (default: the page's name with .png,
    next to the page) and prints every console error and warning and every uncaught error of the page (where it
    came from, with its line), then "the layer: found / not found". Exit code 1 when the page had an error or no
    layer. WHY no WebSocket: Chrome talks through --remote-debugging-pipe (fd 3 / 4, messages split by \0), which
    needs nothing but Node.
npx ozdenui-game --version | help
Exit codes: 0 done, 1 a failure (an error of the page, no layer, a lone mark), 2 a wrong command (the usage).
No dependencies: only the modules of Node (18 or newer). Required as a module, it gives FAKE_PAD_SCRIPT (the fake
gamepad of --pad, used by the play checks of test/run.js too) and its helpers.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { spawn } = require("node:child_process");

const PACKAGE_ROOT = path.resolve(__dirname, "..");
const AGENTS_FILE = path.join(PACKAGE_ROOT, "AGENTS.md");
const DEFAULT_AGENTS_FILE = "AGENTS.md";
const START_MARK = "<!-- ozdenui-game: start (written by npx ozdenui-game agents; the next run writes this part again) -->";
const END_MARK = "<!-- ozdenui-game: end -->";

const EXIT_FAILURE = 1;
const EXIT_USAGE = 2;

const LOOK_CAP_MS = 30000;
const DEFAULT_SIZE = { width: 1280, height: 720 };
const MOBILE_SIZE = { width: 390, height: 844 };
const MOBILE_SCALE = 3;
const MOBILE_AGENT = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const DEFAULT_WAIT_SECONDS = 1;
// WHY: a new screen ignores presses for GameUI.PRESS_GUARD_MS (200) and fades in (0.15 s)
const ACTION_WAIT_MS = 400;
const KEY_HOLD_MS = 40;
const CHROME_CLOSE_MS = 3000;
const ERROR_TEXT_WAIT_MS = 1000;
const SHOWN_LINE_LENGTH = 160;
const LAYER_SCRIPT_NAME = /(^|\/)game-ui(-layer)?(\.min)?\.m?js$/; // a frame of the library: not the line of the game
const PAD_BUTTONS = ["a", "b", "start", "up", "down", "left", "right"];
const THEMES = ["light", "dark"];
const HOST = "127.0.0.1";

const USAGE = [
    "Usage:",
    "  npx ozdenui-game agents [file] [--print]",
    "      Writes the rules of ozdenui-game for an AI assistant into file (default AGENTS.md; CLAUDE.md for",
    "      Claude Code) between two marks: the lines of the file outside the marks stay as they are.",
    "      --print: prints that part instead of writing it.",
    "  npx ozdenui-game look <page.html | http(s)://...> [picture.png] [options]",
    "      Opens the page in a headless Chrome, saves a picture (default: next to the page, with .png) and",
    "      prints the errors and warnings of the page; exit code 1 on an error or when there is no layer.",
    "      --size 1280x720      the window",
    "      --wait 1             seconds after the load",
    "      --press <key>        a key: Escape, Enter, Space, ArrowDown, Tab, a letter... (any number, in order)",
    "      --click \"<text>\"     clicks what shows that text (the layer first)",
    "      --pad <button>       a press of a fake gamepad: " + PAD_BUTTONS.join(", "),
    "      --theme light|dark   adds ?theme= to the address",
    "      --mobile             a phone: 390 x 844, touch, device scale 3",
    "  npx ozdenui-game --version",
    "  npx ozdenui-game help",
].join("\n");

// The keys --press knows: [key, code, keyCode, text]
const NAMED_KEYS = {
    Escape: ["Escape", "Escape", 27, ""],
    Enter: ["Enter", "Enter", 13, "\r"],
    Space: [" ", "Space", 32, " "],
    Tab: ["Tab", "Tab", 9, ""],
    Backspace: ["Backspace", "Backspace", 8, ""],
    Delete: ["Delete", "Delete", 46, ""],
    ArrowUp: ["ArrowUp", "ArrowUp", 38, ""],
    ArrowDown: ["ArrowDown", "ArrowDown", 40, ""],
    ArrowLeft: ["ArrowLeft", "ArrowLeft", 37, ""],
    ArrowRight: ["ArrowRight", "ArrowRight", 39, ""],
    Home: ["Home", "Home", 36, ""],
    End: ["End", "End", 35, ""],
    PageUp: ["PageUp", "PageUp", 33, ""],
    PageDown: ["PageDown", "PageDown", 34, ""],
    Shift: ["Shift", "ShiftLeft", 16, ""],
    Control: ["Control", "ControlLeft", 17, ""],
};
const KEY_ALIASES = { Esc: "Escape", Return: "Enter", " ": "Space", Up: "ArrowUp", Down: "ArrowDown", Left: "ArrowLeft", Right: "ArrowRight" };

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".cjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".map": "application/json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".ico": "image/x-icon",
    ".wasm": "application/wasm",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
};

// *** SMALL TOOLS:

class UsageError extends Error {}

const readVersion = function () {
    try {
        return JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, "package.json"), "utf8")).version;
    } catch (error) {
        return "?";
    }
};

// WHY unref: after the cap of 30 s a wait of the page must not keep the program running (Chrome is closed by then)
const sleep = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms).unref(); });
};

// The path as a person reads it: relative to the current folder when it is inside it
const shownPath = function (file) {
    const relative = path.relative(process.cwd(), file);
    return (relative && !relative.startsWith("..") && !path.isAbsolute(relative)) ? relative : file;
};

const firstLineBreakOf = function (text) {
    const index = text.indexOf("\n");
    if (index < 0) return "\n";
    return (index > 0 && text[index - 1] === "\r") ? "\r\n" : "\n";
};

// *** AGENTS: the rules between two marks

const readRules = function () {
    if (!fs.existsSync(AGENTS_FILE)) throw new Error("the rules are missing from the package: " + AGENTS_FILE);
    return fs.readFileSync(AGENTS_FILE, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\s+$/, "");
};

// The part of the package: the marks, a blank line, the rules, a blank line (WHY blank lines: Markdown reads the
// heading after a comment line as a heading)
const agentsBlockOf = function (rules, lineBreak) {
    return [START_MARK, "", rules, "", END_MARK].join("\n").split("\n").join(lineBreak);
};

// The new text of a file and the word that tells what happened (throws on a lone mark)
const mergeAgents = function (oldText, rules, fileName) {
    const lineBreak = firstLineBreakOf(oldText);
    const block = agentsBlockOf(rules, lineBreak);
    const start = oldText.indexOf(START_MARK);
    const end = oldText.indexOf(END_MARK, (start < 0) ? 0 : start + START_MARK.length);
    if (start >= 0 && end < 0) {
        throw new Error(fileName + " has the start mark of ozdenui-game but no end mark after it, so the end of its part is not known."
            + " Nothing was changed. Put the line " + END_MARK + " back where that part ends (or delete the part with its start mark), then run again.");
    }
    if (start < 0 && oldText.indexOf(END_MARK) >= 0) {
        throw new Error(fileName + " has the end mark of ozdenui-game but no start mark before it. Nothing was changed."
            + " Put the line " + START_MARK + " back where that part starts (or delete the end mark), then run again.");
    }
    if (start >= 0) {
        const newText = oldText.slice(0, start) + block + oldText.slice(end + END_MARK.length);
        return { text: newText, word: (newText === oldText) ? "the same" : "updated" };
    }
    // No part yet: at the end, after a blank line; the user's text stays as it is
    let head = oldText;
    if (head.length && !head.endsWith("\n")) head += lineBreak;
    const hasBlankEnd = !head.length || head.endsWith(lineBreak + lineBreak) || head === lineBreak;
    return { text: head + (hasBlankEnd ? "" : lineBreak) + block + lineBreak, word: "added" };
};

const runAgents = function (args) {
    let fileName = "";
    let isPrint = false;
    args.forEach(function (arg) {
        if (arg === "--print") isPrint = true;
        else if (arg.startsWith("-")) throw new UsageError("agents: unknown option " + arg);
        else if (fileName) throw new UsageError("agents: one file only (" + fileName + ", " + arg + ")");
        else fileName = arg;
    });
    const rules = readRules();
    const version = readVersion();
    if (isPrint) {
        process.stdout.write(agentsBlockOf(rules, "\n") + "\n");
        return 0;
    }
    const target = path.resolve(fileName || DEFAULT_AGENTS_FILE);
    const shown = shownPath(target);
    const tell = function (word) {
        console.log(word + ": " + shown + " (the rules of ozdenui-game " + version + ")");
    };
    if (!fs.existsSync(target)) {
        fs.writeFileSync(target, agentsBlockOf(rules, "\n") + "\n");
        tell("made");
        return 0;
    }
    if (fs.statSync(target).isDirectory()) throw new Error(shown + " is a folder: name a file (Ex: " + path.join(shown, DEFAULT_AGENTS_FILE) + ")");
    const oldText = fs.readFileSync(target, "utf8");
    const merged = mergeAgents(oldText, rules, shown);
    if (merged.word !== "the same") fs.writeFileSync(target, merged.text);
    tell(merged.word);
    return 0;
};

// *** LOOK: THE ARGUMENTS

const keyOf = function (name) {
    const wanted = KEY_ALIASES[name] || name;
    if (NAMED_KEYS[wanted]) {
        const [key, code, keyCode, text] = NAMED_KEYS[wanted];
        return { key, code, keyCode, text };
    }
    if (/^[a-zA-Z]$/.test(wanted)) return { key: wanted, code: "Key" + wanted.toUpperCase(), keyCode: wanted.toUpperCase().charCodeAt(0), text: wanted };
    if (/^[0-9]$/.test(wanted)) return { key: wanted, code: "Digit" + wanted, keyCode: wanted.charCodeAt(0), text: wanted };
    if (/^F([1-9]|1[0-2])$/.test(wanted)) return { key: wanted, code: wanted, keyCode: 111 + Number(wanted.slice(1)), text: "" };
    return null;
};

const readLookArguments = function (args) {
    const options = { page: "", picture: "", size: null, waitSeconds: DEFAULT_WAIT_SECONDS, actions: [], theme: "", isMobile: false };
    const positional = [];
    for (let i = 0; i < args.length; i++) {
        let arg = args[i];
        let value;
        const equals = arg.indexOf("=");
        if (arg.startsWith("--") && equals > 0) {
            value = arg.slice(equals + 1);
            arg = arg.slice(0, equals);
        }
        const takeValue = function () {
            if (value !== undefined) return value;
            if (i + 1 >= args.length) throw new UsageError("look: " + arg + " needs a value");
            i++;
            return args[i];
        };
        if (arg === "--mobile") {
            options.isMobile = true;
        } else if (arg === "--size") {
            const match = /^(\d+)x(\d+)$/.exec(takeValue());
            if (!match || Number(match[1]) < 1 || Number(match[2]) < 1) throw new UsageError("look: --size is WIDTHxHEIGHT (Ex: --size 1280x720)");
            options.size = { width: Number(match[1]), height: Number(match[2]) };
        } else if (arg === "--wait") {
            const seconds = Number(takeValue());
            if (!Number.isFinite(seconds) || seconds < 0) throw new UsageError("look: --wait is a number of seconds (Ex: --wait 1.5)");
            options.waitSeconds = seconds;
        } else if (arg === "--press") {
            const name = takeValue();
            const key = keyOf(name);
            if (!key) throw new UsageError("look: --press " + JSON.stringify(name) + " is not a key it knows (Escape, Enter, Space, ArrowDown, Tab, a letter, a digit...)");
            options.actions.push({ kind: "press", name: name, key: key });
        } else if (arg === "--click") {
            const text = takeValue();
            if (!text.trim()) throw new UsageError("look: --click needs a text");
            options.actions.push({ kind: "click", text: text });
        } else if (arg === "--pad") {
            const button = takeValue().toLowerCase();
            if (!PAD_BUTTONS.includes(button)) throw new UsageError("look: --pad is one of " + PAD_BUTTONS.join(", "));
            options.actions.push({ kind: "pad", button: button });
        } else if (arg === "--theme") {
            const theme = takeValue();
            if (!THEMES.includes(theme)) throw new UsageError("look: --theme is light or dark");
            options.theme = theme;
        } else if (arg.startsWith("-")) {
            throw new UsageError("look: unknown option " + arg);
        } else {
            positional.push(arg);
        }
    }
    if (!positional.length) throw new UsageError("look: name a page (Ex: npx ozdenui-game look index.html)");
    if (positional.length > 2) throw new UsageError("look: a page and a picture, not " + positional.join(" "));
    options.page = positional[0];
    options.picture = positional[1] || "";
    if (options.picture && path.extname(options.picture).toLowerCase() !== ".png") throw new UsageError("look: the picture is a .png file");
    if (!options.size) options.size = options.isMobile ? MOBILE_SIZE : DEFAULT_SIZE;
    return options;
};

// *** LOOK: THE PAGE AND ITS SERVER

const isAddress = function (text) {
    return /^https?:\/\//i.test(text);
};

// WHY up: an example loads ../../dist/game-ui.js; the server serves as many folders over the page as its addresses climb
const serverRootOf = function (pageFile) {
    const text = fs.readFileSync(pageFile, "utf8");
    let levels = 0;
    const pattern = /["'(]((?:\.\.\/)+)/g;
    let match;
    while ((match = pattern.exec(text))) levels = Math.max(levels, match[1].length / 3);
    let root = path.dirname(pageFile);
    for (let i = 0; i < levels && path.dirname(root) !== root; i++) root = path.dirname(root);
    return root;
};

const findPageFile = function (given) {
    const file = path.resolve(given);
    if (!fs.existsSync(file)) throw new UsageError("look: there is no page " + given);
    if (fs.statSync(file).isDirectory()) {
        const index = path.join(file, "index.html");
        if (!fs.existsSync(index)) throw new UsageError("look: " + given + " is a folder without an index.html");
        return index;
    }
    return file;
};

const startStaticServer = function (root) {
    const server = http.createServer(function (request, response) {
        const fail = function (status, text) {
            response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
            response.end(text);
        };
        let file;
        try {
            const pathname = decodeURIComponent(new URL(request.url, "http://" + HOST).pathname);
            file = path.resolve(root, "." + pathname);
        } catch (error) {
            fail(400, "A bad address");
            return;
        }
        if (file !== root && !file.startsWith(root + path.sep)) {
            fail(403, "Outside the served folder");
            return;
        }
        if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
            // WHY 204: the browser asks for /favicon.ico by itself; a 404 of it is not an error of the page
            if (path.basename(file) === "favicon.ico") {
                response.writeHead(204);
                response.end();
                return;
            }
            fail(404, "Not found: " + request.url);
            return;
        }
        const type = MIME_TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
        response.writeHead(200, { "Content-Type": type, "Content-Length": fs.statSync(file).size, "Cache-Control": "no-store" });
        if (request.method === "HEAD") {
            response.end();
            return;
        }
        fs.createReadStream(file).on("error", function () { response.destroy(); }).pipe(response);
    });
    return new Promise(function (resolve, reject) {
        server.once("error", reject);
        server.listen(0, HOST, function () {
            resolve({
                url: "http://" + HOST + ":" + server.address().port + "/",
                close: function () {
                    if (server.closeAllConnections) server.closeAllConnections();
                    server.close();
                },
            });
        });
    });
};

// *** LOOK: CHROME

const browserPaths = function () {
    const home = os.homedir();
    if (process.platform === "darwin") {
        return [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            path.join(home, "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
        ];
    }
    if (process.platform === "win32") {
        const programFiles = process.env.PROGRAMFILES || "C:\\Program Files";
        const programFilesX86 = process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)";
        const localAppData = process.env.LOCALAPPDATA || path.join(home, "AppData", "Local");
        return [
            path.join(programFiles, "Google\\Chrome\\Application\\chrome.exe"),
            path.join(programFilesX86, "Google\\Chrome\\Application\\chrome.exe"),
            path.join(localAppData, "Google\\Chrome\\Application\\chrome.exe"),
            path.join(programFilesX86, "Microsoft\\Edge\\Application\\msedge.exe"),
            path.join(programFiles, "Microsoft\\Edge\\Application\\msedge.exe"),
            path.join(localAppData, "Chromium\\Application\\chrome.exe"),
        ];
    }
    const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "microsoft-edge-stable"];
    const folders = String(process.env.PATH || "").split(path.delimiter).filter(Boolean);
    const inPath = [];
    names.forEach(function (name) {
        folders.forEach(function (folder) { inPath.push(path.join(folder, name)); });
    });
    return inPath.concat(["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium", "/opt/google/chrome/chrome"]);
};

const findBrowser = function () {
    if (process.env.CHROME_PATH) {
        if (!fs.existsSync(process.env.CHROME_PATH)) throw new Error("CHROME_PATH is not a file: " + process.env.CHROME_PATH);
        return process.env.CHROME_PATH;
    }
    const found = browserPaths().find(function (file) { return fs.existsSync(file); });
    if (found) return found;
    throw new Error("look needs Chrome, Edge or Chromium, and none was found in the usual places. Install one, or set CHROME_PATH"
        + " to its program (Ex: CHROME_PATH=/usr/bin/chromium npx ozdenui-game look index.html).");
};

// The DevTools protocol over the pipe of Chrome: send(method, params, sessionId) -> a Promise of the result
const connectToBrowser = function (child) {
    const pending = new Map();
    const listeners = [];
    let nextId = 1;
    let chunks = [];
    let closedError = null;

    const dispatch = function (text) {
        let message;
        try {
            message = JSON.parse(text);
        } catch (error) {
            return;
        }
        if (message.id && pending.has(message.id)) {
            const waiter = pending.get(message.id);
            pending.delete(message.id);
            if (message.error) waiter.reject(new Error(waiter.method + ": " + message.error.message));
            else waiter.resolve(message.result || {});
            return;
        }
        listeners.slice().forEach(function (listener) { listener(message); });
    };

    child.stdio[4].on("data", function (chunk) {
        let start = 0;
        let end = chunk.indexOf(0);
        while (end >= 0) {
            chunks.push(chunk.subarray(start, end));
            dispatch(Buffer.concat(chunks).toString("utf8"));
            chunks = [];
            start = end + 1;
            end = chunk.indexOf(0, start);
        }
        if (start < chunk.length) chunks.push(chunk.subarray(start));
    });
    const close = function (reason) {
        closedError = new Error(reason);
        pending.forEach(function (waiter) { waiter.reject(closedError); });
        pending.clear();
    };
    child.stdio[4].on("close", function () { close("Chrome closed the connection"); });
    child.stdio[3].on("error", function () { close("Chrome closed the connection"); });

    return {
        send: function (method, params, sessionId) {
            if (closedError) return Promise.reject(closedError);
            return new Promise(function (resolve, reject) {
                const id = nextId++;
                pending.set(id, { resolve: resolve, reject: reject, method: method });
                const message = { id: id, method: method, params: params || {} };
                if (sessionId) message.sessionId = sessionId;
                child.stdio[3].write(JSON.stringify(message) + "\0");
            });
        },
        on: function (listener) {
            listeners.push(listener);
        },
        // The first event of that name (and session) from now on
        once: function (method, sessionId) {
            return new Promise(function (resolve) {
                const listener = function (message) {
                    if (message.method !== method || message.sessionId !== sessionId) return;
                    listeners.splice(listeners.indexOf(listener), 1);
                    resolve(message.params);
                };
                listeners.push(listener);
            });
        },
    };
};

const launchBrowser = function (size, isNoSandbox) {
    const program = findBrowser();
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ozdenui-game-look-"));
    const args = [
        "--headless=new",
        "--remote-debugging-pipe",
        "--user-data-dir=" + profile,
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--disable-background-networking",
        "--disable-component-update",
        "--disable-default-apps",
        "--disable-sync",
        "--mute-audio",
        "--hide-scrollbars",
        // WHY: WebGL of a game (three.js, PixiJS) on a machine without a GPU, without Chrome's warning about the fallback
        "--enable-unsafe-swiftshader",
        "--window-size=" + size.width + "," + size.height,
    ];
    const isRoot = process.platform === "linux" && typeof process.getuid === "function" && process.getuid() === 0;
    if (isRoot || isNoSandbox) args.push("--no-sandbox");
    args.push("about:blank");
    const child = spawn(program, args, { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] });
    let errorText = "";
    child.stderr.on("data", function (chunk) { errorText = (errorText + chunk.toString()).slice(-2000); });
    const errorEnded = new Promise(function (resolve) {
        child.stderr.once("close", resolve);
        child.stderr.once("end", resolve);
    });
    const exited = new Promise(function (resolve) {
        child.once("exit", resolve);
        child.once("error", function (error) {
            errorText += error.message;
            resolve();
        });
    });
    return {
        child: child,
        connection: connectToBrowser(child),
        program: program,
        errorText: function () { return errorText.trim().split("\n").slice(-3).join(" | "); },
        // WHY: the pipe of Chrome can fail before its last words on stderr arrive (Linux CI): a note without its reason
        errorEnded: function (ms) { return Promise.race([errorEnded, new Promise(function (resolve) { setTimeout(resolve, ms); })]); },
        close: async function (connection) {
            if (child.exitCode === null && child.signalCode === null) {
                connection.send("Browser.close").catch(function () {});
                const timer = setTimeout(function () { child.kill("SIGKILL"); }, CHROME_CLOSE_MS);
                await exited;
                clearTimeout(timer);
            }
            // WHY: a helper process of Chrome can hold the other ends of the pipes a while; they must not keep the program running
            [child.stdio[3], child.stdio[4], child.stderr].forEach(function (stream) {
                if (stream) stream.destroy();
            });
            try {
                fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
            } catch (error) {
                // WHY: a file Chrome still holds on Windows; the folder is in the temp folder of the system
            }
        },
    };
};

// A Chrome that answers: one that stops at its start is started once more without its sandbox, and notes get the line
// that says so. WHY: the sandbox of Chrome needs the namespaces of Linux, which Docker, WSL and Ubuntu 24.04's AppArmor
// (with a Chrome of its own, as the one of puppeteer) do not give: Chrome stopped before the page, and look said only
// "Chrome closed the connection". The page is the user's own, on a server of this program.
const startBrowser = async function (size, notes) {
    const browser = launchBrowser(size, false);
    try {
        await browser.connection.send("Browser.getVersion");
        return browser;
    } catch (error) {
        await browser.errorEnded(ERROR_TEXT_WAIT_MS);
        const detail = browser.errorText();
        await browser.close(browser.connection);
        notes.push("look: Chrome stopped at its start" + (detail ? " (" + detail + ")" : "") + "; started again with --no-sandbox");
        return launchBrowser(size, true);
    }
};

// *** THE FAKE GAMEPAD: installed before the scripts of the page (look --pad, the play checks of test/run.js)
// window.__fakePad: connect(index), disconnect(index), press(button, index), release(button, index),
// tap(button, index) (pressed for two frames, then released for two), stick(x, y, index), flick(x, y, index),
// reads() (how many times the pads were read). Buttons: "a", "b", "x", "y", "start", "up", "down", "left", "right"... or 0 - 16.

const installFakePad = function () {
    const BUTTONS = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, select: 8, start: 9, ls: 10, rs: 11,
        up: 12, down: 13, left: 14, right: 15, home: 16 };
    const BUTTON_COUNT = 17;
    const FALLBACK_MS = 500; // a hidden page draws no frames
    const slots = [null, null, null, null];
    let reads = 0;
    const makePad = function (index) {
        const buttons = [];
        for (let i = 0; i < BUTTON_COUNT; i++) buttons.push({ pressed: false, touched: false, value: 0 });
        return { id: "OzdenUI Game fake pad (STANDARD GAMEPAD Vendor: 0000 Product: 0000)", index: index, connected: true,
            mapping: "standard", timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: buttons, vibrationActuator: null };
    };
    // WHY a plain Event: the GamepadEvent constructor takes only a real Gamepad
    const announce = function (type, gamepad) {
        const event = new Event(type);
        Object.defineProperty(event, "gamepad", { value: gamepad });
        window.dispatchEvent(event);
    };
    const padAt = function (index) {
        if (!slots[index]) api.connect(index);
        return slots[index];
    };
    const setButton = function (button, index, isPressed) {
        const number = (typeof button === "number") ? button : BUTTONS[String(button).toLowerCase()];
        if (number === undefined) throw new Error("__fakePad: there is no button " + JSON.stringify(button));
        const target = padAt(index);
        const state = target.buttons[number];
        state.pressed = isPressed;
        state.touched = isPressed;
        state.value = isPressed ? 1 : 0;
        target.timestamp = performance.now();
    };
    // WHY two frames: the layer and the game both read the pads once a frame, and each must see the press (short of
    // the 400 ms after which a held direction repeats)
    const nextFrames = function () {
        return new Promise(function (resolve) {
            requestAnimationFrame(function () { requestAnimationFrame(resolve); });
            setTimeout(resolve, FALLBACK_MS);
        });
    };
    const api = {
        connect: function (index = 0) {
            if (!slots[index]) {
                slots[index] = makePad(index);
                announce("gamepadconnected", slots[index]);
            }
            return slots[index];
        },
        disconnect: function (index = 0) {
            const gone = slots[index];
            if (!gone) return;
            gone.connected = false;
            slots[index] = null;
            announce("gamepaddisconnected", gone);
        },
        press: function (button, index = 0) { setButton(button, index, true); },
        release: function (button, index = 0) { setButton(button, index, false); },
        tap: async function (button, index = 0) {
            setButton(button, index, true);
            await nextFrames();
            setButton(button, index, false);
            await nextFrames();
        },
        stick: function (x, y, index = 0) {
            const target = padAt(index);
            target.axes[0] = x;
            target.axes[1] = y;
            target.timestamp = performance.now();
        },
        flick: async function (x, y, index = 0) {
            api.stick(x, y, index);
            await nextFrames();
            api.stick(0, 0, index);
            await nextFrames();
        },
        reads: function () { return reads; },
    };
    Object.defineProperty(navigator, "getGamepads", {
        configurable: true,
        writable: true,
        value: function () {
            reads++;
            return slots.slice();
        },
    });
    window.__fakePad = api;
};

const FAKE_PAD_SCRIPT = "(" + installFakePad.toString() + ")();";

// *** LOOK: IN THE PAGE (run by Runtime.evaluate; no names of the page are used)

// The middle of the visible element with that text: the layer first, the innermost one, an exact text before a part
const findTextPoint = function (wanted) {
    const normal = function (text) { return String(text || "").replace(/\s+/g, " ").trim(); };
    const isShown = function (element) {
        const box = element.getBoundingClientRect();
        if (box.width <= 0 || box.height <= 0) return false;
        if (box.right < 0 || box.bottom < 0 || box.left > innerWidth || box.top > innerHeight) return false;
        for (let node = element; node && node.nodeType === 1; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) return false;
            if (node.inert) return false;
        }
        return true;
    };
    const textOf = function (element) {
        return normal(element.getAttribute("aria-label")) || normal(element.textContent);
    };
    const search = function (root, isExact) {
        if (!root) return null;
        const target = normal(wanted).toLowerCase();
        const found = Array.from(root.querySelectorAll("*")).filter(function (element) {
            const text = textOf(element).toLowerCase();
            return (isExact ? text === target : text.includes(target)) && isShown(element);
        });
        // WHY the last one: the innermost element with that text, on the top screen
        return found.length ? found[found.length - 1] : null;
    };
    const roots = [document.querySelector(".game-ui-root"), document.body];
    let element = null;
    [true, false].some(function (isExact) {
        return roots.some(function (root) {
            element = search(root, isExact);
            return !!element;
        });
    });
    if (!element) return null;
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

// *** LOOK: THE RUN

const lineOfSource = function (location, server, root) {
    if (!server || !location || !location.url || !location.url.startsWith(server.url)) return "";
    try {
        const relative = decodeURIComponent(new URL(location.url).pathname).replace(/^\//, "");
        const lines = fs.readFileSync(path.join(root, relative), "utf8").split(/\r?\n/);
        const line = (lines[location.line - 1] || "").trim();
        return (line.length > SHOWN_LINE_LENGTH) ? line.slice(0, SHOWN_LINE_LENGTH) + "..." : line;
    } catch (error) {
        return "";
    }
};

// A place of a stack: the first frame that is not of the library (the line of the game), else the first one
const placeOf = function (stackTrace, fallback) {
    const frames = (stackTrace && stackTrace.callFrames) || [];
    const own = frames.find(function (frame) { return frame.url && !LAYER_SCRIPT_NAME.test(frame.url.split("?")[0]); });
    const frame = own || frames[0];
    if (frame && frame.url) return { url: frame.url, line: frame.lineNumber + 1, column: frame.columnNumber + 1 };
    if (fallback && fallback.url) return { url: fallback.url, line: (fallback.lineNumber || 0) + 1, column: (fallback.columnNumber || 0) + 1 };
    return null;
};

const textOfArguments = function (args) {
    return (args || []).map(function (arg) {
        if (arg.type === "string") return arg.value;
        if (arg.value !== undefined) return JSON.stringify(arg.value);
        if (arg.unserializableValue) return arg.unserializableValue;
        return arg.description || arg.type;
    }).join(" ");
};

const runLook = async function (args) {
    const options = readLookArguments(args);
    let address;
    let root = "";
    let pictureFile;
    let server = null;
    if (isAddress(options.page)) {
        address = new URL(options.page);
        const name = path.basename(address.pathname, path.extname(address.pathname)) || "index";
        pictureFile = path.resolve(options.picture || name + ".png");
    } else {
        const pageFile = findPageFile(options.page);
        root = serverRootOf(pageFile);
        server = await startStaticServer(root);
        const relative = path.relative(root, pageFile).split(path.sep).map(encodeURIComponent).join("/");
        address = new URL(server.url + relative);
        pictureFile = path.resolve(options.picture || pageFile.slice(0, pageFile.length - path.extname(pageFile).length) + ".png");
    }
    if (options.theme) address.searchParams.set("theme", options.theme);

    const problems = []; // { kind: "error" | "warning", text, place }
    const notes = []; // lines that are neither an error nor a warning
    const browser = await startBrowser(options.size, notes);
    let capTimer = null;
    const cap = new Promise(function (resolve, reject) {
        capTimer = setTimeout(function () { reject(new Error("the page did not finish in " + (LOOK_CAP_MS / 1000) + " s")); }, LOOK_CAP_MS);
    });
    let isLayer = false;
    try {
        await Promise.race([cap, lookAt(browser, address, options, problems, pictureFile).then(function (found) { isLayer = found; })]);
    } catch (error) {
        const detail = browser.errorText();
        problems.push({ kind: "error", text: "look: " + error.message + ((/closed/.test(error.message) && detail) ? " (" + detail + ")" : "") });
    } finally {
        clearTimeout(capTimer);
        await browser.close(browser.connection);
        if (server) server.close();
    }

    const pageName = server ? shownPath(path.join(root, decodeURIComponent(address.pathname))) : address.href;
    console.log("the page: " + pageName + (server ? " (served at " + address.href + ")" : ""));
    notes.forEach(function (note) { console.log(note); });
    problems.forEach(function (problem) {
        console.log(problem.text);
        if (!problem.place) return;
        const url = problem.place.url;
        const where = (server && url.startsWith(server.url)) ? shownPath(path.join(root, decodeURIComponent(new URL(url).pathname))) : url;
        console.log("    at " + where + ":" + problem.place.line + ":" + problem.place.column);
        const line = lineOfSource(problem.place, server, root);
        if (line) console.log("    > " + line);
    });
    if (fs.existsSync(pictureFile)) console.log("the picture: " + shownPath(pictureFile));
    console.log("the layer: " + (isLayer ? "found" : "not found"));
    const errors = problems.filter(function (problem) { return problem.kind === "error"; }).length;
    const warnings = problems.length - errors;
    console.log(errors + (errors === 1 ? " error, " : " errors, ") + warnings + (warnings === 1 ? " warning" : " warnings"));
    return (errors || !isLayer) ? EXIT_FAILURE : 0;
};

// Opens the page, does the actions, saves the picture. -> true when the layer is there
const lookAt = async function (browser, address, options, problems, pictureFile) {
    const connection = browser.connection;
    const { targetId } = await connection.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await connection.send("Target.attachToTarget", { targetId: targetId, flatten: true });
    const send = function (method, params) { return connection.send(method, params, sessionId); };
    const evaluate = async function (expression) {
        const result = await send("Runtime.evaluate", { expression: expression, returnByValue: true, awaitPromise: true });
        if (result.exceptionDetails) throw new Error((result.exceptionDetails.exception && result.exceptionDetails.exception.description) || result.exceptionDetails.text);
        return result.result.value;
    };
    connection.on(function (message) {
        if (message.sessionId !== sessionId) return;
        const params = message.params || {};
        if (message.method === "Runtime.consoleAPICalled" && ["error", "warning", "assert"].includes(params.type)) {
            const kind = (params.type === "warning") ? "warning" : "error";
            problems.push({ kind: kind, text: "console." + ((kind === "warning") ? "warn" : "error") + ": " + textOfArguments(params.args), place: placeOf(params.stackTrace) });
        } else if (message.method === "Runtime.exceptionThrown") {
            const details = params.exceptionDetails || {};
            const description = (details.exception && details.exception.description) || details.text || "an error";
            problems.push({ kind: "error", text: "uncaught error: " + description.split("\n")[0], place: placeOf(details.stackTrace, details) });
        } else if (message.method === "Log.entryAdded" && ["error", "warning"].includes(params.entry.level)) {
            const entry = params.entry;
            const place = entry.url ? { url: entry.url, line: (entry.lineNumber || 0) + 1, column: 1 } : null;
            problems.push({ kind: entry.level, text: entry.source + " " + entry.level + ": " + entry.text, place: (entry.source === "network") ? null : place });
        }
    });
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Log.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: options.size.width, height: options.size.height,
        deviceScaleFactor: options.isMobile ? MOBILE_SCALE : 1, mobile: options.isMobile });
    if (options.isMobile) {
        await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
        await send("Emulation.setUserAgentOverride", { userAgent: MOBILE_AGENT });
    }
    const hasPad = options.actions.some(function (action) { return action.kind === "pad"; });
    if (hasPad) await send("Page.addScriptToEvaluateOnNewDocument", { source: FAKE_PAD_SCRIPT });
    const loaded = connection.once("Page.loadEventFired", sessionId);
    const navigation = await send("Page.navigate", { url: address.href });
    if (navigation.errorText) throw new Error("the page did not open: " + navigation.errorText + " (" + address.href + ")");
    await loaded;
    await sleep(options.waitSeconds * 1000);

    for (const action of options.actions) {
        if (action.kind === "press") {
            await pressKey(send, action.key);
        } else if (action.kind === "pad") {
            await evaluate("window.__fakePad.tap(" + JSON.stringify(action.button) + ")");
        } else {
            const point = await evaluate("(" + findTextPoint.toString() + ")(" + JSON.stringify(action.text) + ")");
            if (!point) {
                problems.push({ kind: "error", text: "look: --click " + JSON.stringify(action.text) + ": no visible element shows that text" });
            } else if (options.isMobile) {
                await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: point.x, y: point.y }] });
                await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
            } else {
                await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: point.x, y: point.y });
                await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", buttons: 1, clickCount: 1 });
                await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", buttons: 0, clickCount: 1 });
            }
        }
        await sleep(ACTION_WAIT_MS);
    }

    const picture = await send("Page.captureScreenshot", { format: "png" });
    fs.mkdirSync(path.dirname(pictureFile), { recursive: true });
    fs.writeFileSync(pictureFile, Buffer.from(picture.data, "base64"));
    return !!(await evaluate("!!(window.GameUI && document.querySelector('.game-ui-root'))"));
};

// A trusted key: down, a moment, up (as a person presses it)
const pressKey = async function (send, key) {
    const common = { key: key.key, code: key.code, windowsVirtualKeyCode: key.keyCode, nativeVirtualKeyCode: key.keyCode };
    const down = Object.assign({ type: key.text ? "keyDown" : "rawKeyDown" }, common);
    if (key.text) {
        down.text = key.text;
        down.unmodifiedText = key.text;
    }
    await send("Input.dispatchKeyEvent", down);
    await sleep(KEY_HOLD_MS);
    await send("Input.dispatchKeyEvent", Object.assign({ type: "keyUp" }, common));
};

// *** MAIN:

const main = async function (argv) {
    const [command, ...rest] = argv;
    if (command === "--version" || command === "-v" || command === "version") {
        console.log("ozdenui-game " + readVersion());
        return 0;
    }
    if (command === "help" || command === "--help" || command === "-h") {
        console.log("OzdenUI Game " + readVersion() + ": menus, pause, settings, HUD and dialogue for web games\n\n" + USAGE);
        return 0;
    }
    if (command === "agents") return runAgents(rest);
    if (command === "look") return runLook(rest);
    throw new UsageError(command ? "unknown command " + JSON.stringify(command) : "name a command");
};

module.exports = { FAKE_PAD_SCRIPT, START_MARK, END_MARK, findTextPoint, mergeAgents, agentsBlockOf, keyOf, serverRootOf, findBrowser };

if (require.main === module) {
    main(process.argv.slice(2)).then(function (code) {
        process.exitCode = code;
    }).catch(function (error) {
        if (error instanceof UsageError) {
            console.error("ozdenui-game " + error.message + "\n\n" + USAGE);
            process.exitCode = EXIT_USAGE;
            return;
        }
        console.error("ozdenui-game: " + (error && error.message ? error.message : error));
        process.exitCode = EXIT_FAILURE;
    });
}
