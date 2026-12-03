/* Bismillah */

/*

pack.test.js - OzdenUI Game v0.1 (what npm would publish: npm pack --dry-run, read and checked)

node test/pack.test.js     (test/run.js pack runs it)
- THE FILES: the package has every file of REQUIRED (the bundles, the types, the command line, the rules for an AI
  assistant, the README, the license and its notice, package.json) and nothing else: nothing private (src/, test/,
  kit/, examples/, vendor/, p0/, plan.md, the notes, CLAUDE.md) and no other file.
- THE ADDRESSES of package.json (main, module, types, unpkg, jsdelivr, bin, exports) are files of the package, and the
  program of bin starts with its #! line.
- package.json can be published: no "private": true (npm refuses it).
Prints "ok <name>" / "not ok <name> - <problem>", and "# <size>" (the files and the size of the package, as npm will
show them); exit code 1 on a failure. It needs npm (it comes with Node); nothing is written.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const PACK_TIMEOUT_MS = 60000;
const REQUIRED = [
    "package.json", "README.md", "LICENSE", "NOTICE", "AGENTS.md", "bin/game-ui.js",
    "dist/game-ui.js", "dist/game-ui.min.js", "dist/game-ui.mjs", "dist/game-ui-layer.js", "dist/game-ui.d.ts",
    "dist/game-ui.d.mts",
];
const PRIVATE = [
    { what: "src/", pattern: /^src\// },
    { what: "test/", pattern: /^test\// },
    { what: "kit/", pattern: /^kit\// },
    { what: "examples/", pattern: /^examples\// },
    { what: "vendor/", pattern: /^vendor\// },
    { what: "p0/", pattern: /^p0\// },
    { what: "plan.md", pattern: /(^|\/)plan\.md$/ },
    { what: "_notes*", pattern: /(^|\/)_notes/ },
    { what: "CLAUDE.md", pattern: /(^|\/)CLAUDE\.md$/ },
];
const SHEBANG = "#!/usr/bin/env node";
const ADDRESS_FIELDS = ["main", "module", "types", "unpkg", "jsdelivr", "bin", "exports"];

const failures = [];

const report = function (name, problems) {
    if (!problems.length) {
        console.log("ok " + name);
        return;
    }
    failures.push(name);
    console.log("not ok " + name + " - " + problems.join("; "));
};

// The size as npmjs.com shows it (1 kB = 1000 bytes)
const sizeText = function (bytes) {
    if (bytes >= 1000000) return (bytes / 1000000).toFixed(2) + " MB";
    return (bytes / 1000).toFixed(1) + " kB";
};

// What npm pack would put in the package: { files: [paths], size, unpackedSize, filename }, or { error }
const dryRun = function () {
    // WHY a shell on Windows: npm is npm.cmd there, and Node runs a .cmd only through a shell
    const result = spawnSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
        cwd: ROOT,
        encoding: "utf8",
        shell: process.platform === "win32",
        timeout: PACK_TIMEOUT_MS,
    });
    if (result.error) return { error: result.error.message };
    const stdout = String(result.stdout || "");
    const start = stdout.indexOf("[");
    if (result.status !== 0 || start < 0) {
        return { error: "npm pack exited with " + result.status + ": " + String(result.stderr || "").trim().split("\n").slice(-3).join(" | ") };
    }
    try {
        const pack = JSON.parse(stdout.slice(start))[0];
        return { files: pack.files.map(function (file) { return file.path.replace(/\\/g, "/"); }), size: pack.size, unpackedSize: pack.unpackedSize, filename: pack.filename };
    } catch (error) {
        return { error: "the JSON of npm pack: " + error.message };
    }
};

// Every address that package.json names (a "*" pattern of exports is not a file)
const addressesOf = function (packageJson) {
    const found = [];
    const collect = function (value) {
        if (typeof value === "string") {
            if (!value.includes("*")) found.push(value.replace(/^\.\//, ""));
            return;
        }
        if (value && typeof value === "object") Object.values(value).forEach(collect);
    };
    ADDRESS_FIELDS.forEach(function (field) { collect(packageJson[field]); });
    return Array.from(new Set(found));
};

const packageJson = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const pack = dryRun();
report("npm pack --dry-run tells what the package holds", pack.error ? [pack.error] : []);

if (!pack.error) {
    const files = new Set(pack.files);
    report("the package has the " + REQUIRED.length + " files it needs (" + REQUIRED.join(", ") + ")",
        REQUIRED.filter(function (file) { return !files.has(file); }).map(function (file) { return "no " + file; }));

    const privateFound = PRIVATE.map(function (rule) {
        const matches = pack.files.filter(function (file) { return rule.pattern.test(file); });
        return matches.length ? rule.what + " (" + matches.slice(0, 3).join(", ") + ((matches.length > 3) ? "..." : "") + ")" : "";
    }).filter(Boolean);
    report("nothing private is in the package (" + PRIVATE.map(function (rule) { return rule.what; }).join(", ") + ")", privateFound);

    report("no other file is in the package",
        pack.files.filter(function (file) { return !REQUIRED.includes(file); }).map(function (file) { return "an extra file: " + file; }));

    const addresses = addressesOf(packageJson);
    const binFile = path.join(ROOT, "bin", "game-ui.js");
    const firstLine = fs.existsSync(binFile) ? fs.readFileSync(binFile, "utf8").split(/\r?\n/)[0] : "";
    report("the addresses of package.json are files of the package (" + addresses.join(", ") + ")", addresses
        .filter(function (address) { return !files.has(address); }).map(function (address) { return address + " is not in it"; })
        .concat((firstLine === SHEBANG) ? [] : ["bin/game-ui.js does not start with " + SHEBANG]));

    console.log("# " + pack.filename + ": " + pack.files.length + " files, " + sizeText(pack.unpackedSize) + " unpacked ("
        + pack.unpackedSize + " bytes), " + sizeText(pack.size) + " packed");
}

report("package.json can be published (no \"private\": true)", (packageJson.private === true) ? ["\"private\": true"] : []);

process.exitCode = failures.length ? 1 : 0;
