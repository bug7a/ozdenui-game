/* Bismillah */

/*

agents.test.js - OzdenUI Game v0.1 (the checks of AGENTS.md: the rules npx ozdenui-game agents writes into a project)

node test/agents.test.js     (test/run.js agents runs it)
- THE LENGTH: between MIN_LINES and MAX_LINES (an AI assistant reads it at every start).
- THE PAGE: exactly one complete page (an ```html block that starts with <!DOCTYPE html>); it loads the address of
  jsDelivr and its first script starts with Bismillah. It runs in a headless Chrome (the address of jsDelivr is served
  from dist/, the page itself from the static server of the tests) without a console error or warning and without an
  uncaught error, through a short play: the title, Enter on its first item, Escape (the pause menu), Down and Enter
  (the settings), Escape twice (back to the game). It reads the layer of the page by its name, ui.
- A ```js block is parsed as JavaScript (a top-level await is allowed).
- THE NAMES: every name in backticks that looks like the API exists in src/game-ui.d.ts: a path ui.x / GameUI.x (each
  step in the interface of the step before), the keys of the options object of a call (ui.menu(name, { ... }) against
  MenuOptions, the objects inside it against every name of the d.ts), the keys of an object or of a "key: value", and
  a camelCase name (the web names of WEB_NAMES excepted). In the page: the paths and the options of the calls.
  The check itself is test/api-names.js (test/static.js holds README.md to it too).
Prints "ok <name>" / "not ok <name> - <problem>"; exit code 1 on a failure.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");
const { startServer } = require("./server.js");
const { findBrowser } = require("../bin/game-ui.js");
const { checkDocumentNames } = require("./api-names.js");

const ROOT = path.resolve(__dirname, "..");
const AGENTS_FILE = path.join(ROOT, "AGENTS.md");
const MIN_LINES = 120;
const MAX_LINES = 190;
const CDN_PREFIX = "https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/";
const CDN_SCRIPT = CDN_PREFIX + "dist/game-ui.min.js";
const PAGE_PATH = "__agents__/index.html"; // WHY a path no file has: the request is answered with the page of AGENTS.md
const VIEWPORT = { width: 1280, height: 720 };
const LOAD_TIMEOUT_MS = 30000;
const WAIT_FOR_MS = 10000;
const POLL_MS = 50;
const SETTLE_MS = 400; // WHY: a new screen ignores presses for GameUI.PRESS_GUARD_MS (200) and fades in (0.15 s)
const KEY_HOLD_MS = 30;
// The names of the web, not of the layer, that the rules may name in backticks
const WEB_NAMES = ["innerHTML", "fillText", "addEventListener", "getGamepads", "requestAnimationFrame", "localStorage"];

const failures = [];

const report = function (name, problems) {
    if (!problems.length) {
        console.log("ok " + name);
        return;
    }
    failures.push(name);
    console.log("not ok " + name + " - " + problems.join("; "));
};

// *** THE FILE

const text = fs.readFileSync(AGENTS_FILE, "utf8").replace(/\r\n/g, "\n");
const lineCount = text.replace(/\n$/, "").split("\n").length;
report("AGENTS.md has " + MIN_LINES + " to " + MAX_LINES + " lines (" + lineCount + ")",
    (lineCount >= MIN_LINES && lineCount <= MAX_LINES) ? [] : [lineCount + " lines"]);

const blocks = [];
text.replace(/^```(\w*)\n([\s\S]*?)^```$/gm, function (whole, language, code) {
    blocks.push({ language: language, code: code });
    return "";
});
const pages = blocks.filter(function (block) { return block.language === "html" && /^<!DOCTYPE html>/i.test(block.code); });
const page = pages[0] ? pages[0].code : "";
const inlineScripts = [];
page.replace(/<script>([\s\S]*?)<\/script>/g, function (whole, code) {
    inlineScripts.push(code);
    return whole;
});
report("AGENTS.md has one complete page: it loads " + CDN_SCRIPT + ", its first script starts with Bismillah", [
    (pages.length === 1) ? "" : pages.length + " complete pages",
    page.includes("<script src=\"" + CDN_SCRIPT + "\"></script>") ? "" : "no <script src> of the CDN address",
    (inlineScripts[0] && inlineScripts[0].trim().startsWith("/* Bismillah */")) ? "" : "its first inline script does not start with /* Bismillah */",
].filter(Boolean));

