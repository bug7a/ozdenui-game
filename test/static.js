/* Bismillah */

/*

static.js - OzdenUI Game v0.1 (the checks that read the files: the house header of every code file, the README)

node test/static.js     (test/run.js static runs it)
Every code file of the package (src/, tools/, bin/, test/, update-kit.sh, _make-repo.sh) starts with Bismillah
("/* Bismillah *\/", after a #! line in a program: bin/game-ui.js; "# Bismillah" in a shell script after its #! line;
in a page the first line of its first inline <script>) and has the header: "<file name> - OzdenUI Game vx.y" (x.y of
the version of package.json),
Started Date, Webpage and the license block. An example and a page of the handbook have only Bismillah (they are
copied into other people's games): the first line of their first inline <script>, or "<!-- Bismillah -->" before
<html> (a page with no script of its own). A <script src> and a script of data (an import map, JSON) are not inline
scripts. kit/, dist/, vendor/, node_modules/ and p0/ are not read.
THE README (the page of npmjs.com and of GitHub): every name of the API in backticks, and in the inline scripts of its
complete page, exists in src/game-ui.d.ts (test/api-names.js, the check of AGENTS.md), and every link and picture of
its text is absolute (https://...): npmjs.com shows the README without the files of the repository.
It prints "ok <name>" / "not ok <name> - <problem>" and exits 1 on a failure.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");
const { checkDocumentNames } = require("./api-names.js");

const ROOT = path.resolve(__dirname, "..");
// WHY from package.json: a new version changes the headers, and the check follows it without an edit
const SERIES = "v" + JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version.split(".").slice(0, 2).join(".");
const README_FILE = path.join(ROOT, "README.md");
// The camelCase names of the web, not of the layer, that the README may name in backticks (none yet)
const README_WEB_NAMES = [];
const FULL_HEADER_FOLDERS = ["src", "tools", "bin", "test"];
const FULL_HEADER_FILES = ["update-kit.sh", "_make-repo.sh"];
const BISMILLAH_FOLDERS = ["examples", "handbook"];
const SKIPPED_FOLDERS = new Set(["kit", "dist", "vendor", "node_modules", "p0", "_screens"]);
const CODE_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".ts", ".sh", ".py", ".css", ".html", ".htm"]);
const WEBPAGE = "https://bug7a.github.io/ozdenui-game/";
const MIN_FILES = 6; // WHY: fewer means the walk of the folders broke, not that the files are good
const HEADER_LINES = 80; // the header is at the top: a line further down does not count

const COPYRIGHT = /^Copyright 2020-\d{4} Bugra Ozden <bugra\.ozden@gmail\.com> \(https:\/\/bug7a\.github\.io\/\)$/;
const REQUIRED_LINES = [
    { what: "Started Date: <Month YYYY>", pattern: /^Started Date: [A-Z][a-z]+ \d{4}$/ },
    { what: "Webpage: " + WEBPAGE, pattern: new RegExp("^Webpage: " + WEBPAGE.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "$") },
    { what: "Copyright 2020-YYYY Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)", pattern: COPYRIGHT },
    { what: "Licensed under the Apache License, Version 2.0", pattern: /^Licensed under the Apache License, Version 2\.0$/ },
    { what: "SPDX-License-Identifier: Apache-2.0", pattern: /^SPDX-License-Identifier: Apache-2\.0$/ },
];

const kindOf = function (file) {
    const extension = path.extname(file).toLowerCase();
    if (extension === ".sh" || extension === ".py") return "hash";
    if (extension === ".html" || extension === ".htm") return "page";
    return "slash";
};

// The body of the first inline script of a page (null: none). WHY not a <script src> or an import map (JSON): their
// tag is empty or holds data, and the house rule puts Bismillah into the page's own script (a text/plain one holds the
// header of a page whose policy blocks inline scripts: test/csp.html)
const firstInlineScriptOf = function (text) {
    const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let script;
    while ((script = pattern.exec(text))) {
        const attributes = script[1];
        if (/\bsrc\s*=/i.test(attributes)) continue;
        const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attributes) || [])[1];
        if (type && /^(importmap|speculationrules|application\/(ld\+)?json)$/i.test(type)) continue;
        return script[2];
    }
    return null;
};

// A page with no script of its own: "<!-- Bismillah -->" before its <html>
const hasBismillahComment = function (text) {
    return text.split(/<html\b/i)[0].includes("<!-- Bismillah -->");
};

// The lines of the header: of a page, the lines of its first inline <script> (WHY: the house rule puts Bismillah there)
const headerLinesOf = function (text, kind) {
    let body = text;
    if (kind === "page") {
        body = firstInlineScriptOf(text);
        if (body === null) return null;
    }
    const lines = body.split(/\r?\n/).map(function (line) { return line.trim(); });
    if (lines[0] && lines[0].startsWith("#!")) lines.shift(); // WHY: a script run as a program starts with its #! line
    while (lines.length && lines[0] === "") lines.shift();
    return lines.slice(0, HEADER_LINES).map(function (line) {
        return (kind === "hash") ? line.replace(/^#\s?/, "") : line.replace(/^\*\s?/, "");
    });
};

// The problems of one file (an empty list: its header is good). isFull: the whole header, else only Bismillah.
const checkHeader = function (text, fileName, isFull) {
    const kind = kindOf(fileName);
    if (kind === "page" && !isFull && hasBismillahComment(text)) return [];
    const lines = headerLinesOf(text, kind);
    if (!lines) return ["a page without a script of its own: \"<!-- Bismillah -->\" before <html>" + (isFull ? " is not enough here: its first inline <script> has the header" : "")];
    const bismillah = (kind === "hash") ? "Bismillah" : "/* Bismillah */";
    const firstLine = lines[0] || "";
    const problems = [];
    if (firstLine !== bismillah) problems.push("its first line is not " + ((kind === "hash") ? "# Bismillah" : bismillah) + " (it is " + JSON.stringify(firstLine.slice(0, 40)) + ")");
    if (!isFull) return problems;
    const name = path.basename(fileName);
    const hasName = lines.some(function (line) { return line.startsWith(name + " - OzdenUI Game " + SERIES + " "); });
    if (!hasName) problems.push("no line \"" + name + " - OzdenUI Game " + SERIES + " (...)\"");
    REQUIRED_LINES.forEach(function (required) {
        if (!lines.some(function (line) { return required.pattern.test(line); })) problems.push("no line \"" + required.what + "\"");
    });
    return problems;
};

