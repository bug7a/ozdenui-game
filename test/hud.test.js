/* Bismillah */

/*

hud.test.js - OzdenUI Game v0.1 (the tests of src/hud.js)

Runs on test/index.html and test/layer.html, after core.test.js. The page has <canvas id="game" width="1280"
height="720">, shown at 960 x 540 at 40, 30 (the scale of the stage: 0.75). The positions are read in design px from
the edges of the stage. Groups: the corners, the bar, the counter, the timer, the ring, the text, the button, the
notice, writes only on change, speed, the pointer, remove / clear / visible, warnings, the looks, detach.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// WHY a function: the test files share the global scope of the page; their own names stay inside
(function () {

    const DESIGN_WIDTH = 1280;
    const DESIGN_HEIGHT = 720;
    const MARGIN = 24; // the default hudMargin
    const PART_GAP = 12;
    const NOTICE_FADE_MS = 200;
    const PX = 0.6; // design px: a position read from the page is within this
    const NEAR = 0.01;
    const SPEED_MS = 3000;
    const SPEED_MEDIAN_MS = 2;
    const SPEED_MAX_MS = 50;
    const CORNER_NAMES = ["top-left", "top", "top-right", "left", "right", "bottom-left", "bottom", "bottom-right"];

    // The core of every layer (WHY after DOMContentLoaded when GameUI is not there yet: ?bundle=mjs imports the bundle
    // as a module, which runs after the classic scripts of the page)
    const cores = new WeakMap();
    const keepCores = function () {
        GameUI.extend(function (ui, core) { cores.set(ui, core); });
    };
    if (typeof GameUI !== "undefined") keepCores();
    else window.addEventListener("DOMContentLoaded", keepCores);

    // *** HELPERS:

    const gameCanvas = function () {
        return document.getElementById("game");
    };

    const coreOf = function (ui) {
        return cores.get(ui);
    };

    const attachLayer = function (options) {
        return GameUI.attach(gameCanvas(), Object.assign({ width: DESIGN_WIDTH, height: DESIGN_HEIGHT, uiScale: 1 }, options));
    };

    // A canvas shown small (320 x 180: the scale of the stage 0.25), as on a phone
    const smallCanvas = function () {
        return makeCanvas(DESIGN_WIDTH, DESIGN_HEIGHT, "position: absolute; left: 0; top: 0; width: 320px; height: 180px;");
    };

    const near = function (actual, expected, tolerance, message) {
        assert(Math.abs(actual - expected) <= tolerance, (message || "near") + ": expected " + expected + ", got " + actual);
    };

    const elementOfPart = function (target) {
        return (target && target.box) ? target.box.elem : target.elem || target;
    };

    // The place of a part in design px: its distance from each edge of the stage, and its center
    const edgesOf = function (ui, target) {
        const stage = ui.stage.elem.getBoundingClientRect();
        const rect = elementOfPart(target).getBoundingClientRect();
        const scale = ui.scale();
        return {
            left: (rect.left - stage.left) / scale,
            top: (rect.top - stage.top) / scale,
            right: (stage.right - rect.right) / scale,
            bottom: (stage.bottom - rect.bottom) / scale,
            centerX: ((rect.left + rect.right) / 2 - stage.left) / scale,
            centerY: ((rect.top + rect.bottom) / 2 - stage.top) / scale,
            width: rect.width / scale,
            height: rect.height / scale,
        };
    };

    // The corner group of a part
    const cornerOf = function (part) {
        return part.box.elem.parentElement;
    };

    const scaleOf = function (element) {
        const match = /scale\(([\d.]+)\)/.exec(element.style.transform);
        return match ? Number(match[1]) : 1;
    };

    // A CSS color as the browser computes it ("rgb(...)" / "rgba(...)")
    const cssColor = function (value) {
        const probe = document.createElement("div");
        probe.style.color = value;
        document.body.appendChild(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    };

    const backgroundOf = function (element) {
        return getComputedStyle(element).backgroundColor;
    };

    const textColorOf = function (element) {
        return getComputedStyle(element).color;
    };

    const isDisplayed = function (element) {
        return !!element && getComputedStyle(element).display !== "none";
    };

    // The value text of a part: its last label
    const valueTextOf = function (part) {
        const labels = part.box.elem.querySelectorAll(".basic_label");
        return labels.length ? labels[labels.length - 1].textContent : "";
    };

    // The fill of a bar: the only box of its track (the only box of its chip)
    const fillOf = function (bar) {
        return bar.box.elem.querySelector(":scope > .basic_box").firstElementChild;
    };

    // The scaleX of the fill of a bar
    const fillScaleOf = function (bar) {
        const match = /scaleX\(([\d.e-]+)\)/.exec(fillOf(bar).style.transform);
        return match ? Number(match[1]) : NaN;
    };

    const ringCirclesOf = function (ring) {
        return ring.box.elem.querySelectorAll("svg circle");
    };

    // The part of the circle the ring shows (0 ... 1)
    const ringShownOf = function (ring) {
        const circle = ringCirclesOf(ring)[1];
        const length = Number(circle.getAttribute("stroke-dasharray"));
        return 1 - Number(circle.getAttribute("stroke-dashoffset")) / length;
    };

    const noticeOf = function (ui) {
        return ui.hud.elem.querySelector("[role='status']");
    };

    // Every change of the HUD in the page while fn runs
    const mutationsOf = function (ui, fn) {
        const observer = new MutationObserver(function () {});
        observer.observe(ui.hud.elem, { subtree: true, childList: true, attributes: true, characterData: true });
        try {
            fn();
            return observer.takeRecords().length;
        } finally {
            observer.disconnect();
        }
    };

    // How many console.warn calls fn makes (they still go to the checks of the harness)
    const countWarnings = function (fn) {
        const harnessWarn = console.warn;
        let count = 0;
        console.warn = function () {
            count++;
            return harnessWarn.apply(console, arguments);
        };
        try {
            fn();
        } finally {
            console.warn = harnessWarn;
        }
        return count;
    };

    const median = function (numbers) {
        const sorted = numbers.slice().sort(function (a, b) { return a - b; });
        return sorted[Math.floor(sorted.length / 2)];
    };

    // *** THE CORNERS:

    test("hud: the 8 corners: a part at hudMargin from the edges of its corner, the middle ones centered", function () {
        const ui = attachLayer();
        const counters = {};
        CORNER_NAMES.forEach(function (corner) {
            counters[corner] = ui.hud.counter({ corner: corner, label: corner, value: 7 });
        });
        const expect = function (corner, checks) {
            const edges = edgesOf(ui, counters[corner]);
            Object.keys(checks).forEach(function (side) {
                near(edges[side], checks[side], PX, corner + " " + side);
            });
        };
        expect("top-left", { left: MARGIN, top: MARGIN });
        expect("top", { centerX: DESIGN_WIDTH / 2, top: MARGIN });
        expect("top-right", { right: MARGIN, top: MARGIN });
        expect("left", { left: MARGIN, centerY: DESIGN_HEIGHT / 2 });
        expect("right", { right: MARGIN, centerY: DESIGN_HEIGHT / 2 });
        expect("bottom-left", { left: MARGIN, bottom: MARGIN });
        expect("bottom", { centerX: DESIGN_WIDTH / 2, bottom: MARGIN });
        expect("bottom-right", { right: MARGIN, bottom: MARGIN });
    });

    test("hud: the parts of a top corner stack down, of a bottom corner up, of a side in its middle; gap 12", function () {
        const ui = attachLayer();
        const first = ui.hud.counter({ corner: "top-right", label: "A" });
        const second = ui.hud.timer({ corner: "top-right", label: "B" });
        near(edgesOf(ui, second).top, edgesOf(ui, first).top + edgesOf(ui, first).height + PART_GAP, PX, "top-right: the second under the first");
        near(edgesOf(ui, second).right, MARGIN, PX, "top-right: aligned to the right");
        const low = ui.hud.ring({ corner: "bottom-left", label: "C" });
        const high = ui.hud.counter({ corner: "bottom-left", label: "D" });
        near(edgesOf(ui, low).bottom, MARGIN, PX, "bottom-left: the first at the bottom edge");
        near(edgesOf(ui, high).bottom, edgesOf(ui, low).bottom + edgesOf(ui, low).height + PART_GAP, PX, "bottom-left: the second over it");
        near(edgesOf(ui, high).left, MARGIN, PX, "bottom-left: aligned to the left");
        const upper = ui.hud.counter({ corner: "left", label: "E" });
        const lower = ui.hud.counter({ corner: "left", label: "F" });
        near(edgesOf(ui, lower).top - (edgesOf(ui, upper).top + edgesOf(ui, upper).height), PART_GAP, PX, "left: gap 12");
        const middle = (edgesOf(ui, upper).top + DESIGN_HEIGHT - edgesOf(ui, lower).bottom) / 2;
        near(middle, DESIGN_HEIGHT / 2, PX, "left: the pair in the middle");
    });

    test("hud: the hudMargin option", function () {
        const ui = attachLayer({ hudMargin: 40 });
        const counter = ui.hud.counter({ corner: "top-left" });
        const ring = ui.hud.ring({ corner: "bottom-right" });
        near(edgesOf(ui, counter).left, 40, PX, "left");
        near(edgesOf(ui, counter).top, 40, PX, "top");
        near(edgesOf(ui, ring).right, 40, PX, "right");
        near(edgesOf(ui, ring).bottom, 40, PX, "bottom");
    });

    test("hud: the safe area is added to the margin; the corners follow a new place", function () {
        const ui = attachLayer();
        const counter = ui.hud.counter({ corner: "top-left" });
        const timer = ui.hud.timer({ corner: "bottom" });
        ui.layer.elem.style.setProperty("--game-ui-safe-top", "100px");
        ui.layer.elem.style.setProperty("--game-ui-safe-bottom", "300px");
        ui.place();
        const safe = coreOf(ui).safeArea;
        assert(safe.top > 0 && safe.bottom > 0, "the faked insets cover the stage");
        near(edgesOf(ui, counter).top, MARGIN + safe.top, PX, "top-left: margin + safe top");
        near(edgesOf(ui, counter).left, MARGIN, PX, "top-left: no inset at the left");
        near(edgesOf(ui, timer).bottom, MARGIN + safe.bottom, PX, "bottom: margin + safe bottom");
    });

    test("hud: fit expand: on a wider canvas the right corners follow the edge of the stage", function () {
        const canvas = makeCanvas(1280, 720, "position: absolute; left: 0; top: 0; width: 960px; height: 400px;");
        const ui = GameUI.attach(canvas, { uiScale: 1 });
        const counter = ui.hud.counter({ corner: "top-right" });
        const ring = ui.hud.ring({ corner: "bottom-right" });
        assert(ui.width > DESIGN_WIDTH, "the stage is wider than the design: " + ui.width);
        near(edgesOf(ui, counter).right, MARGIN, PX, "top-right");
        near(edgesOf(ui, ring).bottom, MARGIN, PX, "bottom-right");
        canvas.style.height = "540px";
        ui.place();
        equal(ui.width, DESIGN_WIDTH, "the stage of the design shape");
        near(edgesOf(ui, counter).right, MARGIN, PX, "top-right after the new place");
        near(edgesOf(ui, ring).bottom, MARGIN, PX, "bottom-right after the new place");
    });

    test("hud: uiScale auto on a small stage: each corner grows by core.uiFactor() from its corner", function () {
        const ui = GameUI.attach(smallCanvas(), { uiScale: "auto" });
        const factor = coreOf(ui).uiFactor();
        near(factor, GameUI.MAX_UI_FACTOR, NEAR, "the factor of a 0.25 stage");
        const counter = ui.hud.counter({ corner: "top-left", label: "Score" });
        const ring = ui.hud.ring({ corner: "bottom-right" });
        const timer = ui.hud.timer({ corner: "top" });
        equal(scaleOf(cornerOf(counter)), factor, "top-left: scale(" + factor + ")");
        equal(cornerOf(counter).style.transformOrigin, "0px 0px", "top-left: from its corner");
        equal(cornerOf(ring).style.transformOrigin, "100% 100%", "bottom-right: from its corner");
        equal(cornerOf(timer).style.transformOrigin, "50% 0px", "top: from the middle of the top");
        near(edgesOf(ui, counter).left, MARGIN, PX, "top-left: still at the margin");
        near(edgesOf(ui, counter).top, MARGIN, PX, "top-left: still at the margin (top)");
        near(edgesOf(ui, ring).right, MARGIN, PX, "bottom-right: still at the margin");
        near(edgesOf(ui, ring).bottom, MARGIN, PX, "bottom-right: still at the margin (bottom)");
        near(edgesOf(ui, timer).centerX, DESIGN_WIDTH / 2, PX, "top: still centered");
        // WHY + factor / 2: offsetWidth is the width rounded to a whole px (a fractional text on Windows and Linux)
        near(edgesOf(ui, counter).width, counter.box.elem.offsetWidth * factor, PX + factor / 2, "the chip is that much larger");
    });

    test("hud: uiScale: a line of corners grows by one factor, capped so they do not meet, never under 1", function () {
        const ui = GameUI.attach(smallCanvas(), { uiScale: "auto" });
        // WHY 320: with 400 the bar, the counter and the timer of the line did not fit the stage at 1 with the
        // wider fonts of Linux, and a part never goes under 1 (a test of the cap, not of a full line)
        const bar = ui.hud.bar({ label: "HULL", width: 320 });
        const counter = ui.hud.counter({ label: "Score", value: 123456 });
        const barScale = scaleOf(cornerOf(bar));
        assert(barScale < GameUI.MAX_UI_FACTOR && barScale > 1, "the line is capped: " + barScale);
        equal(scaleOf(cornerOf(counter)), barScale, "one factor for the line");
        const gapBetween = function (leftPart, rightPart) {
            return (DESIGN_WIDTH - edgesOf(ui, rightPart).right - edgesOf(ui, rightPart).width) - (edgesOf(ui, leftPart).left + edgesOf(ui, leftPart).width);
        };
        // WHY + 1: the box of a scaled text is snapped to device px (Windows: 12.6)
        assert(gapBetween(bar, counter) >= PART_GAP - PX && gapBetween(bar, counter) <= PART_GAP + 1, "the bar and the counter: as near as the gap, not nearer: " + gapBetween(bar, counter));
        const timer = ui.hud.timer({ label: "TIME" });
        assert(scaleOf(cornerOf(timer)) < barScale, "a part in the middle of the line: smaller again");
        const sizesOf = function () {
            return [bar, timer, counter].map(function (part) {
                const edges = edgesOf(ui, part);
                return "x " + edges.left.toFixed(2) + " w " + edges.width.toFixed(2) + " offsetW " + part.box.elem.offsetWidth + " s " + scaleOf(cornerOf(part));
            }).join("; ");
        };
        assert(gapBetween(bar, timer) >= PART_GAP - PX, "the bar and the timer do not meet: " + gapBetween(bar, timer) + " (" + sizesOf() + ")");
        assert(gapBetween(timer, counter) >= PART_GAP - PX, "the timer and the counter do not meet: " + gapBetween(timer, counter));
        const ring = ui.hud.ring({ corner: "bottom-right" });
        equal(scaleOf(cornerOf(ring)), GameUI.MAX_UI_FACTOR, "another line: its own factor");
        const wide = ui.hud.bar({ corner: "left", label: "WIDE", width: 1200 });
        equal(scaleOf(cornerOf(wide)), 1, "a part wider than the room: 1, never smaller");
    });

    test("hud: uiScale 1 leaves the corners as they are; a number is that factor", function () {
        let ui = attachLayer({ uiScale: 1 });
        const counter = ui.hud.counter({});
        equal(cornerOf(counter).style.transform, "", "uiScale 1: no transform");
        ui.detach();
        ui = attachLayer({ uiScale: 1.5 });
        const bigger = ui.hud.counter({ label: "Score" });
        equal(scaleOf(cornerOf(bigger)), 1.5, "uiScale 1.5");
        near(edgesOf(ui, bigger).right, MARGIN, PX, "from its corner: still at the margin");
    });

    // *** THE BAR:

    test("hud.bar: the defaults: top-left, full (value = max 100), the value text, the good color, 240 px", function () {
        const ui = attachLayer();
        const bar = ui.hud.bar({ label: "HULL" });
        equal(bar.value, 100, "value");
        equal(bar.max, 100, "max");
        equal(cornerOf(bar).parentElement, ui.hud.elem, "in a corner of the HUD");
        near(edgesOf(ui, bar).left, MARGIN, PX, "top-left");
        equal(fillScaleOf(bar), 1, "full");
        equal(valueTextOf(bar), "100", "the value text");
        equal(backgroundOf(fillOf(bar)), cssColor(GameUI.THEMES.dark.good), "the good color");
        const track = fillOf(bar).parentElement;
        equal(track.offsetWidth, 240, "the track: 240 px");
        equal(track.offsetHeight, 14, "the track: 14 px high");
        equal(backgroundOf(track), cssColor(GameUI.THEMES.dark.track), "the track color");
        assert(bar.box.elem.textContent.includes("HULL"), "the label");
    });

    test("hud.bar: set() clamps to 0 ... max; value; the fill is a scaleX of the track, in whole design px", function () {
        const ui = attachLayer();
        const bar = ui.hud.bar({ value: 40, max: 200, width: 200 });
        equal(bar.value, 40, "the value option");
        near(fillScaleOf(bar), 0.2, NEAR, "40 of 200");
        const widthBefore = fillOf(bar).offsetWidth;
        bar.set(150.4);
        equal(bar.value, 150.4, "value");
        near(fillScaleOf(bar), 150 / 200, NEAR, "150 px of 200");
        equal(valueTextOf(bar), "150", "rounded");
        equal(fillOf(bar).offsetWidth, widthBefore, "the fill keeps its width (a transform: no layout)");
        bar.set(500);
        equal(bar.value, 200, "clamped to max");
        bar.set(-20);
        equal(bar.value, 0, "clamped to 0");
        equal(fillScaleOf(bar), 0, "empty");
        equal(valueTextOf(bar), "0", "0");
    });

    test("hud.bar: under low it takes lowColor; the low, color and lowColor options", function () {
        const ui = attachLayer();
        const bar = ui.hud.bar({ label: "HULL" });
        bar.set(25);
        equal(backgroundOf(fillOf(bar)), cssColor(GameUI.THEMES.dark.good), "at 0.25: not low yet");
        bar.set(24);
        equal(backgroundOf(fillOf(bar)), cssColor(GameUI.THEMES.dark.bad), "under 0.25: the bad color");
        bar.set(80);
        equal(backgroundOf(fillOf(bar)), cssColor(GameUI.THEMES.dark.good), "back to good");
        const own = ui.hud.bar({ label: "MANA", color: "#3366FF", lowColor: "#FF00FF", low: 0.5 });
        equal(backgroundOf(fillOf(own)), "rgb(51, 102, 255)", "color");
        own.set(49);
        equal(backgroundOf(fillOf(own)), "rgb(255, 0, 255)", "lowColor under low 0.5");
    });

    test("hud.bar: setMax() keeps the value (clamped) and draws again", function () {
        const ui = attachLayer();
        const bar = ui.hud.bar({ value: 50 });
        bar.setMax(200);
        equal(bar.max, 200, "max");
        equal(bar.value, 50, "the value stays");
        near(fillScaleOf(bar), 0.25, NEAR, "50 of 200");
        bar.setMax(20);
        equal(bar.value, 20, "clamped to the new max");
        equal(fillScaleOf(bar), 1, "full");
        throws(function () { bar.setMax(0); }, /setMax\(\): max must be a number over 0/);
    });

    test("hud.bar: showValue false: no value text; format(value, max) gives the text", function () {
        const ui = attachLayer();
        const plain = ui.hud.bar({ label: "HP", showValue: false });
        equal(plain.box.elem.querySelectorAll(".basic_label").length, 1, "only the label");
        const noLabel = ui.hud.bar({ showValue: false });
        equal(noLabel.box.elem.querySelectorAll(".basic_label").length, 0, "no label, no value: no text");
        const calls = [];
        const formatted = ui.hud.bar({ label: "XP", value: 30, max: 120, format: function (value, max) {
            calls.push([value, max]);
            return value + " / " + max;
        } });
        equal(valueTextOf(formatted), "30 / 120", "the text of format");
        deepEqual(calls[0], [30, 120], "format(value, max)");
        formatted.set(31.5);
        equal(valueTextOf(formatted), "31.5 / 120", "format gets the value as it is");
    });

    test("hud.bar: a format that throws: console.error, an empty text, the bar goes on", function () {
        const ui = attachLayer();
        expectWarning(/ui\.hud\.bar\(\): format: broken/);
        const bar = ui.hud.bar({ format: function () { throw new Error("broken"); } });
        equal(valueTextOf(bar), "", "no text");
        bar.set(10);
        near(fillScaleOf(bar), 0.1, NEAR, "the fill still follows");
    });

    // *** THE COUNTER:

    test("hud.counter: top-right, 0, set() shows the rounded value", function () {
        const ui = attachLayer();
        const counter = ui.hud.counter({ label: "Score" });
        equal(counter.value, 0, "value");
        equal(valueTextOf(counter), "0", "0");
        near(edgesOf(ui, counter).right, MARGIN, PX, "top-right");
        near(edgesOf(ui, counter).top, MARGIN, PX, "top-right (top)");
        counter.set(41.6);
        equal(counter.value, 41.6, "the value as it was given");
        equal(valueTextOf(counter), "42", "rounded");
        counter.set(-3);
        equal(valueTextOf(counter), "-3", "a negative number");
    });

    test("hud.counter: add(amount), add() adds 1; the value option; format(value)", function () {
        const ui = attachLayer();
        const counter = ui.hud.counter({ value: 10 });
        equal(valueTextOf(counter), "10", "the value option");
        counter.add(5);
        equal(counter.value, 15, "add(5)");
        counter.add();
        equal(counter.value, 16, "add()");
        counter.add(-6);
        equal(valueTextOf(counter), "10", "add(-6)");
        const coins = ui.hud.counter({ label: "Coins", value: 1500, format: function (value) { return "$" + value.toFixed(2); } });
        equal(valueTextOf(coins), "$1500.00", "format(value)");
        coins.add(0.5);
        equal(valueTextOf(coins), "$1500.50", "format after add");
    });

    test("hud.counter: a set() that is not a number warns once and is ignored (it never throws in a frame)", function () {
        const ui = attachLayer();
        const counter = ui.hud.counter({ value: 3 });
        expectWarning(/ui\.hud\.counter\(\): set\(\): NaN is not a number: set\(\) is ignored/);
        const count = countWarnings(function () {
            for (let i = 0; i < 5; i++) counter.set(NaN);
        });
        equal(count, 1, "once");
        equal(counter.value, 3, "the value stays");
        equal(valueTextOf(counter), "3", "the text stays");
        throws(function () { ui.hud.counter({ value: "many" }); }, /value must be a number/);
    });

    // *** THE TIMER:

    test("hud.timer: the top corner, \"m:ss\" by default, whole seconds", function () {
        const ui = attachLayer();
        const timer = ui.hud.timer({ label: "TIME" });
        equal(valueTextOf(timer), "0:00", "0");
        near(edgesOf(ui, timer).centerX, DESIGN_WIDTH / 2, PX, "the top corner");
        timer.set(65.9);
        equal(timer.value, 65.9, "value");
        equal(valueTextOf(timer), "1:05", "65.9 s");
        timer.set(3600);
        equal(valueTextOf(timer), "60:00", "an hour");
        timer.set(-4);
        equal(valueTextOf(timer), "0:00", "a negative time shows 0");
    });

    test("hud.timer: the formats \"mm:ss\", \"s\" and a function; an unknown word throws", function () {
        const ui = attachLayer();
        const long = ui.hud.timer({ format: "mm:ss", value: 65 });
        equal(valueTextOf(long), "01:05", "mm:ss");
        const seconds = ui.hud.timer({ format: "s", value: 9.99 });
        equal(valueTextOf(seconds), "9", "s");
        const own = ui.hud.timer({ value: 3.25, format: function (value) { return value.toFixed(1) + " s"; } });
        equal(valueTextOf(own), "3.3 s", "a function gets the seconds as they are");
        throws(function () { ui.hud.timer({ format: "hh:mm" }); }, /format: "hh:mm" is not one of "m:ss", "mm:ss", "s"/);
    });

    // *** THE RING:

    test("hud.ring: bottom-left, 64 px, an SVG circle (stroke 6) that fills with the value, the label under it", function () {
        const ui = attachLayer();
        const ring = ui.hud.ring({ label: "DASH" });
        near(edgesOf(ui, ring).left, MARGIN, PX, "bottom-left");
        near(edgesOf(ui, ring).bottom, MARGIN, PX, "bottom-left (bottom)");
        const svg = ring.box.elem.querySelector("svg");
        equal(svg.getAttribute("width"), "64", "size 64");
        const circles = ringCirclesOf(ring);
        equal(circles.length, 2, "a track and a fill");
        equal(circles[1].getAttribute("stroke-width"), "6", "stroke 6");
        equal(circles[0].getAttribute("stroke"), GameUI.THEMES.dark.track, "the track color");
        equal(ring.value, 0, "value");
        near(ringShownOf(ring), 0, NEAR, "empty");
        const label = ring.box.elem.querySelector(".basic_label");
        assert(label.getBoundingClientRect().top >= svg.getBoundingClientRect().bottom - 1, "the label under the ring");
        const big = ui.hud.ring({ size: 96, value: 0.5 });
        equal(big.box.elem.querySelector("svg").getAttribute("width"), "96", "size 96");
        near(ringShownOf(big), 0.5, NEAR, "the value option");
    });

    test("hud.ring: steps of 1 %, the value clamped to 0 ... 1", function () {
        const ui = attachLayer();
        const ring = ui.hud.ring({});
        ring.set(0.29);
        near(ringShownOf(ring), 0.29, NEAR, "0.29 (no step lost to 28.999...)");
        ring.set(0.334);
        near(ringShownOf(ring), 0.33, NEAR, "a step of 1 %");
        ring.set(1.7);
        equal(ring.value, 1, "clamped to 1");
        near(ringShownOf(ring), 1, NEAR, "full");
        ring.set(-1);
        equal(ring.value, 0, "clamped to 0");
    });

    test("hud.ring: readyColor at 1, color under it; the color options", function () {
        const ui = attachLayer();
        const ring = ui.hud.ring({ value: 0.5 });
        const fill = ringCirclesOf(ring)[1];
        equal(fill.getAttribute("stroke"), GameUI.THEMES.dark.textSoft, "color: textSoft");
        ring.set(0.999);
        equal(fill.getAttribute("stroke"), GameUI.THEMES.dark.textSoft, "not ready under 1");
        ring.set(1);
        equal(fill.getAttribute("stroke"), GameUI.THEMES.dark.accent, "readyColor: the accent");
        const own = ui.hud.ring({ color: "#123456", readyColor: "#ABCDEF", value: 1 });
        equal(ringCirclesOf(own)[1].getAttribute("stroke"), "#ABCDEF", "readyColor");
        own.set(0.2);
        equal(ringCirclesOf(own)[1].getAttribute("stroke"), "#123456", "color");
    });

    // *** THE TEXT:

    test("hud.text: top-left, the text of the game as plain text, set()", function () {
        const ui = attachLayer();
        const text = ui.hud.text({ text: "<b>Wave</b> 1" });
        near(edgesOf(ui, text).left, MARGIN, PX, "top-left");
        equal(valueTextOf(text), "<b>Wave</b> 1", "plain text, not HTML");
        equal(text.box.elem.querySelector("b"), null, "no element made from the text");
        text.set("Wave 2");
        equal(valueTextOf(text), "Wave 2", "set()");
        text.set(3);
        equal(valueTextOf(text), "3", "a number");
        text.set(null);
        equal(valueTextOf(text), "", "null: empty");
    });

    test("hud: every text of the game is plain text (labels, notices, buttons)", function () {
        const ui = attachLayer();
        const bar = ui.hud.bar({ label: "<i>HULL</i>" });
        const counter = ui.hud.counter({ label: "<img src=x>" });
        const button = ui.hud.button({ text: "<u>Menu</u>" });
        ui.hud.notice("<b>Hi</b>");
        assert(bar.box.elem.textContent.includes("<i>HULL</i>"), "the label of a bar");
        assert(counter.box.elem.textContent.includes("<img src=x>"), "the label of a counter");
        assert(button.box.elem.textContent.includes("<u>Menu</u>"), "the text of a button");
        equal(noticeOf(ui).textContent, "<b>Hi</b>", "a notice");
        equal(ui.hud.elem.querySelectorAll("i, img, u, b").length, 0, "no element made from a text");
    });

    // *** THE BUTTON:

    test("hud.button: a SmartButton of the theme, 44 px high, top-right; onClick on a click, which never reaches the game", async function () {
        const ui = attachLayer();
        let presses = 0;
        const button = ui.hud.button({ text: "Menu", onClick: function () { presses++; } });
        near(edgesOf(ui, button).right, MARGIN, PX, "top-right");
        near(edgesOf(ui, button).top, MARGIN, PX, "top-right (top)");
        equal(button.box.elem.offsetHeight, 44, "44 px high");
        equal(backgroundOf(button.box.elem), cssColor(GameUI.THEMES.dark.button), "the button token");
        click(button.box);
        equal(presses, 1, "onClick");
        equal(gameCanvas().hits.click, 0, "the click stayed in the UI");
        equal(gameCanvas().hits.pointerdown, 0, "and its pointerdown");
    });

    test("hud.button: tabIndex -1, also after a hover and a press; a click leaves the focus where it was", function () {
        const ui = attachLayer();
        const canvas = gameCanvas();
        canvas.tabIndex = 0;
        try {
            const button = ui.hud.button({ text: "Menu", onClick: function () {} });
            equal(button.box.elem.tabIndex, -1, "tabIndex -1");
            canvas.focus();
            button.box.elem.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
            click(button.box);
            equal(button.box.elem.tabIndex, -1, "still -1 after a hover and a press");
            equal(document.activeElement, canvas, "the canvas keeps the focus");
        } finally {
            canvas.removeAttribute("tabindex");
        }
    });

    test("hud.button: focused by code, its press gives the focus back where it was", function () {
        const ui = attachLayer();
        const canvas = gameCanvas();
        canvas.tabIndex = 0;
        try {
            let presses = 0;
            const button = ui.hud.button({ text: "Menu", onClick: function () { presses++; } });
            canvas.focus();
            button.box.elem.focus();
            equal(document.activeElement, button.box.elem, "the button has the focus");
            key("Enter");
            equal(presses, 1, "Enter pressed it");
            equal(document.activeElement, canvas, "the focus went back to the canvas");
            canvas.blur();
            button.box.elem.focus();
            key("Enter");
            assert(document.activeElement !== button.box.elem, "with nothing before it, the button lets the focus go");
        } finally {
            canvas.removeAttribute("tabindex");
        }
    });

    test("hud.button: an onClick that throws is a console.error; the light theme takes its button token", function () {
        const ui = attachLayer({ theme: "light" });
        expectWarning(/ui\.hud\.button\(\): onClick: oops/);
        const button = ui.hud.button({ text: "Menu", onClick: function () { throw new Error("oops"); } });
        click(button.box);
        equal(backgroundOf(button.box.elem), cssColor(GameUI.THEMES.light.button), "the light button token");
        throws(function () { ui.hud.button({ text: "Go", onClick: "open" }); }, /onClick must be a function/);
    });

    // *** THE NOTICE:

    test("hud.notice: a pill in the top corner, role status, after the parts of its corner, returns nothing", async function () {
        const ui = attachLayer();
        const timer = ui.hud.timer({ label: "TIME" });
        const result = ui.hud.notice("Dash ready");
        equal(result, undefined, "returns nothing");
        const pill = noticeOf(ui);
        await wait(NOTICE_FADE_MS + 50);
        assert(isDisplayed(pill), "shown");
        equal(pill.textContent, "Dash ready", "its text");
        equal(pill.parentElement, cornerOf(timer), "in the top corner");
        assert(edgesOf(ui, pill).top >= edgesOf(ui, timer).top + edgesOf(ui, timer).height, "under the timer");
        near(edgesOf(ui, pill).centerX, DESIGN_WIDTH / 2, PX, "centered");
        equal(backgroundOf(pill), cssColor(GameUI.THEMES.dark.panel), "the panel color");
        equal(getComputedStyle(pill).borderTopLeftRadius, "22px", "round 22");
        const later = ui.hud.counter({ corner: "top", label: "LATER" });
        assert(edgesOf(ui, later).top < edgesOf(ui, pill).top, "a part made later stays nearer the edge than the notice");
    });

    test("hud.notice: it stays time ms, fades out and hides", async function () {
        const ui = attachLayer();
        ui.hud.notice("Hull low!", { time: 300 });
        const pill = noticeOf(ui);
        await wait(200);
        assert(isDisplayed(pill), "shown at 200 ms");
        await wait(300 + NOTICE_FADE_MS + 150);
        assert(!isDisplayed(pill), "hidden after its time and the fade");
    });

    test("hud.notice: a new notice takes the place of the shown one and starts its time again", async function () {
        const ui = attachLayer();
        ui.hud.notice("First", { time: 600 });
        await wait(300);
        ui.hud.notice("Second", { time: 600 });
        equal(ui.hud.elem.querySelectorAll("[role='status']").length, 1, "one notice");
        equal(noticeOf(ui).textContent, "Second", "the new text");
        await wait(650);
        assert(isDisplayed(noticeOf(ui)), "still shown when the first one would have gone");
        await wait(300 + NOTICE_FADE_MS);
        assert(!isDisplayed(noticeOf(ui)), "then hidden");
        ui.hud.notice("Third", { time: 300 });
        assert(isDisplayed(noticeOf(ui)), "a hidden notice comes again");
        equal(noticeOf(ui).textContent, "Third", "with its text");
    });

    test("hud.notice: tone good / bad colors its dot; info has none; a wrong tone throws", function () {
        const ui = attachLayer();
        ui.hud.notice("Saved", { tone: "good" });
        const dot = noticeOf(ui).querySelector(".basic_box");
        assert(isDisplayed(dot), "a dot");
        equal(backgroundOf(dot), cssColor(GameUI.THEMES.dark.good), "good");
        ui.hud.notice("Hull low!", { tone: "bad" });
        equal(backgroundOf(dot), cssColor(GameUI.THEMES.dark.bad), "bad");
        ui.hud.notice("Wave 2");
        assert(!isDisplayed(dot), "info: no dot");
        throws(function () { ui.hud.notice("x", { tone: "warning" }); }, /tone: "warning" is not one of "info", "good", "bad"/);
        throws(function () { ui.hud.notice("x", { time: -1 }); }, /time must be a number over 0/);
    });

    test("hud.notice: the corner option moves it; the same notice again stays with no write", async function () {
        const ui = attachLayer();
        // WHY until: the notice rises into its place; a slow machine (the macOS runner of CI) is still in the rise
        const untilNear = async function (read, expected) {
            const lastAt = performance.now() + NOTICE_FADE_MS + 1500;
            while (Math.abs(read() - expected) > PX && performance.now() < lastAt) await wait(50);
        };
        ui.hud.notice("Left", { corner: "bottom-left" });
        const pill = noticeOf(ui);
        await wait(NOTICE_FADE_MS + 50);
        await untilNear(function () { return edgesOf(ui, pill).bottom; }, MARGIN);
        near(edgesOf(ui, pill).left, MARGIN, PX, "bottom-left");
        near(edgesOf(ui, pill).bottom, MARGIN, PX, "bottom-left (bottom)");
        ui.hud.notice("Hull low!", { tone: "bad" });
        await wait(NOTICE_FADE_MS + 50);
        await untilNear(function () { return edgesOf(ui, noticeOf(ui)).top; }, MARGIN);
        near(edgesOf(ui, noticeOf(ui)).top, MARGIN, PX, "back to the top corner");
        const writes = mutationsOf(ui, function () {
            for (let i = 0; i < 60; i++) ui.hud.notice("Hull low!", { tone: "bad" });
        });
        equal(writes, 0, "the same notice at every frame writes nothing");
    });

    // *** WRITES ONLY ON CHANGE:

    const makeEveryPart = function (ui) {
        return {
            bar: ui.hud.bar({ label: "HULL", value: 50 }),
            plainBar: ui.hud.bar({ label: "MANA", value: 50, showValue: false }),
            counter: ui.hud.counter({ label: "Score", value: 5 }),
            timer: ui.hud.timer({ label: "TIME", value: 61 }),
            ring: ui.hud.ring({ label: "DASH", value: 0.5 }),
            text: ui.hud.text({ text: "Wave 1" }),
        };
    };

    test("hud: writes only on change: 300 set() with the same value make no change in the page", function () {
        const ui = attachLayer();
        const all = makeEveryPart(ui);
        const writes = mutationsOf(ui, function () {
            for (let i = 0; i < 300; i++) {
                all.bar.set(50);
                all.plainBar.set(50);
                all.counter.set(5);
                all.timer.set(61);
                all.ring.set(0.5);
                all.text.set("Wave 1");
            }
        });
        equal(writes, 0, "no mutation of the HUD");
    });

    test("hud: one write per real change (two when a bar's fill and its text change)", function () {
        const ui = attachLayer();
        const all = makeEveryPart(ui);
        equal(mutationsOf(ui, function () { all.counter.set(6); }), 1, "counter");
        equal(mutationsOf(ui, function () { all.timer.set(62); }), 1, "timer");
        equal(mutationsOf(ui, function () { all.text.set("Wave 2"); }), 1, "text");
        equal(mutationsOf(ui, function () { all.ring.set(0.6); }), 1, "ring: its circle");
        equal(mutationsOf(ui, function () { all.ring.set(1); }), 2, "ring at 1: its circle and its color");
        equal(mutationsOf(ui, function () { all.plainBar.set(60); }), 1, "bar without its value: the fill");
        equal(mutationsOf(ui, function () { all.plainBar.set(10); }), 2, "bar going low: the fill and its color");
        equal(mutationsOf(ui, function () { all.bar.set(60); }), 2, "bar: the fill and the text");
        equal(mutationsOf(ui, function () { all.counter.add(1); }), 1, "add()");
    });

    test("hud: what is shown decides: a change under its step writes nothing", function () {
        const ui = attachLayer();
        const all = makeEveryPart(ui);
        const writes = mutationsOf(ui, function () {
            all.counter.set(5.4); // still "5"
            all.timer.set(61.9); // still "1:01"
            all.ring.set(0.505); // still 50 %
            all.plainBar.set(50.1); // still 120 px of 240
            all.bar.set(50.2); // "50", 120 px
        });
        equal(writes, 0, "nothing written");
        equal(all.counter.value, 5.4, "the value is kept as it was given");
    });

    // *** SPEED:

    test("hud: speed: 10 parts that change at every frame for 3 s: the set() calls of a frame under 2 ms", async function () {
        const ui = attachLayer();
        const bars = [ui.hud.bar({ label: "HULL" }), ui.hud.bar({ label: "MANA" }), ui.hud.bar({ corner: "left", label: "HEAT" })];
        const counters = [ui.hud.counter({ label: "Score" }), ui.hud.counter({ corner: "right", label: "Coins" })];
        const timers = [ui.hud.timer({ label: "TIME" }), ui.hud.timer({ corner: "bottom", format: "mm:ss" })];
        const rings = [ui.hud.ring({ label: "DASH" }), ui.hud.ring({ corner: "bottom-right", label: "SHOT" })];
        const text = ui.hud.text({ corner: "bottom-left", text: "" });
        const costs = [];
        let slowFrames = 0;
        await new Promise(function (resolve) {
            const startedAt = performance.now();
            let frame = 0;
            const step = function (now) {
                frame++;
                const before = performance.now();
                bars.forEach(function (bar, i) { bar.set((frame * (i + 1)) % 101); });
                counters.forEach(function (counter) { counter.add(7); });
                timers.forEach(function (timer) { timer.set(frame); });
                rings.forEach(function (ring, i) { ring.set(((frame * (i + 2)) % 100) / 100); });
                text.set("Frame " + frame);
                const cost = performance.now() - before;
                costs.push(cost);
                if (cost > SPEED_MAX_MS) slowFrames++;
                if (now - startedAt < SPEED_MS) requestAnimationFrame(step);
                else resolve();
            };
            requestAnimationFrame(step);
        });
        assert(costs.length > 30, "the loop ran: " + costs.length + " frames");
        const middle = median(costs);
        assert(middle < SPEED_MEDIAN_MS, "the median set() time of a frame: " + middle.toFixed(3) + " ms");
        equal(slowFrames, 0, "frames over " + SPEED_MAX_MS + " ms because of set() (the slowest: " + Math.max.apply(null, costs).toFixed(2) + " ms)");
    });

    // *** THE POINTER:

    test("hud: the parts are not clickable: a click on any of them reaches the canvas of the game", function () {
        const ui = attachLayer();
        const all = makeEveryPart(ui);
        ui.hud.notice("Dash ready");
        const targets = [all.bar, all.counter, all.timer, all.ring, all.text, { box: { elem: noticeOf(ui) } }];
        targets.forEach(function (part, index) {
            const hit = click(elementOfPart(part));
            equal(hit, gameCanvas(), "part " + index + ": the canvas is under the pointer");
        });
        equal(gameCanvas().hits.click, targets.length, "every click reached the game");
        const ringCenter = all.ring.box.elem.querySelector("svg").getBoundingClientRect();
        click({ x: ringCenter.left + 3, y: ringCenter.top + ringCenter.height / 2 }); // on the stroke of the circle
        equal(gameCanvas().hits.click, targets.length + 1, "the stroke of the ring too");
    });

    // *** REMOVE, CLEAR, VISIBLE:

    test("hud: remove(): the part leaves its corner and the next one moves to the edge; twice and set() after it do nothing", function () {
        const ui = attachLayer();
        const first = ui.hud.counter({ label: "A" });
        const second = ui.hud.counter({ label: "B" });
        first.remove();
        equal(first.box.elem.isConnected, false, "removed from the page");
        near(edgesOf(ui, second).top, MARGIN, PX, "the next part at the edge");
        first.remove();
        first.set(99);
        equal(first.value, 0, "set() after remove() does nothing");
        const ring = ui.hud.ring({});
        ring.remove();
        const button = ui.hud.button({ text: "Menu" });
        button.remove();
        equal(button.box.elem.isConnected, false, "a button is removed too");
        const again = ui.hud.counter({ label: "A" });
        assert(again.box.elem.isConnected, "a new part with the label of a removed one: no warning");
    });

    test("hud: ui.hud.clear() removes every part and the notice; the corners stay usable", function () {
        const ui = attachLayer();
        const all = makeEveryPart(ui);
        const button = ui.hud.button({ text: "Menu" });
        ui.hud.notice("Hi");
        ui.hud.clear();
        Object.keys(all).forEach(function (name) {
            equal(all[name].box.elem.isConnected, false, name + " removed");
        });
        equal(button.box.elem.isConnected, false, "button removed");
        equal(noticeOf(ui), null, "the notice removed");
        all.counter.set(100);
        const hull = ui.hud.bar({ label: "HULL" });
        near(edgesOf(ui, hull).top, MARGIN, PX, "a new bar at the edge");
        ui.hud.notice("Again");
        assert(isDisplayed(noticeOf(ui)), "a notice after clear()");
        ui.hud.clear();
        ui.hud.clear();
    });

    test("hud: a part made with the label of a part in the same corner warns once; another corner does not", function () {
        const ui = attachLayer();
        ui.hud.bar({ label: "HULL" });
        expectWarning(/ui\.hud\.bar\(\): the corner "top-left" has a part "HULL" already: call ui\.hud\.clear\(\)/);
        const count = countWarnings(function () {
            ui.hud.bar({ label: "HULL" });
            ui.hud.bar({ label: "HULL" });
            ui.hud.bar({ label: "HULL", corner: "bottom-left" });
            ui.hud.counter({ label: "Score" });
        });
        equal(count, 1, "one warning");
    });

    test("hud: ui.hud.visible = 0 hides every part, 1 shows them again", function () {
        const ui = attachLayer();
        const counter = ui.hud.counter({ label: "Score" });
        ui.hud.visible = 0;
        equal(counter.box.elem.getClientRects().length, 0, "hidden");
        counter.set(5);
        ui.hud.visible = 1;
        assert(counter.box.elem.getClientRects().length > 0, "shown");
        equal(valueTextOf(counter), "5", "set() while hidden is shown");
    });

    test("hud: the makers are own functions of ui.hud: the text setter of the Box is not touched", function () {
        const ui = attachLayer();
        ["bar", "counter", "timer", "ring", "text", "button", "notice", "clear"].forEach(function (name) {
            equal(typeof ui.hud[name], "function", "ui.hud." + name);
        });
        ui.hud.counter({});
        assert(!ui.hud.elem.innerHTML.includes("function"), "no source of a function in the HUD");
    });

    // *** WARNINGS AND ERRORS:

    test("hud: an unknown option warns with the name it may be, in every maker", function () {
        const ui = attachLayer();
        const cases = [
            [/ui\.hud\.bar\(\): "lable" is not an option \(label\?\)/, function () { ui.hud.bar({ lable: "HULL" }); }],
            [/ui\.hud\.counter\(\): "vaule" is not an option \(value\?\)/, function () { ui.hud.counter({ vaule: 1 }); }],
            [/ui\.hud\.timer\(\): "formt" is not an option \(format\?\)/, function () { ui.hud.timer({ formt: "s" }); }],
            [/ui\.hud\.ring\(\): "sise" is not an option \(size\?\)/, function () { ui.hud.ring({ sise: 40 }); }],
            [/ui\.hud\.text\(\): "txt" is not an option \(text\?\)/, function () { ui.hud.text({ txt: "Hi" }); }],
            [/ui\.hud\.button\(\): "onclick" is not an option \(onClick\?\)/, function () { ui.hud.button({ text: "Go", onclick: function () {} }); }],
            [/ui\.hud\.notice\(\): "tim" is not an option \(time\?\)/, function () { ui.hud.notice("Hi", { tim: 100 }); }],
            [/ui\.hud\.counter\(\): "conrer" is not an option \(corner\?\)/, function () { ui.hud.counter({ conrer: "top" }); }],
        ];
        cases.forEach(function (entry) {
            expectWarning(entry[0]);
            entry[1]();
        });
    });

    test("hud: a value that would break throws: a wrong corner, options that are not an object, a size", function () {
        const ui = attachLayer();
        throws(function () { ui.hud.counter({ corner: "top-lef" }); }, /ui\.hud\.counter\(\): corner: "top-lef" is not one of "top-left", "top", "top-right", "left", "right", "bottom-left", "bottom", "bottom-right"/);
        throws(function () { ui.hud.bar("HULL"); }, /ui\.hud\.bar\(\): give an object of options, not "HULL"/);
        throws(function () { ui.hud.bar({ max: 0 }); }, /max must be a number over 0, not 0/);
        throws(function () { ui.hud.bar({ width: "wide" }); }, /width must be a number over 0/);
        throws(function () { ui.hud.bar({ low: "half" }); }, /low must be a number/);
        throws(function () { ui.hud.bar({ format: "%" }); }, /format must be a function/);
        throws(function () { ui.hud.ring({ size: 0 }); }, /size must be a number over 0/);
        throws(function () { ui.hud.notice("x", { corner: "middle" }); }, /corner: "middle" is not one of/);
        equal(ui.hud.elem.querySelectorAll(".basic_label").length, 0, "no part was made by a call that threw");
    });

    // *** THE LOOKS:

    const checkLook = function (ui, tokens) {
        const counter = ui.hud.counter({ label: "Score", value: 3 });
        const bar = ui.hud.bar({ label: "HULL" });
        const chip = counter.box.elem;
        const labels = chip.querySelectorAll(".basic_label");
        equal(backgroundOf(chip), cssColor(tokens.hud), "the chip: the hud token");
        equal(getComputedStyle(chip).borderTopLeftRadius, "10px", "the chip: round 10");
        equal(getComputedStyle(chip).paddingLeft, "12px", "the chip: padding x 12");
        equal(getComputedStyle(chip).paddingTop, "8px", "the chip: padding y 8");
        equal(textColorOf(labels[0]), cssColor(tokens.textSoft), "the label: textSoft");
        equal(getComputedStyle(labels[0]).fontSize, "16px", "the label: 16 px");
        // WHY the family too: on a basic.js page (game-ui-layer.js) bold is the font opensans-bold of the page
        const labelStyle = getComputedStyle(labels[0]);
        assert(labelStyle.fontWeight === "700" || /bold/.test(labelStyle.fontFamily), "the label: bold");
        equal(getComputedStyle(labels[0]).letterSpacing, "1px", "the label: letter spacing 1");
        equal(textColorOf(labels[1]), cssColor(tokens.text), "the value: text");
        equal(getComputedStyle(labels[1]).fontSize, "26px", "the value: 26 px");
        assert(getComputedStyle(labels[1]).textShadow !== "none", "the value: a soft shadow");
        equal(backgroundOf(fillOf(bar)), cssColor(tokens.good), "the bar: good");
        equal(backgroundOf(fillOf(bar).parentElement), cssColor(tokens.track), "the bar: track");
    };

    test("hud: the dark look: the hud chip, textSoft labels, text values, the bar in good on the track", function () {
        checkLook(attachLayer(), GameUI.THEMES.dark);
    });

    test("hud: the light look takes the light tokens; colors changes them", function () {
        const ui = attachLayer({ theme: "light", colors: { good: "#00AA00" } });
        checkLook(ui, Object.assign({}, GameUI.THEMES.light, { good: "#00AA00" }));
        const ring = ui.hud.ring({ value: 1 });
        equal(ringCirclesOf(ring)[1].getAttribute("stroke"), GameUI.THEMES.light.accent, "the ring: the light accent at 1");
        ui.hud.notice("Saved", { tone: "good" });
        equal(backgroundOf(noticeOf(ui)), cssColor(GameUI.THEMES.light.panel), "the notice: the light panel");
    });

    // *** DETACH:

    test("hud: after ui.detach() set() writes nothing and a notice makes no timer", async function () {
        const ui = attachLayer();
        const counter = ui.hud.counter({ value: 1 });
        ui.hud.notice("Bye", { time: 50 });
        ui.detach();
        counter.set(2);
        equal(counter.value, 1, "set() after detach does nothing");
        ui.hud.notice("Later", { time: 50 });
        await wait(50 + NOTICE_FADE_MS + 50);
        equal(ui.layer.elem.isConnected, false, "the layer is gone");
    });

    test("hud: parts made before the canvas is there take their place when it comes", async function () {
        const ui = GameUI.attach("#hud-later-game", { uiScale: 1 });
        const counter = ui.hud.counter({ label: "Score" });
        const canvas = makeCanvas(1280, 720, "position: absolute; left: 40px; top: 30px; width: 960px; height: 540px;");
        canvas.id = "hud-later-game";
        await frames(3);
        equal(ui.canvas, canvas, "found");
        near(edgesOf(ui, counter).right, MARGIN, PX, "top-right");
        near(edgesOf(ui, counter).top, MARGIN, PX, "top-right (top)");
    });

})();
