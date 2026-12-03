/* Bismillah */

/*

run-plays.js - OzdenUI Game v0.1 (runs play checks of test/examples/ without test/run.js)

node test/examples/_tools/run-plays.js [hello pixi three ...] [--headful]
    no name: hello, pixi and three. It serves the package (test/server.js), opens a fresh page at
    examples/<name>/index.html for every play, calls its play(page, h) and prints PASS / FAIL with the error.
    Chrome gets the WebGL flags of play-tools.js (WEBGL_ARGS). WHY its own runner: a check of a few examples while
    the "examples" group of test/run.js is being written; that group runs the same play files.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");
const { startServer } = require("../../server.js");
const { WEBGL_ARGS } = require("./play-tools.js");

const ROOT = path.resolve(__dirname, "..", "..", "..");
const DEFAULT_NAMES = ["hello", "pixi", "three"];
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const main = async function () {
    const args = process.argv.slice(2);
    const isHeadful = args.includes("--headful");
    const given = args.filter(function (arg) { return !arg.startsWith("--"); });
    const names = given.length ? given : DEFAULT_NAMES;
    const puppeteer = require("puppeteer-core");
    const server = await startServer({ root: ROOT });
    const extraArgs = (process.platform === "linux") ? ["--no-sandbox"] : [];
    const browser = await puppeteer.launch({ executablePath: CHROME, headless: !isHeadful, args: WEBGL_ARGS.concat(extraArgs) });
    let failures = 0;
    try {
        for (const name of names) {
            const startedAt = Date.now();
            const playFile = path.join(ROOT, "test", "examples", name + ".js");
            let error = null;
            const page = await browser.newPage();
            try {
                if (!fs.existsSync(playFile)) throw new Error("no play file " + playFile);
                await page.goto(server.url + "examples/" + name + "/index.html", { waitUntil: "load" });
                await require(playFile).play(page, {});
            } catch (caught) {
                error = caught;
            } finally {
                await page.close().catch(function () {});
            }
            const time = ((Date.now() - startedAt) / 1000).toFixed(1) + " s";
            if (error) failures++;
            console.log((error ? "FAIL  " : "PASS  ") + name.padEnd(12) + time + (error ? "\n        ! " + error.message : ""));
        }
    } finally {
        await browser.close().catch(function () {});
        await server.close();
    }
    console.log(failures ? "FAILED: " + failures + " of " + names.length : "ALL PASS: " + names.length + " plays");
    process.exitCode = failures ? 1 : 0;
};

main().catch(function (error) {
    console.error("run-plays.js: " + (error && error.message ? error.message : error));
    process.exitCode = 1;
});