const listFiles = function (folder) {
    const found = [];
    const walk = function (current) {
        if (!fs.existsSync(current)) return;
        fs.readdirSync(current, { withFileTypes: true }).forEach(function (entry) {
            if (entry.name.startsWith(".")) return;
            const full = path.join(current, entry.name);
            if (entry.isDirectory()) {
                if (!SKIPPED_FOLDERS.has(entry.name)) walk(full);
                return;
            }
            if (CODE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) found.push(full);
        });
    };
    walk(folder);
    return found.sort();
};

const results = [];
const report = function (name, problems) {
    results.push({ name: name, problems: problems });
};

// THE SELF-TEST: the check finds a missing header, and takes a good one
const GOOD_HEADER = [
    "/* Bismillah */",
    "",
    "/*",
    "",
    "probe.js - OzdenUI Game " + SERIES + " (a file of the self-test)",
    "",
    "Started Date: November 2026",
    "Webpage: " + WEBPAGE,
    "",
    "Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)",
    "Licensed under the Apache License, Version 2.0",
    "SPDX-License-Identifier: Apache-2.0",
    "",
    "*/",
    "",
    "\"use strict\";",
].join("\r\n");
const selfTestProblems = [];
if (checkHeader(GOOD_HEADER, "probe.js", true).length) selfTestProblems.push("a good header was taken for a bad one: " + checkHeader(GOOD_HEADER, "probe.js", true).join("; "));
if (!checkHeader("\"use strict\";\nconst x = 1;\n", "probe.js", true).length) selfTestProblems.push("a file without a header passed");
if (!checkHeader(GOOD_HEADER.replace("SPDX-License-Identifier: Apache-2.0", ""), "probe.js", true).length) selfTestProblems.push("a header without its SPDX line passed");
if (!checkHeader("<!DOCTYPE html>\n<script>\nconst x = 1;\n</script>\n", "probe.html", false).length) selfTestProblems.push("a page without Bismillah passed");
if (checkHeader("<!DOCTYPE html>\n<!-- Bismillah -->\n<html><script src=\"a.js\"></script></html>\n", "probe.html", false).length) selfTestProblems.push("an example page with <!-- Bismillah --> before <html> was taken for a bad one");
if (checkHeader("<!DOCTYPE html>\n<html><script src=\"a.js\"></script><script type=\"importmap\">{}</script><script>\n/* Bismillah */\nconst x = 1;\n</script></html>\n", "probe.html", false).length) selfTestProblems.push("Bismillah in the first inline script after a <script src> and an import map was not found");
if (!checkHeader("<!DOCTYPE html>\n<html>\n<!-- Bismillah -->\n<script src=\"a.js\"></script></html>\n", "probe.html", false).length) selfTestProblems.push("<!-- Bismillah --> after <html> passed");
if (!checkHeader("<!DOCTYPE html>\n<!-- Bismillah -->\n<html><script>\nconst x = 1;\n</script></html>\n", "probe.html", true).length) selfTestProblems.push("a page of the package (a full header) passed with only <!-- Bismillah -->");
if (checkHeader("#!/usr/bin/env node\n" + GOOD_HEADER, "probe.js", true).length) selfTestProblems.push("a good header after a #! line (bin/game-ui.js) was taken for a bad one");
if (!checkHeader("#!/usr/bin/env node\n\"use strict\";\n", "probe.js", true).length) selfTestProblems.push("a #! line without Bismillah after it passed");
if (checkHeader("#!/usr/bin/env bash\n# Bismillah\n#\n# probe.sh - OzdenUI Game " + SERIES + " (x)\n# Started Date: November 2026\n# Webpage: " + WEBPAGE + "\n# Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)\n# Licensed under the Apache License, Version 2.0\n# SPDX-License-Identifier: Apache-2.0\n", "probe.sh", true).length) selfTestProblems.push("a good shell header was taken for a bad one");
report("the header check finds a missing header (self-test)", selfTestProblems);

