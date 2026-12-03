/* Bismillah */

/*

harness.js - OzdenUI Game v0.1 (the test framework of the pages of test/)

A page loads GameUI, this file, its test files, then calls runTests(). A test:
    test("Escape closes the screen", async function () {
        const ui = GameUI.attach(canvas, { width: 1280, height: 720 });
        ui.open("pause");
        key("Escape");
        assert(!ui.isOpen(), "the screen is closed");
    });

- assert(value, message), equal(actual, expected, message), deepEqual(actual, expected, message),
  throws(fn, pattern, message): the error of fn
- expectWarning(pattern): a console.warn / console.error this test must give. Any other one fails the test, and so
  does an uncaught error.
- makeCanvas(width, height, css), frames(n), wait(ms)
- key(name, { target, shift }), keyDown(...), keyUp(...): synthetic KeyboardEvents on the focused element (or target)
- click(target): pointerdown, mousedown, pointerup, mouseup, click on what is at the center of target (an element, a
  basic.js object, a text of the layer or { x, y }), as a real click hits it
- byText(text): the visible element of the layer with that text; focused(): the text of the focused element
- pad: a gamepad of the "standard" mapping over navigator.getGamepads: pad.connect(index), pad.press(button),
  pad.release(button), pad.stick(x, y), pad.disconnect(index) (button: "a", "b", "start", "up"... or 0-16);
  await pad.tap(button) / await pad.flick(x, y): pressed for exactly one read of the pads, then released
- gameKeys: what reached the game: down / up (listeners on window), documentDown / documentUp (on document), list
  (the keys of the keydowns on window); a canvas has hits: { pointerdown, pointerup, mousedown, mouseup, click }
After every test the layers it attached are detached, the pad is reset and the canvases it made are removed.
At the end: document.title "ALL PASS (n)" or "FAIL k / n", window.GameUITestResults ([{ name, ok, error, ms }]),
window.GameUITestDone = true. ?grep=text in the address: only the tests whose name has that text.
WHY const names, not window properties: the hygiene test counts the names on window.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const TEST_TIMEOUT_MS = 8000;
const PAD_SLOTS = 4;
const PAD_BUTTON_COUNT = 17;
const PAD_TAP_FALLBACK_FRAMES = 10; // a tap ends after this when nothing reads the pads (gamepad: false)
const PAD_BUTTONS = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, select: 8, start: 9, ls: 10, rs: 11,
    up: 12, down: 13, left: 14, right: 15, home: 16 };
const KEY_ALIASES = { Space: " ", Esc: "Escape", Up: "ArrowUp", Down: "ArrowDown", Left: "ArrowLeft", Right: "ArrowRight" };
const KEY_CODES = { Backspace: 8, Tab: 9, Enter: 13, Escape: 27, " ": 32, PageUp: 33, PageDown: 34, End: 35, Home: 36,
    ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
const POINTER_EVENTS = ["pointerdown", "pointerup", "mousedown", "mouseup", "click"];
const SHOWN_TEXT_LENGTH = 160;

const testState = {
    tests: [],
    current: null, // the record of the running test: { messages, expected, errors }
    layers: [], // the layers the running test attached
    canvases: [], // the canvases it made
    tracked: [], // every canvas whose hits are counted
    outside: [], // what went wrong outside the tests
    nativeConsole: { log: console.log.bind(console), warn: console.warn.bind(console), error: console.error.bind(console) },
};

// *** ASSERTIONS:

const showValue = function (value) {
    let text;
    try {
        text = (typeof value === "string") ? JSON.stringify(value) : String(JSON.stringify(value));
    } catch (error) {
        text = String(value);
    }
    if (text === "undefined" && value !== undefined) text = String(value);
    return (text.length > SHOWN_TEXT_LENGTH) ? text.slice(0, SHOWN_TEXT_LENGTH) + "..." : text;
};

const withMessage = function (message, text) {
    return (message ? message + ": " : "") + text;
};

const assert = function (value, message) {
    if (!value) throw new Error(message || "assert failed");
};

const equal = function (actual, expected, message) {
    const isSame = (actual === expected) || (Number.isNaN(actual) && Number.isNaN(expected));
    if (!isSame) throw new Error(withMessage(message, "expected " + showValue(expected) + ", got " + showValue(actual)));
};

const isDeepEqual = function (a, b) {
    if (a === b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return Number.isNaN(a) && Number.isNaN(b);
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every(function (keyName) { return Object.prototype.hasOwnProperty.call(b, keyName) && isDeepEqual(a[keyName], b[keyName]); });
};

const deepEqual = function (actual, expected, message) {
    if (!isDeepEqual(actual, expected)) throw new Error(withMessage(message, "expected " + showValue(expected) + ", got " + showValue(actual)));
};

const throws = function (fn, pattern, message) {
    try {
        fn();
    } catch (error) {
        const text = String(error && error.message);
        if (pattern && !new RegExp(pattern).test(text)) throw new Error(withMessage(message, "the error " + showValue(text) + " is not like " + pattern));
        return error;
    }
    throw new Error(withMessage(message, "no error was thrown"));
};

const expectWarning = function (pattern) {
    if (!testState.current) throw new Error("expectWarning() is for the inside of a test");
    testState.current.expected.push({ pattern: (pattern instanceof RegExp) ? pattern : new RegExp(pattern), isSeen: false });
};

// *** THE CONSOLE AND THE ERRORS: every warning and error of a test is checked

const describeArgument = function (value) {
    if (value instanceof Error) return value.message;
    if (typeof value === "string") return value;
    return showValue(value);
};

["warn", "error"].forEach(function (type) {
    console[type] = function () {
        const text = Array.from(arguments).map(describeArgument).join(" ");
        if (testState.current) testState.current.messages.push({ type: type, text: text });
        else testState.outside.push("console." + type + ": " + text);
        testState.nativeConsole[type].apply(console, arguments);
    };
});

const noteError = function (text) {
    if (testState.current) testState.current.errors.push(text);
    else testState.outside.push(text);
};

window.addEventListener("error", function (event) {
    noteError("uncaught " + ((event.error && event.error.message) || event.message));
});
window.addEventListener("unhandledrejection", function (event) {
    noteError("unhandled rejection " + describeArgument(event.reason));
});

// *** TIME:

const frames = function (count = 1) {
    return new Promise(function (resolve) {
        let left = count;
        const step = function () {
            left--;
            if (left <= 0) resolve();
            else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    });
};

const wait = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
};

// *** THE PAGE OF THE GAME: canvases and what reaches them

const trackPointer = function (canvas) {
    if (canvas.hits) return canvas;
    canvas.hits = {};
    POINTER_EVENTS.forEach(function (type) {
        canvas.hits[type] = 0;
        canvas.addEventListener(type, function () { canvas.hits[type]++; });
    });
    testState.tracked.push(canvas);
    return canvas;
};

const makeCanvas = function (width = 1280, height = 720, css = "") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    if (typeof css === "string") canvas.style.cssText = css;
    else Object.assign(canvas.style, css);
    document.body.appendChild(canvas);
    testState.canvases.push(canvas);
    return trackPointer(canvas);
};

// The keys that reached the game: listeners of an engine, on window and on document, in the bubble phase
const gameKeys = {
    down: 0,
    up: 0,
    documentDown: 0,
    documentUp: 0,
    list: [],
    reset: function () {
        gameKeys.down = 0;
        gameKeys.up = 0;
        gameKeys.documentDown = 0;
        gameKeys.documentUp = 0;
        gameKeys.list = [];
    },
};
window.addEventListener("keydown", function (event) {
    gameKeys.down++;
    gameKeys.list.push(event.key);
});
window.addEventListener("keyup", function () { gameKeys.up++; });
document.addEventListener("keydown", function () { gameKeys.documentDown++; });
document.addEventListener("keyup", function () { gameKeys.documentUp++; });

// *** THE KEYBOARD AND THE POINTER:

const normalizeText = function (text) {
    return String(text || "").replace(/\s+/g, " ").trim();
};

const isShown = function (element) {
    return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
};

// The visible element of the layer with that text: the deepest one, the last one in the page (the top screen)
const byText = function (text, root) {
    const roots = root ? [elementOf(root)] : Array.from(document.querySelectorAll(".game-ui-root"));
    let found = null;
    roots.forEach(function (rootElement) {
        [rootElement].concat(Array.from(rootElement.querySelectorAll("*"))).forEach(function (element) {
            if (normalizeText(element.textContent) !== text || !isShown(element)) return;
            const hasChildWithText = Array.from(element.children).some(function (child) {
                return normalizeText(child.textContent) === text && isShown(child);
            });
            if (!hasChildWithText) found = element;
        });
    });
    return found;
};

const elementOf = function (target) {
    if (target && target.elem instanceof Element) return target.elem; // a basic.js object
    if (target instanceof Element) return target;
    if (typeof target === "string") {
        const found = byText(target);
        if (!found) throw new Error("no visible element with the text " + showValue(target));
        return found;
    }
    throw new Error("not an element, a basic.js object or a text: " + showValue(target));
};

const focused = function () {
    const element = document.activeElement;
    if (!element || element === document.body || element === document.documentElement) return "";
    return normalizeText(element.textContent) || element.getAttribute("aria-label") || "<" + element.tagName.toLowerCase() + ">";
};

const codeOfKey = function (keyName) {
    if (keyName === " ") return "Space";
    if (/^[a-z]$/i.test(keyName)) return "Key" + keyName.toUpperCase();
    if (/^[0-9]$/.test(keyName)) return "Digit" + keyName;
    return keyName;
};

const keyCodeOf = function (keyName) {
    if (KEY_CODES[keyName]) return KEY_CODES[keyName];
    if (/^[a-z0-9]$/i.test(keyName)) return keyName.toUpperCase().charCodeAt(0);
    return 0;
};

const sendKey = function (type, name, options = {}) {
    const keyName = KEY_ALIASES[name] || name;
    const target = options.target ? elementOf(options.target) : (document.activeElement || document.body);
    const event = new KeyboardEvent(type, {
        key: keyName,
        code: codeOfKey(keyName),
        shiftKey: !!options.shift,
        repeat: !!options.repeat,
        bubbles: true,
        cancelable: true,
        composed: true,
    });
    // WHY: KeyboardEventInit has no keyCode; an engine may still read it
    Object.defineProperty(event, "keyCode", { value: keyCodeOf(keyName) });
    Object.defineProperty(event, "which", { value: keyCodeOf(keyName) });
    target.dispatchEvent(event);
    return event;
};

const keyDown = function (name, options) {
    return sendKey("keydown", name, options);
};

const keyUp = function (name, options) {
    return sendKey("keyup", name, options);
};

// A press of a key: its keydown (returned), then its keyup on what has the focus then (as a real key)
const key = function (name, options = {}) {
    const down = keyDown(name, options);
    keyUp(name, options);
    return down;
};

const pointOf = function (target) {
    if (target && typeof target.x === "number" && typeof target.y === "number" && !(target instanceof Element)) return target;
    const rect = elementOf(target).getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) throw new Error("click(): the target is not shown");
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

// A click as the mouse gives it: the events go to the element at that point (a cover over a button takes them)
const click = function (target) {
    const point = pointOf(target);
    const hit = document.elementFromPoint(point.x, point.y);
    if (!hit) throw new Error("click(): nothing at " + Math.round(point.x) + ", " + Math.round(point.y));
    const mouse = { clientX: point.x, clientY: point.y, screenX: point.x, screenY: point.y, button: 0, bubbles: true, cancelable: true, composed: true, view: window };
    const pointer = Object.assign({ pointerId: 1, pointerType: "mouse", isPrimary: true, width: 1, height: 1 }, mouse);
    hit.dispatchEvent(new PointerEvent("pointerdown", Object.assign({ buttons: 1, pressure: 0.5 }, pointer)));
    hit.dispatchEvent(new MouseEvent("mousedown", Object.assign({ buttons: 1, detail: 1 }, mouse)));
    hit.dispatchEvent(new PointerEvent("pointerup", Object.assign({ buttons: 0, pressure: 0 }, pointer)));
    hit.dispatchEvent(new MouseEvent("mouseup", Object.assign({ buttons: 0, detail: 1 }, mouse)));
    hit.dispatchEvent(new MouseEvent("click", Object.assign({ buttons: 0, detail: 1 }, mouse)));
    return hit;
};

// *** THE GAMEPAD: navigator.getGamepads gives the pads of this object

const pad = (function () {
    const slots = new Array(PAD_SLOTS).fill(null);
    const readWaiters = []; // { atLeast, resolve }: a promise for the next reads of the pads
    let readCount = 0;

    const makePad = function (index) {
        const buttons = [];
        for (let i = 0; i < PAD_BUTTON_COUNT; i++) buttons.push({ pressed: false, touched: false, value: 0 });
        return {
            id: "GameUI test pad (STANDARD GAMEPAD Vendor: 0000 Product: 0000)",
            index: index,
            connected: true,
            mapping: "standard",
            timestamp: performance.now(),
            axes: [0, 0, 0, 0],
            buttons: buttons,
            vibrationActuator: null,
        };
    };

    const padAt = function (index) {
        const found = slots[index];
        if (!found) throw new Error("pad: no pad is connected at " + index + " (pad.connect(" + index + "))");
        return found;
    };

    const buttonIndexOf = function (button) {
        if (typeof button === "number") return button;
        const index = PAD_BUTTONS[String(button).toLowerCase()];
        if (index === undefined) throw new Error("pad: there is no button " + showValue(button));
        return index;
    };

    // WHY a plain Event: the GamepadEvent constructor takes only a real Gamepad
    const announce = function (type, gamepad) {
        const event = new Event(type);
        Object.defineProperty(event, "gamepad", { value: gamepad });
        window.dispatchEvent(event);
    };

    const setButton = function (button, index, isPressed) {
        const target = padAt(index);
        const state = target.buttons[buttonIndexOf(button)];
        state.pressed = isPressed;
        state.touched = isPressed;
        state.value = isPressed ? 1 : 0;
        target.timestamp = performance.now();
    };

    const api = {
        connect: function (index = 0) {
            if (!slots[index]) {
                slots[index] = makePad(index);
                announce("gamepadconnected", slots[index]);
            }
            return slots[index];
        },
        disconnect: function (index = 0) {
            const gone = slots[index];
            if (!gone) return;
            gone.connected = false;
            slots[index] = null;
            announce("gamepaddisconnected", gone);
        },
        press: function (button, index = 0) {
            setButton(button, index, true);
        },
        release: function (button, index = 0) {
            setButton(button, index, false);
        },
        // A press for exactly one read of the pads, then the release, read once too.
        // WHY reads, not frames: on a slow machine three frames passed the repeat time (400 ms) of a held direction
        tap: async function (button, index = 0) {
            api.press(button, index);
            await Promise.race([nextReads(1), frames(PAD_TAP_FALLBACK_FRAMES)]);
            api.release(button, index);
            await Promise.race([nextReads(1), frames(PAD_TAP_FALLBACK_FRAMES)]);
        },
        stick: function (x, y, index = 0) {
            const target = padAt(index);
            target.axes[0] = x;
            target.axes[1] = y;
            target.timestamp = performance.now();
        },
        // The left stick out for one read of the pads, then back in the middle (as tap)
        flick: async function (x, y, index = 0) {
            api.stick(x, y, index);
            await Promise.race([nextReads(1), frames(PAD_TAP_FALLBACK_FRAMES)]);
            api.stick(0, 0, index);
            await Promise.race([nextReads(1), frames(PAD_TAP_FALLBACK_FRAMES)]);
        },
        // Every pad gone, without the events (after a test)
        reset: function () {
            slots.fill(null);
            readWaiters.splice(0).forEach(function (waiter) { waiter.resolve(); });
        },
    };

    // Resolves after the reader of the pads has used what it read (a microtask: after its frame callback)
    const nextReads = function (count) {
        return new Promise(function (resolve) {
            readWaiters.push({ atLeast: readCount + count, resolve: resolve });
        });
    };

    const readPads = function () {
        readCount++;
        for (let i = readWaiters.length - 1; i >= 0; i--) {
            if (readCount < readWaiters[i].atLeast) continue;
            queueMicrotask(readWaiters[i].resolve);
            readWaiters.splice(i, 1);
        }
        return slots.slice();
    };

    Object.defineProperty(navigator, "getGamepads", { configurable: true, writable: true, value: readPads });
    return api;
})();

// *** THE RUN:

const test = function (name, fn) {
    testState.tests.push({ name: name, fn: fn });
};

const describeError = function (error) {
    const message = (error && error.message) ? error.message : String(error);
    const frame = String((error && error.stack) || "").split("\n").find(function (line) {
        return /\.(test\.js|html)\b/.test(line);
    });
    const place = frame ? (/([\w.-]+\.(?:test\.js|html)):(\d+)/.exec(frame) || []) : [];
    return place[1] ? message + " (" + place[1] + ":" + place[2] + ")" : message;
};

// WHY around attach: the harness detaches every layer a test made, whatever the test did
const watchAttach = function () {
    const attach = GameUI.attach;
    GameUI.attach = function () {
        const ui = attach.apply(this, arguments);
        if (testState.current) testState.layers.push(ui);
        return ui;
    };
};

const withTimeout = function (promise, ms) {
    let timer = 0;
    const timeout = new Promise(function (resolve, reject) {
        timer = setTimeout(function () { reject(new Error("timed out after " + ms + " ms")); }, ms);
    });
    return Promise.race([promise, timeout]).finally(function () { clearTimeout(timer); });
};

const cleanUp = async function () {
    const layers = testState.layers.splice(0);
    if (Array.isArray(window.__gameUiLayers)) {
        window.__gameUiLayers.forEach(function (ui) {
            if (!layers.includes(ui)) layers.push(ui);
        });
    }
    layers.forEach(function (ui) {
        const detach = ui.detach || ui.destroy;
        if (typeof detach === "function") detach.call(ui);
    });
    pad.reset();
    testState.canvases.splice(0).forEach(function (canvas) { canvas.remove(); });
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    await frames(1);
};

const runOne = async function (entry) {
    const record = { name: entry.name, ok: true, error: "", ms: 0 };
    const problems = [];
    testState.current = { messages: [], expected: [], errors: [] };
    gameKeys.reset();
    testState.tracked.forEach(function (canvas) {
        POINTER_EVENTS.forEach(function (type) { canvas.hits[type] = 0; });
    });
    const startedAt = performance.now();
    try {
        await withTimeout(Promise.resolve().then(entry.fn), TEST_TIMEOUT_MS);
    } catch (error) {
        problems.push(describeError(error));
    }
    try {
        await cleanUp();
    } catch (error) {
        problems.push("after the test (detach): " + describeError(error));
    }
    const state = testState.current;
    testState.current = null;
    state.messages.forEach(function (message) {
        const expected = state.expected.find(function (item) { return item.pattern.test(message.text); });
        if (expected) expected.isSeen = true;
        else problems.push("unexpected console." + message.type + ": " + message.text);
    });
    state.expected.forEach(function (item) {
        if (!item.isSeen) problems.push("expected a warning like " + item.pattern + ", none came");
    });
    state.errors.forEach(function (text) { problems.push(text); });
    record.ms = Math.round(performance.now() - startedAt);
    if (problems.length) {
        record.ok = false;
        record.error = problems.join(" | ");
    }
    return record;
};

const whenLoaded = function () {
    if (document.readyState === "complete") return frames(1);
    return new Promise(function (resolve) {
        window.addEventListener("load", resolve, { once: true });
    }).then(function () { return frames(1); });
};

const runTests = async function () {
    await whenLoaded();
    const results = [];
    try {
        document.querySelectorAll("canvas").forEach(trackPointer);
        if (typeof GameUI === "undefined") throw new Error("GameUI is not defined: its script did not load");
        watchAttach();
        const filter = new URLSearchParams(location.search).get("grep");
        for (const entry of testState.tests) {
            if (filter && !entry.name.includes(filter)) continue;
            const record = await runOne(entry);
            results.push(record);
            if (!record.ok) testState.nativeConsole.log("FAIL " + record.name + ": " + record.error);
        }
        if (!results.length) results.push({ name: "(no tests ran)", ok: false, error: "the page has no tests" + (filter ? " with " + showValue(filter) : ""), ms: 0 });
    } catch (error) {
        results.push({ name: "(the run)", ok: false, error: describeError(error), ms: 0 });
    }
    testState.outside.forEach(function (text) {
        results.push({ name: "(outside the tests)", ok: false, error: text, ms: 0 });
    });
    const failed = results.filter(function (record) { return !record.ok; }).length;
    document.title = failed ? "FAIL " + failed + " / " + results.length : "ALL PASS (" + results.length + ")";
    window.GameUITestResults = results;
    window.GameUITestDone = true;
};
