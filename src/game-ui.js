/* Bismillah */

/*

game-ui.js - OzdenUI Game v0.1 (the core: the layer, the stage, the screens, pause, input, the gamepad, the looks)

A layer of basic.js objects over the canvas of a web game (Phaser, PixiJS, three.js, a plain canvas). The contract is
_notes-v0.1-spec.md (sections 3 to 7); the WHY of every rule that was learned is next to its code.
- THE LAYER is a child of <body> (position: fixed, the zIndex option, the class game-ui-root) over the rectangle of the
  target. THE STAGE in it has the design size (1280 x 720 by default) scaled onto the target: fit "expand" (the stage
  takes the shape of the target) or "contain" (the shape of the design, letterboxed). THE HUD is a Box of the stage.
  In the bundle (dist/game-ui.js) basic.css comes as GAME_UI_KIT_CSS, every selector under .game-ui-root.
- SCREENS are a stack. A screen is a cover (it keeps the pointer) and a content box (a VGroup) over it. The top one
  takes the input; the ones under it are inert (and hidden, unless the one over them is an overlay).
- PAUSE has named reasons ("screen", "hidden", the game's own): onPause when the first one comes, onResume when the last
  one goes.
- INPUT: while a screen is open the game gets no key (the key-ups go on) and no press on the UI. The arrows move the
  focus to the nearest item; the gamepad is polled every frame and its buttons become keys. ONE focus ring: the layer's.
- EXTENSIONS: GameUI.extend(function (ui, core) { ... }) adds makers (src/screens.js, hud.js, dialogue.js); core is
  their toolbox (section 7 of the spec).

USAGE:
const ui = GameUI.attach(game, { width: 1280, height: 720 });
ui.onPause(function () { scene.scene.pause(); });
ui.onResume(function () { scene.scene.resume(); });
ui.screen("shop", function (box, data) { GameUI.kit.Label({ text: "Coins: " + data.coins }); }, { label: "Shop" });
ui.open("shop", { coins: 40 });

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const GameUI = {};

// WHY a literal: dist/game-ui-layer.js has no build step of its own; tools/build.js fails when it is not package.json's
GameUI.version = "0.1.0";

// *** NAMED NUMBERS AND NAMES:

GameUI.DESIGN_WIDTH = 1280;
GameUI.DESIGN_HEIGHT = 720;
GameUI.Z_LAYER = 1000; // the default of the zIndex option (the layer is a child of body, position: fixed)
GameUI.HUD_MARGIN = 24;
GameUI.ROOT_CLASS = "game-ui-root"; // the scope of GAME_UI_KIT_CSS: on the layer, and on page.mainBox in the bundle
GameUI.FONT = "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif";
GameUI.ASPECT_TOLERANCE = 0.02; // fit "contain": a target whose shape differs more than this is told once
// WHY: a canvas that moves without a new size (a margin, a scroll of a parent) tells no observer
GameUI.RECT_CHECK_FRAMES = 30;
// uiScale "auto": a button of 52 design px is at least 40 CSS px (a finger), up to 2.5 times
GameUI.MIN_BUTTON_PX = 40;
GameUI.DESIGN_BUTTON_PX = 52;
GameUI.MAX_UI_FACTOR = 2.5;
GameUI.CONTENT_GAP = 16; // between the objects of a screen
GameUI.FADE_SECONDS = 0.15;
GameUI.PRESS_GUARD_MS = 200; // a new screen ignores presses this long
GameUI.RELEASE_WAIT_MS = 500; // the "screen" reason waits for the closing key or button at most this long
GameUI.STICK_DEAD_ZONE = 0.5;
GameUI.REPEAT_DELAY_MS = 400; // a held direction of the pad repeats after this
GameUI.REPEAT_EVERY_MS = 120;
GameUI.FAR_SCORE = 100000; // an item that does not overlap comes after every one that does
GameUI.NEAR_ACROSS_WEIGHT = 0.01; // the distance across of an overlapping item only breaks a tie
GameUI.FAR_ACROSS_WEIGHT = 2; // of a far item it counts twice
GameUI.HOVER_MIX = 0.1; // a button under the mouse: this much toward white (a dark one) or black
GameUI.DARK_LUMINANCE = 0.2;

GameUI.DIRECTIONS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
GameUI.OPPOSITE = { ArrowUp: "ArrowDown", ArrowDown: "ArrowUp", ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" };
// The roles that use left / right themselves: up / down still move the focus out of them
GameUI.HORIZONTAL_ROLES = ["slider", "spinbutton", "tab", "switch"];
// The buttons of the "standard" gamepad mapping, and the keys they become
GameUI.PAD_BUTTONS = { a: 0, b: 1, start: 9, up: 12, down: 13, left: 14, right: 15 };
GameUI.PAD_KEYS = { a: "Enter", b: "Escape", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
GameUI.FOCUSABLE = "[tabindex]:not([tabindex='-1']), button:not([disabled]), input:not([disabled]), "
    + "select:not([disabled]), textarea:not([disabled]), a[href]";
// What a synthetic Enter of the pad does not press by itself (the browser presses only for a real key)
GameUI.NATIVE_PRESSABLE = "button, a[href], input[type='button'], input[type='submit'], input[type='reset'], "
    + "input[type='checkbox'], input[type='radio']";
GameUI.NOT_WRITABLE_INPUTS = ["button", "submit", "reset", "checkbox", "radio", "range", "color", "file", "image"];
GameUI.PRESS_EVENTS = ["pointerdown", "mousedown", "touchstart", "click", "dblclick", "wheel", "contextmenu"];
GameUI.INPUT_MODES = ["mouse", "touch", "keys", "pad"];
// An element in full screen that can not hold the layer
GameUI.NO_CHILDREN = ["CANVAS", "VIDEO", "IMG", "IFRAME", "AUDIO", "OBJECT", "EMBED", "INPUT", "TEXTAREA", "SELECT"];
GameUI.EVENTS = ["pause", "resume", "open", "close", "back", "focus", "press", "input", "padconnect", "paddisconnect", "resize"];

// The options of attach() (section 3 of the spec). "": found at attach (language: <html lang>, id: document.title)
GameUI.OPTIONS = {
    width: GameUI.DESIGN_WIDTH,
    height: GameUI.DESIGN_HEIGHT,
    fit: "expand",
    uiScale: "auto",
    theme: "dark",
    colors: {},
    font: GameUI.FONT,
    language: "",
    texts: {},
    id: "",
    pauseWhenHidden: true,
    nonce: "",
    gamepad: true,
    pauseWhenPadLost: true,
    zIndex: GameUI.Z_LAYER,
    hudMargin: GameUI.HUD_MARGIN,
};
GameUI.FITS = ["expand", "contain"];

// The options of ui.screen(). cover "": the cover of the theme
GameUI.SCREEN_OPTIONS = { label: "", cover: "", pauses: true, back: true, overlay: false, root: false, onOpen: null, onClose: null };

// The props of basic.js every component takes besides its Defaults (core.make)
GameUI.BOX_PARAMS = ["left", "top", "right", "bottom", "width", "height", "css", "visible", "opacity", "zIndex",
    "position", "aria", "role", "tabIndex"];

// *** THE TEXTS AND THE LOOKS (section 5 of the spec):

GameUI.TEXTS = {
    en: {
        resume: "Resume",
        settings: "Settings",
        back: "Back",
        paused: "Paused",
        yes: "Yes",
        no: "No",
        ok: "OK",
        on: "On",
        off: "Off",
        fullscreen: "Full screen",
        menu: "Menu",
        sure: "Are you sure?",
        next: "Next",
        fullscreenRefused: "Full screen needs a click or a key",
    },
    tr: {
        resume: "Devam et",
        settings: "Ayarlar",
        back: "Geri",
        paused: "Duraklatıldı",
        yes: "Evet",
        no: "Hayır",
        ok: "Tamam",
        on: "Açık",
        off: "Kapalı",
        fullscreen: "Tam ekran",
        menu: "Menü",
        sure: "Emin misin?",
        next: "Devam",
        fullscreenRefused: "Tam ekran için tıkla ya da bir tuşa bas",
    },
};

// Every token of both themes, written out (the contrast rule of the spec is checked by a test)
GameUI.THEMES = {
    // The look of the demo; button / buttonText are those of SmartButton's "ozdenDark"
    dark: {
        text: "#E8EEF5",
        textSoft: "rgba(232, 238, 245, 0.7)",
        panel: "rgba(14, 19, 30, 0.94)",
        panelEdge: "rgba(255, 255, 255, 0.12)",
        cover: "rgba(5, 7, 12, 0.72)",
        hud: "rgba(8, 12, 20, 0.55)",
        accent: "#F1C74A",
        accentText: "#17120A",
        good: "#7FE3B5",
        bad: "#E8796D",
        track: "rgba(255, 255, 255, 0.14)",
        button: "#2E2E2C",
        buttonText: "rgba(255, 255, 255, 0.85)",
    },
    // A white panel, dark text, a darker accent (5:1 on white: the ring and a white text on the main button are seen);
    // button / buttonText are those of SmartButton's "ozden"
    light: {
        text: "#1A1F29",
        textSoft: "rgba(26, 31, 41, 0.72)",
        panel: "rgba(255, 255, 255, 0.96)",
        panelEdge: "rgba(0, 0, 0, 0.12)",
        cover: "rgba(238, 241, 246, 0.72)",
        hud: "rgba(255, 255, 255, 0.7)",
        accent: "#9A6400",
        accentText: "#FFFFFF",
        good: "#1E7F52",
        bad: "#B3261E",
        track: "rgba(0, 0, 0, 0.12)",
        button: "#E3E3E3",
        buttonText: "rgba(0, 0, 0, 0.7)",
    },
};
GameUI.BUTTON_STYLES = { dark: "ozdenDark", light: "ozden" }; // the SmartButton template of a theme

// The CSS of the layer (after basic.css of the kit). Every selector is under .game-ui-root.
GameUI.LAYER_CSS = [
    // WHY: no long-press selection or callout, no double-tap zoom on a phone
    ".game-ui-root { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: manipulation; }",
    // The font option on a page made with basic.js (the bundle maps the fonts of basic.js itself: tools/build.js)
    ".game-ui-root[data-game-ui-font], .game-ui-root[data-game-ui-font] * { font-family: var(--game-ui-font) !important; }",
    // ONE ring: the rings of the kit are off in the layer (basic.js's .basic-focus-ring, the Slider's thumb outline).
    // WHY: a Slider showed two rings, and SmartButton's own ring covered ours.
    ".game-ui-root .basic-focus-ring:focus, .game-ui-root .basic-focus-ring:focus-visible, .game-ui-root [role='slider'] * { outline: none !important; }",
    // WHY a class of our own, not :focus-visible: focus given by code after a pad press is not always :focus-visible.
    // WHY the class twice: the rule above has the same weight and the sheet of the kit comes after ours, so it won the tie
    ".game-ui-root.game-ui-ring .game-ui-focused.game-ui-focused { outline: 3px solid var(--game-ui-ring) !important; outline-offset: 3px !important; }",
    "@keyframes game-ui-fade-in { from { opacity: 0; } to { opacity: 1; } }",
    ".game-ui-root .game-ui-fade-in { animation: game-ui-fade-in " + GameUI.FADE_SECONDS + "s ease-out; }",
    "@media (prefers-reduced-motion: reduce) { .game-ui-root .game-ui-fade-in { animation: none; } }",
    // The safe area of a phone; a --game-ui-safe-<side> on the layer wins (a page that knows better, a test)
    ".game-ui-root .game-ui-safe-probe { position: absolute; left: 0; top: 0; width: 0; height: 0; visibility: hidden; pointer-events: none;"
        + " padding: var(--game-ui-safe-top, env(safe-area-inset-top, 0px)) var(--game-ui-safe-right, env(safe-area-inset-right, 0px))"
        + " var(--game-ui-safe-bottom, env(safe-area-inset-bottom, 0px)) var(--game-ui-safe-left, env(safe-area-inset-left, 0px)); }",
].join("\n");

// *** PRIVATE: the tools of every layer.
// WHY one object: in the bundle basic.js, the components and every file of src/ share one function, so a top-level
// name of this file must not meet one of theirs.

const GameUITools = {
    extensions: [], // GameUI.extend(): the functions (ui, core), in the order of the files
    current: null, // the attached ui: one per page
    sheets: new Map(), // id -> { sheet } or { element }: the CSS of the layer and, in the bundle, of the kit
    nonce: "", // the nonce option of the attached ui (the fallback <style>)
    colorContext: null,
};

GameUITools.messageOf = function (error) {
    return (error && error.message) ? error.message : String(error);
};

GameUITools.show = function (value) {
    try {
        const text = JSON.stringify(value);
        return (text === undefined) ? String(value) : text;
    } catch (error) {
        return String(value);
    }
};

// The edits (insert, delete, change a letter) from one text to another
GameUITools.editDistance = function (from, to) {
    let row = [];
    for (let j = 0; j <= to.length; j++) row.push(j);
    for (let i = 1; i <= from.length; i++) {
        const next = [i];
        for (let j = 1; j <= to.length; j++) {
            const change = (from[i - 1] === to[j - 1]) ? 0 : 1;
            next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + change));
        }
        row = next;
    }
    return row[to.length];
};

// The known name a mistyped one may be ("titel" -> "title"); "" when none is near enough
GameUITools.closestName = function (name, knownNames) {
    const lower = String(name).toLowerCase();
    const limit = Math.max(2, Math.floor(lower.length / 3));
    let best = "";
    let bestDistance = Infinity;
    knownNames.forEach(function (candidate) {
        const distance = GameUITools.editDistance(lower, candidate.toLowerCase());
        if (distance >= bestDistance) return;
        bestDistance = distance;
        best = candidate;
    });
    return (bestDistance <= limit) ? best : "";
};

// *** COLORS: { r, g, b, a } (0 - 255, alpha 0 - 1). WHY the canvas: it reads every CSS color (names, hsl()...).

GameUITools.readColor = function (color) {
    if (!GameUITools.colorContext) GameUITools.colorContext = document.createElement("canvas").getContext("2d");
    const context = GameUITools.colorContext;
    context.fillStyle = "#000000";
    context.fillStyle = String(color);
    const text = context.fillStyle;
    if (text[0] === "#") {
        return { r: parseInt(text.slice(1, 3), 16), g: parseInt(text.slice(3, 5), 16), b: parseInt(text.slice(5, 7), 16), a: 1 };
    }
    const parts = (text.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
    return { r: parts[0], g: parts[1], b: parts[2], a: (parts.length > 3) ? parts[3] : 1 };
};

// The relative luminance of WCAG
GameUITools.luminance = function (color) {
    const channel = function (value) {
        const part = value / 255;
        return (part <= 0.03928) ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
};

GameUITools.contrast = function (first, second) {
    const light = Math.max(GameUITools.luminance(first), GameUITools.luminance(second));
    const dark = Math.min(GameUITools.luminance(first), GameUITools.luminance(second));
    return (light + 0.05) / (dark + 0.05);
};

GameUITools.BLACK = { r: 0, g: 0, b: 0, a: 1 };
GameUITools.WHITE = { r: 255, g: 255, b: 255, a: 1 };

// Black or white, whichever reads better on that color
GameUITools.readableTextOn = function (color) {
    const background = GameUITools.readColor(color);
    const onBlack = GameUITools.contrast(background, GameUITools.BLACK);
    return (onBlack >= GameUITools.contrast(background, GameUITools.WHITE)) ? "#000000" : "#FFFFFF";
};

GameUITools.mixColor = function (color, toward, amount) {
    const mix = function (from, to) { return Math.round(from + (to - from) * amount); };
    return "rgba(" + mix(color.r, toward.r) + ", " + mix(color.g, toward.g) + ", " + mix(color.b, toward.b) + ", " + color.a + ")";
};

// The color under the mouse: a little lighter on a dark color, darker on a light one
GameUITools.hoverColor = function (color) {
    const base = GameUITools.readColor(color);
    const isDark = GameUITools.luminance(base) < GameUI.DARK_LUMINANCE;
    return GameUITools.mixColor(base, isDark ? GameUITools.WHITE : GameUITools.BLACK, GameUI.HOVER_MIX);
};

// *** CSS: in adopted style sheets; a <style nonce> only where they are missing.
// WHY: the Content-Security-Policy of the Electron quick start (default-src 'self') blocks an inline <style>, so on
// Steam the layer had no CSS. A constructed sheet is not inline.

GameUITools.canAdoptSheets = function () {
    return Array.isArray(document.adoptedStyleSheets) && typeof CSSStyleSheet === "function"
        && typeof CSSStyleSheet.prototype.replaceSync === "function";
};

// The CSS of an id, once (the same id again: nothing, unless isReplace). Returns the sheet or the <style>.
GameUITools.addSheet = function (id, cssText, isReplace) {
    const known = GameUITools.sheets.get(id);
    if (known && !isReplace) return known.sheet || known.element;
    if (known && known.sheet) {
        known.sheet.replaceSync(cssText);
        return known.sheet;
    }
    if (!known && GameUITools.canAdoptSheets()) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(cssText);
        document.adoptedStyleSheets = Array.from(document.adoptedStyleSheets).concat([sheet]);
        GameUITools.sheets.set(id, { sheet: sheet });
        return sheet;
    }
    const element = known ? known.element : document.createElement("style");
    element.id = id;
    if (GameUITools.nonce) element.nonce = GameUITools.nonce;
    element.textContent = cssText;
    if (!known) document.head.appendChild(element);
    GameUITools.sheets.set(id, { element: element });
    return element;
};

GameUITools.removeSheets = function () {
    const sheets = [];
    GameUITools.sheets.forEach(function (entry) {
        if (entry.sheet) sheets.push(entry.sheet);
        if (entry.element) entry.element.remove();
    });
    GameUITools.sheets.clear();
    if (!sheets.length || !Array.isArray(document.adoptedStyleSheets)) return;
    document.adoptedStyleSheets = Array.from(document.adoptedStyleSheets).filter(function (sheet) {
        return !sheets.includes(sheet);
    });
};

// WHY: in the bundle the CSS of the kit (basic.addCss: the focus ring, SmartButton's clock) goes into adopted sheets
// too, for the same policy. A page made with basic.js (dist/game-ui-layer.js) keeps its own basic.addCss.
if (typeof GAME_UI_KIT_CSS === "string") {
    basic.addCss = function (id, cssText, isReplace = 0) {
        return GameUITools.addSheet(id, cssText, isReplace == 1);
    };
}

// *** THE CHECKS BEFORE A LAYER:

GameUITools.checkPage = function () {
    if (typeof document === "undefined" || !document.body) {
        throw new Error("GameUI.attach(): the page has no <body> yet: call it from a script in the <body>, or after DOMContentLoaded");
    }
    // WHY: the bundle starts basic.js at the "load" event, and a game may attach before it (Phaser makes its canvas at
    // DOMContentLoaded). A page made with basic.js (dist/game-ui-layer.js) starts it itself.
    if (GameUI.bundled) {
        if (!basic.isReady) basic.start();
        return;
    }
    if (typeof basic === "undefined" || !basic.isReady) {
        throw new Error("GameUI.attach(): basic.js has not started yet (dist/game-ui-layer.js): call attach in start() of the page, or load dist/game-ui.js");
    }
};

GameUITools.checkTarget = function (target) {
    // WHY its own words: the usual mistake is attach(game.canvas) right after new Phaser.Game(), when it is undefined
    if (target === undefined || target === null) {
        throw new Error("GameUI.attach(): the target is " + target + ": pass the game object or a function that returns the canvas (game.canvas is undefined right after new Phaser.Game(); pass game)");
    }
    const kind = typeof target;
    if (kind === "object" || kind === "function") return;
    if (kind !== "string") {
        throw new Error("GameUI.attach(): the target must be an element, a CSS selector, a function or a game object, not " + GameUITools.show(target));
    }
    try {
        document.querySelector(target);
    } catch (error) {
        throw new Error("GameUI.attach(): " + GameUITools.show(target) + " is not a CSS selector");
    }
};

// *** PUBLIC (of the module):

// GameUI.extend(function (ui, core) { ... }): called by every attach(), in the order of the files, after the core of
// the new ui is ready
GameUI.extend = function (extension) {
    if (typeof extension !== "function") throw new Error("GameUI.extend(): give a function (ui, core), not " + GameUITools.show(extension));
    GameUITools.extensions.push(extension);
};

GameUI.attach = function (target, options) {

    GameUITools.checkPage();
    GameUITools.checkTarget(target);
    const given = options || {};
    if (GameUITools.current) {
        console.warn("GameUI.attach(): a layer is attached already: it is detached first (call ui.detach() before a new attach)");
        GameUITools.current.detach();
    }

    // *** PRIVATE VARIABLES:
    const messageOf = GameUITools.messageOf;
    const show = GameUITools.show;
    const warned = new Set(); // "place|name": a warning is given once per name and place
    const screens = {}; // name -> { build, options }
    const stack = []; // the records of the open screens, the top one last: { screen, wrapper, cover, opener, openedAt, scale }
    const pauseReasonSet = new Set();
    const eventListeners = {}; // name -> [fn]
    const placeListeners = [];
    const fullscreenListeners = [];
    const detachListeners = [];
    const domListeners = []; // [target, type, fn, options]: every one is removed by detach()
    const timeouts = new Set();
    const intervals = new Set();
    const memory = new Map(); // the full key -> JSON text: the saved data for the visit (a localStorage that throws)
    const ownedKeyEvents = new WeakSet(); // the key events the UI owns (decided at the window, capture phase)
    const heldKeys = new Set(); // the keys that went down for the UI and are not up yet
    const cameFrom = new WeakMap(); // item -> { key: the item the focus came from, going back with that key }
    const knownPads = new Map(); // index -> the gamepad
    const padActions = {}; // action -> { since, lastFire }: the held buttons of the pad
    let element = null; // the target element (null until it is there)
    let stageScale = 1;
    let stageOrigin = { left: 0, top: 0 }; // the client px of the top-left corner of the stage
    let placedRect = null; // the rectangle of the target at the last place()
    let isAttached = true;
    let frameRequest = 0;
    let frameCount = 0;
    let inputMode = "";
    let markedElement = null; // the item with the ring class
    let focusBeforeScreens = null; // what had the focus before the first screen opened (never the layer)
    let pauseScreen = null; // { name, when }: the screen Escape and Start open
    let screenReasonRelease = null; // { frame, since }: the "screen" reason goes after this
    let isSendingPadKey = false;
    let isLayerClick = false; // a click the layer makes itself (a Toggle by the arrows, a native button by A)
    let padButtonsHeld = false; // A, B or Start is down now
    let lastPadHeld = new Set();
    let wasPlayingWhenHidden = false;
    let wasFullscreen = false;
    let wasPointerLocked = false;
    let isEscapeLocked = false;

    // *** THE WARNINGS (section 6 of the spec):

    const warnOnce = function (key, text) {
        if (warned.has(key)) return;
        warned.add(key);
        console.warn(text);
    };

    const warn = function (where, message) {
        warnOnce(where + "|" + message, "GameUI: " + where + ": " + message);
    };

    // The names of given that are not known: a warning that names the one it may be. Returns given.
    const check = function (where, givenObject, known) {
        if (!givenObject || typeof givenObject !== "object") return givenObject;
        const knownNames = Array.isArray(known) ? known : Object.keys(known);
        Object.keys(givenObject).forEach(function (name) {
            if (knownNames.includes(name)) return;
            const closest = GameUITools.closestName(name, knownNames);
            const hint = closest ? " (" + closest + "?)" : "";
            warnOnce(where + "|" + name, "GameUI: " + where + ": \"" + name + "\" is not an option" + hint);
        });
        return givenObject;
    };

    const fail = function (where, message) {
        throw new Error("GameUI: " + where + ": " + message);
    };

    // A function of the game, in a try / catch. WHY: onPause(function () { this.scene.pause(); }) threw at the first
    // Escape and left the pause half open (the keys swallowed, the game running): the layer always ends its own step.
    const callGame = function (where, fn, ...args) {
        if (typeof fn !== "function") return undefined;
        try {
            return fn.apply(ui, args);
        } catch (error) {
            console.error("GameUI: " + where + ": " + messageOf(error), error);
            return undefined;
        }
    };

    // *** THE OPTIONS:

    const oneOf = function (name, value, allowed) {
        if (allowed.includes(value)) return value;
        const closest = GameUITools.closestName(String(value), allowed);
        const hint = closest ? " (" + closest + "?)" : "";
        const choices = allowed.map(show).join(", ");
        warn("GameUI.attach()", name + ": " + show(value) + " is not one of " + choices + hint + "; " + show(allowed[0]) + " is taken");
        return allowed[0];
    };

    const positiveNumber = function (name, value, fallback) {
        if (typeof value === "number" && value > 0 && Number.isFinite(value)) return value;
        warn("GameUI.attach()", name + ": " + show(value) + " is not a number of px; " + fallback + " is taken");
        return fallback;
    };

    const readUiScale = function (value) {
        if (value === "auto") return value;
        if (typeof value === "number" && value > 0) return value;
        warn("GameUI.attach()", "uiScale: " + show(value) + " is not \"auto\" or a number; \"auto\" is taken");
        return "auto";
    };

    const pageLanguage = function () {
        const lang = String(document.documentElement.lang || "").toLowerCase();
        return lang.startsWith("tr") ? "tr" : "en";
    };

    const resolveLanguage = function (language, where) {
        if (GameUI.TEXTS[language]) return language;
        warn(where, "the language " + show(language) + " has no built-in texts (" + Object.keys(GameUI.TEXTS).join(", ") + "): English is taken");
        return "en";
    };

    const resolveOptions = function () {
        check("GameUI.attach()", given, GameUI.OPTIONS);
        const resolved = Object.assign({}, GameUI.OPTIONS);
        Object.keys(GameUI.OPTIONS).forEach(function (name) {
            if (given[name] !== undefined) resolved[name] = given[name];
        });
        resolved.width = positiveNumber("width", resolved.width, GameUI.DESIGN_WIDTH);
        resolved.height = positiveNumber("height", resolved.height, GameUI.DESIGN_HEIGHT);
        resolved.fit = oneOf("fit", resolved.fit, GameUI.FITS);
        resolved.theme = oneOf("theme", resolved.theme, Object.keys(GameUI.THEMES));
        resolved.uiScale = readUiScale(resolved.uiScale);
        resolved.language = resolveLanguage(resolved.language || pageLanguage(), "GameUI.attach()");
        // WHY not the path: on itch.io every upload has another path, and an install folder of Electron changes it
        resolved.id = String(resolved.id || document.title || "game");
        resolved.colors = Object.assign({}, resolved.colors);
        resolved.texts = Object.assign({}, resolved.texts);
        resolved.gamepad = !!resolved.gamepad;
        return resolved;
    };

    const resolveTheme = function () {
        const colors = layerOptions.colors;
        check("GameUI.attach(): colors", colors, GameUI.THEMES.dark);
        const tokens = Object.assign({}, GameUI.THEMES[layerOptions.theme]);
        Object.keys(tokens).forEach(function (name) {
            if (colors[name]) tokens[name] = colors[name];
        });
        if (colors.accent && !colors.accentText) tokens.accentText = GameUITools.readableTextOn(colors.accent);
        return tokens;
    };

    // The built-in texts of a language, in place (WHY: ui.texts and core.texts stay the same object)
    const fillTexts = function (language, ownTexts, where) {
        check(where + ": texts", ownTexts, GameUI.TEXTS.en);
        Object.keys(texts).forEach(function (name) { delete texts[name]; });
        Object.assign(texts, GameUI.TEXTS.en, GameUI.TEXTS[language]);
        Object.keys(ownTexts || {}).forEach(function (name) {
            if (name in GameUI.TEXTS.en) texts[name] = String(ownTexts[name]);
        });
    };

    const layerOptions = resolveOptions();
    const theme = resolveTheme();
    const texts = {};
    fillTexts(layerOptions.language, layerOptions.texts, "GameUI.attach()");

    // *** OBJECT VIEW:

    // BOX: The layer, over the rectangle of the target (hidden until there is one)
    const layer = createIn(page, function () {
        return Box(0, 0, 0, 0, { color: "transparent" });
    });
    // WHY body: the main box of basic.js is fixed, a stacking context of its own; in body the zIndex of the layer counts
    // against the page of the game (basic.js removes an object with elem.remove(): the move is safe)
    document.body.appendChild(layer.elem);
    layer.elem.classList.add(GameUI.ROOT_CLASS);
    if (GameUI.bundled) page.mainBox.elem.classList.add(GameUI.ROOT_CLASS);
    layer.css = { position: "fixed", overflow: "hidden" };
    layer.zIndex = layerOptions.zIndex;
    layer.visible = 0;
    layer.elem.lang = layerOptions.language;
    // WHY setProperty: the css of basic.js sets the keys of style, not the custom properties
    layer.elem.style.setProperty("--game-ui-ring", theme.accent);
    layer.elem.style.setProperty("--game-ui-font", layerOptions.font);
    if (given.font !== undefined) layer.elem.setAttribute("data-game-ui-font", "");

    // The probe of the safe area: a plain element, only its computed padding is read
    const safeProbe = document.createElement("div");
    safeProbe.className = "game-ui-safe-probe";
    layer.elem.appendChild(safeProbe);

    // BOX: The stage, of the design size, scaled onto the layer
    const stage = createIn(layer, function () {
        return Box(0, 0, layerOptions.width, layerOptions.height, { color: "transparent" });
    });
    stage.css = { transformOrigin: "0 0" };

    // BOX: The HUD, under the screens
    const hud = createIn(stage, function () {
        return Box(0, 0, "100%", "100%", { color: "transparent" });
    });

    // *** PUBLIC VARIABLES:
    const ui = {
        layer: layer,
        stage: stage,
        hud: hud,
        canvas: null,
        width: layerOptions.width,
        height: layerOptions.height,
        theme: theme,
        texts: texts,
        language: layerOptions.language,
        inputMode: "",
    };

    // The toolbox of the extensions (section 7 of the spec)
    const core = {
        options: layerOptions,
        theme: theme,
        texts: texts,
        safeArea: { top: 0, right: 0, bottom: 0, left: 0 },
    };

    // *** PRIVATE FUNCTIONS: THE PLACE OF THE STAGE

    const readTarget = function () {
        if (target instanceof Element) return target;
        if (typeof target === "string") return document.querySelector(target);
        if (typeof target === "function") return target();
        return target.canvas || target.domElement || null;
    };

    // WHY asked every frame until it is there: Phaser makes its canvas at DOMContentLoaded (right after new Phaser.Game()
    // game.canvas is undefined), PixiJS 8 has it only after await app.init()
    const findTarget = function () {
        let found = null;
        try {
            found = readTarget();
        } catch (error) {
            found = null; // WHY: a getter that throws means "not yet"
        }
        if (!(found instanceof Element)) return;
        element = found;
        ui.canvas = found;
        resizeObserver.observe(found);
        layer.visible = 1;
        place();
        // WHY: a screen opened while the layer was hidden could not take the focus (display: none), so Enter and A
        //      did nothing until an arrow or a click
        const top = topRecord();
        if (top) focusIntoScreen(top);
    };

    const roundDesign = function (value) {
        return Math.round(value * 100) / 100;
    };

    const place = function () {
        if (!isAttached || !element) return;
        const rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return; // WHY: a hidden target has no size; the last place stays
        placedRect = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
        stageScale = Math.min(rect.width / layerOptions.width, rect.height / layerOptions.height);
        const isExpand = (layerOptions.fit === "expand");
        const width = isExpand ? rect.width / stageScale : layerOptions.width;
        const height = isExpand ? rect.height / stageScale : layerOptions.height;
        const offsetLeft = (rect.width - width * stageScale) / 2;
        const offsetTop = (rect.height - height * stageScale) / 2;
        layer.props({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
        stage.props({ left: offsetLeft, top: offsetTop, width: width, height: height });
        stage.css = { transform: "scale(" + stageScale + ")" };
        stageOrigin = { left: rect.left + offsetLeft, top: rect.top + offsetTop };
        checkShape(rect);
        setStageSize(roundDesign(width), roundDesign(height));
        readSafeArea();
        stack.forEach(layoutScreen);
        placeListeners.slice().forEach(function (listener) { callGame("core.onPlace()", listener); });
    };

    // fit "contain": a target of another shape is told once. WHY: a 1280 x 720 design on a 1000 x 700 canvas left
    // bars at the sides, and the game thought the layer was wrong.
    const checkShape = function (rect) {
        if (layerOptions.fit !== "contain") return;
        const shape = (rect.width / rect.height) / (layerOptions.width / layerOptions.height);
        if (Math.abs(shape - 1) <= GameUI.ASPECT_TOLERANCE) return;
        warn("GameUI.attach()", "the target is " + Math.round(rect.width) + " x " + Math.round(rect.height) + " px, not the shape of the design size "
            + layerOptions.width + " x " + layerOptions.height + ": fit \"contain\" leaves bars at its sides. Give width and height its shape, not its pixels, or take fit: \"expand\"");
    };

    const setStageSize = function (width, height) {
        if (width === ui.width && height === ui.height) return;
        ui.width = width;
        ui.height = height;
        emit("resize", width, height);
    };

    // The part of an inset of the window that covers the stage, in design px (0: the stage begins after it)
    const coveredPart = function (inset, stageDistance) {
        return roundDesign(Math.max(0, (inset || 0) - stageDistance) / stageScale);
    };

    const readSafeArea = function () {
        const style = getComputedStyle(safeProbe);
        const stageRight = stageOrigin.left + ui.width * stageScale;
        const stageBottom = stageOrigin.top + ui.height * stageScale;
        core.safeArea.top = coveredPart(parseFloat(style.paddingTop), stageOrigin.top);
        core.safeArea.left = coveredPart(parseFloat(style.paddingLeft), stageOrigin.left);
        core.safeArea.right = coveredPart(parseFloat(style.paddingRight), window.innerWidth - stageRight);
        core.safeArea.bottom = coveredPart(parseFloat(style.paddingBottom), window.innerHeight - stageBottom);
    };

    const placeIfMoved = function () {
        const rect = element.getBoundingClientRect();
        const isSame = placedRect && rect.left === placedRect.left && rect.top === placedRect.top
            && rect.width === placedRect.width && rect.height === placedRect.height;
        if (!isSame) place();
    };

    // The factor of the parts: uiScale "auto" grows them on a small stage (a phone)
    const uiFactor = function () {
        if (typeof layerOptions.uiScale === "number") return layerOptions.uiScale;
        const factor = GameUI.MIN_BUTTON_PX / (GameUI.DESIGN_BUTTON_PX * stageScale);
        return Math.min(GameUI.MAX_UI_FACTOR, Math.max(1, factor));
    };

    // *** PRIVATE FUNCTIONS: THE SCREENS

    const topRecord = function () {
        return stack[stack.length - 1] || null;
    };

    const indexInStack = function (name) {
        for (let i = stack.length - 1; i >= 0; i--) {
            if (stack[i].screen.name === name) return i;
        }
        return -1;
    };

    const isPlaying = function () {
        return stack.length === 0;
    };

    const isAnyScreenPausing = function () {
        return stack.some(function (record) { return record.screen.options.pauses; });
    };

    const screenWhere = function (name) {
        return "ui.screen(" + show(name) + ")";
    };

    // GROUP: The content of a screen: a VGroup of the room of the stage (centered, gap 16; no clipping: a ring and a
    // lifted button are not cut), the container of build()
    const makeContentBox = function (wrapper) {
        return createIn(wrapper, function () {
            const content = VGroup({ align: "center center", gap: GameUI.CONTENT_GAP, clipContent: 0 });
            endGroup();
            content.css = { transformOrigin: "50% 50%" };
            return content;
        });
    };

    // The fade-in of a screen, once (WHY once: a screen shown again when the one over it closes must not fade again;
    // hidden under another one before its end, its animation is cancelled)
    const startFade = function (wrapper) {
        if (core.reducedMotion()) return;
        const endFade = function () {
            wrapper.elem.classList.remove("game-ui-fade-in");
        };
        wrapper.elem.classList.add("game-ui-fade-in");
        wrapper.elem.addEventListener("animationend", endFade, { once: true });
        wrapper.elem.addEventListener("animationcancel", endFade, { once: true });
    };

    // BOX: A screen: the wrapper (the dialog for a screen reader), its cover and its content box
    const makeRecord = function (name, entry, data, opener) {
        const screenOptions = entry.options;
        const wrapper = createIn(stage, function () {
            return Box(0, 0, "100%", "100%", { color: "transparent" });
        });
        wrapper.role = "dialog";
        wrapper.aria = { modal: true, label: screenOptions.label || name };
        wrapper.elem.classList.add("game-ui-screen");
        startFade(wrapper);
        const cover = createIn(wrapper, function () {
            return Box(0, 0, "100%", "100%", { color: screenOptions.cover || theme.cover });
        });
        cover.clickable = 1; // WHY: a click on the cover, also a "transparent" one, must never reach the game
        // WHY: a press on an empty place of a screen took the focus from its item, and Enter did nothing until an arrow
        cover.on("mousedown", function (self, event) { event.preventDefault(); });
        const screen = { name: name, box: makeContentBox(wrapper), data: data, options: screenOptions };
        return { screen: screen, wrapper: wrapper, cover: cover, opener: opener, openedAt: performance.now(), scale: 1 };
    };

    // The factor of a content box: uiFactor(), capped so its objects stay inside its room; never under the design
    // size because of the cap
    const contentScale = function (record) {
        const factor = uiFactor();
        const content = record.screen.box;
        content.css = { transform: "" };
        const box = content.elem.getBoundingClientRect();
        if (!box.width || !box.height) return factor;
        const centerX = box.left + box.width / 2;
        const centerY = box.top + box.height / 2;
        let reachX = 0;
        let reachY = 0;
        Array.from(content.elem.children).forEach(function (child) {
            const rect = child.getBoundingClientRect();
            if (!rect.width && !rect.height) return;
            reachX = Math.max(reachX, centerX - rect.left, rect.right - centerX);
            reachY = Math.max(reachY, centerY - rect.top, rect.bottom - centerY);
        });
        const roomX = (reachX > 0) ? (box.width / 2) / reachX : Infinity;
        const roomY = (reachY > 0) ? (box.height / 2) / reachY : Infinity;
        const capped = Math.min(factor, roomX, roomY);
        return (capped < 1 && factor >= 1) ? 1 : capped;
    };

    // The content box in the room of the stage (clear of the safe area), scaled by its factor from its center
    const layoutScreen = function (record) {
        const content = record.screen.box;
        const safe = core.safeArea;
        content.props({
            left: safe.left,
            top: safe.top,
            width: Math.max(0, ui.width - safe.left - safe.right),
            height: Math.max(0, ui.height - safe.top - safe.bottom),
        });
        record.scale = contentScale(record);
        content.css = { transform: (record.scale === 1) ? "" : "scale(" + record.scale + ")" };
    };

    // The screens under the top one are inert; a screen is hidden under one that is not an overlay
    const refreshStack = function () {
        const topIndex = stack.length - 1;
        let isShown = true;
        for (let i = topIndex; i >= 0; i--) {
            const record = stack[i];
            const wasHidden = (record.wrapper.visible == 0);
            record.wrapper.elem.inert = (i !== topIndex);
            record.wrapper.visible = isShown ? 1 : 0;
            if (isShown && wasHidden) layoutScreen(record);
            isShown = isShown && !!record.screen.options.overlay;
        }
        // WHY: the focus must not stay on a button of the HUD (the "Menu" that opened the screen)
        hud.elem.inert = (stack.length > 0);
    };

    // build(box, data) in the content box. false: it threw (the error is in the console)
    const buildScreen = function (record) {
        const screen = record.screen;
        const build = screens[screen.name].build;
        try {
            createIn(screen.box, function (box) { build.call(ui, box, screen.data); });
            return true;
        } catch (error) {
            console.error("GameUI: " + screenWhere(screen.name) + ": build: " + messageOf(error), error);
            return false;
        }
    };

    const focusIntoScreen = function (record) {
        const active = document.activeElement;
        if (record.wrapper.elem.contains(active)) {
            markFocus(active); // WHY: build() put the focus on its own item (core.focus)
            return;
        }
        focusFirst(record.screen.box);
    };

    const openNewScreen = function (name, entry, data) {
        if (!stack.length) focusBeforeScreens = focusOutsideLayer();
        const opener = isInLayer(document.activeElement) ? document.activeElement : null;
        exitPointerLock();
        const record = makeRecord(name, entry, data, opener);
        stack.push(record);
        if (entry.options.pauses) holdScreenReason();
        refreshStack();
        if (!buildScreen(record)) {
            removeRecord(record); // WHY: an error in build closes that screen
            return record.screen;
        }
        layoutScreen(record);
        focusIntoScreen(record);
        callGame(screenWhere(name) + ": onOpen", entry.options.onOpen, record.screen.box, data);
        emit("open", record.screen);
        return record.screen;
    };

    // The screen out of the stack and the page; the stack, the pause and the focus follow. false: it was not open.
    const removeRecord = function (record) {
        const index = stack.indexOf(record);
        if (index < 0) return false;
        stack.splice(index, 1);
        record.wrapper.remove();
        refreshStack();
        releaseScreenReasonSoon();
        restoreFocusAfter(record);
        return true;
    };

    const closeRecord = function (record) {
        if (!removeRecord(record)) return;
        callGame(screenWhere(record.screen.name) + ": onClose", record.screen.options.onClose, record.screen.box);
        emit("close", record.screen);
    };

    const closeAbove = function (index) {
        while (stack.length - 1 > index) closeRecord(topRecord());
    };

    // Back: false for a root screen and for back: false; a back function decides (false: it stays)
    const canGoBack = function (record) {
        const back = record.screen.options.back;
        if (record.screen.options.root || back === false) return false;
        if (typeof back !== "function") return true;
        return callGame(screenWhere(record.screen.name) + ": back", back, record.screen.box, record.screen.data) !== false;
    };

    // *** PRIVATE FUNCTIONS: THE FOCUS

    // WHY instanceof Node: a key event dispatched on window has window as its target, and contains(window) throws
    const isInLayer = function (node) {
        return (node instanceof Node) && node !== layer.elem && layer.elem.contains(node);
    };

    const isFocusableItem = function (item) {
        if (item.getClientRects().length === 0) return false;
        if (item.getAttribute("aria-disabled") === "true") return false;
        return !item.closest("[inert]");
    };

    const focusablesIn = function (root) {
        return Array.from(root.querySelectorAll(GameUI.FOCUSABLE)).filter(isFocusableItem);
    };

    // Every item of a box, also an inert or hidden one (the index of an item when a screen is made again)
    const itemsOf = function (root) {
        return Array.from(root.querySelectorAll(GameUI.FOCUSABLE));
    };

    const markFocus = function (item) {
        if (markedElement && markedElement !== item) markedElement.classList.remove("game-ui-focused");
        // WHY inside the layer only: the layer never puts a class on an element of the page
        markedElement = isInLayer(item) ? item : null;
        if (markedElement) markedElement.classList.add("game-ui-focused");
    };

    const focusElement = function (item) {
        item.focus({ preventScroll: true, focusVisible: true });
        if (document.activeElement !== item) return;
        markFocus(item);
        scrollIntoBoxes(item);
    };

    // *** PRIVATE FUNCTIONS: THE BOXES THAT SCROLL INSIDE A SCREEN (a long list of a screen of the game, the settings)

    const MIN_SEEN_PX = 1; // an item with less than this in view is not seen

    const scrollsOn = function (overflow, contentSize, clientSize) {
        return (overflow === "auto" || overflow === "scroll") && contentSize > clientSize;
    };

    const isScrollBox = function (node) {
        const style = getComputedStyle(node);
        return scrollsOn(style.overflowY, node.scrollHeight, node.clientHeight)
            || scrollsOn(style.overflowX, node.scrollWidth, node.clientWidth);
    };

    // The boxes that scroll around an item, the nearest first, up to its screen (never the layer or the page)
    const scrollBoxesOf = function (item) {
        const boxes = [];
        const screenElement = item.closest(".game-ui-screen") || layer.elem;
        for (let node = item.parentElement; node && node !== screenElement; node = node.parentElement) {
            if (isScrollBox(node)) boxes.push(node);
        }
        return boxes;
    };

    // The part of a box the player sees, in client px (its border and its scroll bar left out)
    const viewOf = function (box) {
        const rect = box.getBoundingClientRect();
        const ratioX = (box.offsetWidth > 0) ? rect.width / box.offsetWidth : 1;
        const ratioY = (box.offsetHeight > 0) ? rect.height / box.offsetHeight : 1;
        const left = rect.left + box.clientLeft * ratioX;
        const top = rect.top + box.clientTop * ratioY;
        return {
            left: left,
            top: top,
            right: left + box.clientWidth * ratioX,
            bottom: top + box.clientHeight * ratioY,
            ratioX: ratioX,
            ratioY: ratioY,
        };
    };

    // The rectangle of an item for the arrows: the part of it the player sees, or null when it is scrolled out of view
    // by a box the focus is not in. WHY: its place on the page is under the things around the box, so the arrows went
    // from a tab over a scrolled list to a row nobody saw. A box the focus is in too does not cut it (Down from the
    // last row in view goes on to the next one, which scrolls in).
    const seenRectOf = function (item, boxesOfFocus) {
        let seen = withSize(item.getBoundingClientRect());
        scrollBoxesOf(item).forEach(function (box) {
            if (seen && !boxesOfFocus.includes(box)) seen = commonPart(seen, viewOf(box));
        });
        return seen;
    };

    const withSize = function (rect) {
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.right - rect.left, height: rect.bottom - rect.top };
    };

    // The part of a rectangle inside a view; null when less than MIN_SEEN_PX of it is there
    const commonPart = function (rect, view) {
        const part = withSize({
            left: Math.max(rect.left, view.left),
            top: Math.max(rect.top, view.top),
            right: Math.min(rect.right, view.right),
            bottom: Math.min(rect.bottom, view.bottom),
        });
        return (part.width < MIN_SEEN_PX || part.height < MIN_SEEN_PX) ? null : part;
    };

    // A focused item in view in every box that scrolls around it. WHY not scrollIntoView(): it scrolls the layer and
    // the page too, which must never move (so the focus is given with preventScroll).
    const scrollIntoBoxes = function (item) {
        scrollBoxesOf(item).forEach(function (box) {
            const rect = item.getBoundingClientRect();
            const view = viewOf(box);
            const above = view.top - rect.top;
            const below = rect.bottom - view.bottom;
            const before = view.left - rect.left;
            const after = rect.right - view.right;
            if (above > 0) box.scrollTop -= above / view.ratioY;
            else if (below > 0) box.scrollTop += Math.min(below, -above) / view.ratioY;
            if (before > 0) box.scrollLeft -= before / view.ratioX;
            else if (after > 0) box.scrollLeft += Math.min(after, -before) / view.ratioX;
        });
    };

    // The element of a target: a basic.js object, an element, or the first item inside it
    const focusTargetOf = function (target) {
        const node = (target && target.elem instanceof Element) ? target.elem : target;
        if (!(node instanceof Element)) return null;
        if (node.matches(GameUI.FOCUSABLE)) return node;
        return node.querySelector(GameUI.FOCUSABLE);
    };

    const focusFirst = function (box) {
        const root = (box && box.elem instanceof Element) ? box.elem : box;
        if (!(root instanceof Element)) return null;
        const first = focusablesIn(root)[0] || null;
        if (first) focusElement(first);
        return first;
    };

    const focusOutsideLayer = function () {
        const active = document.activeElement;
        if (!active || active === document.body || isInLayer(active)) return null;
        return active;
    };

    // WHY never into the HUD: after "Resume" the focus came back to the Menu button of the HUD, and the next Space of
    // the game opened the pause again
    const restoreFocusBeforeScreens = function () {
        const before = focusBeforeScreens;
        focusBeforeScreens = null;
        markFocus(null);
        if (isInLayer(document.activeElement)) document.activeElement.blur();
        if (before && before.isConnected && typeof before.focus === "function") before.focus({ preventScroll: true });
    };

    const restoreFocusAfter = function (record) {
        const top = topRecord();
        if (!top) {
            restoreFocusBeforeScreens();
            return;
        }
        if (top.wrapper.elem.contains(document.activeElement)) return;
        const opener = record.opener;
        if (opener && opener.isConnected && top.wrapper.elem.contains(opener)) {
            focusElement(opener);
            return;
        }
        focusFirst(top.screen.box);
    };

    // *** PRIVATE FUNCTIONS: A SCREEN MADE AGAIN (ui.refresh, ui.setLanguage): the stack, the data and the focused item stay

    const openersInside = function (record) {
        const items = itemsOf(record.screen.box.elem);
        return stack.filter(function (above) {
            return above !== record && items.includes(above.opener);
        }).map(function (above) {
            return { record: above, index: items.indexOf(above.opener) };
        });
    };

    const rebuildScreen = function (record) {
        const index = stack.indexOf(record);
        if (index < 0) return;
        const isTop = (record === topRecord());
        const focusIndex = isTop ? itemsOf(record.wrapper.elem).indexOf(document.activeElement) : -1;
        const openers = openersInside(record);
        const oldBox = record.screen.box;
        record.screen.box = makeContentBox(record.wrapper);
        oldBox.remove();
        if (!buildScreen(record)) {
            closeAbove(index);
            closeRecord(record);
            return;
        }
        layoutScreen(record);
        const items = itemsOf(record.screen.box.elem);
        openers.forEach(function (place) { place.record.opener = items[place.index] || null; });
        if (!isTop) return;
        const item = items[Math.min(focusIndex, items.length - 1)];
        if (focusIndex >= 0 && item) focusElement(item);
        else focusFirst(record.screen.box);
    };

    // *** PRIVATE FUNCTIONS: PAUSE

    const holdScreenReason = function () {
        screenReasonRelease = null;
        ui.pause("screen");
    };

    // WHY one frame later: await ui.dialogue(a); await ui.dialogue(b); must not let the game run for a moment between
    // the two. WHY after the release: the A that pressed "Resume" was still down when the game read its pad, so the
    // ship jumped (stepScreenRelease waits for it, at most RELEASE_WAIT_MS).
    const releaseScreenReasonSoon = function () {
        if (!pauseReasonSet.has("screen") || isAnyScreenPausing()) return;
        screenReasonRelease = { frame: frameCount, since: performance.now() };
    };

    const isInputHeld = function () {
        return heldKeys.size > 0 || padButtonsHeld;
    };

    const stepScreenRelease = function (now) {
        const release = screenReasonRelease;
        if (!release || frameCount <= release.frame) return;
        if (isInputHeld() && now - release.since < GameUI.RELEASE_WAIT_MS) return;
        screenReasonRelease = null;
        if (!isAnyScreenPausing()) ui.resume("screen");
    };

    const canOpenPauseScreen = function () {
        if (!pauseScreen || !isPlaying() || !screens[pauseScreen.name]) return false;
        if (!pauseScreen.when) return true;
        return !!callGame("the when() of the pause screen", pauseScreen.when);
    };

    const openPauseScreen = function () {
        if (canOpenPauseScreen()) ui.open(pauseScreen.name);
    };

    // WHY: a menu opened by Start must show the cursor
    const exitPointerLock = function () {
        if (document.pointerLockElement && typeof document.exitPointerLock === "function") document.exitPointerLock();
    };

    const onVisibilityChange = function () {
        if (!layerOptions.pauseWhenHidden) return;
        if (document.hidden) {
            wasPlayingWhenHidden = isPlaying();
            ui.pause("hidden");
            return;
        }
        // WHY the pause screen: the player who comes back finds the game waiting, not running
        if (wasPlayingWhenHidden) openPauseScreen();
        wasPlayingWhenHidden = false;
        ui.resume("hidden");
    };

    // WHY: Firefox and Safari end the pointer lock with Escape and give the page no key
    const onPointerLockChange = function () {
        const isLocked = !!document.pointerLockElement;
        if (!isLocked && wasPointerLocked && isPlaying()) openPauseScreen();
        wasPointerLocked = isLocked;
    };

    // *** PRIVATE FUNCTIONS: FULL SCREEN

    // When another element goes full screen (Phaser's scale.startFullscreen() puts its parent there), the layer goes
    // into it, and back to body after
    const moveLayerFor = function (fullscreenElement) {
        const isPage = !fullscreenElement || fullscreenElement === document.documentElement || fullscreenElement === document.body;
        if (isPage) {
            if (layer.elem.parentElement !== document.body) document.body.appendChild(layer.elem);
            return;
        }
        if (!GameUI.NO_CHILDREN.includes(fullscreenElement.tagName.toUpperCase())) {
            fullscreenElement.appendChild(layer.elem);
            return;
        }
        const tag = fullscreenElement.tagName.toLowerCase();
        warn("full screen", "the " + tag + " in full screen can not hold the layer: put its parent element in full screen (Phaser: scale.fullscreenTarget)");
    };

    // WHY the lock: while it is on, Escape opens the pause screen, and a held Escape still leaves full screen
    const lockEscape = function (isOn) {
        const keyboard = navigator.keyboard;
        if (!keyboard || typeof keyboard.lock !== "function") return;
        if (isOn && !isEscapeLocked) {
            isEscapeLocked = true;
            Promise.resolve(keyboard.lock(["Escape"])).catch(function () { isEscapeLocked = false; });
            return;
        }
        if (!isOn && isEscapeLocked) {
            isEscapeLocked = false;
            keyboard.unlock();
        }
    };

    const onFullscreenChange = function () {
        const fullscreenElement = document.fullscreenElement || null;
        const isOn = !!fullscreenElement;
        moveLayerFor(fullscreenElement);
        lockEscape(isOn);
        if (!isOn && wasFullscreen && isPlaying()) openPauseScreen();
        wasFullscreen = isOn;
        place();
        fullscreenListeners.slice().forEach(function (listener) { callGame("core.fullscreen.onChange()", listener, isOn); });
    };

    // WHY a notice: a press of the pad is not a gesture of the user for the browser, so it refuses
    const onFullscreenRefused = function () {
        if (!ui.hud || typeof ui.hud.notice !== "function") return;
        callGame("ui.hud.notice()", ui.hud.notice, texts.fullscreenRefused);
    };

    // *** PRIVATE FUNCTIONS: THE KEYS (section 4 of the spec)

    const roleOf = function (node) {
        return (node && node.getAttribute) ? (node.getAttribute("role") || "") : "";
    };

    const isEditable = function (node) {
        if (!node) return false;
        if (node.isContentEditable || node.tagName === "TEXTAREA" || node.tagName === "SELECT") return true;
        return node.tagName === "INPUT" && !GameUI.NOT_WRITABLE_INPUTS.includes(String(node.type).toLowerCase());
    };

    const isListOpen = function (node) {
        return !!node && node.getAttribute && node.getAttribute("aria-expanded") === "true";
    };

    const isPressKey = function (key) {
        return key === "Enter" || key === " ";
    };

    const isVerticalKey = function (key) {
        return key === "ArrowUp" || key === "ArrowDown";
    };

    const isHorizontalKey = function (key) {
        return key === "ArrowLeft" || key === "ArrowRight";
    };

    // WHY: the press that opened a screen, held a moment, picked its first item
    const isInPressGuard = function () {
        const record = topRecord();
        return !!record && performance.now() - record.openedAt < GameUI.PRESS_GUARD_MS;
    };

    const keyNameOf = function (event) {
        return event.code || event.key;
    };

    const stopKey = function (event) {
        event.preventDefault();
        event.stopPropagation();
    };

    // How an item lies from another in a direction: its center along it, the gap between their edges, how much their
    // sides overlap across it, and the distance of their centers across it
    const measureAlong = function (from, to, sign, sides) {
        const along = ((to[sides.start] + to[sides.size] / 2) - (from[sides.start] + from[sides.size] / 2)) * sign;
        const gap = (sign > 0) ? to[sides.start] - from[sides.end] : from[sides.start] - to[sides.end];
        const overlap = Math.min(from[sides.crossEnd], to[sides.crossEnd]) - Math.max(from[sides.crossStart], to[sides.crossStart]);
        const fromCross = from[sides.crossStart] + from[sides.crossSize] / 2;
        const toCross = to[sides.crossStart] + to[sides.crossSize] / 2;
        return { along: along, gap: Math.max(gap, 0), overlap: overlap, across: Math.abs(toCross - fromCross) };
    };

    const HORIZONTAL_SIDES = { start: "left", end: "right", size: "width", crossStart: "top", crossEnd: "bottom", crossSize: "height" };
    const VERTICAL_SIDES = { start: "top", end: "bottom", size: "height", crossStart: "left", crossEnd: "right", crossSize: "width" };

    const scoreOf = function (measure) {
        if (measure.overlap > 0) return measure.gap + measure.across * GameUI.NEAR_ACROSS_WEIGHT;
        return GameUI.FAR_SCORE + measure.gap + measure.across * GameUI.FAR_ACROSS_WEIGHT;
    };

    // The item in a direction. First the ones whose side overlaps ours (for down: their left..right meets ours), the
    // nearest edge first; else the nearest one, its distance across counted twice. Going back the way it came gives the
    // item it came from. rects: the candidates and their rectangles (rectsFrom).
    // WHY overlap first: from a wide button, down went past the row of two buttons under it to the one under them,
    // because that one was straight below.
    const nearestIn = function (from, rects, key) {
        const candidates = Array.from(rects.keys());
        const remembered = (cameFrom.get(from) || {})[key];
        if (remembered && candidates.includes(remembered)) return remembered;
        const direction = GameUI.DIRECTIONS[key];
        const isHorizontal = (direction[0] !== 0);
        const sign = isHorizontal ? direction[0] : direction[1];
        const sides = isHorizontal ? HORIZONTAL_SIDES : VERTICAL_SIDES;
        const fromRect = rects.get(from);
        let best = null;
        let bestScore = Infinity;
        candidates.forEach(function (item) {
            if (item === from) return;
            const measure = measureAlong(fromRect, rects.get(item), sign, sides);
            if (measure.along <= 1) return;
            const score = scoreOf(measure);
            if (score >= bestScore) return;
            bestScore = score;
            best = item;
        });
        return best;
    };

    const rememberCameFrom = function (next, current, key) {
        const back = cameFrom.get(next) || {};
        back[GameUI.OPPOSITE[key]] = current;
        cameFrom.set(next, back);
    };

    // item -> its rectangle for the arrows: the focused one whole, the others as the player sees them (seenRectOf)
    const rectsFrom = function (current, items) {
        const boxesOfFocus = scrollBoxesOf(current);
        const rects = new Map();
        items.forEach(function (item) {
            const rect = (item === current) ? current.getBoundingClientRect() : seenRectOf(item, boxesOfFocus);
            if (rect) rects.set(item, rect);
        });
        return rects;
    };

    // Moves the focus in the top screen (or into it, when nothing of it has the focus). true: it moved.
    const moveFocus = function (key) {
        const record = topRecord();
        if (!record) return false;
        const items = focusablesIn(record.wrapper.elem);
        if (!items.length) return false;
        const current = document.activeElement;
        const isInside = items.includes(current);
        const next = isInside ? nearestIn(current, rectsFrom(current, items), key) : items[0];
        if (!next) return false;
        if (isInside) rememberCameFrom(next, current, key);
        focusElement(next);
        emit("focus", next);
        return true;
    };

    // Tab and Shift+Tab go round the items of the top screen
    const cycleFocus = function (step) {
        const record = topRecord();
        if (!record) return;
        const items = focusablesIn(record.wrapper.elem);
        if (!items.length) return;
        const index = items.indexOf(document.activeElement);
        const from = (index >= 0) ? index : ((step > 0) ? -1 : 0);
        const next = items[(from + step + items.length) % items.length];
        focusElement(next);
        emit("focus", next);
    };

    const clickByLayer = function (node) {
        isLayerClick = true;
        try {
            node.click();
        } finally {
            isLayerClick = false;
        }
    };

    // WHY: the Toggle of the kit ignores the arrows; left / right are off / on for it
    const setSwitch = function (node, isOn) {
        const isChecked = node.getAttribute("aria-checked") === "true";
        if (isChecked !== isOn) clickByLayer(node);
    };

    // Escape and B: the top screen goes back (a root screen and back: false do nothing)
    const goBackByKey = function () {
        ui.back();
    };

    // A repeated keydown of a key that went down for the game (before the screen opened): it is used up, never a move.
    // WHY: a player who held Down in the game when it opened the game over saw the focus run to the last item ("Quit")
    // at the speed of the key repeat, and the next Enter quit.
    const isHeldFromGame = function (event) {
        return event.repeat && !isSendingPadKey && !heldKeys.has(keyNameOf(event));
    };

    // 1. WINDOW, CAPTURE: the one decision of a key event: the UI or the game owns it, and every later stage follows it.
    // WHY one decision: SmartButton acts on keydown, so Enter on "Resume" closed the last screen before the bubble phase
    // and the same Enter then reached the game (the later stages asked "is a screen open?" again).
    const onKeyDownAtWindow = function (event) {
        if (!isSendingPadKey) setInputMode("keys");
        if (isPlaying()) {
            const isPauseKey = (event.key === "Escape" && !event.repeat && canOpenPauseScreen());
            if (!isPauseKey) return; // the game owns it
            stopKey(event);
            event.stopImmediatePropagation();
            openPauseScreen();
            return;
        }
        ownedKeyEvents.add(event);
        if (!event.repeat && !isSendingPadKey) heldKeys.add(keyNameOf(event));
        if (isHeldFromGame(event)) {
            stopKey(event);
            event.stopImmediatePropagation();
            return;
        }
        if (isInLayer(event.target)) return; // the item gets it first: 2. and 3. stop it at the layer
        handleKeyWithoutItem(event);
        event.stopImmediatePropagation();
    };

    // A key of the UI aimed at no item (the body, the canvas): the navigation, nothing reaches the game
    const handleKeyWithoutItem = function (event) {
        const key = event.key;
        if (event.repeat && !GameUI.DIRECTIONS[key]) {
            event.preventDefault();
            return;
        }
        if (key === "Escape") goBackByKey();
        else if (key === "Tab") cycleFocus(event.shiftKey ? -1 : 1);
        else if (GameUI.DIRECTIONS[key]) moveFocus(key);
        else if (!isPressKey(key)) return;
        event.preventDefault();
    };

    // 2. THE LAYER, CAPTURE: before the item has the key
    const onKeyBeforeItem = function (event) {
        if (!ownedKeyEvents.has(event)) return;
        const item = event.target;
        const key = event.key;
        if (key === "Tab") {
            cycleFocus(event.shiftKey ? -1 : 1);
            stopKey(event);
            return;
        }
        // WHY here: a SelectBox took Escape even with its list closed, so B (Escape) did not go back
        if (key === "Escape") {
            if (isEditable(item) || isListOpen(item)) return;
            if (!event.repeat) goBackByKey();
            stopKey(event);
            return;
        }
        if (isEditable(item)) {
            // WHY: a field keeps left / right (its cursor); up / down leave a line field, also for the pad
            if (isVerticalKey(key) && item.tagName === "INPUT") {
                moveFocus(key);
                stopKey(event);
            }
            return;
        }
        // WHY: a repeated keydown of a held key is never a press, and a new screen ignores presses for a moment
        if (isPressKey(key) && (event.repeat || isInPressGuard())) {
            stopKey(event);
            return;
        }
        // WHY used up even with no item there: Down on the last slider lowered the volume
        if (isVerticalKey(key) && GameUI.HORIZONTAL_ROLES.includes(roleOf(item))) {
            moveFocus(key);
            stopKey(event);
            return;
        }
        if (isHorizontalKey(key) && roleOf(item) === "switch") {
            setSwitch(item, key === "ArrowRight");
            stopKey(event);
        }
    };

    // 3. THE LAYER, BUBBLE: after the item had the key: the navigation of a key it left; the key stops here
    const onKeyAfterItem = function (event) {
        if (!ownedKeyEvents.has(event)) return;
        event.stopPropagation();
        if (event.defaultPrevented || isEditable(event.target)) return;
        if (GameUI.DIRECTIONS[event.key]) {
            if (moveFocus(event.key)) event.preventDefault();
            return;
        }
        if (event.key === " ") event.preventDefault(); // WHY: no scroll of the page
    };

    // Key-ups go on (WHY: a key held when the menu opened must not stay down in the game); a key-up of the pad does not
    const onKeyUpAtWindow = function (event) {
        heldKeys.delete(keyNameOf(event));
        if (isSendingPadKey && !isInLayer(event.target)) event.stopImmediatePropagation();
    };

    const onKeyUpAtLayer = function (event) {
        if (isSendingPadKey) event.stopPropagation();
    };

    const onWindowBlur = function () {
        heldKeys.clear();
    };

    // *** PRIVATE FUNCTIONS: THE POINTER

    const onPointerDownAtWindow = function (event) {
        const isTouch = (event.pointerType === "touch" || event.pointerType === "pen");
        setInputMode(isTouch ? "touch" : "mouse");
    };

    // WHY: a tap-to-flap game flapped on "Try again": a press on the UI stops at the root of the layer, so the listeners
    // of the game on window or document never get it. The moves and the releases go on (a drag of the game that ends
    // over the UI still ends).
    const stopAtLayer = function (event) {
        event.stopPropagation();
    };

    const guardEarlyClick = function (event) {
        if (isLayerClick || !isInPressGuard()) return;
        if (!topRecord().wrapper.elem.contains(event.target)) return;
        event.preventDefault();
        event.stopPropagation();
    };

    const onFocusIn = function (event) {
        markFocus(event.target);
    };

    // WHY: an item that lost the focus to nothing (inert under a new screen, a blur) must not keep the ring
    const onFocusOut = function (event) {
        if (!event.relatedTarget) markFocus(null);
    };

    // *** PRIVATE FUNCTIONS: THE INPUT MODE

    const paintInputMode = function (mode) {
        inputMode = mode;
        ui.inputMode = mode;
        GameUI.INPUT_MODES.forEach(function (name) {
            layer.elem.classList.toggle("game-ui-" + name, name === mode);
        });
        // The ring shows only after a key or a pad button; a pointer press hides it
        layer.elem.classList.toggle("game-ui-ring", mode === "keys" || mode === "pad");
    };

    const setInputMode = function (mode) {
        if (mode === inputMode) return;
        paintInputMode(mode);
        emit("input", mode);
    };

    const firstInputMode = function () {
        const isCoarse = !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
        return isCoarse ? "touch" : "mouse";
    };

    // *** PRIVATE FUNCTIONS: THE GAMEPAD: polled every frame; its buttons become keys

    const readPads = function () {
        if (typeof navigator.getGamepads !== "function") return [];
        try {
            return Array.from(navigator.getGamepads() || []).filter(function (pad) { return pad && pad.connected; });
        } catch (error) {
            return []; // WHY: a frame without the permission of the gamepad throws
        }
    };

    const addPad = function (pad) {
        if (!pad || knownPads.has(pad.index)) return;
        knownPads.set(pad.index, pad);
        emit("padconnect", pad);
    };

    const removePad = function (index) {
        const pad = knownPads.get(index);
        if (!pad) return;
        knownPads.delete(index);
        emit("paddisconnect", pad);
        if (!knownPads.size && layerOptions.pauseWhenPadLost && isPlaying()) openPauseScreen();
    };

    // WHY the poll too: a pad that vanishes from getGamepads() does not always send its event
    const notePads = function (pads) {
        pads.forEach(addPad);
        Array.from(knownPads.keys()).forEach(function (index) {
            const isThere = pads.some(function (pad) { return pad.index === index; });
            if (!isThere) removePad(index);
        });
    };

    const onPadConnected = function (event) {
        addPad(event.gamepad);
    };

    const onPadDisconnected = function (event) {
        if (event.gamepad) removePad(event.gamepad.index);
    };

    // The actions pressed now (D-pad and the left stick are the directions), and every held button and stick side
    const readPadInput = function (pads) {
        const pressed = {};
        const held = new Set();
        const deadZone = GameUI.STICK_DEAD_ZONE;
        pads.forEach(function (pad) {
            pad.buttons.forEach(function (button, index) {
                if (button && button.pressed) held.add(pad.index + ":" + index);
            });
            Object.keys(GameUI.PAD_BUTTONS).forEach(function (action) {
                const button = pad.buttons[GameUI.PAD_BUTTONS[action]];
                if (button && button.pressed) pressed[action] = true;
            });
            const x = pad.axes[0] || 0;
            const y = pad.axes[1] || 0;
            if (x < -deadZone) pressed.left = true;
            if (x > deadZone) pressed.right = true;
            if (y < -deadZone) pressed.up = true;
            if (y > deadZone) pressed.down = true;
        });
        ["left", "right", "up", "down"].forEach(function (side) {
            if (pressed[side]) held.add(side);
        });
        return { pressed: pressed, held: held };
    };

    // The pad is the input when something of it went down now (WHY: also while the game plays)
    const noteNewPadPress = function (held) {
        const hasNew = Array.from(held).some(function (name) { return !lastPadHeld.has(name); });
        lastPadHeld = held;
        if (hasNew) setInputMode("pad");
    };

    // A key of the pad, on the focused element (the body when nothing has it)
    const sendPadKey = function (key, isRepeat) {
        const target = document.activeElement || document.body;
        const init = { key: key, code: key, bubbles: true, cancelable: true, composed: true, repeat: !!isRepeat };
        const down = new KeyboardEvent("keydown", init);
        isSendingPadKey = true;
        try {
            target.dispatchEvent(down);
            target.dispatchEvent(new KeyboardEvent("keyup", init));
        } finally {
            isSendingPadKey = false;
        }
        return { event: down, target: target };
    };

    // A: Enter; a native button or link that did not take the synthetic key is clicked (the browser presses only for a
    // real key)
    const pressByPad = function () {
        const sent = sendPadKey("Enter", false);
        if (sent.event.defaultPrevented || !sent.target.matches || !sent.target.matches(GameUI.NATIVE_PRESSABLE)) return;
        clickByLayer(sent.target);
    };

    // Start: opens the pause screen while the game plays and closes it when it is the top screen; on a root screen it
    // presses the focused item
    const onStartButton = function () {
        const record = topRecord();
        if (!record) {
            openPauseScreen();
            return;
        }
        if (record.screen.options.root) {
            pressByPad();
            return;
        }
        if (pauseScreen && record.screen.name === pauseScreen.name) closeRecord(record);
    };

    const firePadAction = function (action, isRepeat) {
        if (action === "start") {
            onStartButton();
            return;
        }
        if (isPlaying()) return; // WHY: while the game plays it reads its pad itself
        if (action === "a") {
            pressByPad();
            return;
        }
        sendPadKey(GameUI.PAD_KEYS[action], isRepeat);
    };

    const isDirection = function (action) {
        return !!GameUI.DIRECTIONS[GameUI.PAD_KEYS[action]];
    };

    // A new press fires; a held direction repeats after REPEAT_DELAY_MS, every REPEAT_EVERY_MS, but not one that went
    // down while the game played. WHY: the stick held to move the ship when Start opened the pause ran the focus down
    // to the last item, every 120 ms, until it was let go.
    const stepPadAction = function (action, isPressed, now) {
        const state = padActions[action];
        if (!isPressed) {
            delete padActions[action];
            return;
        }
        if (!state) {
            padActions[action] = { since: now, lastFire: now, isFromGame: isPlaying() };
            firePadAction(action, false);
            return;
        }
        if (!isDirection(action) || state.isFromGame || now - state.since < GameUI.REPEAT_DELAY_MS) return;
        if (now - state.lastFire < GameUI.REPEAT_EVERY_MS) return;
        state.lastFire = now;
        firePadAction(action, true);
    };

    const pollPads = function (now) {
        if (!layerOptions.gamepad) return;
        const pads = readPads();
        notePads(pads);
        const input = readPadInput(pads);
        noteNewPadPress(input.held);
        padButtonsHeld = !!(input.pressed.a || input.pressed.b || input.pressed.start);
        Object.keys(GameUI.PAD_BUTTONS).forEach(function (action) {
            stepPadAction(action, !!input.pressed[action], now);
        });
    };

    // *** PRIVATE FUNCTIONS: EVERY FRAME

    const tick = function () {
        if (!isAttached) return;
        try {
            frameCount++;
            const now = performance.now();
            if (!element) findTarget();
            else if (frameCount % GameUI.RECT_CHECK_FRAMES === 0) placeIfMoved();
            pollPads(now);
            stepScreenRelease(now);
        } finally {
            // WHY finally: one bad frame must not stop the layer
            if (isAttached) frameRequest = requestAnimationFrame(tick);
        }
    };

    // An event listener of the page that detach() removes
    const listen = function (eventTarget, type, listener, listenOptions) {
        eventTarget.addEventListener(type, listener, listenOptions);
        domListeners.push([eventTarget, type, listener, listenOptions]);
    };

    const emit = function (name, ...args) {
        const listeners = eventListeners[name];
        if (!listeners) return;
        listeners.slice().forEach(function (listener) {
            callGame("the " + show(name) + " event", listener, ...args);
        });
    };

    // *** PUBLIC FUNCTIONS: THE STAGE

    ui.scale = function () {
        return stageScale;
    };

    ui.place = function () {
        place();
    };

    // A point of the window (a pointer of the game) in the design px of the stage
    ui.toDesign = function (clientX, clientY) {
        return { x: (clientX - stageOrigin.left) / stageScale, y: (clientY - stageOrigin.top) / stageScale };
    };

    ui.toScreen = function (x, y) {
        return { x: stageOrigin.left + x * stageScale, y: stageOrigin.top + y * stageScale };
    };

    // *** PUBLIC FUNCTIONS: THE SCREENS

    // A screen of your own: build(box, data) makes its objects in box (made again at every open)
    ui.screen = function (name, build, screenOptions) {
        if (typeof name !== "string" || !name) fail("ui.screen()", "the name must be a text, not " + show(name));
        if (typeof build !== "function") fail(screenWhere(name), "build must be a function (box, data), not " + show(build));
        const ownOptions = check(screenWhere(name), screenOptions || {}, GameUI.SCREEN_OPTIONS);
        const resolved = Object.assign({}, GameUI.SCREEN_OPTIONS);
        Object.keys(GameUI.SCREEN_OPTIONS).forEach(function (key) {
            if (ownOptions[key] !== undefined) resolved[key] = ownOptions[key];
        });
        screens[name] = { build: build, options: resolved };
        return ui;
    };

    ui.open = function (name, data) {
        if (!isAttached) return null;
        const entry = screens[name];
        if (!entry) {
            const closest = GameUITools.closestName(String(name), Object.keys(screens));
            fail("ui.open()", "there is no screen " + show(name) + (closest ? " (" + closest + "?)" : " (ui.screen() makes one)"));
        }
        const index = indexInStack(name);
        if (index >= 0) {
            closeAbove(index); // it becomes the top one; it is not made again
            return stack[index].screen;
        }
        // A root screen (a title, a game over) closes the stack first; the "screen" reason waits a frame, so there is
        // no resume in between
        if (entry.options.root) ui.closeAll();
        return openNewScreen(name, entry, data);
    };

    // Closes the top screen, or that screen and the ones over it
    ui.close = function (name) {
        if (name === undefined) {
            const record = topRecord();
            if (record) closeRecord(record);
            return;
        }
        if (!screens[name]) fail("ui.close()", "there is no screen " + show(name));
        const index = indexInStack(name);
        if (index < 0) return;
        closeAbove(index);
        closeRecord(stack[index]);
    };

    // true: the top screen went back (Escape, B, a Back item)
    ui.back = function () {
        const record = topRecord();
        if (!record || !canGoBack(record) || record !== topRecord()) return false;
        closeRecord(record);
        emit("back", record.screen);
        return true;
    };

    ui.closeAll = function () {
        while (stack.length) closeRecord(topRecord());
    };

    ui.top = function () {
        const record = topRecord();
        return record ? record.screen : null;
    };

    ui.isOpen = function (name) {
        if (name === undefined) return stack.length > 0;
        return indexInStack(name) >= 0;
    };

    ui.isTakingInput = function () {
        return stack.length > 0;
    };

    // Makes the top screen again: its functions of data are asked again; the focus stays on the same item
    ui.refresh = function () {
        const record = topRecord();
        if (record) rebuildScreen(record);
    };

    // The built-in texts of another language; the open screens are made again
    ui.setLanguage = function (language, ownTexts) {
        const resolved = resolveLanguage(language, "ui.setLanguage()");
        fillTexts(resolved, ownTexts || {}, "ui.setLanguage()");
        ui.language = resolved;
        layerOptions.language = resolved;
        layer.elem.lang = resolved;
        stack.slice().forEach(rebuildScreen);
    };

    // *** PUBLIC FUNCTIONS: PAUSE AND EVENTS

    ui.pause = function (reason = "game") {
        const wasPaused = pauseReasonSet.size > 0;
        pauseReasonSet.add(reason);
        if (!wasPaused) emit("pause", Array.from(pauseReasonSet));
    };

    ui.resume = function (reason = "game") {
        if (!pauseReasonSet.delete(reason)) return;
        if (reason === "screen") screenReasonRelease = null;
        if (pauseReasonSet.size === 0) emit("resume");
    };

    ui.isPaused = function () {
        return pauseReasonSet.size > 0;
    };

    ui.pauseReasons = function () {
        return Array.from(pauseReasonSet);
    };

    // ui.on(name, fn) -> a function that removes it
    ui.on = function (name, listener) {
        if (!GameUI.EVENTS.includes(name)) {
            const closest = GameUITools.closestName(String(name), GameUI.EVENTS);
            warn("ui.on()", show(name) + " is not an event" + (closest ? " (" + closest + "?)" : ""));
        }
        if (typeof listener !== "function") fail("ui.on(" + show(name) + ")", "the listener must be a function, not " + show(listener));
        if (!eventListeners[name]) eventListeners[name] = [];
        eventListeners[name].push(listener);
        return function () {
            const listeners = eventListeners[name] || [];
            const index = listeners.indexOf(listener);
            if (index >= 0) listeners.splice(index, 1);
        };
    };

    ui.onPause = function (listener) {
        return ui.on("pause", listener);
    };

    ui.onResume = function (listener) {
        return ui.on("resume", listener);
    };

    // *** PUBLIC FUNCTIONS: SAVED DATA (never throws; a private window keeps it for the visit)

    const storageKeyOf = function (key) {
        return "game-ui:" + layerOptions.id + ":" + key;
    };

    const readJson = function (text, fallback) {
        try {
            return JSON.parse(text);
        } catch (error) {
            return fallback;
        }
    };

    ui.storage = {
        load: function (key, fallback) {
            const fullKey = storageKeyOf(key);
            if (memory.has(fullKey)) return readJson(memory.get(fullKey), fallback);
            try {
                const text = window.localStorage.getItem(fullKey);
                return (text === null) ? fallback : readJson(text, fallback);
            } catch (error) {
                return fallback;
            }
        },
        // true: it is in localStorage too
        save: function (key, value) {
            const fullKey = storageKeyOf(key);
            let text;
            try {
                text = JSON.stringify(value);
            } catch (error) {
                warn("ui.storage.save(" + show(key) + ")", "the value is not JSON: " + messageOf(error));
                return false;
            }
            if (text === undefined) text = "null";
            memory.set(fullKey, text);
            try {
                window.localStorage.setItem(fullKey, text);
                return true;
            } catch (error) {
                return false;
            }
        },
    };

    // *** PUBLIC FUNCTIONS: FULL SCREEN (on document.documentElement; hidden where the browser can not: an iPhone)

    ui.fullscreen = {
        isAvailable: function () {
            return !!document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === "function";
        },
        isOn: function () {
            return !!document.fullscreenElement;
        },
        // -> a Promise of true when it is on after the call
        set: function (isOn) {
            if (!isOn) {
                if (!ui.fullscreen.isOn()) return Promise.resolve(false);
                return Promise.resolve(document.exitFullscreen()).then(function () { return false; }, function () { return ui.fullscreen.isOn(); });
            }
            if (!ui.fullscreen.isAvailable()) return Promise.resolve(false);
            if (ui.fullscreen.isOn()) return Promise.resolve(true);
            let request;
            try {
                request = document.documentElement.requestFullscreen({ navigationUI: "hide" });
            } catch (error) {
                onFullscreenRefused();
                return Promise.resolve(false);
            }
            return Promise.resolve(request).then(function () { return true; }, function () {
                onFullscreenRefused();
                return false;
            });
        },
        toggle: function () {
            return ui.fullscreen.set(!ui.fullscreen.isOn());
        },
        // fn(isOn) after every change; returns a function that removes it
        onChange: function (listener) {
            fullscreenListeners.push(listener);
            return function () {
                const index = fullscreenListeners.indexOf(listener);
                if (index >= 0) fullscreenListeners.splice(index, 1);
            };
        },
    };

    // *** PUBLIC FUNCTIONS: DETACH

    // Removes the layer, every listener, observer, frame and timer; the extensions end their promises (core.onDetach)
    ui.detach = function () {
        if (!isAttached) return;
        detachListeners.splice(0).forEach(function (listener) { callGame("core.onDetach()", listener); });
        isAttached = false;
        cancelAnimationFrame(frameRequest);
        resizeObserver.disconnect();
        domListeners.splice(0).forEach(function (entry) {
            entry[0].removeEventListener(entry[1], entry[2], entry[3]);
        });
        timeouts.forEach(clearTimeout);
        timeouts.clear();
        intervals.forEach(clearInterval);
        intervals.clear();
        lockEscape(false);
        stack.length = 0;
        markFocus(null);
        if (isInLayer(document.activeElement)) document.activeElement.blur();
        layer.remove();
        Object.keys(eventListeners).forEach(function (name) { eventListeners[name] = []; });
        // WHY only for the current one: the CSS stays while another layer exists (a second attach makes it again)
        if (GameUITools.current !== ui) return;
        GameUITools.current = null;
        GameUITools.removeSheets();
    };

    // *** THE CORE: the toolbox of the extensions (section 7 of the spec)

    core.check = check;
    core.fail = fail;
    core.warn = warn;
    core.call = callGame;
    core.emit = emit;
    core.storage = ui.storage;
    core.fullscreen = ui.fullscreen;
    core.uiFactor = uiFactor;

    // v(data) when v is a function (in a try / catch: an error gives undefined), else v
    core.value = function (value, data, where) {
        if (typeof value !== "function") return value;
        return callGame(where || "a function of data", value, data);
    };

    // The focus and the ring, as a key or the pad would give them. Returns the element (null: nothing to focus).
    core.focus = function (target) {
        const item = focusTargetOf(target);
        if (item) focusElement(item);
        return item;
    };

    core.focusFirst = focusFirst;

    // The pause screen: Escape and Start open it while the game plays and when() allows; while it is the top screen
    // they close it. setPauseScreen(null): none.
    core.setPauseScreen = function (name, when) {
        if (!name) {
            pauseScreen = null;
            return;
        }
        const hasWhen = (when !== undefined && when !== null);
        if (hasWhen && typeof when !== "function") fail("core.setPauseScreen()", "when must be a function, not " + show(when));
        pauseScreen = { name: name, when: hasWhen ? when : null };
    };

    core.onPlace = function (listener) {
        placeListeners.push(listener);
        return function () {
            const index = placeListeners.indexOf(listener);
            if (index >= 0) placeListeners.splice(index, 1);
        };
    };

    // fn after ms (cleaned by detach); returns a function that cancels it
    core.after = function (ms, fn) {
        const id = setTimeout(function () {
            timeouts.delete(id);
            callGame("core.after()", fn);
        }, ms);
        timeouts.add(id);
        return function () {
            clearTimeout(id);
            timeouts.delete(id);
        };
    };

    core.every = function (ms, fn) {
        const id = setInterval(function () { callGame("core.every()", fn); }, ms);
        intervals.add(id);
        return function () {
            clearInterval(id);
            intervals.delete(id);
        };
    };

    // fn() at the start of detach() (Ex: an open confirm resolves false)
    core.onDetach = function (listener) {
        detachListeners.push(listener);
        return function () {
            const index = detachListeners.indexOf(listener);
            if (index >= 0) detachListeners.splice(index, 1);
        };
    };

    // The name of a component of the kit. WHY GameUI.kit: in the minified bundle Component.name is a mangled letter.
    const componentNameOf = function (Component) {
        const kit = GameUI.kit || {};
        const found = Object.keys(kit).find(function (name) { return kit[name] === Component; });
        return found || Component.name || "a component";
    };

    // A component of the kit, after every param name is checked against its Defaults
    // WHY: a renamed param of the kit must be a warning, never a silent default
    core.make = function (Component, Defaults, params) {
        const ownParams = params || {};
        check(componentNameOf(Component) + "()", ownParams, Object.keys(Defaults).concat(GameUI.BOX_PARAMS));
        return Component(ownParams);
    };

    // The style of a button in the theme, under the style keys the caller gave
    const buttonStyle = function (color, textColor, isFilled, ownStyle) {
        const style = {
            box: { color: color },
            hover: { color: GameUITools.hoverColor(color) },
            label: { textColor: textColor },
        };
        if (isFilled) style.box.borderColor = color;
        Object.keys(ownStyle || {}).forEach(function (part) {
            style[part] = Object.assign(style[part] || {}, ownStyle[part]);
        });
        return style;
    };

    // The params of a SmartButton in the look of the theme: { text, main, danger } and any param of SmartButton.
    // The main action takes the accent, a danger one the bad color (so colors.accent changes them too).
    core.buttonParams = function (buttonOptions) {
        const own = Object.assign({}, buttonOptions);
        const isMain = !!own.main;
        const isDanger = !!own.danger;
        const text = (own.text === undefined || own.text === null) ? "" : String(own.text);
        delete own.main;
        delete own.danger;
        delete own.text;
        const color = isDanger ? theme.bad : (isMain ? theme.accent : theme.button);
        const textColor = isDanger ? GameUITools.readableTextOn(theme.bad) : (isMain ? theme.accentText : theme.buttonText);
        const params = Object.assign({
            styleName: GameUI.BUTTON_STYLES[layerOptions.theme],
            labelText: text,
        }, own);
        params.style = buttonStyle(color, textColor, isMain || isDanger, own.style);
        if (typeof own.onClick === "function") {
            params.onClick = function (self) {
                callGame("the button " + show(text), own.onClick, self);
            };
        }
        return params;
    };

    core.reducedMotion = function () {
        return !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    };

    // *** OBJECT INIT CODE:

    GameUITools.nonce = layerOptions.nonce;
    if (typeof GAME_UI_KIT_CSS === "string") GameUITools.addSheet("game-ui-kit-css", GAME_UI_KIT_CSS);
    GameUITools.addSheet("game-ui-css", GameUI.LAYER_CSS);
    paintInputMode(firstInputMode());

    const resizeObserver = new ResizeObserver(function () { place(); });
    listen(window, "resize", place);
    listen(window, "scroll", place, { capture: true, passive: true });
    listen(document, "fullscreenchange", onFullscreenChange);
    listen(document, "pointerlockchange", onPointerLockChange);
    listen(document, "visibilitychange", onVisibilityChange);
    listen(window, "keydown", onKeyDownAtWindow, true);
    listen(window, "keyup", onKeyUpAtWindow, true);
    listen(window, "blur", onWindowBlur);
    listen(window, "pointerdown", onPointerDownAtWindow, true);
    listen(document, "focusin", onFocusIn);
    listen(document, "focusout", onFocusOut);
    listen(layer.elem, "keydown", onKeyBeforeItem, true);
    listen(layer.elem, "keydown", onKeyAfterItem);
    listen(layer.elem, "keyup", onKeyUpAtLayer);
    listen(layer.elem, "click", guardEarlyClick, true);
    GameUI.PRESS_EVENTS.forEach(function (type) {
        const isPassive = (type === "touchstart" || type === "wheel");
        listen(layer.elem, type, stopAtLayer, isPassive ? { passive: true } : false);
    });
    if (layerOptions.gamepad) {
        listen(window, "gamepadconnected", onPadConnected);
        listen(window, "gamepaddisconnected", onPadDisconnected);
    }
    wasFullscreen = !!document.fullscreenElement;
    wasPointerLocked = !!document.pointerLockElement;

    GameUITools.current = ui;
    GameUITools.extensions.forEach(function (extension) {
        try {
            extension(ui, core);
        } catch (error) {
            console.error("GameUI: GameUI.extend(): " + messageOf(error), error);
        }
    });
    findTarget();
    frameRequest = requestAnimationFrame(tick);
    return ui;

};
