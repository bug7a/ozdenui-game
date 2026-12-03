/* Bismillah */

/*

hud.js - OzdenUI Game v0.1 (ui.hud.bar / counter / timer / ring / text / button / notice)

The HUD of a game: parts in the 8 corners of the stage, over the picture of the game (_notes-v0.1-spec.md, section 3
"The HUD").
- A CORNER ("top-left", "top", "top-right", "left", "right", "bottom-left", "bottom", "bottom-right") is a group of
  the room of the HUD (the stage less hudMargin and the safe area), made at its first use. Its parts stack from its
  edge (the top ones down, the bottom ones up, gap 12) and align to its side. uiScale grows it from its corner.
- A PART sits on a soft chip (the hud token) so it reads over any picture. It is not clickable: a click goes to the
  game. Only the buttons are, and they never keep the focus.
- set() WRITES ONLY ON CHANGE: it compares what would be shown (the rounded number, the text of the format, the ring
  in steps of 1 %, the fill of a bar in design px) with what is shown, and returns before it touches the page. The
  fill of a bar is a transform (no layout).

USAGE:
const hull = ui.hud.bar({ label: "HULL", max: 100 });
const score = ui.hud.counter({ label: "Score" });
hull.set(ship.hull); // every frame: it writes only when the bar changes
score.add(10);
ui.hud.notice("Dash ready", { tone: "good" });

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

GameUI.extend(function (ui, core) {

    // *** NAMED NUMBERS AND NAMES:

    // row and column: the corners of a line of the stage share its width (see rowFactorOf)
    const CORNERS = {
        "top-left": { align: "left top", origin: "0 0", row: "top", column: "left" },
        "top": { align: "center top", origin: "50% 0", row: "top", column: "middle" },
        "top-right": { align: "right top", origin: "100% 0", row: "top", column: "right" },
        "left": { align: "left center", origin: "0 50%", row: "middle", column: "left" },
        "right": { align: "right center", origin: "100% 50%", row: "middle", column: "right" },
        "bottom-left": { align: "left bottom", origin: "0 100%", row: "bottom", column: "left" },
        "bottom": { align: "center bottom", origin: "50% 100%", row: "bottom", column: "middle" },
        "bottom-right": { align: "right bottom", origin: "100% 100%", row: "bottom", column: "right" },
    };
    const CORNER_NAMES = Object.keys(CORNERS);

    // The options of the makers. "": from the theme; value null of the bar: its max
    const BAR_OPTIONS = { corner: "top-left", label: "", value: null, max: 100, width: 240, color: "", lowColor: "", low: 0.25, showValue: true, format: null };
    const COUNTER_OPTIONS = { corner: "top-right", label: "", value: 0, format: null };
    const TIMER_OPTIONS = { corner: "top", label: "", value: 0, format: "m:ss" };
    const RING_OPTIONS = { corner: "bottom-left", label: "", value: 0, size: 64, color: "", readyColor: "" };
    const TEXT_OPTIONS = { corner: "top-left", text: "" };
    const BUTTON_OPTIONS = { corner: "top-right", text: "", onClick: null };
    const NOTICE_OPTIONS = { corner: "top", time: 1600, tone: "info" };
    const TONES = ["info", "good", "bad"];

    // The look (design px)
    const PART_GAP = 12; // between the parts of a corner
    const CHIP_ROUND = 10;
    const CHIP_PADDING = [12, 8];
    const CHIP_GAP = 10;
    const LABEL_SIZE = 16;
    const LABEL_SPACING = "1px";
    const VALUE_SIZE = 26;
    const BAR_VALUE_SIZE = 20;
    const TEXT_SIZE = 20;
    const TEXT_MAX_WIDTH = 480;
    const BAR_HEIGHT = 14;
    const RING_STROKE = 6;
    const RING_GAP = 4; // between a ring and its label
    const RING_STEPS = 100; // the ring is drawn in steps of 1 %
    // WHY an epsilon: 0.29 * 100 is 28.999999999999996, and a step must not be lost to it
    const STEP_EPSILON = 1e-6;
    const BUTTON_HEIGHT = 44;
    const NOTICE_SIZE = 22;
    const NOTICE_ROUND = 22;
    const NOTICE_PADDING = [20, 10];
    const NOTICE_GAP = 10;
    const NOTICE_DOT = 10;
    const NOTICE_MAX_WIDTH = 640;
    const NOTICE_FADE_MS = 200;
    const NOTICE_RISE = 8; // px the notice comes from, toward its edge
    const HEIGHT_SHARE = 1 / 3; // the most of the room's height a corner may take when uiScale grows it
    const FACTOR_DIGITS = 1000;
    const SVG_NS = "http://www.w3.org/2000/svg";

    // *** PRIVATE VARIABLES:

    const theme = core.theme;
    const corners = {}; // name -> { name, place, group, parts, factor }
    const parts = []; // every part on the HUD: { kind, corner, label, box, isRemoved, shown, ... }
    let isDetached = false;
    let noticeView = null; // the one notice: { pill, dot, lblText, corner, text, tone, isShown, isFadingOut, animation, cancelTimer }

    // *** PRIVATE FUNCTIONS: VALUES AND OPTIONS

    const show = function (value) {
        if (typeof value === "string") return JSON.stringify(value);
        if (typeof value === "function") return "a function";
        return String(value);
    };

    // A text of the game, shown as plain text
    const textOf = function (value) {
        return (value === undefined || value === null) ? "" : String(value);
    };

    const isNumber = function (value) {
        return typeof value === "number" && Number.isFinite(value);
    };

    const clamp = function (value, min, max) {
        return Math.min(max, Math.max(min, value));
    };

    // The options of a maker, every name checked (an unknown one warns with the one it may be)
    const readOptions = function (where, given, defaults) {
        const own = (given === undefined || given === null) ? {} : given;
        if (typeof own !== "object" || Array.isArray(own)) core.fail(where, "give an object of options, not " + show(own));
        core.check(where, own, defaults);
        const options = Object.assign({}, defaults);
        Object.keys(defaults).forEach(function (name) {
            if (own[name] !== undefined) options[name] = own[name];
        });
        return options;
    };

    // WHY fail: a size of 0 or a word that is not a number breaks the look of the part
    const positiveNumber = function (where, name, value) {
        if (isNumber(value) && value > 0) return value;
        return core.fail(where, name + " must be a number over 0, not " + show(value));
    };

    const numberOption = function (where, name, value) {
        if (isNumber(value)) return value;
        return core.fail(where, name + " must be a number, not " + show(value));
    };

    const functionOption = function (where, name, value) {
        if (value === null || typeof value === "function") return value;
        return core.fail(where, name + " must be a function, not " + show(value));
    };

    const oneOf = function (where, name, value, allowed) {
        if (allowed.includes(value)) return value;
        return core.fail(where, name + ": " + show(value) + " is not one of " + allowed.map(show).join(", "));
    };

    // The value of set(). WHY no error: set() runs in every frame of the game, and a throw there stops its loop
    const readSetValue = function (where, value) {
        if (isNumber(value)) return value;
        core.warn(where, show(value) + " is not a number: set() is ignored");
        return null;
    };

    // The text of a format function of the game (an error is a console.error, and the text is "")
    const formatWith = function (where, format, ...args) {
        return textOf(core.call(where, format, ...args));
    };

    const twoDigits = function (number) {
        return (number < 10) ? "0" + number : String(number);
    };

    // The built-in formats of the timer, from whole seconds
    const TIMER_FORMATS = {
        "m:ss": function (seconds) {
            return Math.floor(seconds / 60) + ":" + twoDigits(seconds % 60);
        },
        "mm:ss": function (seconds) {
            return twoDigits(Math.floor(seconds / 60)) + ":" + twoDigits(seconds % 60);
        },
        "s": function (seconds) {
            return String(seconds);
        },
    };

    const timerFormatOption = function (where, format) {
        if (typeof format === "function") return format;
        return oneOf(where, "format", format, Object.keys(TIMER_FORMATS));
    };

    // *** PRIVATE FUNCTIONS: THE CORNERS

    // The room of the HUD: the stage less hudMargin and the safe area (design px)
    const roomOfHud = function () {
        const margin = isNumber(core.options.hudMargin) ? core.options.hudMargin : GameUI.HUD_MARGIN;
        const safe = core.safeArea;
        return {
            left: margin + safe.left,
            top: margin + safe.top,
            width: Math.max(0, ui.width - 2 * margin - safe.left - safe.right),
            height: Math.max(0, ui.height - 2 * margin - safe.top - safe.bottom),
        };
    };

    const isCornerUsed = function (name) {
        return !!corners[name] && corners[name].parts.length > 0;
    };

    // The size of the parts of a corner without its scale; the notice is left out
    // (WHY: it comes and goes, and the parts under it must not grow and shrink with it)
    const contentSizeOf = function (corner) {
        // WHY the box, not offsetWidth: offset sizes are whole px; a text of a fractional width (the fonts of Windows
        // and Linux) was a part's px off, times the factor, so the parts of a line came nearer than PART_GAP
        const scaleNow = ui.scale() * (corner.factor || 1);
        let width = 0;
        let height = 0;
        let count = 0;
        corner.parts.forEach(function (part) {
            const element = part.box.elem;
            if (!element.offsetWidth && !element.offsetHeight) return;
            const box = element.getBoundingClientRect();
            const isMeasured = (scaleNow > 0 && box.width > 0);
            width = Math.max(width, isMeasured ? box.width / scaleNow : element.offsetWidth);
            height += isMeasured ? box.height / scaleNow : element.offsetHeight;
            count++;
        });
        if (count > 1) height += PART_GAP * (count - 1);
        return { width: width, height: height };
    };

    // The most factor of a line of corners: its sides at the edges, its middle centered, at least PART_GAP apart.
    // WHY one factor for the line: the parts of a line keep one size of text, and a wide bar does not shrink alone.
    const rowFactorOf = function (row, room, sizes) {
        const widthAt = function (column) {
            const name = CORNER_NAMES.find(function (cornerName) {
                return CORNERS[cornerName].row === row && CORNERS[cornerName].column === column;
            });
            return (name && sizes[name]) ? sizes[name].width : 0;
        };
        const left = widthAt("left");
        const middle = widthAt("middle");
        const right = widthAt("right");
        const side = Math.max(left, right);
        if (middle && side) return (room.width - 2 * PART_GAP) / (2 * side + middle);
        if (left && right) return (room.width - PART_GAP) / (left + right);
        return room.width / Math.max(left, middle, right);
    };

    // uiScale's factor, capped so the corners of a line do not meet and a corner takes at most a third of the
    // height; never under the design size because of the cap (as the content of a screen)
    const factorOf = function (corner, wanted, room, sizes) {
        if (wanted <= 1) return wanted;
        const size = sizes[corner.name];
        if (!size || !size.width || !size.height) return wanted;
        const rowCap = rowFactorOf(corner.place.row, room, sizes);
        const heightCap = (room.height * HEIGHT_SHARE) / size.height;
        const capped = Math.min(wanted, rowCap, heightCap);
        // WHY floor: a cap rounded up made the parts of a line a little wider than their room
        return Math.floor(Math.max(1, capped) * FACTOR_DIGITS) / FACTOR_DIGITS;
    };

    const paintCornerScale = function (corner, factor) {
        if (factor === corner.factor) return;
        corner.factor = factor;
        corner.group.css = { transform: (factor === 1) ? "" : "scale(" + factor + ")" };
    };

    // Measured when a part comes or goes and at every place of the stage, never in set() (a set() reads no layout)
    const scaleCorners = function () {
        const wanted = core.uiFactor();
        const room = roomOfHud();
        const sizes = {};
        CORNER_NAMES.forEach(function (name) {
            if (isCornerUsed(name)) sizes[name] = contentSizeOf(corners[name]);
        });
        CORNER_NAMES.forEach(function (name) {
            if (corners[name]) paintCornerScale(corners[name], factorOf(corners[name], wanted, room, sizes));
        });
    };

    const placeCorner = function (corner) {
        const room = roomOfHud();
        corner.group.props({ left: room.left, top: room.top, width: room.width, height: room.height });
    };

    // After every new place of the stage (a new size, the safe area of a phone, a new uiScale factor)
    const layoutCorners = function () {
        CORNER_NAMES.forEach(function (name) {
            if (corners[name]) placeCorner(corners[name]);
        });
        scaleCorners();
    };

    // GROUP: A corner: a column of the room of the HUD, aligned to its corner (no clipping: a lifted button and a
    // ring are not cut)
    const makeCorner = function (name) {
        const place = CORNERS[name];
        const group = createIn(ui.hud, function () {
            const made = VGroup(0, 0, 0, 0, { align: place.align, gap: PART_GAP, clipContent: 0 });
            endGroup();
            return made;
        });
        group.css = { transformOrigin: place.origin };
        // WHY column-reverse: the first part of a bottom corner stays at the bottom edge, the next ones go up
        if (place.row === "bottom") group.css = { flexDirection: "column-reverse", justifyContent: "flex-start" };
        const corner = { name: name, place: place, group: group, parts: [], factor: 1 };
        corners[name] = corner;
        placeCorner(corner);
        return corner;
    };

    const cornerOf = function (where, name) {
        oneOf(where, "corner", name, CORNER_NAMES);
        return corners[name] || makeCorner(name);
    };

    // *** PRIVATE FUNCTIONS: THE PARTS

    // A new part in its corner. WHY the warning: Phaser runs create() again on a restart, and a second HULL bar
    // stacked under the first
    const startPart = function (kind, where, cornerName, label) {
        const corner = cornerOf(where, cornerName);
        const isTwice = !!label && corner.parts.some(function (part) { return part.label === label; });
        if (isTwice) {
            core.warn(where, "the corner " + show(cornerName) + " has a part " + show(label) + " already: "
                + "call ui.hud.clear() before the HUD is made again (Ex: a new run of the game)");
        }
        return { kind: kind, corner: corner, label: label, box: null, isRemoved: false, shown: {} };
    };

    const finishPart = function (part) {
        part.corner.parts.push(part);
        parts.push(part);
        keepNoticeLast(part.corner);
        scaleCorners();
    };

    // WHY: the notice is the part furthest from the edge, so the parts of its corner never move when it comes or goes
    const keepNoticeLast = function (corner) {
        if (noticeView && noticeView.corner === corner) corner.group.elem.appendChild(noticeView.pill.elem);
    };

    const dropPart = function (part) {
        if (part.isRemoved) return false;
        part.isRemoved = true;
        part.box.remove();
        part.corner.parts.splice(part.corner.parts.indexOf(part), 1);
        parts.splice(parts.indexOf(part), 1);
        return true;
    };

    const removePart = function (part) {
        if (dropPart(part)) scaleCorners();
    };

    // *** OBJECT VIEW: the chip and its labels

    // GROUP: The soft ground of a part (the hud token), so it reads over any picture of the game
    const startChip = function (flow) {
        const chipProps = { hug: 1, gap: CHIP_GAP, padding: CHIP_PADDING, color: theme.hud, round: CHIP_ROUND };
        if (flow === "vertical") return VGroup(Object.assign(chipProps, { align: "center top", gap: RING_GAP }));
        return HGroup(Object.assign(chipProps, { align: "left center" }));
    };

    // LABEL: The name of a part (none when it has no label)
    const makeCaption = function (label) {
        if (!label) return null;
        const caption = Label({ fontSize: LABEL_SIZE, bold: 1, textColor: theme.textSoft });
        caption.css = { letterSpacing: LABEL_SPACING, whiteSpace: "nowrap" };
        caption.plainText = label;
        return caption;
    };

    // LABEL: A value: bold, with a soft shadow of the hud token (it reads over a bright picture too); its digits all
    // of one width, so the chip does not shake while the number changes
    const makeValueLabel = function (fontSize) {
        const value = Label({ fontSize: fontSize, bold: 1, textColor: theme.text });
        value.css = { whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", textShadow: "0 1px 3px " + theme.hud };
        return value;
    };

    // *** PRIVATE FUNCTIONS: THE BAR

    const makeBarView = function (part, options) {
        createIn(part.corner.group, function () {
            part.box = startChip("horizontal");
                makeCaption(part.label);
                part.track = Box({ width: part.width, height: BAR_HEIGHT, color: theme.track, round: BAR_HEIGHT / 2 });
                part.lblValue = options.showValue ? makeValueLabel(BAR_VALUE_SIZE) : null;
            endGroup();
        });
        // BOX: The fill, scaled from its left edge (WHY a transform: a new width would be a layout at every change)
        part.fill = createIn(part.track, function () {
            return Box(0, 0, "100%", "100%", { color: part.color });
        });
        part.fill.css = { transformOrigin: "0 50%" };
    };

    const paintBar = function (part, value, max) {
        const shown = part.shown;
        const ratio = value / max;
        const fillPx = Math.round(ratio * part.width);
        if (fillPx !== shown.fillPx) {
            shown.fillPx = fillPx;
            part.fill.css = { transform: "scaleX(" + (fillPx / part.width) + ")" };
        }
        const isLow = (ratio < part.low);
        if (isLow !== shown.isLow) {
            shown.isLow = isLow;
            part.fill.color = isLow ? part.lowColor : part.color;
        }
        if (!part.lblValue) return;
        const text = part.format ? formatWith(part.where + ": format", part.format, value, max) : String(Math.round(value));
        if (text === shown.text) return;
        shown.text = text;
        part.lblValue.plainText = text;
    };

    // *** PRIVATE FUNCTIONS: THE COUNTER, THE TIMER AND THE TEXT (a label and a value on a chip)

    const makeValueView = function (part, fontSize) {
        createIn(part.corner.group, function () {
            part.box = startChip("horizontal");
                makeCaption(part.label);
                part.lblValue = makeValueLabel(fontSize);
            endGroup();
        });
    };

    // The only writer of a value text
    const paintText = function (part, text) {
        if (text === part.shown.text) return;
        part.shown.text = text;
        part.lblValue.plainText = text;
    };

    const counterText = function (part, value) {
        if (part.format) return formatWith(part.where + ": format", part.format, value);
        return String(Math.round(value));
    };

    const timerText = function (part, seconds) {
        if (typeof part.format === "function") return formatWith(part.where + ": format", part.format, seconds);
        const wholeSeconds = Math.floor(Math.max(0, seconds));
        return TIMER_FORMATS[part.format](wholeSeconds);
    };

    const makeTextView = function (part) {
        createIn(part.corner.group, function () {
            part.box = startChip("horizontal");
                part.lblValue = Label({ fontSize: TEXT_SIZE, bold: 1, textColor: theme.text });
                part.lblValue.css = { maxWidth: TEXT_MAX_WIDTH + "px", textShadow: "0 1px 3px " + theme.hud };
            endGroup();
        });
    };

    // *** PRIVATE FUNCTIONS: THE RING (an SVG circle that fills with the value)

    const makeCircle = function (size, color) {
        const center = size / 2;
        const circle = document.createElementNS(SVG_NS, "circle");
        circle.setAttribute("cx", center);
        circle.setAttribute("cy", center);
        circle.setAttribute("r", (size - RING_STROKE) / 2);
        circle.setAttribute("fill", "none");
        circle.setAttribute("stroke", color);
        circle.setAttribute("stroke-width", RING_STROKE);
        return circle;
    };

    // The track and the fill; the fill starts at the top (rotated), its dash is as long as the circle
    const makeRingSvg = function (part) {
        const size = part.size;
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("width", size);
        svg.setAttribute("height", size);
        svg.setAttribute("viewBox", "0 0 " + size + " " + size);
        svg.setAttribute("aria-hidden", "true");
        svg.appendChild(makeCircle(size, theme.track));
        part.circle = makeCircle(size, part.color);
        part.circumference = Math.PI * (size - RING_STROKE);
        part.circle.setAttribute("stroke-dasharray", part.circumference);
        part.circle.setAttribute("stroke-dashoffset", part.circumference);
        part.circle.setAttribute("transform", "rotate(-90 " + (size / 2) + " " + (size / 2) + ")");
        svg.appendChild(part.circle);
        part.ringBox.elem.appendChild(svg);
    };

    const makeRingView = function (part) {
        createIn(part.corner.group, function () {
            part.box = startChip("vertical");
                part.ringBox = Box({ width: part.size, height: part.size, color: "transparent" });
                makeCaption(part.label);
            endGroup();
        });
        makeRingSvg(part);
    };

    const paintRing = function (part, value) {
        const shown = part.shown;
        const step = Math.floor(value * RING_STEPS + STEP_EPSILON);
        if (step !== shown.step) {
            shown.step = step;
            part.circle.setAttribute("stroke-dashoffset", part.circumference * (1 - step / RING_STEPS));
        }
        const isReady = (step >= RING_STEPS);
        if (isReady === shown.isReady) return;
        shown.isReady = isReady;
        part.circle.setAttribute("stroke", isReady ? part.readyColor : part.color);
    };

    // *** PRIVATE FUNCTIONS: THE BUTTON

    // WHY: SmartButton writes tabIndex 0 at every paint (a hover, a press); a HUD button stays out of the Tab order,
    // so its own property keeps -1 (the Space of the game must never press it)
    const keepOutOfTabOrder = function (button) {
        button.tabIndex = -1;
        Object.defineProperty(button, "tabIndex", {
            configurable: true,
            get: function () { return -1; },
            set: function () {},
        });
    };

    // WHY: a HUD button that kept the focus took the next Space of the game ("Menu" opened the pause again)
    const giveFocusBack = function (part) {
        const element = part.box.elem;
        if (document.activeElement !== element) return;
        const before = part.focusBefore;
        part.focusBefore = null;
        const canTakeIt = before && before.isConnected && !ui.hud.elem.contains(before) && typeof before.focus === "function";
        if (canTakeIt) before.focus({ preventScroll: true });
        else element.blur();
    };

    // *** PRIVATE FUNCTIONS: THE NOTICE (one at a time; a new one takes its place)

    const toneColor = function (tone) {
        if (tone === "good") return theme.good;
        if (tone === "bad") return theme.bad;
        return "";
    };

    // GROUP: The pill of the notice, made in the corner of the first notice (a flex item: it moves between corners)
    const makeNoticeView = function (corner) {
        const view = {
            pill: null, dot: null, lblText: null, corner: corner, text: "", tone: "",
            isShown: false, isFadingOut: false, animation: null, cancelTimer: null,
        };
        createIn(corner.group, function () {
            view.pill = HGroup({ hug: 1, gap: NOTICE_GAP, padding: NOTICE_PADDING, align: "left center", color: theme.panel, round: NOTICE_ROUND, border: 1, borderColor: theme.panelEdge });
                view.dot = Box({ width: NOTICE_DOT, height: NOTICE_DOT, round: NOTICE_DOT / 2, color: theme.good });
                view.lblText = Label({ fontSize: NOTICE_SIZE, bold: 1, textColor: theme.text });
                view.lblText.css = { maxWidth: NOTICE_MAX_WIDTH + "px" };
            endGroup();
        });
        // WHY status: a screen reader says the notice without taking the focus (the HUD numbers are not live regions)
        view.pill.role = "status";
        view.pill.visible = 0;
        return view;
    };

    const stopNoticeMotion = function (view) {
        if (view.cancelTimer) view.cancelTimer();
        view.cancelTimer = null;
        if (view.animation) view.animation.cancel();
        view.animation = null;
        view.isFadingOut = false;
    };

    // Motion: opacity and a few px toward its edge, none with prefers-reduced-motion
    const animateNotice = function (view, isIn) {
        if (core.reducedMotion() || typeof view.pill.elem.animate !== "function") return;
        const rise = (view.corner.place.row === "bottom") ? NOTICE_RISE : -NOTICE_RISE;
        const away = { opacity: 0, transform: "translateY(" + rise + "px)" };
        const here = { opacity: 1, transform: "none" };
        const keyframes = isIn ? [away, here] : [here, away];
        view.animation = view.pill.elem.animate(keyframes, { duration: NOTICE_FADE_MS, easing: "ease-out", fill: isIn ? "none" : "forwards" });
    };

    const hideNotice = function (view) {
        stopNoticeMotion(view);
        view.pill.visible = 0;
        view.isShown = false;
    };

    const fadeOutNotice = function (view) {
        view.cancelTimer = null;
        if (core.reducedMotion()) {
            hideNotice(view);
            return;
        }
        animateNotice(view, false);
        view.isFadingOut = true;
        view.cancelTimer = core.after(NOTICE_FADE_MS, function () { hideNotice(view); });
    };

    const showNotice = function (view, text, tone, corner) {
        stopNoticeMotion(view);
        view.corner = corner;
        keepNoticeLast(corner);
        view.text = text;
        view.tone = tone;
        view.dot.visible = (tone === "info") ? 0 : 1;
        if (tone !== "info") view.dot.color = toneColor(tone);
        view.pill.visible = 1;
        view.lblText.plainText = text;
        view.isShown = true;
        animateNotice(view, true);
    };

    const isShowing = function (view, text, tone, corner) {
        return view.isShown && view.text === text && view.tone === tone && view.corner === corner;
    };

    // The same notice again (Ex: "Hull low!" at every frame while the hull is low) stays on screen: only its time
    // starts again (a fade-in goes on, a fade-out is undone), with no write
    const keepNotice = function (view) {
        if (view.cancelTimer) view.cancelTimer();
        view.cancelTimer = null;
        if (!view.isFadingOut) return;
        if (view.animation) view.animation.cancel();
        view.animation = null;
        view.isFadingOut = false;
    };

    const removeNotice = function () {
        if (!noticeView) return;
        stopNoticeMotion(noticeView);
        noticeView.pill.remove();
        noticeView = null;
    };

    // *** PUBLIC FUNCTIONS:
    // WHY defineProperty: ui.hud is a basic.js Box, and Box has a "text" setter (innerHTML): ui.hud.text = fn would
    // write the source of the function into the HUD. An own property of the object comes before the setter.
    const addMaker = function (name, maker) {
        Object.defineProperty(ui.hud, name, { configurable: true, enumerable: true, writable: true, value: maker });
    };

    // ui.hud.bar({ label, value, max, width, color, lowColor, low, showValue, format(value, max), corner })
    // -> { set(value), setMax(max), value, max, box, remove() }
    addMaker("bar", function (given) {
        const where = "ui.hud.bar()";
        const options = readOptions(where, given, BAR_OPTIONS);
        const part = startPart("bar", where, options.corner, textOf(options.label));
        part.where = where;
        part.width = positiveNumber(where, "width", options.width);
        part.low = clamp(numberOption(where, "low", options.low), 0, 1);
        part.color = options.color || theme.good;
        part.lowColor = options.lowColor || theme.bad;
        part.format = functionOption(where, "format", options.format);
        const bar = { value: 0, max: positiveNumber(where, "max", options.max), box: null };
        const firstValue = (options.value === null) ? bar.max : numberOption(where, "value", options.value);
        makeBarView(part, options);
        bar.box = part.box;
        bar.set = function (value) {
            const number = readSetValue(where + ": set()", value);
            if (part.isRemoved || number === null) return;
            bar.value = clamp(number, 0, bar.max);
            paintBar(part, bar.value, bar.max);
        };
        // USAGE: hull.set(ship.hull) (every frame is fine: it writes only when the bar changes)
        bar.setMax = function (max) {
            bar.max = positiveNumber(where + ": setMax()", "max", max);
            bar.set(bar.value);
        };
        bar.remove = function () {
            removePart(part);
        };
        bar.set(firstValue);
        finishPart(part);
        return bar;
    });

    // ui.hud.counter({ label, value, format(value), corner }) -> { set(value), add(amount), value, box, remove() }
    addMaker("counter", function (given) {
        const where = "ui.hud.counter()";
        const options = readOptions(where, given, COUNTER_OPTIONS);
        const part = startPart("counter", where, options.corner, textOf(options.label));
        part.where = where;
        part.format = functionOption(where, "format", options.format);
        const counter = { value: 0, box: null };
        const firstValue = numberOption(where, "value", options.value);
        makeValueView(part, VALUE_SIZE);
        counter.box = part.box;
        counter.set = function (value) {
            const number = readSetValue(where + ": set()", value);
            if (part.isRemoved || number === null) return;
            counter.value = number;
            paintText(part, counterText(part, number));
        };
        // USAGE: score.add(10); score.add() adds 1
        counter.add = function (amount = 1) {
            const number = readSetValue(where + ": add()", amount);
            if (number !== null) counter.set(counter.value + number);
        };
        counter.remove = function () {
            removePart(part);
        };
        counter.set(firstValue);
        finishPart(part);
        return counter;
    });

    // ui.hud.timer({ label, value (seconds), format ("m:ss", "mm:ss", "s" or a function), corner })
    // -> { set(seconds), value, box, remove() }
    addMaker("timer", function (given) {
        const where = "ui.hud.timer()";
        const options = readOptions(where, given, TIMER_OPTIONS);
        const part = startPart("timer", where, options.corner, textOf(options.label));
        part.where = where;
        part.format = timerFormatOption(where, options.format);
        const timer = { value: 0, box: null };
        const firstValue = numberOption(where, "value", options.value);
        makeValueView(part, VALUE_SIZE);
        timer.box = part.box;
        timer.set = function (seconds) {
            const number = readSetValue(where + ": set()", seconds);
            if (part.isRemoved || number === null) return;
            timer.value = number;
            paintText(part, timerText(part, number));
        };
        timer.remove = function () {
            removePart(part);
        };
        timer.set(firstValue);
        finishPart(part);
        return timer;
    });

    // ui.hud.ring({ label, value (0 ... 1), size, color, readyColor, corner }) -> { set(value), value, box, remove() }
    addMaker("ring", function (given) {
        const where = "ui.hud.ring()";
        const options = readOptions(where, given, RING_OPTIONS);
        const part = startPart("ring", where, options.corner, textOf(options.label));
        part.size = positiveNumber(where, "size", options.size);
        part.color = options.color || theme.textSoft;
        part.readyColor = options.readyColor || theme.accent;
        const ring = { value: 0, box: null };
        const firstValue = numberOption(where, "value", options.value);
        makeRingView(part);
        ring.box = part.box;
        ring.set = function (value) {
            const number = readSetValue(where + ": set()", value);
            if (part.isRemoved || number === null) return;
            ring.value = clamp(number, 0, 1);
            paintRing(part, ring.value);
        };
        ring.remove = function () {
            removePart(part);
        };
        ring.set(firstValue);
        finishPart(part);
        return ring;
    });

    // ui.hud.text({ text, corner }) -> { set(text), box, remove() }
    addMaker("text", function (given) {
        const where = "ui.hud.text()";
        const options = readOptions(where, given, TEXT_OPTIONS);
        const part = startPart("text", where, options.corner, "");
        makeTextView(part);
        const textPart = { box: part.box };
        textPart.set = function (text) {
            if (!part.isRemoved) paintText(part, textOf(text));
        };
        textPart.remove = function () {
            removePart(part);
        };
        textPart.set(options.text);
        finishPart(part);
        return textPart;
    });

    // ui.hud.button({ text, onClick, corner }) -> { box, remove() }: a small SmartButton of the theme, 44 px high
    addMaker("button", function (given) {
        const where = "ui.hud.button()";
        const options = readOptions(where, given, BUTTON_OPTIONS);
        const text = textOf(options.text);
        const part = startPart("button", where, options.corner, text);
        functionOption(where, "onClick", options.onClick);
        const press = function () {
            giveFocusBack(part);
            core.call(where + ": onClick", options.onClick);
        };
        part.box = createIn(part.corner.group, function () {
            return core.make(SmartButton, SmartButtonDefaults, core.buttonParams({ text: text, height: BUTTON_HEIGHT, onClick: press }));
        });
        keepOutOfTabOrder(part.box);
        part.box.on("focus", function (self, event) {
            part.focusBefore = event.relatedTarget;
        });
        finishPart(part);
        part.api = {
            box: part.box,
            remove: function () { removePart(part); },
        };
        return part.api;
    });

    // ui.hud.notice(text, { time, tone, corner }): nothing returned; a new notice takes the place of the one on screen
    // and starts its time again
    addMaker("notice", function (text, given) {
        const where = "ui.hud.notice()";
        const options = readOptions(where, given, NOTICE_OPTIONS);
        const corner = cornerOf(where, options.corner);
        const time = positiveNumber(where, "time", options.time);
        const tone = oneOf(where, "tone", options.tone, TONES);
        const shownText = textOf(text);
        if (isDetached) return; // WHY: a timer after ui.detach() would outlive the layer
        if (!noticeView) noticeView = makeNoticeView(corner);
        const view = noticeView;
        if (isShowing(view, shownText, tone, corner)) keepNotice(view);
        else showNotice(view, shownText, tone, corner);
        view.cancelTimer = core.after(time, function () { fadeOutNotice(view); });
    });

    // ui.hud.clear(): removes every part and the notice (Ex: before a new run of the game makes its HUD again)
    // WHY the parts of the layer stay: the Menu button of ui.pauseMenu() (marked isLayerPart) is the only way to pause
    //      for a touch player, and nothing would make it again after a new run cleared the HUD
    addMaker("clear", function () {
        parts.filter(function (part) { return !(part.api && part.api.isLayerPart); }).forEach(dropPart);
        removeNotice();
        scaleCorners();
    });

    // *** OBJECT INIT CODE:

    core.onPlace(layoutCorners);
    // WHY: a set() after ui.detach() must not write into the removed layer
    core.onDetach(function () {
        isDetached = true;
        parts.splice(0).forEach(function (part) { part.isRemoved = true; });
        if (noticeView) stopNoticeMotion(noticeView);
        noticeView = null;
    });

});
