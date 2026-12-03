/* Bismillah */

/*

cli.test.js - OzdenUI Game v0.1 (the checks of the command line: bin/game-ui.js agents, look, --version, help)

node test/cli.test.js     (test/run.js cli runs it)
- agents, in a temp folder: made, the same, updated (the lines of the user outside the marks kept byte for byte),
  added (to a file of the user), a lone start or end mark (an error, nothing changed), CRLF kept, --print, the
  usage for an unknown word.
- look, in a headless Chrome: examples/hello (a PNG of 1280 x 720, the layer found, no error), a page of its own with
  the layer (--press, --click, --pad and --theme in their order, told by the page's console.warn; --size; --mobile: a
  touch phone of 390 x 844 at scale 3), a page that throws (exit 1, the error and its line printed) and a page
  without the layer (exit 1). It needs dist/game-ui.js (npm run build) and Chrome (CHROME_PATH, else the usual places).
It prints "ok <name>" / "not ok <name> - <problem>" and exits 1 on a failure.

Started Date: December 2026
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

const ROOT = path.resolve(__dirname, "..");
const BIN = path.join(ROOT, "bin", "game-ui.js");
const { START_MARK, END_MARK, findBrowser } = require(BIN);
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version;
const RULES = fs.readFileSync(path.join(ROOT, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n").replace(/\s+$/, "");
const BLOCK = [START_MARK, "", RULES, "", END_MARK].join("\n");
const RUN_TIMEOUT_MS = 60000;
const PNG_SIGNATURE = "89504e470d0a1a0a";
const MIN_PICTURE_BYTES = 2000; // WHY: an empty picture of 1280 x 720 is still some hundreds of bytes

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

// Runs the command line in a folder: { code, out, err }
const run = function (args, cwd, env) {
    const result = spawnSync(process.execPath, [BIN].concat(args), { cwd: cwd || ROOT, encoding: "utf8", timeout: RUN_TIMEOUT_MS, env: env || process.env });
    return { code: result.status, out: String(result.stdout || ""), err: String(result.stderr || "") + (result.error ? result.error.message : "") };
};

const tempFolder = function (name) {
    return fs.mkdtempSync(path.join(os.tmpdir(), "ozdenui-game-cli-" + name + "-"));
};

const expect = function (isTrue, problem) {
    return isTrue ? "" : problem;
};

const firstLine = function (text) {
    return JSON.stringify(String(text).trim().split("\n")[0].slice(0, 160));
};

// The size of a PNG file: { width, height } (null: not a PNG)
const pictureOf = function (file) {
    if (!fs.existsSync(file)) return null;
    const bytes = fs.readFileSync(file);
    if (bytes.length < 24 || bytes.subarray(0, 8).toString("hex") !== PNG_SIGNATURE) return null;
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), size: bytes.length };
};

// What a page of the look checks told by console.warn ("pause", "resume"), in order
const signalsOf = function (output) {
    return (output.match(/^console\.warn: look-check: (pause|resume)$/gm) || []).map(function (line) { return line.split(": ").pop(); });
};

const lineNumberOf = function (file, text) {
    return fs.readFileSync(file, "utf8").split("\n").findIndex(function (line) { return line.includes(text); }) + 1;
};

// *** THE COMMAND LINE ITSELF

const binText = fs.readFileSync(BIN, "utf8");
report("bin/game-ui.js starts with its #! line, then Bismillah", [
    expect(/^#!\/usr\/bin\/env node\r?\n\/\* Bismillah \*\/\r?\n/.test(binText), "the first two lines are " + firstLine(binText.split("\n").slice(0, 2).join(" | "))),
    expect(process.platform === "win32" || (fs.statSync(BIN).mode & 0o111) !== 0, "it is not executable (chmod +x bin/game-ui.js)"),
]);
const packageJson = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
report("package.json names the command ozdenui-game and ships bin/ and AGENTS.md", [
    expect(packageJson.bin && packageJson.bin["ozdenui-game"] === "bin/game-ui.js", "bin is " + JSON.stringify(packageJson.bin)),
    expect((packageJson.files || []).includes("bin/") && (packageJson.files || []).includes("AGENTS.md"), "files is " + JSON.stringify(packageJson.files)),
]);
const noDependencies = binText.match(/require\(["']([^"']+)["']\)/g) || [];
report("bin/game-ui.js requires only modules of Node", noDependencies.filter(function (call) { return !/require\(["']node:/.test(call); }).map(function (call) { return "it has " + call; }));

const version = run(["--version"]);
report("--version prints the version", [expect(version.code === 0, "exit " + version.code), expect(version.out.trim() === "ozdenui-game " + VERSION, "it printed " + firstLine(version.out))]);
const help = run(["help"]);
report("help prints the usage of agents and look", [expect(help.code === 0, "exit " + help.code), expect(/Usage:/.test(help.out) && /agents/.test(help.out) && /look/.test(help.out), "it printed " + firstLine(help.out))]);
[["frobnicate"], [], ["agents", "--nope"], ["agents", "a.md", "b.md"], ["look"], ["look", "x.html", "--size", "big"], ["look", "x.html", "--pad", "z"], ["look", "x.html", "--press", "NotAKey"]].forEach(function (args) {
    const wrong = run(args);
    report("an unknown word is the usage and exit 2: " + (args.join(" ") || "(nothing)"), [
        expect(wrong.code === 2, "exit " + wrong.code + " " + firstLine(wrong.err || wrong.out)),
        expect(/Usage:/.test(wrong.err), "no usage on stderr"),
    ]);
});

// *** AGENTS

const agentsFolder = tempFolder("agents");
const agentsFile = path.join(agentsFolder, "AGENTS.md");
const made = run(["agents"], agentsFolder);
report("agents makes AGENTS.md: the rules between the two marks", [
    expect(made.code === 0, "exit " + made.code + " " + firstLine(made.err)),
    expect(/^made: AGENTS\.md/.test(made.out.trim()) && made.out.includes(VERSION), "it printed " + firstLine(made.out)),
    expect(fs.existsSync(agentsFile) && fs.readFileSync(agentsFile, "utf8") === BLOCK + "\n", "the file is not the block of the rules"),
]);
const madeText = fs.readFileSync(agentsFile, "utf8");
const same = run(["agents"], agentsFolder);
report("agents again: the same, nothing written", [
    expect(same.code === 0, "exit " + same.code),
    expect(/^the same: AGENTS\.md/.test(same.out.trim()) && same.out.includes(VERSION), "it printed " + firstLine(same.out)),
    expect(fs.readFileSync(agentsFile, "utf8") === madeText, "the file changed"),
]);

const userHead = "# My game\n\nKeep the code small.\n\n";
const userTail = "\n\n## My own rules\n\nTabs, not spaces.\n";
fs.writeFileSync(agentsFile, userHead + [START_MARK, "", "old rules of an older version", "", END_MARK].join("\n") + userTail);
const updated = run(["agents", "AGENTS.md"], agentsFolder);
const updatedText = fs.readFileSync(agentsFile, "utf8");
report("agents updates the part between the marks, every line of the user kept (the blank line after the end mark too)", [
    expect(updated.code === 0, "exit " + updated.code),
    expect(/^updated: AGENTS\.md/.test(updated.out.trim()), "it printed " + firstLine(updated.out)),
    expect(updatedText === userHead + BLOCK + userTail, "the file is " + JSON.stringify(updatedText.slice(0, 200))),
]);

const claudeFile = path.join(agentsFolder, "CLAUDE.md");
const claudeText = "# CLAUDE.md\n\nRun the tests with npm test.\n";
fs.writeFileSync(claudeFile, claudeText);
const added = run(["agents", "CLAUDE.md"], agentsFolder);
const addedText = fs.readFileSync(claudeFile, "utf8");
report("agents CLAUDE.md adds the part to the end of a file of the user, after a blank line", [
    expect(added.code === 0, "exit " + added.code),
    expect(/^added: CLAUDE\.md/.test(added.out.trim()) && added.out.includes(VERSION), "it printed " + firstLine(added.out)),
    expect(addedText === claudeText + "\n" + BLOCK + "\n", "the file is " + JSON.stringify(addedText.slice(0, 200))),
]);
const addedAgain = run(["agents", "CLAUDE.md"], agentsFolder);
report("agents CLAUDE.md again: the same", [expect(/^the same: CLAUDE\.md/.test(addedAgain.out.trim()), "it printed " + firstLine(addedAgain.out)), expect(fs.readFileSync(claudeFile, "utf8") === addedText, "the file changed")]);

const loneFile = path.join(agentsFolder, "LONE.md");
const loneText = "# Mine\n\n" + START_MARK + "\n\nthe rules, the end mark deleted\n\n## My notes\n";
fs.writeFileSync(loneFile, loneText);
const lone = run(["agents", "LONE.md"], agentsFolder);
report("agents with a lone start mark: a clear error, nothing changed", [
    expect(lone.code === 1, "exit " + lone.code),
    expect(/start mark/.test(lone.err) && /end mark/.test(lone.err) && /Nothing was changed/.test(lone.err), "it printed " + firstLine(lone.err || lone.out)),
    expect(fs.readFileSync(loneFile, "utf8") === loneText, "the file changed"),
]);
const loneEndText = "# Mine\n\nthe rules, the start mark deleted\n\n" + END_MARK + "\n";
fs.writeFileSync(loneFile, loneEndText);
const loneEnd = run(["agents", "LONE.md"], agentsFolder);
report("agents with a lone end mark: a clear error, nothing changed", [
    expect(loneEnd.code === 1, "exit " + loneEnd.code),
    expect(/end mark/.test(loneEnd.err) && /no start mark/.test(loneEnd.err), "it printed " + firstLine(loneEnd.err || loneEnd.out)),
    expect(fs.readFileSync(loneFile, "utf8") === loneEndText, "the file changed"),
]);

const crlfFile = path.join(agentsFolder, "CRLF.md");
const crlfText = "# Windows notes\r\n\r\nA line.\r\n";
fs.writeFileSync(crlfFile, crlfText);
const crlfAdded = run(["agents", "CRLF.md"], agentsFolder);
const crlfAfter = fs.readFileSync(crlfFile, "utf8");
const lfOnly = function (text) { return /(^|[^\r])\n/.test(text); };
report("agents keeps a CRLF file CRLF (added)", [
    expect(/^added:/.test(crlfAdded.out.trim()), "it printed " + firstLine(crlfAdded.out)),
    expect(crlfAfter === crlfText + "\r\n" + BLOCK.split("\n").join("\r\n") + "\r\n", "the file is " + JSON.stringify(crlfAfter.slice(0, 120))),
    expect(!lfOnly(crlfAfter), "a line ends with LF only"),
]);
fs.writeFileSync(crlfFile, crlfAfter.replace(RULES.split("\n")[0], "# an older heading"));
const crlfUpdated = run(["agents", "CRLF.md"], agentsFolder);
const crlfUpdatedText = fs.readFileSync(crlfFile, "utf8");
report("agents keeps a CRLF file CRLF (updated, then the same)", [
    expect(/^updated:/.test(crlfUpdated.out.trim()), "it printed " + firstLine(crlfUpdated.out)),
    expect(crlfUpdatedText === crlfAfter && !lfOnly(crlfUpdatedText), "the file is not the CRLF text of before"),
    expect(/^the same:/.test(run(["agents", "CRLF.md"], agentsFolder).out.trim()), "a third run did not say the same"),
]);

const printFolder = tempFolder("print");
const printed = run(["agents", "--print"], printFolder);
report("agents --print prints the part and writes nothing", [
    expect(printed.code === 0, "exit " + printed.code),
    expect(printed.out === BLOCK + "\n", "it printed " + firstLine(printed.out)),
    expect(!fs.readdirSync(printFolder).length, "it wrote " + fs.readdirSync(printFolder).join(", ")),
]);

// *** LOOK

const bundle = path.join(ROOT, "dist", "game-ui.js");
const pageFolder = tempFolder("look");
const pictureFolder = tempFolder("pictures");
const writePage = function (name, body) {
    const file = path.join(pageFolder, name);
    fs.writeFileSync(file, "<!DOCTYPE html>\n<html lang=\"en\">\n<head><meta charset=\"utf-8\"><title>look " + name + "</title></head>\n"
        + "<body style=\"margin: 0; background: #102030\">\n"
        + "<canvas id=\"game\" width=\"1280\" height=\"720\" style=\"display: block; width: 100vw; height: 100vh\"></canvas>\n"
        + body + "\n</body>\n</html>\n");
    return file;
};

if (!fs.existsSync(bundle)) {
    report("look: dist/game-ui.js is there", ["it is missing: npm run build"]);
} else {
    fs.copyFileSync(bundle, path.join(pageFolder, "game-ui.js"));

    const helloPage = path.join(ROOT, "examples", "hello", "index.html");
    if (fs.existsSync(helloPage)) {
        const helloPicture = path.join(pictureFolder, "hello.png");
        const hello = run(["look", "examples/hello", helloPicture]);
        const picture = pictureOf(helloPicture);
        report("look examples/hello: a picture of 1280 x 720, the layer found, no error", [
            expect(hello.code === 0, "exit " + hello.code + ": " + (hello.out + hello.err).trim().split("\n").slice(-4).join(" | ")),
            expect(picture && picture.width === 1280 && picture.height === 720 && picture.size > MIN_PICTURE_BYTES, "the picture is " + JSON.stringify(picture)),
            expect(/^the layer: found$/m.test(hello.out), "no \"the layer: found\""),
            expect(/^0 errors, 0 warnings$/m.test(hello.out), "not 0 errors, 0 warnings"),
        ]);
    } else {
        console.log("# examples/hello is not there yet: look runs on the pages of this check only");
    }

    // The page tells what happened with console.warn (look prints the warnings; they do not fail it)
    const layerPage = writePage("layer.html", [
        "<script src=\"game-ui.js\"></script>",
        "<script>",
        "const query = new URLSearchParams(location.search);",
        "const ui = GameUI.attach(\"#game\", { id: \"look-check\", theme: query.get(\"theme\") || \"dark\" });",
        "ui.pauseMenu();",
        "ui.onPause(function () { console.warn(\"look-check: pause\"); });",
        "ui.onResume(function () { console.warn(\"look-check: resume\"); });",
        "console.warn(\"look-check: theme \" + query.get(\"theme\") + \", touch points \" + navigator.maxTouchPoints);",
        "</script>",
    ].join("\n"));
    const defaultPicture = layerPage.replace(/\.html$/, ".png");
    const acted = run(["look", layerPage, "--press", "Escape", "--click", "Resume", "--pad", "start", "--theme", "light", "--size", "800x600", "--wait", "0.5"]);
    const actedPicture = pictureOf(defaultPicture);
    const signals = signalsOf(acted.out);
    report("look: --press, --click and --pad in their order, --theme, --size, the picture next to the page", [
        expect(acted.code === 0, "exit " + acted.code + ": " + (acted.out + acted.err).trim().split("\n").slice(-4).join(" | ")),
        expect(signals.join(" ") === "pause resume pause", "the page told " + JSON.stringify(signals.join(" "))),
        expect(/look-check: theme light/.test(acted.out), "no ?theme=light in the address"),
        expect(actedPicture && actedPicture.width === 800 && actedPicture.height === 600, "the picture next to the page is " + JSON.stringify(actedPicture)),
        expect(/^the layer: found$/m.test(acted.out) && /^0 errors, \d+ warnings$/m.test(acted.out), "the end of the output: " + acted.out.trim().split("\n").slice(-2).join(" | ")),
        expect(/^\s+at .*layer\.html:\d+:\d+\n\s+> ui\.onPause\(function \(\) \{ console\.warn\("look-check: pause"\); \}\);$/m.test(acted.out), "the place and the line of a warning are not printed"),
    ]);

    const mobilePicture = path.join(pictureFolder, "mobile.png");
    const mobile = run(["look", layerPage, mobilePicture, "--mobile", "--press", "Escape", "--click", "Resume"]);
    const mobileShot = pictureOf(mobilePicture);
    const mobileSignals = signalsOf(mobile.out);
    report("look --mobile: a touch phone of 390 x 844 at scale 3, a click is a touch", [
        expect(mobile.code === 0, "exit " + mobile.code + ": " + (mobile.out + mobile.err).trim().split("\n").slice(-4).join(" | ")),
        expect(mobileShot && mobileShot.width === 390 * 3 && mobileShot.height === 844 * 3, "the picture is " + JSON.stringify(mobileShot)),
        expect(/touch points [1-9]/.test(mobile.out), "no touch points"),
        expect(mobileSignals.join(" ") === "pause resume", "the page told " + JSON.stringify(mobileSignals.join(" "))),
    ]);

    const throwingPage = writePage("throws.html", [
        "<script src=\"game-ui.js\"></script>",
        "<script>",
        "GameUI.attach(\"#game\", { id: \"look-check\" });",
        "const startTheGame = function () { throw new Error(\"look-check boom\"); };",
        "startTheGame();",
        "</script>",
    ].join("\n"));
    const throwing = run(["look", throwingPage, path.join(pictureFolder, "throws.png")]);
    report("look on a page that throws: exit 1, the error printed with its line", [
        expect(throwing.code === 1, "exit " + throwing.code),
        expect(/^uncaught error: Error: look-check boom$/m.test(throwing.out), "the error is not printed: " + firstLine(throwing.out)),
        expect(new RegExp("^\\s+at .*throws\\.html:" + lineNumberOf(throwingPage, "throw new Error") + ":\\d+$", "m").test(throwing.out), "its place is not printed"),
        expect(/^\s+> const startTheGame = function \(\) \{ throw new Error\("look-check boom"\); \};$/m.test(throwing.out), "its line is not printed"),
        expect(/^the layer: found$/m.test(throwing.out) && /^1 error, 0 warnings$/m.test(throwing.out), "the end of the output: " + throwing.out.trim().split("\n").slice(-2).join(" | ")),
        expect(pictureOf(path.join(pictureFolder, "throws.png")), "no picture"),
    ]);

    const plainPage = writePage("plain.html", "<script>document.title = \"no layer\";</script>");
    const plain = run(["look", plainPage, path.join(pictureFolder, "plain.png")]);
    report("look on a page without the layer: exit 1, the layer: not found", [
        expect(plain.code === 1, "exit " + plain.code),
        expect(/^the layer: not found$/m.test(plain.out) && /^0 errors, 0 warnings$/m.test(plain.out), "the end of the output: " + plain.out.trim().split("\n").slice(-2).join(" | ")),
    ]);

    // A Chrome whose sandbox can not start (Docker, WSL, Ubuntu 24.04 with a Chrome of its own): a program that stops as
    // that Chrome does, and starts the real one when it gets --no-sandbox. WHY not on Windows: CHROME_PATH must be a program there
    // WHY not as root: look gives --no-sandbox at once to a Chrome of root (Linux), so there is nothing to start again
    const isRoot = process.platform === "linux" && typeof process.getuid === "function" && process.getuid() === 0;
    if (process.platform === "win32" || isRoot) {
        console.log("# look without a sandbox: not on Windows (the stand-in Chrome is a shell script), not as root");
    } else {
        const fakeChrome = path.join(pageFolder, "chrome-without-sandbox.sh");
        const callsFile = path.join(pageFolder, "chrome-calls.txt");
        fs.writeFileSync(fakeChrome, [
            "#!/bin/sh",
            "echo \"$*\" >> \"$CHROME_CALLS\"",
            "case \" $* \" in *\" --no-sandbox \"*) exec \"$REAL_CHROME\" \"$@\" ;; esac",
            "echo \"FATAL: No usable sandbox! (the stand-in of the check)\" >&2",
            "exit 1",
        ].join("\n") + "\n");
        fs.chmodSync(fakeChrome, 0o755);
        const env = Object.assign({}, process.env, { CHROME_PATH: fakeChrome, REAL_CHROME: findBrowser(), CHROME_CALLS: callsFile });
        const unsandboxed = run(["look", layerPage, path.join(pictureFolder, "no-sandbox.png")], ROOT, env);
        const calls = fs.existsSync(callsFile) ? fs.readFileSync(callsFile, "utf8").trim().split("\n") : [];
        const sandboxOf = calls.map(function (line) { return / --no-sandbox( |$)/.test(" " + line) ? "without" : "with"; }).join(", ");
        report("look: a Chrome that stops at its start is started again with --no-sandbox, and says so", [
            expect(unsandboxed.code === 0, "exit " + unsandboxed.code + ": " + (unsandboxed.out + unsandboxed.err).trim().split("\n").slice(-4).join(" | ")),
            expect(sandboxOf === "with, without", "the starts of Chrome (its sandbox): " + (sandboxOf || "none") + " (uid " + (process.getuid ? process.getuid() : "?") + ")"),
            expect(/^look: Chrome stopped at its start \(.*No usable sandbox.*\); started again with --no-sandbox$/m.test(unsandboxed.out), "no note: " + firstLine(unsandboxed.out)),
            expect(/^the layer: found$/m.test(unsandboxed.out), "no \"the layer: found\""),
        ]);
    }
}

[agentsFolder, printFolder, pageFolder, pictureFolder].forEach(function (folder) {
    fs.rmSync(folder, { recursive: true, force: true });
});
process.exitCode = failures ? 1 : 0;
