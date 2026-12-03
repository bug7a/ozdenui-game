/* Bismillah */

/*

run.js - OzdenUI Game v0.1 (runs the tests: the pages in a headless Chrome, the checks in Node)

node test/run.js [unit|hygiene|isolation|layer|csp|node|static|cli|types|examples|handbook|agents|pack|versions ...] [--no-build] [--headful] [--keep]
    no group: all of them. It builds dist/ first (--no-build: not), serves the package (test/server.js), opens
    every page of the groups in Chrome (CHROME_PATH, else the usual places), waits for window.GameUITestDone,
    prints every failed test, one line per page and the total; exit code 1 on any failure.
    --headful: a Chrome window (else headless: nothing comes in front of the user). --keep: the server (and the
    window) stay open after the run, until Ctrl + C.
A new group is one line of GROUPS: pages (opened in Chrome, they use test/harness.js), node (a script that prints
"ok <name>" and "not ok <name> - <error>" lines and exits 1 on a failure; a line "# <text>" is a note printed under its
result, as the size of the package), plays (the examples) or docs (.md files).
THE HANDBOOK (group handbook, docs): every ```html block that starts with <!DOCTYPE html> in handbook/*.md,
handbook/turkce/*.md and README.md runs as a page in a fresh context (the jsDelivr address of the package answered from dist/, any
other outside address fails it): after 1.5 s no console error or warning, no page error, a layer (.game-ui-root).
Every ```js block parses as the body of an async function (an import line is left out). Fewer than minPages fail.
THE EXAMPLES (group examples): every play check test/examples/<name>.js (it exports async play(page, h); a file
whose name starts with "_" is a helper, not a play) runs against examples/<name>/index.html over the server, in a
fresh browser context (its own localStorage), 1280 x 720, the fake gamepad installed before the scripts of the page.
A play file without its example fails; an example without a play is only noted. On CI a failed play, test page or
node check runs once more (a NOTE says so: playAgainOnCi). The play fails on a thrown error,
and on a console error or warning or an uncaught error of the page that it did not allow (h.allowConsole).
Chrome gets EXAMPLE_CHROME_ARGS (software WebGL) and the chromeArgs a play file exports. The helpers h:
    h.name, h.url (the address of the example), h.server (the address of the package)
    h.goto(query)            the example again ("?theme=light&lang=tr"; the fake pad comes with it)
    h.state()                a copy of window.__example (its functions left out)
    h.waitFor(fn, arg, what) waits until fn(arg) is true in the page (10 s), else fails naming what
    h.wait(ms), h.frames(n)
    h.key(name)              a trusted key (page.keyboard: "Escape", "Enter", "ArrowDown", " ", "a")
    h.click(text), h.tap(text)  a real mouse click / touch on the middle of the visible element with that text
                             (the layer first, the innermost one); h.clickAt(x, y) in the px of the window
    h.focused()              the text of the focused element
    h.pad                    the fake gamepad: connect(), press(b), release(b), tap(b), stick(x, y), flick(x, y),
                             disconnect(), reads() (b: "a", "b", "start", "up"...; tap holds it for two frames)
    h.screenshot(state)      the picture _screens/<name>-<state>.png
    h.check(value, message), h.equal(actual, expected, message): counted; a failed one ends the play
    h.console                the console errors and warnings so far; h.allowConsole(pattern): one the play expects

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { startServer } = require("./server.js");
const { FAKE_PAD_SCRIPT, findTextPoint } = require("../bin/game-ui.js");

const ROOT = path.resolve(__dirname, "..");

const GROUPS = {
    static: { node: "test/static.js" },
    node: { node: "test/node.test.js" },
    unit: { pages: ["test/index.html", "test/index.html?bundle=min", "test/index.html?bundle=mjs", "test/early.html"] },
    hygiene: { pages: ["test/hygiene.html"] },
    // the page of the game around the bundle: globals of every kind, its own basic.js, attach at every time, a Worker,
    // the host page the same with the bundle and still scrolling (test/isolation/)
    isolation: {
        pages: ["test/isolation/globals.html", "test/isolation/own-basic.html?order=before", "test/isolation/own-basic.html?order=after",
            "test/isolation/attach-times.html", "test/isolation/worker.html"],
        node: "test/isolation/host-page.test.js",
    },
    layer: { pages: ["test/layer.html"] },
    csp: { pages: ["test/csp.html"] },
    cli: { node: "test/cli.test.js" },
    types: { node: "test/types/types.test.js" },
    examples: { plays: "test/examples" },
    handbook: { docs: ["handbook", "handbook/turkce", "README.md"], minPages: 11 },
    agents: { node: "test/agents.test.js" }, // AGENTS.md: its length, its names, its page in Chrome
    pack: { node: "test/pack.test.js" }, // what npm would publish: the files, nothing private, the size
    versions: { node: "test/versions.test.js" }, // one version (and one copyright year) in every place that names it
};

const PAGE_TIMEOUT_MS = 120000;
const POLL_MS = 100;
const VIEWPORT = { width: 1280, height: 800 };
// WHY only these: a missing script or style breaks the tests; a missing font (basic.css names files kit/ has not) does not
const NEEDED_RESOURCES = ["document", "script", "stylesheet", "fetch", "xhr"];
const LIBRARY_PATHS = {
    darwin: [
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        path.join(os.homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
    ],
    win32: [
        path.join(process.env.PROGRAMFILES || "C:\\Program Files", "Google\\Chrome\\Application\\chrome.exe"),
        path.join(process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Google\\Chrome\\Application\\chrome.exe"),
        path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
        path.join(process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Microsoft\\Edge\\Application\\msedge.exe"),
    ],
    linux: ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium"],
};

const usage = function (message) {
    if (message) console.error("run.js: " + message);
    console.error("Usage: node test/run.js [" + Object.keys(GROUPS).join("|") + " ...] [--no-build] [--headful] [--keep]");
    process.exit(2);
};

const readArguments = function () {
    const options = { groups: [], isBuild: true, isHeadful: false, isKeep: false };
    process.argv.slice(2).forEach(function (arg) {
        if (arg === "--no-build") options.isBuild = false;
        else if (arg === "--headful") options.isHeadful = true;
        else if (arg === "--keep") options.isKeep = true;
        else if (GROUPS[arg]) options.groups.push(arg);
        else usage("unknown argument " + arg);
    });
    if (!options.groups.length) options.groups = Object.keys(GROUPS);
    return options;
};

const findChrome = function () {
    if (process.env.CHROME_PATH) {
        if (!fs.existsSync(process.env.CHROME_PATH)) throw new Error("CHROME_PATH is not a file: " + process.env.CHROME_PATH);
        return process.env.CHROME_PATH;
    }
    const found = (LIBRARY_PATHS[process.platform] || []).find(function (file) { return file && fs.existsSync(file); });
    if (!found) throw new Error("Chrome is not found: set CHROME_PATH to the program of Chrome or Chromium");
    return found;
};

const seconds = function (ms) {
    return (ms / 1000).toFixed(1) + " s";
};

// *** THE RUNS OF THE TOOLS: a tool with Chrome says when another one runs at the same time (the same files as the
// tools of the js-components repository). WHY: two browsers side by side change the timing; a failure is run again alone.

const RUNS_FOLDER = path.join(os.tmpdir(), "basicjs-tool-runs");

const isRunning = function (pid) {
    try {
        process.kill(pid, 0);
        return true;
    } catch (error) {
        return error.code === "EPERM";
    }
};

const startRun = function (tool) {
    const ownFile = path.join(RUNS_FOLDER, process.pid + ".json");
    const others = new Map();
    const note = function () {
        let names = [];
        try {
            names = fs.readdirSync(RUNS_FOLDER);
        } catch (error) {
            return;
        }
        names.filter(function (name) { return /^\d+\.json$/.test(name); }).forEach(function (name) {
            const pid = Number(name.split(".")[0]);
            if (pid === process.pid || !isRunning(pid)) return;
            try {
                others.set(pid, JSON.parse(fs.readFileSync(path.join(RUNS_FOLDER, name), "utf8")));
            } catch (error) {
                // WHY: it is being written or it is gone
            }
        });
    };
    try {
        fs.mkdirSync(RUNS_FOLDER, { recursive: true });
        const now = new Date();
        fs.writeFileSync(ownFile, JSON.stringify({ pid: process.pid, tool: tool, since: now.toTimeString().slice(0, 5) }));
    } catch (error) {
        // WHY: the note is a help, never a reason to fail
    }
    note();
    return {
        note: note,
        end: function () {
            note();
            fs.rmSync(ownFile, { force: true });
            if (!others.size) return "";
            const list = Array.from(others.values()).map(function (run) { return run.tool + " (pid " + run.pid + ", since " + run.since + ")"; });
            return "NOTE: another tool with Chrome ran at the same time: " + list.join(", ") + ". Run again alone what failed.";
        },
    };
};

// *** THE GROUPS:

const runNodeCheck = function (script) {
    const startedAt = Date.now();
    const result = spawnSync(process.execPath, [script], { cwd: ROOT, encoding: "utf8" });
    const lines = String(result.stdout || "").split(/\r?\n/);
    const passed = lines.filter(function (line) { return /^ok /.test(line); }).length;
    const failed = lines.filter(function (line) { return /^not ok /.test(line); }).map(function (line) {
        const match = /^not ok (.*?)(?: - (.*))?$/.exec(line);
        return { name: match[1], ok: false, error: match[2] || "" };
    });
    const problems = [];
    if (result.error) problems.push(result.error.message);
    if (result.status !== 0 && !failed.length) {
        problems.push("exit code " + result.status + ": " + String(result.stderr || "").trim().split("\n").slice(-3).join(" | "));
    }
    if (!passed && !failed.length && !problems.length) problems.push("it printed no results");
    const notes = lines.filter(function (line) { return /^# /.test(line); }).map(function (line) { return line.slice(2); });
    return { name: script, passed: passed, failed: failed, problems: problems, notes: notes, ms: Date.now() - startedAt };
};

const shortUrl = function (url, baseUrl) {
    return url.startsWith(baseUrl) ? url.slice(baseUrl.length) : url;
};

const runPage = async function (browser, baseUrl, pagePath) {
    const startedAt = Date.now();
    const page = await openPage(browser);
    const problems = [];
    page.on("pageerror", function (error) { problems.push("page error: " + error.message); });
    page.on("response", function (response) {
        const type = response.request().resourceType();
        if (response.status() >= 400 && NEEDED_RESOURCES.includes(type)) problems.push(response.status() + " " + shortUrl(response.url(), baseUrl));
    });
    page.on("requestfailed", function (request) {
        if (NEEDED_RESOURCES.includes(request.resourceType())) problems.push("not loaded: " + shortUrl(request.url(), baseUrl));
    });
    let results = [];
    try {
        await page.setViewport(VIEWPORT);
        await page.goto(baseUrl + pagePath, { waitUntil: "load", timeout: PAGE_TIMEOUT_MS });
        const hasHarness = await page.evaluate(function () { return typeof runTests === "function"; });
        if (!hasHarness) {
            problems.push("test/harness.js did not load");
        } else {
            await page.waitForFunction("window.GameUITestDone === true", { timeout: PAGE_TIMEOUT_MS, polling: POLL_MS });
            results = await page.evaluate(function () { return window.GameUITestResults || []; });
        }
    } catch (error) {
        problems.push(error.name === "TimeoutError" ? "timed out: window.GameUITestDone never came" : error.message);
    } finally {
        await page.close().catch(function () {});
    }
    return {
        name: pagePath,
        passed: results.filter(function (record) { return record.ok; }).length,
        failed: results.filter(function (record) { return !record.ok; }),
        problems: problems,
        ms: Date.now() - startedAt,
    };
};

const printResult = function (result) {
    const isOk = !result.failed.length && !result.problems.length;
    const total = result.passed + result.failed.length;
    const counts = isOk ? total + " passed" : result.failed.length + " of " + total + " failed";
    console.log((isOk ? "PASS  " : "FAIL  ") + result.name.padEnd(30) + " " + counts.padEnd(16) + " (" + seconds(result.ms) + ")");
    result.failed.forEach(function (record) {
        console.log("        x " + record.name + (record.error ? ": " + record.error : ""));
    });
    result.problems.forEach(function (problem) {
        console.log("        ! " + problem);
    });
    (result.notes || []).forEach(function (note) {
        console.log("        " + note);
    });
    return isOk;
};

const launchChrome = function (isHeadful, extraArgs = []) {
    let puppeteer;
    try {
        puppeteer = require("puppeteer-core");
    } catch (error) {
        throw new Error("puppeteer-core is not installed: npm install");
    }
    const args = ((process.platform === "linux") ? ["--no-sandbox"] : []).concat(extraArgs);
    return puppeteer.launch({ executablePath: findChrome(), headless: !isHeadful, args: args });
};

// *** THE EXAMPLES: the play checks (the header says what h gives)

const EXAMPLES_FOLDER = path.join(ROOT, "examples");
const SCREENS_FOLDER = path.join(ROOT, "_screens");
const EXAMPLE_VIEWPORT = { width: 1280, height: 720 };
const PLAY_TIMEOUT_MS = 240000;
const WAIT_FOR_MS = 10000;
const WAIT_FOR_POLL_MS = 50;
const KEY_HOLD_MS = 30;
// WHY software WebGL: the same pictures on every machine, and a CI without a GPU (three.js, PixiJS)
// WHY: a machine may ask for reduced motion (the runners of GitHub on Windows and macOS do): the tests are written for
// the default of a player, and the tests of reduced motion give their own matchMedia
const openPage = async function (opener) {
    const page = await opener.newPage();
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
    return page;
};

// WHY --disable-accelerated-2d-canvas: with SwiftShader a 2D canvas went through the software GPU too: Star Courier
// (a plain canvas) drew 6 frames a second on the Windows runner of CI, and a key waited 0.3 - 0.8 s for the page
const EXAMPLE_CHROME_ARGS = ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--disable-accelerated-2d-canvas"];
// WHY: messages of the browser's GPU process, not of the page (a software GL tells that a picture read its pixels;
// on Windows, ANGLE's SwiftShader warns about a blit of Phaser 4 and three.js that a real GPU draws without a word)
const BROWSER_NOISE = /GL Driver Message|GPU stall due to ReadPixels|Automatic fallback to software WebGL|glBlitFramebuffer(ANGLE)?: Blit feedback loop/;
const PLAY_EXPORT = /\bexports\.play\s*=|module\.exports\s*=\s*\{[^}]*\bplay\b/;

// The play files: test/examples/<name>.js that export play (a "_" file is a helper of the plays)
const listPlays = function (folder) {
    if (!fs.existsSync(folder)) return [];
    return fs.readdirSync(folder).filter(function (fileName) {
        if (!fileName.endsWith(".js") || fileName.startsWith("_")) return false;
        return PLAY_EXPORT.test(fs.readFileSync(path.join(folder, fileName), "utf8"));
    }).map(function (fileName) { return fileName.slice(0, -3); }).sort();
};

const listExamples = function () {
    if (!fs.existsSync(EXAMPLES_FOLDER)) return [];
    return fs.readdirSync(EXAMPLES_FOLDER).filter(function (name) {
        return fs.existsSync(path.join(EXAMPLES_FOLDER, name, "index.html"));
    }).sort();
};

const chromeArgsOfPlays = function (folder, names) {
    const args = new Set(EXAMPLE_CHROME_ARGS);
    names.forEach(function (name) {
        try {
            const own = require(path.join(folder, name + ".js")).chromeArgs;
            if (Array.isArray(own)) own.forEach(function (arg) { args.add(arg); });
        } catch (error) {
            // WHY: runPlay tells the error of the file, with its name
        }
    });
    return Array.from(args);
};

const makeHelpers = function (page, name, exampleUrl, serverUrl, record) {
    const allowed = [];
    const padCall = function (method) {
        return function (...args) {
            return page.evaluate(function (methodName, methodArgs) {
                return window.__fakePad[methodName](...methodArgs);
            }, method, args);
        };
    };
    const pointOf = async function (text) {
        const point = await page.evaluate(findTextPoint, text);
        if (!point) throw new Error("no visible element shows the text " + JSON.stringify(text));
        return point;
    };
    const h = {
        name: name,
        url: exampleUrl,
        server: serverUrl,
        console: record.console,
        goto: function (query = "") {
            return page.goto(exampleUrl + query, { waitUntil: "load" });
        },
        state: function () {
            return page.evaluate(function () {
                return JSON.parse(JSON.stringify(window.__example === undefined ? null : window.__example, function (key, value) {
                    return (typeof value === "function") ? undefined : value;
                }));
            });
        },
        waitFor: async function (fn, arg, what) {
            try {
                await page.waitForFunction(fn, { timeout: WAIT_FOR_MS, polling: WAIT_FOR_POLL_MS }, arg);
            } catch (error) {
                throw new Error("never came: " + (what || String(fn).slice(0, 120)));
            }
        },
        wait: function (ms) {
            return new Promise(function (resolve) { setTimeout(resolve, ms); });
        },
        frames: function (count = 1) {
            return page.evaluate(function (left) {
                return new Promise(function (resolve) {
                    const next = function () {
                        left--;
                        if (left <= 0) resolve();
                        else requestAnimationFrame(next);
                    };
                    requestAnimationFrame(next);
                });
            }, count);
        },
        key: function (keyName) {
            return page.keyboard.press(keyName, { delay: KEY_HOLD_MS });
        },
        click: async function (text) {
            const point = await pointOf(text);
            await page.mouse.click(point.x, point.y);
        },
        tap: async function (text) {
            const point = await pointOf(text);
            await page.touchscreen.tap(point.x, point.y);
        },
        clickAt: function (x, y) {
            return page.mouse.click(x, y);
        },
        focused: function () {
            return page.evaluate(function () {
                const element = document.activeElement;
                if (!element || element === document.body) return "";
                return (element.getAttribute("aria-label") || element.textContent || "").replace(/\s+/g, " ").trim();
            });
        },
        pad: {
            connect: padCall("connect"),
            disconnect: padCall("disconnect"),
            press: padCall("press"),
            release: padCall("release"),
            tap: padCall("tap"),
            stick: padCall("stick"),
            flick: padCall("flick"),
            reads: padCall("reads"),
        },
        screenshot: async function (stateName) {
            fs.mkdirSync(SCREENS_FOLDER, { recursive: true });
            const file = path.join(SCREENS_FOLDER, name + "-" + stateName + ".png");
            await page.screenshot({ path: file });
            record.pictures.push(file);
            return file;
        },
        check: function (value, message) {
            if (!value) throw new Error(message || "a check failed");
            record.passed++;
        },
        equal: function (actual, expected, message) {
            if (actual !== expected) throw new Error((message ? message + ": " : "") + JSON.stringify(actual) + ", not " + JSON.stringify(expected));
            record.passed++;
        },
        allowConsole: function (pattern) {
            allowed.push(pattern);
        },
    };
    h.isAllowed = function (text) {
        return allowed.some(function (pattern) { return (pattern instanceof RegExp) ? pattern.test(text) : text.includes(pattern); });
    };
    return h;
};

const withTimeout = function (promise, ms, what) {
    let timer = null;
    const timeout = new Promise(function (resolve, reject) {
        timer = setTimeout(function () { reject(new Error(what + " did not end in " + seconds(ms))); }, ms);
    });
    return Promise.race([promise, timeout]).finally(function () { clearTimeout(timer); });
};

const runPlay = async function (browser, serverUrl, folder, name) {
    const startedAt = Date.now();
    const record = { name: "examples/" + name, passed: 0, failed: [], problems: [], ms: 0, console: [], pictures: [] };
    const finish = function () {
        record.ms = Date.now() - startedAt;
        return record;
    };
    const playFile = path.join(folder, name + ".js");
    if (!fs.existsSync(path.join(EXAMPLES_FOLDER, name, "index.html"))) {
        record.problems.push("no examples/" + name + "/index.html for its play check test/examples/" + name + ".js");
        return finish();
    }
    let play;
    try {
        delete require.cache[require.resolve(playFile)];
        play = require(playFile).play;
    } catch (error) {
        record.problems.push("test/examples/" + name + ".js: " + error.message);
        return finish();
    }
    if (typeof play !== "function") {
        record.problems.push("test/examples/" + name + ".js exports no function play(page, h)");
        return finish();
    }
    const context = await browser.createBrowserContext();
    const page = await openPage(context);
    const exampleUrl = serverUrl + "examples/" + encodeURIComponent(name) + "/index.html";
    const h = makeHelpers(page, name, exampleUrl, serverUrl, record);
    page.on("console", function (message) {
        const type = message.type();
        if (type !== "error" && type !== "warn" && type !== "warning") return;
        const text = message.text();
        if (BROWSER_NOISE.test(text)) return;
        record.console.push({ type: (type === "error") ? "error" : "warn", text: text });
        if (!h.isAllowed(text)) record.problems.push("console." + ((type === "error") ? "error" : "warn") + ": " + text);
    });
    page.on("pageerror", function (error) {
        if (!h.isAllowed(error.message)) record.problems.push("page error: " + error.message);
    });
    page.on("response", function (response) {
        const type = response.request().resourceType();
        if (response.status() >= 400 && NEEDED_RESOURCES.includes(type)) record.problems.push(response.status() + " " + shortUrl(response.url(), serverUrl));
    });
    try {
        await page.setViewport(EXAMPLE_VIEWPORT);
        await page.evaluateOnNewDocument(FAKE_PAD_SCRIPT);
        await page.goto(exampleUrl, { waitUntil: "load", timeout: PAGE_TIMEOUT_MS });
        await withTimeout(play(page, h), PLAY_TIMEOUT_MS, "the play");
        record.passed++; // the play itself is a test, besides its h.check()s
    } catch (error) {
        record.failed.push({ name: "the play", ok: false, error: String((error && error.message) || error).split("\n")[0] });
    } finally {
        await context.close().catch(function () {});
    }
    return finish();
};

// On CI (the CI variable of GitHub Actions) a test page, a node check or a play that failed runs once more (a fresh
// page), and a NOTE says so. WHY: a runner of CI is a small machine with a software GPU: of 1283 tests one of timing
// failed there now and then (a held pad direction, the wheel, a press of a play), each run another, never on a
// developer's computer (2026-12-03, after the fixes of that day); a fault of the layer fails twice. Never off CI: there
// every failure counts.
const isFailedResult = function (result) {
    return result.failed.length > 0 || result.problems.length > 0;
};

const noteSecondTry = function (first, second) {
    const what = first.failed.map(function (item) { return item.error || item.name; }).concat(first.problems).join(" | ").slice(0, 300);
    console.log("NOTE  " + first.name + ": failed once on CI, " + (isFailedResult(second) ? "failed again" : "passed") + " on the second try (the first: " + what + ")");
    return second;
};

const playAgainOnCi = async function (first, playAgain) {
    if (!isFailedResult(first) || !process.env.CI) return first;
    return noteSecondTry(first, await playAgain());
};

const againOnCiNow = function (first, runAgain) {
    if (!isFailedResult(first) || !process.env.CI) return first;
    return noteSecondTry(first, runAgain());
};

const runPlays = async function (serverUrl, folder, isHeadful, results) {
    const names = listPlays(folder);
    let allOk = true;
    if (names.length) {
        const browser = await launchChrome(isHeadful, chromeArgsOfPlays(folder, names));
        try {
            for (const name of names) {
                let result = await runPlay(browser, serverUrl, folder, name);
                result = await playAgainOnCi(result, function () { return runPlay(browser, serverUrl, folder, name); });
                results.push(result);
                allOk = printResult(result) && allOk;
            }
        } finally {
            await browser.close().catch(function () {});
        }
    }
    listExamples().filter(function (name) { return !names.includes(name); }).forEach(function (name) {
        console.log("NOTE  examples/" + name + " has no play check (test/examples/" + name + ".js)");
    });
    return allOk;
};

// *** THE PROGRAMS OF THE DOCUMENTS (group handbook): every complete page of the .md files (an ```html block that
// starts with <!DOCTYPE html>) runs in Chrome, every ```js block must parse.

// What a complete page may load from outside: the package on jsDelivr is answered from dist/ (any other address fails)
const DOC_ADDRESSES = {
    "https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js": "dist/game-ui.min.js",
};
const DOC_PAGE_PATH = "__docs/page.html"; // a page is answered from memory at this path of the server
const DOC_WAIT_MS = 1500;
const OPEN_FENCE = /^(\s*)```([\w-]*)\s*$/;
const CLOSE_FENCE = /^\s*```\s*$/;
// WHY: the constructor of a function parses a body, not a module; the import line of npm is the one module line we write
const IMPORT_LINE = /^\s*import\s+[\w${}\s,*]+\s+from\s+["'][^"']+["'];?\s*$/;
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

// The .md files of the folders (or a file itself), as paths of the package
const listDocs = function (sources) {
    const files = [];
    sources.forEach(function (source) {
        const full = path.join(ROOT, source);
        if (!fs.existsSync(full)) return;
        if (fs.statSync(full).isFile()) {
            files.push(source);
            return;
        }
        fs.readdirSync(full).filter(function (name) { return name.endsWith(".md"); }).sort().forEach(function (name) {
            files.push(source + "/" + name);
        });
    });
    return files;
};

// The fenced code blocks of a .md file: { language, line, code } (an indented fence loses its indent)
const readCodeBlocks = function (file) {
    const blocks = [];
    let open = null;
    fs.readFileSync(path.join(ROOT, file), "utf8").split(/\r?\n/).forEach(function (line, index) {
        if (!open) {
            const match = OPEN_FENCE.exec(line);
            if (match) open = { language: match[2].toLowerCase(), indent: match[1].length, line: index + 1, lines: [] };
            return;
        }
        if (CLOSE_FENCE.test(line)) {
            blocks.push({ language: open.language, line: open.line, code: open.lines.join("\n") });
            open = null;
            return;
        }
        open.lines.push(line.slice(Math.min(open.indent, line.search(/\S|$/))));
    });
    return blocks;
};

// "" when the fragment parses as the body of an async function (a top-level await passes), else the error
const fragmentError = function (code) {
    const body = code.split("\n").map(function (line) { return IMPORT_LINE.test(line) ? "" : line; }).join("\n");
    try {
        new AsyncFunction(body);
        return "";
    } catch (error) {
        return error.message;
    }
};

// A complete page in a fresh context: no console error or warning, no page error, no outside address, a layer
const runDocPage = async function (browser, serverUrl, html) {
    const problems = [];
    const pageUrl = serverUrl + DOC_PAGE_PATH;
    const context = await browser.createBrowserContext();
    try {
        const page = await openPage(context);
        page.on("console", function (message) {
            const type = message.type();
            if (type !== "error" && type !== "warn" && type !== "warning") return;
            if (BROWSER_NOISE.test(message.text())) return;
            problems.push("console." + ((type === "error") ? "error" : "warn") + ": " + message.text());
        });
        page.on("pageerror", function (error) { problems.push("page error: " + error.message); });
        await page.setRequestInterception(true);
        page.on("request", function (request) {
            const url = request.url();
            if (url === pageUrl) return request.respond({ status: 200, contentType: "text/html; charset=utf-8", body: html });
            if (DOC_ADDRESSES[url]) {
                const body = fs.readFileSync(path.join(ROOT, DOC_ADDRESSES[url]));
                return request.respond({ status: 200, contentType: "text/javascript; charset=utf-8", body: body });
            }
            if (url === serverUrl + "favicon.ico") return request.respond({ status: 204, body: "" });
            if (url.startsWith(serverUrl) || /^(data|blob):/.test(url)) return request.continue();
            problems.push("an outside address: " + url);
            return request.abort();
        });
        await page.setViewport(VIEWPORT);
        await page.goto(pageUrl, { waitUntil: "load", timeout: PAGE_TIMEOUT_MS });
        await new Promise(function (resolve) { setTimeout(resolve, DOC_WAIT_MS); });
        const hasLayer = await page.evaluate(function () { return Boolean(document.querySelector(".game-ui-root")); });
        if (!hasLayer) problems.push("no layer (.game-ui-root): GameUI.attach() never ran");
    } catch (error) {
        problems.push(error.message);
    } finally {
        await context.close().catch(function () {});
    }
    return problems;
};

// One line for every page ("01-first-layer.md #1: ok") and for the fragments of every file; fewer pages than minPages fail
const runDocs = async function (serverUrl, group, isHeadful, results) {
    const files = listDocs(group.docs);
    let pageCount = 0;
    let allOk = true;
    const report = function (name, problems, ms, line) {
        console.log(name + ": " + (problems.length ? "FAIL" + (line ? " (the block of line " + line + ")" : "") : "ok"));
        problems.forEach(function (problem) { console.log("        ! " + problem); });
        results.push({ name: name, passed: problems.length ? 0 : 1, failed: [], problems: problems, ms: ms });
        allOk = allOk && !problems.length;
    };
    const browser = await launchChrome(isHeadful);
    try {
        for (const file of files) {
            // WHY "the package's": handbook/README.md is "README.md" here too
            const name = file.startsWith("handbook/") ? file.slice("handbook/".length) : "the package's " + file;
            const blocks = readCodeBlocks(file);
            const pages = blocks.filter(function (block) { return block.language === "html" && /^<!DOCTYPE html>/i.test(block.code.trim()); });
            for (let index = 0; index < pages.length; index++) {
                const startedAt = Date.now();
                const problems = await runDocPage(browser, serverUrl, pages[index].code);
                report(name + " #" + (index + 1), problems, Date.now() - startedAt, pages[index].line);
                pageCount++;
            }
            const fragments = blocks.filter(function (block) { return block.language === "js" || block.language === "javascript"; });
            if (!fragments.length) continue;
            const errors = fragments.map(function (block) {
                const error = fragmentError(block.code);
                return error ? "the js block of line " + block.line + ": " + error : "";
            }).filter(Boolean);
            report(name + " (" + fragments.length + " js block" + ((fragments.length === 1) ? "" : "s") + ")", errors, 0);
        }
    } finally {
        await browser.close().catch(function () {});
    }
    if (pageCount < group.minPages) {
        report(group.docs.join(", "), ["only " + pageCount + " complete pages: at least " + group.minPages + " are needed"], 0);
    }
    return allOk;
};

const waitForCtrlC = function () {
    return new Promise(function (resolve) { process.once("SIGINT", resolve); });
};

const main = async function () {
    const options = readArguments();
    const startedAt = Date.now();
    if (options.isBuild) {
        const build = spawnSync(process.execPath, ["tools/build.js"], { cwd: ROOT, stdio: "inherit" });
        if (build.status !== 0) {
            console.log("FAIL  the build (node tools/build.js)");
            process.exitCode = 1;
            return;
        }
    }
    const results = [];
    const pageGroups = [];
    const playFolders = [];
    const docGroups = [];
    options.groups.forEach(function (name) {
        const group = GROUPS[name];
        if (group.node) {
            // WHY no await needed: a node check runs synchronously (spawnSync)
            const first = runNodeCheck(group.node);
            results.push(againOnCiNow(first, function () { return runNodeCheck(group.node); }));
        }
        if (group.pages) pageGroups.push(...group.pages);
        if (group.plays) playFolders.push(path.join(ROOT, group.plays));
        if (group.docs) docGroups.push(group);
    });
    let allOk = results.map(printResult).every(Boolean);
    let note = "";
    if (pageGroups.length || playFolders.length || docGroups.length) {
        const run = startRun("OzdenUI Game test/run.js");
        const server = await startServer({ root: ROOT });
        let browser = null;
        try {
            if (pageGroups.length) browser = await launchChrome(options.isHeadful);
            for (const pagePath of pageGroups) {
                run.note();
                let result = await runPage(browser, server.url, pagePath);
                result = await playAgainOnCi(result, function () { return runPage(browser, server.url, pagePath); });
                results.push(result);
                allOk = printResult(result) && allOk;
            }
            for (const folder of playFolders) {
                run.note();
                allOk = (await runPlays(server.url, folder, options.isHeadful, results)) && allOk;
            }
            for (const group of docGroups) {
                run.note();
                allOk = (await runDocs(server.url, group, options.isHeadful, results)) && allOk;
            }
            if (options.isKeep) {
                console.log("Kept open: " + server.url + "test/  (Ctrl + C ends it)");
                await waitForCtrlC();
            }
        } finally {
            if (browser) await browser.close().catch(function () {});
            await server.close();
            note = run.end();
        }
    }
    const tests = results.reduce(function (sum, result) { return sum + result.passed + result.failed.length; }, 0);
    const failedTests = results.reduce(function (sum, result) { return sum + result.failed.length; }, 0);
    const problemCount = results.reduce(function (sum, result) { return sum + result.problems.length; }, 0);
    const where = results.length + (results.length === 1 ? " file" : " files");
    if (allOk) {
        console.log("ALL PASS: " + tests + " tests in " + where + " (" + seconds(Date.now() - startedAt) + ")");
    } else {
        console.log("FAILED: " + failedTests + " of " + tests + " tests" + (problemCount ? ", " + problemCount + " problems of the pages" : "") + " (" + seconds(Date.now() - startedAt) + ")");
        process.exitCode = 1;
    }
    if (note) console.log(note);
};

main().catch(function (error) {
    console.error("run.js: " + (error && error.message ? error.message : error));
    process.exitCode = 1;
});
