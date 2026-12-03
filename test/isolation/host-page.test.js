/* Bismillah */

/*

host-page.test.js - OzdenUI Game v0.1 (the page of the game is the same with the bundle, and it still scrolls)

node test/isolation/host-page.test.js     (test/run.js isolation runs it)
host-page.html with the bundle and 3 attaches against the same page without the bundle: the same computed styles of
html and body, title, classes and style attributes; the style sheets of the layer come once. With a layer over the
canvas and no screen open, a real wheel over the canvas and PageDown scroll the page, and the layer follows the canvas.
Prints "ok <name>" / "not ok <name> - <problem>"; exit code 1 on a failure.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const puppeteer = require("puppeteer-core");
const { startServer } = require(path.join(ROOT, "test", "server.js"));
const { findBrowser } = require(path.join(ROOT, "bin", "game-ui.js"));

let failures = 0;
const report = function (name, problems) {
    if (problems.length) failures++;
    console.log((problems.length ? "not ok " : "ok ") + name + (problems.length ? " - " + problems.join("; ") : ""));
};

const stateOf = function () {
    const styleOf = function (element) {
        const style = getComputedStyle(element);
        const values = {};
        for (let i = 0; i < style.length; i++) values[style[i]] = style.getPropertyValue(style[i]);
        return values;
    };
    return {
        html: styleOf(document.documentElement),
        body: styleOf(document.body),
        title: document.title,
        htmlClass: document.documentElement.className,
        bodyClass: document.body.className,
        htmlStyle: document.documentElement.getAttribute("style"),
        bodyStyle: document.body.getAttribute("style"),
        scrollHeight: document.documentElement.scrollHeight,
    };
};

const differences = function (a, b, what) {
    const found = [];
    Object.keys(Object.assign({}, a, b)).forEach(function (key) {
        if (a[key] !== b[key]) found.push(what + " " + key + ": " + JSON.stringify(a[key]) + " -> " + JSON.stringify(b[key]));
    });
    return found;
};

(async function () {
    const server = await startServer({ root: ROOT });
    const args = (process.platform === "linux") ? ["--no-sandbox"] : []; // WHY: the CI runs as root on Linux
    const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true, args: args });
    try {
        const plain = await browser.newPage();
        await plain.setViewport({ width: 1280, height: 720 });
        await plain.goto(server.url + "test/isolation/host-page.html", { waitUntil: "load" });
        const without = await plain.evaluate(stateOf);

        const page = await browser.newPage();
        const errors = [];
        page.on("pageerror", function (error) { errors.push(error.message); });
        page.on("console", function (message) {
            if (message.type() === "error") errors.push(message.text());
        });
        await page.setViewport({ width: 1280, height: 720 });
        await page.goto(server.url + "test/isolation/host-page.html?bundle=1", { waitUntil: "load" });
        const sheets = await page.evaluate(function () {
            const counts = [];
            let ui = null;
            for (let i = 0; i < 3; i++) {
                ui = GameUI.attach("#game", { width: 1280, height: 720 });
                counts.push({ adopted: document.adoptedStyleSheets.length, styles: document.querySelectorAll("style").length });
            }
            window.__ui = ui;
            return counts;
        });
        await new Promise(function (resolve) { setTimeout(resolve, 300); });
        const withIt = await page.evaluate(stateOf);
        report("html and body: the same computed styles, title, classes and style attributes with the bundle and 3 attaches",
            differences(without.html, withIt.html, "html").concat(differences(without.body, withIt.body, "body"),
                differences({ title: without.title, htmlClass: without.htmlClass, bodyClass: without.bodyClass, htmlStyle: without.htmlStyle, bodyStyle: without.bodyStyle, scrollHeight: without.scrollHeight },
                    { title: withIt.title, htmlClass: withIt.htmlClass, bodyClass: withIt.bodyClass, htmlStyle: withIt.htmlStyle, bodyStyle: withIt.bodyStyle, scrollHeight: withIt.scrollHeight }, "")).slice(0, 6));
        report("3 attaches add the style sheets of the layer once (" + JSON.stringify(sheets) + ")",
            (sheets[0].adopted === sheets[2].adopted && sheets[0].styles === sheets[2].styles && sheets[0].adopted >= 1 && sheets[2].styles === 1) ? [] : ["they grew or none came"]);

        // The wheel over the canvas (the layer is over it, no screen open) and PageDown scroll the page
        const canvasCenter = async function () {
            return page.evaluate(function () {
                const rect = document.getElementById("game").getBoundingClientRect();
                return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
            });
        };
        await page.evaluate(function () { document.getElementById("game").scrollIntoView({ block: "center" }); });
        const startY = await page.evaluate(function () { return window.scrollY; });
        const center = await canvasCenter();
        const topElement = await page.evaluate(function (point) {
            const element = document.elementFromPoint(point.x, point.y);
            return element ? element.tagName + "." + element.className : "";
        }, center);
        await page.mouse.move(center.x, center.y);
        await page.mouse.wheel({ deltaY: 300 });
        await new Promise(function (resolve) { setTimeout(resolve, 400); });
        const afterWheel = await page.evaluate(function () { return window.scrollY; });
        report("the wheel over the canvas scrolls the page while no screen is open (" + startY + " -> " + afterWheel + ", under the pointer: " + topElement + ")",
            (afterWheel > startY) ? [] : ["the page did not scroll"]);
        await page.mouse.click(5, 5); // WHY: the focus on the page, not on an element of the layer
        await page.keyboard.press("PageDown");
        await new Promise(function (resolve) { setTimeout(resolve, 500); });
        const afterPageDown = await page.evaluate(function () { return window.scrollY; });
        report("PageDown scrolls the page while no screen is open (" + afterWheel + " -> " + afterPageDown + ")",
            (afterPageDown > afterWheel) ? [] : ["the page did not scroll"]);
        const follows = await page.evaluate(function () {
            const canvas = document.getElementById("game").getBoundingClientRect();
            const layer = window.__ui.layer.elem.getBoundingClientRect();
            return [Math.round(canvas.top - layer.top), Math.round(canvas.left - layer.left), Math.round(canvas.width - layer.width)];
        });
        await new Promise(function (resolve) { setTimeout(resolve, 100); });
        report("the layer follows the canvas after the page scrolled (" + follows.join(", ") + ")", follows.every(function (value) { return Math.abs(value) <= 1; }) ? [] : ["it stayed behind"]);
        report("no page error, no console error", errors);
    } finally {
        await browser.close();
        await server.close();
    }
    process.exitCode = failures ? 1 : 0;
})();
