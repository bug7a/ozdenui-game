/* Bismillah */

/*

node.test.js - OzdenUI Game v0.1 (the package in Node: where there is no window)

node test/node.test.js     (test/run.js node runs it)
require() and import() of the bundle must not throw in Node (server rendering, a bundler, a test runner of the game),
and GameUI.attach() must say what is missing. The names of package.json ("exports") must lead to the files of dist/.
The build gives the same bytes twice, dist/ is that build, and the min file keeps only its two comments and is at
most 50 KiB gzipped (the size is printed).
It prints "ok <name>" / "not ok <name> - <error>" and exits 1 on a failure.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const path = require("path");
const assert = require("assert");
const { pathToFileURL } = require("url");

const ROOT = path.resolve(__dirname, "..");
const PACKAGE = require(path.join(ROOT, "package.json"));
const BROWSER_ERROR = { name: "Error", message: "GameUI needs a browser" };
const MAX_GZIPPED_BYTES = 50 * 1024; // dist/game-ui.min.js, gzip -9
const notes = []; // printed as "# " lines (test/run.js shows them under the result)

const checks = [];
const check = function (name, fn) {
    checks.push({ name: name, fn: fn });
};

const globalNames = function () {
    return Object.getOwnPropertyNames(globalThis).sort();
};

check("require(\"../dist/game-ui.js\") does not throw and gives GameUI", function () {
    const namesBefore = globalNames();
    const GameUI = require(path.join(ROOT, "dist/game-ui.js"));
    assert.strictEqual(typeof GameUI, "object");
    assert.strictEqual(GameUI.version, PACKAGE.version, "GameUI.version is the version of package.json");
    assert.strictEqual(GameUI.bundled, true);
    assert.deepStrictEqual(globalNames(), namesBefore, "it adds no global in Node");
    assert.strictEqual(typeof window, "undefined", "it makes no window");
});

check("GameUI.attach() of the CommonJS file throws \"GameUI needs a browser\"", function () {
    const GameUI = require(path.join(ROOT, "dist/game-ui.js"));
    assert.throws(function () { GameUI.attach({}); }, BROWSER_ERROR);
});

check("import(\"../dist/game-ui.mjs\") does not throw; its default and its named export are GameUI", async function () {
    const namespace = await import(pathToFileURL(path.join(ROOT, "dist/game-ui.mjs")).href);
    assert.strictEqual(namespace.default, namespace.GameUI);
    assert.strictEqual(namespace.default.version, PACKAGE.version);
    assert.throws(function () { namespace.default.attach({}); }, BROWSER_ERROR);
});

check("the minified file loads in Node too", function () {
    const GameUI = require(path.join(ROOT, "dist/game-ui.min.js"));
    assert.strictEqual(GameUI.version, PACKAGE.version);
    assert.throws(function () { GameUI.attach({}); }, BROWSER_ERROR);
});

check("the names of package.json lead to dist/ (require, import, ./layer)", async function () {
    // WHY the name of the package: Node resolves a package from inside itself through its "exports"
    assert.strictEqual(require.resolve(PACKAGE.name), path.join(ROOT, "dist/game-ui.js"));
    assert.strictEqual(require.resolve(PACKAGE.name + "/layer"), path.join(ROOT, "dist/game-ui-layer.js"));
    assert.strictEqual(require.resolve(PACKAGE.name + "/dist/game-ui.min.js"), path.join(ROOT, "dist/game-ui.min.js"));
    const namespace = await import(PACKAGE.name);
    assert.strictEqual(namespace.default.version, PACKAGE.version);
    assert.strictEqual(require.resolve(PACKAGE.name + "/package.json"), path.join(ROOT, "package.json"));
});

check("the build gives the same bytes twice, and dist/ is that build (node tools/build.js --check)", async function () {
    const fs = require("fs");
    const { build } = require(path.join(ROOT, "tools", "build.js"));
    const first = (await build()).outputs;
    const second = (await build()).outputs;
    assert.deepStrictEqual(Object.keys(second), Object.keys(first));
    Object.keys(first).forEach(function (name) {
        assert.ok(first[name] === second[name], "dist/" + name + " differs between two builds");
        assert.ok(fs.readFileSync(path.join(ROOT, "dist", name), "utf8") === first[name], "dist/" + name + " is not the build of kit/ and src/ (npm run build)");
    });
    // WHY only two comments: the Bismillah line and the notice; terser drops every other one
    const minified = first["game-ui.min.js"];
    assert.deepStrictEqual(minified.match(/\/\*[\s\S]*?\*\//g).length, 2, "the comments of game-ui.min.js");
    assert.ok(minified.startsWith("/* Bismillah */\n/*! ozdenui-game v" + PACKAGE.version + " |"), "the two first lines of game-ui.min.js");
    // WHY a limit: the README and the site say "49 KB gzipped"; a release over 50 KiB changes what they promise
    const gzipped = require("zlib").gzipSync(Buffer.from(minified), { level: 9 }).length;
    notes.push("dist/game-ui.min.js: " + (Buffer.byteLength(minified) / 1024).toFixed(1) + " KiB, " + gzipped + " bytes gzipped ("
        + (gzipped / 1024).toFixed(1) + " KiB; the limit " + MAX_GZIPPED_BYTES + ")");
    assert.ok(gzipped <= MAX_GZIPPED_BYTES, "game-ui.min.js gzipped is " + gzipped + " bytes, over " + MAX_GZIPPED_BYTES);
});

const main = async function () {
    let failures = 0;
    for (const item of checks) {
        try {
            await item.fn();
            console.log("ok " + item.name);
        } catch (error) {
            failures++;
            console.log("not ok " + item.name + " - " + String(error && error.message).split("\n")[0]);
        }
    }
    notes.forEach(function (note) { console.log("# " + note); });
    process.exitCode = failures ? 1 : 0;
};

main();