const fragmentProblems = [];
const AsyncFunction = (async function () {}).constructor;
blocks.filter(function (block) { return block.language === "js"; }).forEach(function (block, index) {
    try {
        new AsyncFunction(block.code); // eslint-disable-line no-new
    } catch (error) {
        fragmentProblems.push("js block " + (index + 1) + ": " + error.message);
    }
});
report("every ```js block of AGENTS.md is JavaScript", fragmentProblems);

const names = checkDocumentNames(text, WEB_NAMES);
report("every name of the API in AGENTS.md exists in src/game-ui.d.ts (" + names.count + " names in backticks and the page)", names.problems);

// *** THE PAGE IN CHROME

const runPage = async function () {
    let puppeteer;
    try {
        puppeteer = require("puppeteer-core");
    } catch (error) {
        return ["puppeteer-core is not installed: npm install"];
    }
    const problems = [];
    const server = await startServer({ root: ROOT });
    const pageUrl = server.url + PAGE_PATH;
    const args = (process.platform === "linux") ? ["--no-sandbox"] : [];
    const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true, args: args });
    try {
        const tab = await browser.newPage();
        await tab.setViewport(VIEWPORT);
        await tab.setRequestInterception(true);
        tab.on("request", function (request) {
            const url = request.url();
            if (url === pageUrl) {
                request.respond({ status: 200, contentType: "text/html; charset=utf-8", body: page });
            } else if (url.startsWith(CDN_PREFIX)) {
                const file = path.join(ROOT, url.slice(CDN_PREFIX.length).split(/[?#]/)[0]);
                if (fs.existsSync(file)) {
                    request.respond({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(file) });
                } else {
                    problems.push("not in the package: " + url);
                    request.respond({ status: 404, body: "" });
                }
            } else if (url.startsWith(server.url) || url.startsWith("data:")) {
                request.continue();
            } else {
                problems.push("the page asked for " + url);
                request.abort();
            }
        });
        tab.on("console", function (message) {
            const type = message.type();
            if (type !== "error" && type !== "warn" && type !== "warning") return;
            const from = message.location() && message.location().url;
            problems.push("console." + type + ": " + message.text() + (from ? " (" + from.replace(server.url, "/") + ")" : ""));
        });
        tab.on("pageerror", function (error) { problems.push("page error: " + error.message); });

        const wait = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); };
        const waitFor = async function (expression, what) {
            try {
                await tab.waitForFunction(expression, { timeout: WAIT_FOR_MS, polling: POLL_MS });
            } catch (error) {
                const now = await tab.evaluate("typeof ui === 'undefined' ? 'no ui' : JSON.stringify({ top: ui.top() && ui.top().name, isPaused: ui.isPaused() })").catch(function () { return "?"; });
                throw new Error("never came: " + what + " (now " + now + ")");
            }
        };
        const press = async function (key) {
            await tab.keyboard.press(key, { delay: KEY_HOLD_MS });
            await wait(SETTLE_MS);
        };

        await tab.goto(pageUrl, { waitUntil: "load", timeout: LOAD_TIMEOUT_MS });
        await waitFor("typeof ui === 'object' && ui !== null && ui.top() !== null && ui.top().options.root === true", "a root screen (the title) after the load");
        await wait(SETTLE_MS);
        await press("Enter");
        await waitFor("!ui.isOpen() && !ui.isPaused()", "the game after Enter on the first item of the title");
        await press("Escape");
        await waitFor("ui.top() !== null && ui.top().name === 'pause' && ui.isPaused()", "the pause menu after Escape");
        await press("ArrowDown");
        await press("Enter");
        await waitFor("ui.top() !== null && ui.top().name === 'settings'", "the settings after Down and Enter in the pause menu");
        await press("Escape");
        await waitFor("ui.top() !== null && ui.top().name === 'pause'", "the pause menu after Escape in the settings");
        await press("Escape");
        await waitFor("!ui.isOpen() && !ui.isPaused()", "the game after Escape in the pause menu");
    } catch (error) {
        problems.push(String((error && error.message) || error).split("\n")[0]);
    } finally {
        await browser.close().catch(function () {});
        await server.close();
    }
    return problems;
};

const main = async function () {
    let problems;
    try {
        problems = page ? await runPage() : ["no page to run"];
    } catch (error) {
        problems = [String((error && error.message) || error)];
    }
    report("the page of AGENTS.md runs in Chrome without an error or a warning (title, play, pause, settings, back)", problems);
    process.exitCode = failures.length ? 1 : 0;
};

main();
