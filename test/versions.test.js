/* Bismillah */

/*

versions.test.js - OzdenUI Game v0.1 (one version and one copyright year in every place that names them)

node test/versions.test.js     (test/run.js versions runs it)
- THE VERSION of package.json (x.y.z) is the one of GameUI.version in src/game-ui.js, of the banner of
  dist/game-ui.min.js, of the headers of src/ and dist/game-ui.d.ts (x.y), of the two configs of the site
  (js/config.js and handbook/js/config.js) and of the README ("vx.y.z"; a "vx.y" there names the same series).
- THE CDN: every address ozdenui-game@... (the README, AGENTS.md, the handbook, the config of the site, the tests that
  answer it from dist/) names x.y, the series jsDelivr gives.
- THE YEARS: the years of LICENSE ("Copyright 2020-YYYY") are the years of NOTICE, of the README, of the banner of
  dist/game-ui.min.js and of the header of every code file of the package (src/, bin/, tools/, test/, the scripts).
THE SITE is ../webpage-game-ui next to the package, or docs/ in the public repository (_make-repo.sh --with-site);
when neither is there, its configs are not read (a note says so).
Prints "ok <name>" / "not ok <name> - <problem>" and "# <note>"; exit code 1 on a failure.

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
const SITE_FOLDERS = [path.join(ROOT, "..", "webpage-game-ui"), path.join(ROOT, "docs")];
const HEADER_FOLDERS = ["src", "bin", "tools", "test"];
const HEADER_FILES = ["update-kit.sh", "_make-repo.sh"];
const CODE_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".ts", ".sh", ".html", ".htm"]);
const CDN_FILES = ["README.md", "AGENTS.md", "test/run.js", "test/agents.test.js"];
const CDN_FOLDERS = ["handbook", "handbook/turkce"];
const CDN_ADDRESS = /ozdenui-game@([^/"'\s)]+)\//g;
const COPYRIGHT = /Copyright (\d{4}(?:-\d{4})?) Bugra Ozden/g;
// WHY not after "basic.js ": the README names the version of the basic.js inside the bundle too
const PACKAGE_VERSION_MENTION = /(?<!basic\.js )\bv(\d+\.\d+(?:\.\d+)?)\b/g;

const failures = [];

const report = function (name, problems) {
    if (!problems.length) {
        console.log("ok " + name);
        return;
    }
    failures.push(name);
    console.log("not ok " + name + " - " + problems.join("; "));
};

const read = function (file) {
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
};

const relative = function (file) {
    return path.relative(ROOT, file).replace(/\\/g, "/");
};

// The values of every match of a pattern (its first group)
const valuesOf = function (text, pattern) {
    return Array.from(text.matchAll(pattern), function (match) { return match[1]; });
};

const listCodeFiles = function (folder) {
    const found = [];
    const walk = function (current) {
        if (!fs.existsSync(current)) return;
        fs.readdirSync(current, { withFileTypes: true }).forEach(function (entry) {
            if (entry.name.startsWith(".") || entry.name === "node_modules") return;
            const full = path.join(current, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (CODE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) found.push(full);
        });
    };
    walk(folder);
    return found.sort();
};

const version = JSON.parse(read(path.join(ROOT, "package.json"))).version;
const isSemver = /^\d+\.\d+\.\d+$/.test(version);
report("package.json has a version x.y.z (" + version + ")", isSemver ? [] : ["it is " + JSON.stringify(version)]);
const series = String(version).split(".").slice(0, 2).join(".");

// One place: the value its pattern finds must be the version (or the series, when isSeries)
const checkPlace = function (name, text, pattern, isSeries) {
    const expected = isSeries ? series : version;
    if (text === null) {
        report(name, ["the file is not there"]);
        return;
    }
    const match = pattern.exec(text);
    if (!match) {
        report(name, ["the version was not found"]);
        return;
    }
    report(name, (match[1] === expected) ? [] : [match[1] + ", not " + expected]);
};

// *** THE VERSION

checkPlace("src/game-ui.js: GameUI.version is " + version, read(path.join(ROOT, "src", "game-ui.js")), /^GameUI\.version = "([^"]+)";/m);
checkPlace("dist/game-ui.min.js: its banner names " + version, read(path.join(ROOT, "dist", "game-ui.min.js")), /^\/\*! ozdenui-game v(\S+) \|/m);
["src/game-ui.d.ts", "dist/game-ui.d.ts"].forEach(function (file) {
    checkPlace(file + ": its header names v" + series, read(path.join(ROOT, file)), /game-ui\.d\.ts - OzdenUI Game v(\S+) /, true);
});
checkPlace("dist/game-ui.d.mts: its header names " + version, read(path.join(ROOT, "dist", "game-ui.d.mts")), /game-ui\.d\.mts - OzdenUI Game v(\S+) /);

const readme = read(path.join(ROOT, "README.md"));
if (readme === null) {
    report("README.md names v" + version, ["there is no README.md"]);
} else {
    const mentions = valuesOf(readme, PACKAGE_VERSION_MENTION);
    report("README.md names v" + version + ", and every other v... in it is v" + version + " or v" + series, [
        mentions.includes(version) ? "" : "no v" + version,
        ...mentions.filter(function (mention) { return mention !== version && mention !== series; }).map(function (mention) { return "v" + mention; }),
    ].filter(Boolean));
}

const site = SITE_FOLDERS.find(function (folder) { return fs.existsSync(path.join(folder, "js", "config.js")); });
if (site) {
    ["js/config.js", "handbook/js/config.js"].forEach(function (file) {
        checkPlace("the site, " + file + ": version is " + version, read(path.join(site, file)), /^\s*version:\s*"([^"]+)"/m);
    });
} else {
    console.log("# the site is not here (../webpage-game-ui or docs/): the version of its configs was not read");
}

// *** THE CDN

const cdnFiles = CDN_FILES.map(function (file) { return path.join(ROOT, file); })
    .concat(...CDN_FOLDERS.map(function (folder) {
        const full = path.join(ROOT, folder);
        if (!fs.existsSync(full)) return [];
        return fs.readdirSync(full).filter(function (name) { return name.endsWith(".md"); }).map(function (name) { return path.join(full, name); });
    }))
    .concat(site ? [path.join(site, "js", "config.js")] : []);
let cdnCount = 0;
const cdnProblems = [];
cdnFiles.forEach(function (file) {
    const text = read(file);
    if (text === null) return;
    valuesOf(text, CDN_ADDRESS).forEach(function (found) {
        cdnCount++;
        if (found !== series) cdnProblems.push((site && file.startsWith(site) ? "the site, " + path.relative(site, file) : relative(file)) + ": @" + found);
    });
});
report("every address ozdenui-game@... names @" + series + " (" + cdnCount + " in " + cdnFiles.length + " files)",
    cdnProblems.concat(cdnCount ? [] : ["none was found"]));

// *** THE YEARS

const license = read(path.join(ROOT, "LICENSE")) || "";
const licenseYears = valuesOf(license, COPYRIGHT)[0];
report("LICENSE has a line \"Copyright 2020-YYYY Bugra Ozden\"", licenseYears ? [] : ["it has none"]);
if (licenseYears) {
    const yearFiles = ["NOTICE", "README.md", "dist/game-ui.min.js"].map(function (file) { return path.join(ROOT, file); })
        .concat(...HEADER_FOLDERS.map(function (folder) { return listCodeFiles(path.join(ROOT, folder)); }))
        .concat(HEADER_FILES.map(function (file) { return path.join(ROOT, file); }));
    const yearProblems = [];
    let yearCount = 0;
    yearFiles.forEach(function (file) {
        const text = read(file);
        if (text === null) return;
        const years = valuesOf(text, COPYRIGHT);
        yearCount += years.length;
        years.filter(function (found) { return found !== licenseYears; }).forEach(function (found) {
            yearProblems.push(relative(file) + ": " + found);
        });
    });
    report("every \"Copyright ... Bugra Ozden\" of the package has the years of LICENSE, " + licenseYears + " (" + yearCount + " lines)", yearProblems);
}

process.exitCode = failures.length ? 1 : 0;