// THE FILES OF THE PACKAGE
const fullFiles = FULL_HEADER_FOLDERS.map(function (folder) { return listFiles(path.join(ROOT, folder)); })
    .reduce(function (all, list) { return all.concat(list); }, [])
    .concat(FULL_HEADER_FILES.map(function (name) { return path.join(ROOT, name); }).filter(function (file) { return fs.existsSync(file); }));
const bismillahFiles = BISMILLAH_FOLDERS.map(function (folder) { return listFiles(path.join(ROOT, folder)); })
    .reduce(function (all, list) { return all.concat(list); }, []);

fullFiles.forEach(function (file) {
    report(path.relative(ROOT, file), checkHeader(fs.readFileSync(file, "utf8"), file, true));
});
bismillahFiles.forEach(function (file) {
    report(path.relative(ROOT, file) + " (only Bismillah)", checkHeader(fs.readFileSync(file, "utf8"), file, false));
});
const fileCount = fullFiles.length + bismillahFiles.length;
report("more than " + (MIN_FILES - 1) + " code files were found (" + fileCount + ")", (fileCount >= MIN_FILES) ? [] : ["only " + fileCount]);

// THE README: the names of the API, and absolute links (npmjs.com has no files of the repository to link to)

// The links and the pictures of a Markdown text outside its code blocks: [text](target), <img src>, <source srcset>, <a href>
const linksOf = function (markdown) {
    const prose = markdown.replace(/\r\n/g, "\n").replace(/^```[\w-]*\n[\s\S]*?^```$/gm, "").replace(/`[^`\n]*`/g, "");
    const links = [];
    prose.replace(/\]\(\s*<?([^)\s>]+)/g, function (whole, target) { links.push(target); return whole; });
    prose.replace(/\b(?:src|srcset|href)\s*=\s*["']([^"']+)["']/gi, function (whole, target) { links.push(target.trim().split(/\s+/)[0]); return whole; });
    return links;
};
const isAbsolute = function (link) {
    return /^(https?:\/\/|mailto:)/i.test(link);
};

const readmeSelfTest = [];
const probeNames = checkDocumentNames("Call `ui.menu(\"x\", { titel: \"A\" })` and `ui.hud.bar()`; `ui.nothingHere()`.\n", README_WEB_NAMES);
if (probeNames.problems.length !== 2) readmeSelfTest.push("a text with two wrong names gave " + probeNames.problems.length + " problems: " + probeNames.problems.join("; "));
const probeLinks = linksOf("[a](handbook/README.md) [b](https://x.y/) <img src=\"images/a.png\">\n```html\n<script src=\"game-ui.min.js\"></script>\n```\n");
const relativeProbe = probeLinks.filter(function (link) { return !isAbsolute(link); });
if (relativeProbe.join(",") !== "handbook/README.md,images/a.png") readmeSelfTest.push("the relative links of a probe were " + JSON.stringify(relativeProbe));
report("the README check finds a wrong name and a relative link (self-test)", readmeSelfTest);

if (!fs.existsSync(README_FILE)) {
    report("README.md is there", ["there is no README.md"]);
} else {
    const readme = fs.readFileSync(README_FILE, "utf8");
    const names = checkDocumentNames(readme, README_WEB_NAMES);
    report("README.md: every name of the API exists in src/game-ui.d.ts (" + names.count + " names in backticks and the page)", names.problems);
    const links = linksOf(readme);
    report("README.md: every link and picture is absolute (" + links.length + ")", links.filter(function (link) { return !isAbsolute(link); }).map(function (link) { return "a relative link: " + link; })
        .concat(links.length ? [] : ["no link was found"]));
}

let failures = 0;
results.forEach(function (result) {
    if (result.problems.length) {
        failures++;
        console.log("not ok " + result.name + " - " + result.problems.join("; "));
    } else {
        console.log("ok " + result.name);
    }
});
process.exitCode = failures ? 1 : 0;
