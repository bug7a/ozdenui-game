/* Bismillah */

/*

game-ui-layer.js - OzdenUI Game v0.1.0 (only the layer)

The layer without basic.js and the components: for a page that loads basic.js (v26.11.10 or newer),
smart-button.js, slider.js and toggle.js itself (Ex: a game made with basic.js). It uses the globals of the page.

Made by tools/build.js: never edit this file.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

(function () {
"use strict";

// ---- src/game-ui.js ----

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

// ---- src/screens.js ----

/* Bismillah */

/*

screens.js - OzdenUI Game v0.1 (ui.menu, ui.pauseMenu, ui.settings, ui.confirm and the parts ui.title / text / button / slider / toggle / choice)

The ready screens of the layer (_notes-v0.1-spec.md, section 3 "Ready screens" and "The parts"), made with ui.screen()
of the core: plain options, no basic.js to learn.
- A MENU is a title, a line of text and a column of SmartButtons (the items). The column grows to its widest text (up
  to 80 % of the room) and a longer text wraps: a text is never cut. align "left": the menu in the left third.
- ITEMS: the words "resume", "back", "settings", "fullscreen", or objects { text, onClick, open, stay, confirm,
  disabled, visible, main, danger, focus }. An item with onClick and no open closes its screen first, then runs
  onClick (stay: true keeps the screen and makes it again); open opens a screen over it with the same data.
- THE PAUSE MENU is the menu Escape and Start open while the game plays, with a Menu button in a corner of the HUD.
- SETTINGS: rows (slider, toggle, choice, fullscreen, button, heading) in a list that scrolls, saved under the id of
  the game; onChange(key, value) at the start for every saved row and after every change.
- CONFIRM: a card over the top screen; a promise of true / false (Escape, B, a close by the code, detach: false).
- THE PARTS (ui.title ... ui.choice) are the same objects for a screen of your own.

USAGE:
ui.menu("title", { title: "Space Rocks", root: true, items: [{ text: "Play", main: true, onClick: startGame }, "settings"] });
ui.pauseMenu({ items: ["resume", "settings", { text: "Quit", danger: true, confirm: "Quit the run?", open: "title" }] });
const settings = ui.settings({ items: [{ type: "slider", key: "music", text: "Music" }], onChange: applySetting });
if (await ui.confirm({ text: "Sell the ship?", danger: true })) sellShip();

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

GameUI.extend(function (ui, core) {

    // *** NAMED NUMBERS AND NAMES (design px):

    const TITLE_FONT_SIZE = 56;
    const LINE_FONT_SIZE = 22; // the line under a title, ui.text(), the text of a row, a value
    const HEAD_GAP = 6; // between a title and its line
    const TITLE_LINE_GUESS = 1.3; // the height of a title line, a font size, when the layer is not shown yet (no target)
    const MENU_GAP = 32; // between the head of a menu and its column
    const BUTTON_WIDTH = 340;
    const BUTTON_HEIGHT = 52;
    const BUTTON_FONT_SIZE = 22;
    const BUTTON_PADDING = [20, 10];
    const COLUMN_GAP = 14;
    const ROOM_SHARE = 0.8; // a column, a text, a card: at most this part of the width of the room
    const LEFT_MENU_SHARE = 1 / 12; // align "left": the left edge of the menu (its column sits in the left third)
    const ROW_WIDTH = 680;
    const ROW_HEIGHT = 64;
    const ROW_PADDING = [24, 10];
    const ROW_GAP = 24;
    const ROW_CLASS = "game-ui-row";
    const HEADING_CLASS = "game-ui-heading";
    const HEADING_FONT_SIZE = 16;
    const HEADING_PADDING = [24, 8];
    const HEADING_TOP_SPACE = 18;
    const LIST_ROUND = 14;
    const LIST_PADDING = 6;
    const LIST_MIN_ROWS = 2; // a list is never lower than this many rows
    const SLIDER_WIDTH = 240;
    const VALUE_MIN_WIDTH = 64;
    const CONTROL_GAP = 16;
    const CONTROL_CELL_WIDTH = SLIDER_WIDTH + CONTROL_GAP + VALUE_MIN_WIDTH;
    const CHOICE_WIDTH = 240;
    const CHOICE_HEIGHT = 44;
    const CHOICE_ROUND = 10;
    const ARROW_WIDTH = 44;
    const CHEVRON_SIZE = 11;
    const CHEVRON_LINE = 3;
    const CHEVRON_NUDGE = 2; // a turned square looks off its middle by this much
    const DIMMED = 0.3; // an arrow of a choice at its end
    const CARD_PADDING = 32;
    const CARD_ROUND = 14;
    const CARD_WIDTH = 560;
    const CARD_TITLE_SIZE = 32;
    const CARD_BUTTON_WIDTH = 160;
    const CARD_BUTTONS_SPACE = 12; // over the buttons of a card, besides the gap
    const SCROLL_MARGIN = LIST_PADDING + 1; // a row scrolled into view keeps the padding and the border of the list

    const SLIDER_DEFAULTS = { value: 5, min: 0, max: 10, step: 1 };
    const CONFIRM_SCREEN = "game-ui-confirm";
    const PAUSE_SCREEN = "pause";
    const SETTINGS_SCREEN = "settings";
    const DEFAULT_CORNER = "top-right";
    const PAUSE_ITEMS = ["resume", "settings"];
    const ALIGNS = ["center", "left"];

    // The names every options object and item may have (core.check warns about the others)
    const SCREEN_KEYS = ["back", "cover", "overlay", "pauses", "onOpen", "onClose"];
    const PAUSE_MENU_KEYS = ["title", "text", "items", "width", "align"].concat(SCREEN_KEYS); // WHY no root: Escape opens it
    const MENU_KEYS = PAUSE_MENU_KEYS.concat(["root"]);
    const PAUSE_KEYS = PAUSE_MENU_KEYS.concat(["name", "button", "when"]);
    const ITEM_KEYS = ["text", "onClick", "open", "stay", "confirm", "disabled", "visible", "main", "danger", "focus"];
    const ITEM_WORDS = ["resume", "back", "settings", "fullscreen"];
    const SETTINGS_KEYS = ["name", "title", "items", "onChange", "save", "storageKey", "backButton"].concat(SCREEN_KEYS);
    const ROW_KEYS = {
        slider: ["type", "key", "text", "value", "min", "max", "step", "format"],
        toggle: ["type", "key", "text", "value"],
        choice: ["type", "key", "text", "options", "value"],
        fullscreen: ["type", "text"],
        button: ["type", "text", "onClick", "confirm"],
        heading: ["type", "text"],
    };
    const SAVED_TYPES = ["slider", "toggle", "choice"];
    const OPTION_KEYS = ["value", "text"];
    const CONFIRM_KEYS = ["title", "text", "yes", "no", "danger"];
    const TEXT_KEYS = ["fontSize", "textColor", "bold", "textAlign", "width", "left", "top", "css", "visible", "opacity", "position"];
    const BUTTON_KEYS = ["text", "onClick", "width", "main", "danger"];
    const SLIDER_KEYS = ["text", "value", "min", "max", "step", "format", "onChange"];
    const TOGGLE_KEYS = ["text", "value", "onChange"];
    const CHOICE_KEYS = ["text", "options", "value", "onChange"];

    // *** PRIVATE VARIABLES:

    const theme = core.theme;
    let settingsName = ""; // the screen of ui.settings(): the item "settings" opens it
    let confirmRequest = null; // the open ui.confirm(): { options, resolve, isYes }
    let pauseButton = null; // the Menu button of the HUD (ui.pauseMenu)
    let cancelPauseButtonRetry = null;
    let currentSettings = null; // the last ui.settings()
    const liveMenus = new Set(); // the names of the menus that ask their functions again when they are on top again

    // *** PRIVATE FUNCTIONS: SMALL TOOLS

    const show = function (value) {
        if (typeof value === "function") return "a function";
        try {
            const text = JSON.stringify(value);
            return (text === undefined) ? String(value) : text;
        } catch (error) {
            return String(value);
        }
    };

    const isObject = function (value) {
        return !!value && typeof value === "object" && !Array.isArray(value);
    };

    const isNumber = function (value) {
        return typeof value === "number" && Number.isFinite(value);
    };

    const isDark = function () {
        return core.options.theme === "dark";
    };

    const listOf = function (names) {
        return names.map(show).join(", ");
    };

    // A text of the game (or its function of data) as plain text; "" for nothing
    const textOf = function (value, data, where) {
        const result = core.value(value, data, where);
        return (result === undefined || result === null) ? "" : String(result);
    };

    // A boolean of the game (or its function of data); fallback when it is not given
    const flagOf = function (value, data, where, fallback) {
        if (value === undefined) return fallback;
        return !!core.value(value, data, where);
    };

    // The room of the screens in design px (the stage without the safe area)
    const roomWidth = function () {
        return Math.max(0, ui.width - core.safeArea.left - core.safeArea.right);
    };

    const roomHeight = function () {
        return Math.max(0, ui.height - core.safeArea.top - core.safeArea.bottom);
    };

    const maxTextWidth = function () {
        return Math.round(roomWidth() * ROOM_SHARE);
    };

    // WHY on the element: the label of ui.screen() is fixed when it is made, and a title of data changes at every open
    const labelScreen = function (box, text) {
        const dialog = box.elem.closest("[role='dialog']");
        if (dialog && text) dialog.setAttribute("aria-label", text);
    };

    // GROUP: the whole of a ready screen, with the margin of the HUD around it.
    // WHY the margin: the core scales a screen up on a phone until its widest part meets the edges of the stage
    const startScreenGroup = function (align, gap) {
        return VGroup({ hug: 1, gap: gap || GameUI.CONTENT_GAP, align: align || "center top", padding: core.options.hudMargin, clipContent: 0 });
    };

    const refreshIfTop = function (name) {
        const top = ui.top();
        if (top && top.name === name) ui.refresh();
    };

    // *** PRIVATE FUNCTIONS: THE PARTS (made in the current container)

    // LABEL: a text of the theme, plain text, wraps (a \n breaks the line), never wider than 80 % of the room
    const makeLabel = function (text, look, ownOptions) {
        const label = Label({
            fontSize: look.fontSize,
            textColor: look.textColor,
            bold: look.bold ? 1 : 0,
            textAlign: look.textAlign || "center",
        });
        label.plainText = text;
        label.css = { whiteSpace: "pre-line", overflowWrap: "break-word", maxWidth: maxTextWidth() + "px" };
        if (ownOptions) label.props(ownOptions);
        return label;
    };

    // WHY these css: a SmartButton keeps its text on one line and its height fixed; here a long text wraps and the
    // button grows (at least BUTTON_HEIGHT), so no text is ever cut
    const letButtonGrow = function (button) {
        const border = Number(button.style.box.border) || 0;
        button.css = { minHeight: BUTTON_HEIGHT + "px" };
        button.layout.css = { minHeight: (BUTTON_HEIGHT - 2 * border) + "px" };
        if (button.label) button.label.css = { whiteSpace: "normal", textAlign: "center", overflowWrap: "break-word" };
    };

    // BUTTON: a SmartButton of the ready screens. width "auto": as wide as its column (stretch) or its text
    const makeButton = function (text, look, onPress) {
        const params = core.buttonParams({
            text: text,
            main: !!look.main,
            danger: !!look.danger,
            width: look.width,
            height: "auto",
            enabled: look.disabled ? 0 : 1,
            onClick: onPress,
            style: { label: { fontSize: BUTTON_FONT_SIZE }, layout: { padding: BUTTON_PADDING } },
        });
        const button = core.make(SmartButton, SmartButtonDefaults, params);
        letButtonGrow(button);
        return button;
    };

    // GROUP: a row of a control: its text at the left, then the cell of the control (the control is made in it,
    // then endRow()).
    // WHY one cell for every control, its left edge the same: the arrows of the core go first to the items that overlap
    // across, and a toggle at the right end did not overlap a slider: Down jumped over the toggles
    const startRow = function (text, width) {
        const row = HGroup({ width: width, height: "auto", align: "left center", gap: ROW_GAP, padding: ROW_PADDING, clipContent: 0 });
        row.css = { minHeight: ROW_HEIGHT + "px" };
        row.elem.classList.add(ROW_CLASS);
            row.lblText = Label({ fontSize: LINE_FONT_SIZE, textColor: theme.text, grow: 1, shrink: 1 });
            row.lblText.plainText = text;
            row.lblText.css = { whiteSpace: "normal", overflowWrap: "break-word" };
            // GROUP: the cell of the control
            const cell = HGroup({ width: "auto", height: "auto", align: "left center", gap: CONTROL_GAP, clipContent: 0 });
            cell.css = { minWidth: CONTROL_CELL_WIDTH + "px" };
            cell.shrink = 0;
        return row;
    };

    const endRow = function () {
        endGroup(); // the cell
        endGroup(); // the row
    };

    // The text of a value: format(value) of the game, or the number
    const formatValue = function (format, value, where) {
        if (typeof format !== "function") return String(value);
        const text = core.call(where + ": format", format, value);
        return (text === undefined || text === null) ? String(value) : String(text);
    };

    // GROUP: a slider row: a Slider of the kit (its track in the accent) and the value text of the layer at its right.
    // WHY our own value text: the bubble of the Slider shows only while it is dragged, and not the format.
    const makeSliderRow = function (spec, onPlayerChange) {
        const where = spec.where;
        const row = startRow(spec.text, spec.width);
                const slider = core.make(Slider, SliderDefaults, {
                    styleName: isDark() ? "roundDark" : "round",
                    width: SLIDER_WIDTH,
                    minValue: spec.min,
                    maxValue: spec.max,
                    step: spec.step,
                    value: spec.value,
                    trackColor: theme.accent,
                    trackBackgroundColor: theme.track,
                    showValueOnSet: 0,
                    showValueOnDrag: 0,
                    ariaLabel: spec.text,
                    onChange: function () {
                        if (!paintValue()) return;
                        onPlayerChange(row.value);
                    },
                });
                const lblValue = Label({ fontSize: LINE_FONT_SIZE, textColor: theme.text, textAlign: "right" });
                lblValue.css = { minWidth: VALUE_MIN_WIDTH + "px", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };
        endRow();

        // true: the value is another one now
        const paintValue = function () {
            const isNew = (row.value !== slider.value);
            const text = formatValue(spec.format, slider.value, where);
            row.value = slider.value;
            lblValue.plainText = text;
            slider.aria = { valuetext: text };
            return isNew;
        };

        row.slider = slider;
        row.value = null;
        // Not onChange (USAGE: row.setValue(7))
        row.setValue = function (value) {
            slider.setValue(value);
            paintValue();
        };
        paintValue();
        return row;
    };

    // GROUP: a toggle row: a Toggle of the kit (on: the accent); its value is true / false (the kit's 1 / 0)
    const makeToggleRow = function (spec, onPlayerChange) {
        const row = startRow(spec.text, spec.width);
            const toggle = core.make(Toggle, ToggleDefaults, {
                styleName: isDark() ? "dark" : "light",
                value: spec.value ? 1 : 0,
                aria: { label: spec.text },
                backgroundStyle: { color: theme.track, selectedColor: theme.accent },
                buttonStyle: { selectedColor: theme.accentText },
                onChange: function () {
                    row.value = (toggle.value === 1);
                    onPlayerChange(row.value);
                },
            });
        endRow();

        row.toggle = toggle;
        row.value = !!spec.value;
        // Not onChange (USAGE: row.setValue(true))
        row.setValue = function (value) {
            row.value = !!value;
            toggle.setValue(row.value ? 1 : 0, 1);
        };
        return row;
    };

    // BOX: an arrow of a choice: the room of a finger, a chevron in its middle (CSS lines: no picture in the layer)
    const makeArrow = function (direction) {
        const arrow = startBox({ width: ARROW_WIDTH, height: CHOICE_HEIGHT, color: "transparent" });
        arrow.shrink = 0;
            const chevron = Box({ width: CHEVRON_SIZE, height: CHEVRON_SIZE, color: "transparent" });
            chevron.center();
            const line = CHEVRON_LINE + "px solid " + theme.text;
            const turn = (direction > 0) ? "rotate(45deg)" : "rotate(-135deg)";
            chevron.css = { borderTop: line, borderRight: line, transform: "translateX(" + (-direction * CHEVRON_NUDGE) + "px) " + turn };
        endBox();
        return arrow;
    };

    // GROUP: a choice row: the layer's own control "< Normal >" (role slider). Left / right change it (it stops at an
    // end, that arrow dimmed); Enter, Space, A and a click on its middle go to the next one, round.
    const makeChoiceRow = function (spec, onPlayerChange) {
        const options = spec.options;
        let index = Math.max(0, indexOfOption(options, spec.value));
        const row = startRow(spec.text, spec.width);
            // GROUP: the control
            const control = HGroup({ width: CHOICE_WIDTH, height: "auto", align: "center center", color: theme.track, round: CHOICE_ROUND, clipContent: 0 });
            control.css = { minHeight: CHOICE_HEIGHT + "px" };
            control.shrink = 0;
                const leftArrow = makeArrow(-1);
                const lblChoice = Label({ fontSize: LINE_FONT_SIZE, textColor: theme.text, textAlign: "center", grow: 1, shrink: 1 });
                lblChoice.css = { whiteSpace: "normal", overflowWrap: "break-word" };
                const rightArrow = makeArrow(1);
            endGroup();
        endRow();

        const paint = function () {
            const option = options[index];
            row.value = option.value;
            lblChoice.plainText = option.text;
            control.aria = { valuenow: String(index), valuetext: option.text };
            leftArrow.opacity = (index === 0) ? DIMMED : 1;
            rightArrow.opacity = (index === options.length - 1) ? DIMMED : 1;
        };

        const choose = function (newIndex) {
            if (newIndex === index) return;
            index = newIndex;
            paint();
            onPlayerChange(row.value);
        };

        const step = function (direction) {
            choose(Math.min(options.length - 1, Math.max(0, index + direction)));
        };

        const next = function () {
            choose((index + 1) % options.length);
        };

        // WHY preventDefault at an end too: else the layer moves the focus to the item at that side
        const onKey = function (self, event) {
            const key = event.key;
            if (key === "ArrowLeft" || key === "ArrowRight") {
                event.preventDefault();
                step((key === "ArrowRight") ? 1 : -1);
                return;
            }
            if (key !== "Enter" && key !== " ") return;
            event.preventDefault();
            if (!event.repeat) next();
        };

        // WHY the place of the click: the arrows take no pointer of their own (basic.css), the control gets the click
        const onClick = function (self, event) {
            const rect = control.elem.getBoundingClientRect();
            const ratio = (control.elem.offsetWidth > 0) ? rect.width / control.elem.offsetWidth : 1;
            const arrowWidth = ARROW_WIDTH * ratio;
            if (event.clientX < rect.left + arrowWidth) step(-1);
            else if (event.clientX > rect.right - arrowWidth) step(1);
            else next();
        };

        control.role = "slider";
        control.tabIndex = 0;
        control.clickable = 1;
        control.cursor = "pointer";
        control.aria = { label: spec.text, valuemin: "0", valuemax: String(options.length - 1) };
        control.on("keydown", onKey);
        control.on("click", onClick);

        row.control = control;
        // Not onChange (USAGE: row.setValue("hard"))
        row.setValue = function (value) {
            const found = indexOfOption(options, value);
            if (found < 0) return;
            index = found;
            paint();
        };
        paint();
        return row;
    };

    // *** PRIVATE FUNCTIONS: THE SPECS OF THE CONTROLS (checked once; the rows and the parts share them)

    // WHY the JSON text too: a value that is an object ({ width: 1920, height: 1080 }) comes back from the save as
    // another object, and the saved choice was lost at every start of the game
    const isSameValue = function (first, second) {
        if (first === second) return true;
        if (!first || !second || typeof first !== "object" || typeof second !== "object") return false;
        try {
            return JSON.stringify(first) === JSON.stringify(second);
        } catch (error) {
            return false;
        }
    };

    const indexOfOption = function (options, value) {
        return options.findIndex(function (option) { return isSameValue(option.value, value); });
    };

    // { min, max, step, value }: numbers that do not break (else core.fail); the value inside the range, on a step
    const readSliderRange = function (given, where) {
        const range = {};
        ["min", "max", "step"].forEach(function (name) {
            const value = (given[name] === undefined) ? SLIDER_DEFAULTS[name] : given[name];
            if (!isNumber(value)) core.fail(where, name + " must be a number, not " + show(value));
            range[name] = value;
        });
        if (range.max <= range.min) core.fail(where, "max (" + range.max + ") must be more than min (" + range.min + ")");
        if (range.step <= 0) core.fail(where, "step must be more than 0, not " + range.step);
        const value = (given.value === undefined) ? SLIDER_DEFAULTS.value : given.value;
        if (!isNumber(value)) core.fail(where, "value must be a number, not " + show(value));
        range.value = snapToStep(range, value);
        return range;
    };

    // WHY the decimals of the step: 0.1 + 0.2 is 0.30000000000000004
    const snapToStep = function (range, value) {
        const inside = Math.min(range.max, Math.max(range.min, value));
        const steps = Math.round((inside - range.min) / range.step);
        const decimals = (String(range.step).split(".")[1] || "").length;
        const snapped = Number((range.min + steps * range.step).toFixed(decimals));
        return Math.min(range.max, snapped);
    };

    // WHY 1 / 0 too: the Toggle of the kit and older saves use them
    const readToggleValue = function (value, where) {
        if (value === undefined) return false;
        if (value === true || value === 1) return true;
        if (value === false || value === 0) return false;
        return core.fail(where, "value must be true or false, not " + show(value));
    };

    // [{ value, text }] from texts or { value, text }; at least one
    const readOptions = function (options, where) {
        if (!Array.isArray(options) || !options.length) core.fail(where, "options must be an array of texts or { value, text }, not " + show(options));
        return options.map(function (option, index) {
            if (typeof option === "string" || typeof option === "number") return { value: option, text: String(option) };
            if (!isObject(option)) core.fail(where, "options[" + index + "] must be a text or { value, text }, not " + show(option));
            core.check(where + ": options[" + index + "]", option, OPTION_KEYS);
            const text = (option.text === undefined) ? String(option.value) : String(option.text);
            return { value: (option.value === undefined) ? text : option.value, text: text };
        });
    };

    // The value of a choice: one of its options (else a warning and the first one)
    const readChoiceValue = function (options, value, where) {
        if (value === undefined) return options[0].value;
        const index = indexOfOption(options, value);
        if (index >= 0) return options[index].value;
        core.warn(where, "value " + show(value) + " is not one of the options: " + show(options[0].value) + " is taken");
        return options[0].value;
    };

    // *** PRIVATE FUNCTIONS: THE MENUS

    const menuWhere = function (name) {
        return "ui.menu(" + show(name) + ")";
    };

    // The words: their text and what they do
    const WORDS = {
        resume: { text: "resume", act: function (menu) { ui.close(menu.name); } },
        back: { text: "back", act: function (menu) { goBack(menu.name, menu.options.back); } },
        settings: { text: "settings", act: function (menu, data) { ui.open(settingsName, data); } },
        // WHY it stays: the menu is still where the player is after full screen goes on or off
        fullscreen: { text: "fullscreen", act: function () { core.fullscreen.toggle(); } },
    };

    // Back of an item or a Back button: as Escape. WHY close after a refused back(): a Back item the game wrote acts
    // also where Escape does nothing (back: false, a root screen); a back function that said false keeps the screen.
    const goBack = function (name, back) {
        if (ui.back()) return;
        if (typeof back === "function") return;
        ui.close(name);
    };

    // An item of ui.menu(): a word or an object, checked once
    const readItem = function (item, index, where) {
        const place = where + ": items[" + index + "]";
        if (typeof item === "string") {
            if (!ITEM_WORDS.includes(item)) core.fail(place, show(item) + " is not an item word (" + listOf(ITEM_WORDS) + ") or an item { text, onClick }");
            return { source: item, word: item };
        }
        if (!isObject(item)) core.fail(place, "an item is a word (" + listOf(ITEM_WORDS) + ") or an object { text, onClick }, not " + show(item));
        core.check(place, item, ITEM_KEYS);
        if (item.text === undefined) core.warn(place, "the item has no text");
        if (item.open !== undefined && typeof item.open !== "string") core.fail(place, "open must be the name of a screen, not " + show(item.open));
        // WHY: { text: "Play", main: true } was a dead button with no word about it
        const doesNothing = (item.onClick === undefined && item.open === undefined && item.disabled === undefined);
        if (doesNothing) core.warn(place, "the item does nothing when it is pressed: give it onClick or open (or disabled: true)");
        return { source: item, word: "" };
    };

    const readMenuOptions = function (name, given, where) {
        if (given.items !== undefined && !Array.isArray(given.items)) core.fail(where, "items must be an array, not " + show(given.items));
        const menu = { name: name, where: where, options: given, width: BUTTON_WIDTH, align: "center" };
        if (given.width !== undefined) {
            if (isNumber(given.width) && given.width > 0) menu.width = given.width;
            else core.warn(where, "width: " + show(given.width) + " is not a number of px; " + BUTTON_WIDTH + " is taken");
        }
        if (given.align !== undefined) {
            if (ALIGNS.includes(given.align)) menu.align = given.align;
            else core.warn(where, "align: " + show(given.align) + " is not one of " + listOf(ALIGNS) + "; \"center\" is taken");
        }
        menu.items = (given.items || []).map(function (item, index) { return readItem(item, index, where); });
        return menu;
    };

    // Is the item made at this open? A word "settings" needs a settings screen; "fullscreen" a browser that can.
    const isItemShown = function (menu, item, data) {
        if (item.word === "settings") {
            if (settingsName) return true;
            // WHY only for an item of the game: the default items of the pause menu have "settings" for every game
            if (!menu.isDefaultItems) core.warn(menu.where, "the item \"settings\" is hidden: there is no settings screen (ui.settings() makes one)");
            return false;
        }
        if (item.word === "fullscreen") return core.fullscreen.isAvailable();
        if (item.word) return true;
        return flagOf(item.source.visible, data, menu.where + ": visible", true);
    };

    const itemText = function (menu, item, data) {
        if (item.word) return ui.texts[WORDS[item.word].text];
        return textOf(item.source.text, data, menu.where + ": text");
    };

    // What an item does: a word its act; open: onClick, then the screen over this one (with the same data); onClick:
    // the screen closes first (stay: it stays and is made again)
    const actOnItem = function (menu, item, data) {
        if (item.word) {
            WORDS[item.word].act(menu, data);
            return;
        }
        const source = item.source;
        const where = menu.where + ": onClick";
        if (source.open) {
            core.call(where, source.onClick, data);
            ui.open(source.open, data);
            return;
        }
        if (typeof source.onClick !== "function") return;
        if (source.stay) {
            core.call(where, source.onClick, data);
            refreshIfTop(menu.name);
            return;
        }
        ui.close(menu.name);
        core.call(where, source.onClick, data);
    };

    // A press: the "press" event, then the question of confirm (the item acts only on yes)
    const pressItem = function (menu, item, data) {
        core.emit("press", item.source, ui.top());
        const confirm = item.word ? null : item.source.confirm;
        if (!confirm) {
            actOnItem(menu, item, data);
            return;
        }
        ui.confirm(confirm).then(function (isYes) {
            if (isYes) core.call(menu.where, actOnItem, menu, item, data);
        });
    };

    const makeMenuItem = function (menu, item, data) {
        if (!isItemShown(menu, item, data)) return;
        const isDisabled = item.word ? false : flagOf(item.source.disabled, data, menu.where + ": disabled", false);
        const look = { width: "auto", main: !item.word && item.source.main, danger: !item.word && item.source.danger, disabled: isDisabled };
        const button = makeButton(itemText(menu, item, data), look, function () { pressItem(menu, item, data); });
        if (!item.word && item.source.focus && !isDisabled) core.focus(button);
    };

    // GROUP: the title and the line under it
    const makeHead = function (title, line, textAlign) {
        if (!title && !line) return;
        VGroup({ hug: 1, gap: HEAD_GAP, align: (textAlign === "left") ? "left top" : "center top", clipContent: 0 });
            if (title) ui.title(title, { textAlign: textAlign });
            if (line) ui.text(line, { textAlign: textAlign });
        endGroup();
    };

    // build() of a menu
    const buildMenu = function (menu) {
        return function (box, data) {
            const isLeft = (menu.align === "left");
            const textAlign = isLeft ? "left" : "center";
            const title = textOf(menu.options.title, data, menu.where + ": title");
            labelScreen(box, title);
            // WHY a margin of the room: the menu of a title screen over art sits in its left third
            if (isLeft) box.css = { alignItems: "flex-start" };
            // GROUP: the menu
            const menuBox = startScreenGroup(isLeft ? "left top" : "center top", MENU_GAP);
            if (isLeft) menuBox.css = { marginLeft: (LEFT_MENU_SHARE * 100) + "%" };
                makeHead(title, textOf(menu.options.text, data, menu.where + ": text"), textAlign);
                // GROUP: the column of the items: as wide as its widest text (stretch), at most 80 % of the room
                const column = VGroup({ hug: 1, gap: COLUMN_GAP, stretch: 1, clipContent: 0 });
                column.css = { minWidth: menu.width + "px", maxWidth: Math.max(menu.width, maxTextWidth()) + "px" };
                    menu.items.forEach(function (item) { makeMenuItem(menu, item, data); });
                endGroup();
            endGroup();
        };
    };

    // The screen options of ui.screen() from those of a menu; the label is its title when it is a text
    const screenOptionsOf = function (given, isRoot) {
        const screenOptions = { root: !!isRoot };
        SCREEN_KEYS.forEach(function (key) {
            if (given[key] !== undefined) screenOptions[key] = given[key];
        });
        if (typeof given.title === "string" && given.title) screenOptions.label = given.title;
        return screenOptions;
    };

    // A menu with a function of data (a title, a text, an item's text, disabled or visible) asks it again when it is the
    // top screen again. WHY: the best score of a title stayed old after the settings closed over it
    const hasLiveTexts = function (given) {
        if (typeof given.title === "function" || typeof given.text === "function") return true;
        if (!Array.isArray(given.items)) return false;
        return given.items.some(function (item) {
            if (!item || typeof item !== "object") return false;
            return ["text", "disabled", "visible"].some(function (key) { return typeof item[key] === "function"; });
        });
    };

    const makeMenu = function (name, given, where, isDefaultItems) {
        if (typeof name !== "string" || !name) core.fail(where, "the name must be a text, not " + show(name));
        const menu = readMenuOptions(name, given, where);
        menu.isDefaultItems = isDefaultItems;
        ui.screen(name, buildMenu(menu), screenOptionsOf(given, given.root));
        if (hasLiveTexts(given)) liveMenus.add(name);
        else liveMenus.delete(name);
    };

    const refreshLiveMenuOnTop = function () {
        const top = ui.top();
        if (!top || !liveMenus.has(top.name)) return;
        // WHY a moment later: the close of the screen over it ends first (the stack, the focus)
        core.after(0, function () {
            if (ui.top() === top) ui.refresh();
        });
    };

    // *** PRIVATE FUNCTIONS: THE PAUSE MENU AND ITS BUTTON IN THE HUD

    const openPauseByButton = function (name, when) {
        if (ui.isOpen()) return;
        if (typeof when === "function" && !core.call("the when() of the pause screen", when)) return;
        ui.open(name);
    };

    const removePauseButton = function () {
        if (cancelPauseButtonRetry) cancelPauseButtonRetry();
        cancelPauseButtonRetry = null;
        if (pauseButton && typeof pauseButton.remove === "function") pauseButton.remove();
        pauseButton = null;
    };

    // WHY first: the button is made a frame after the parts of the game, and it went under the score of its corner;
    //      the first part of a corner is the one nearest to it (the bottom corners stack upward)
    const keepFirstInCorner = function (box) {
        if (!box || !box.elem) return;
        const group = box.elem.parentElement;
        if (group && group.firstChild !== box.elem) group.insertBefore(box.elem, group.firstChild);
    };

    // The Menu button of the HUD, for the mouse and touch. WHY a frame later when ui.hud.button is not there yet: the
    // HUD module is an extension of its own (src/hud.js), after this one
    const makePauseButton = function (name, corner, when) {
        removePauseButton();
        if (corner === false) return;
        const make = function () {
            cancelPauseButtonRetry = null;
            if (typeof ui.hud.button !== "function") return false;
            pauseButton = ui.hud.button({
                text: ui.texts.menu,
                corner: (corner === true) ? DEFAULT_CORNER : corner,
                onClick: function () { openPauseByButton(name, when); },
            });
            pauseButton.isLayerPart = true; // WHY: ui.hud.clear() keeps it (src/hud.js)
            keepFirstInCorner(pauseButton.box);
            return true;
        };
        if (!make()) cancelPauseButtonRetry = core.after(0, make);
    };

    // *** PRIVATE FUNCTIONS: CONFIRM

    // onClose of the confirm screen (an answer, Escape, B, a close by the code) and detach: the promise ends once
    const endConfirm = function () {
        const request = confirmRequest;
        confirmRequest = null;
        if (request) request.resolve(request.isYes);
    };

    const answerConfirm = function (isYes) {
        if (!confirmRequest) return;
        confirmRequest.isYes = isYes;
        core.emit("press", isYes ? "yes" : "no", ui.top());
        ui.close(CONFIRM_SCREEN);
    };

    // GROUP: the buttons of a card side by side (danger: yes in the bad color, the focus on no)
    const makeConfirmButtons = function (given, yesText, noText) {
        const buttons = HGroup({ hug: 1, gap: COLUMN_GAP, clipContent: 0 });
        buttons.css = { marginTop: CARD_BUTTONS_SPACE + "px" };
            const yes = makeButton(yesText, { width: "auto", main: !given.danger, danger: !!given.danger }, function () { answerConfirm(true); });
            yes.css = { minWidth: CARD_BUTTON_WIDTH + "px" };
            if (given.no !== false) {
                const no = makeButton(noText, { width: "auto" }, function () { answerConfirm(false); });
                no.css = { minWidth: CARD_BUTTON_WIDTH + "px" };
                // WHY: a careless Enter must not do the dangerous thing
                if (given.danger) core.focus(no);
            }
        endGroup();
    };

    // build() of the confirm screen: a card with the title, the text and the buttons
    const buildConfirm = function (box, request) {
        const given = request.options;
        const hasNo = (given.no !== false);
        const title = (given.title === undefined) ? ui.texts.sure : textOf(given.title);
        const yesText = (given.yes === undefined) ? (hasNo ? ui.texts.yes : ui.texts.ok) : textOf(given.yes);
        const noText = (given.no === undefined || given.no === true) ? ui.texts.no : textOf(given.no);
        labelScreen(box, title);
        startScreenGroup();
            // GROUP: the card
            const card = VGroup({ hug: 1, gap: COLUMN_GAP, padding: CARD_PADDING, color: theme.panel, border: 1, borderColor: theme.panelEdge, round: CARD_ROUND, clipContent: 0 });
            // WHY the panel twice: the token is a little see-through, and the texts of the menu under the card showed
            // through it (two layers of 0.94 hide 99.6 %)
            card.css = { maxWidth: Math.min(CARD_WIDTH, maxTextWidth()) + "px", backgroundImage: "linear-gradient(" + theme.panel + ", " + theme.panel + ")" };
                if (title) ui.title(title, { fontSize: CARD_TITLE_SIZE });
                if (given.text !== undefined) ui.text(textOf(given.text), { textColor: theme.text });
                makeConfirmButtons(given, yesText, noText);
            endGroup();
        endGroup();
    };

    // *** PRIVATE FUNCTIONS: SETTINGS

    const rowWhere = function (where, index) {
        return where + ": items[" + index + "]";
    };

    // A row of ui.settings(), checked once: { type, key, text, default, ... }
    const readRow = function (given, index, where, keys) {
        const place = rowWhere(where, index);
        if (!isObject(given)) core.fail(place, "a row is an object { type, key, text }, not " + show(given));
        if (!ROW_KEYS[given.type]) core.fail(place, "type: " + show(given.type) + " is not one of " + listOf(Object.keys(ROW_KEYS)));
        core.check(place, given, ROW_KEYS[given.type]);
        const row = { type: given.type, text: given.text, source: given, where: place };
        if (!SAVED_TYPES.includes(row.type)) return row;
        if (typeof given.key !== "string" || !given.key) core.fail(place, "a " + row.type + " row needs a key (a text), not " + show(given.key));
        if (keys.includes(given.key)) core.fail(place, "the key " + show(given.key) + " is used twice");
        keys.push(given.key);
        row.key = given.key;
        if (row.type === "slider") {
            row.range = readSliderRange(given, place);
            row.format = given.format;
            row.defaultValue = row.range.value;
        } else if (row.type === "toggle") {
            row.defaultValue = readToggleValue(given.value, place);
        } else {
            row.options = readOptions(given.options, place);
            row.defaultValue = readChoiceValue(row.options, given.value, place);
        }
        return row;
    };

    // A value for a row (a saved one, settings.set()): the value it takes, or undefined when it does not fit
    const fitValue = function (row, value) {
        if (row.type === "slider") {
            if (!isNumber(value) || value < row.range.min || value > row.range.max) return undefined;
            return snapToStep(row.range, value);
        }
        if (row.type === "toggle") {
            if (value === true || value === 1) return true;
            if (value === false || value === 0) return false;
            return undefined;
        }
        const index = indexOfOption(row.options, value);
        return (index >= 0) ? row.options[index].value : undefined;
    };

    // The settings: the values, saved; the controls while the screen is open
    const makeSettings = function (given, where) {
        const name = (given.name === undefined) ? SETTINGS_SCREEN : given.name;
        if (typeof name !== "string" || !name) core.fail(where, "name must be a text, not " + show(name));
        if (given.items !== undefined && !Array.isArray(given.items)) core.fail(where, "items must be an array, not " + show(given.items));
        const keys = [];
        const rows = (given.items || []).map(function (item, index) { return readRow(item, index, where, keys); });
        const savedRows = rows.filter(function (row) { return row.key; });
        const storageKey = (given.storageKey === undefined) ? SETTINGS_SCREEN : String(given.storageKey);
        const isSaved = (given.save !== false);
        const values = {};
        let controls = {}; // key -> the row on the screen (while it is open)
        let fullscreenControl = null; // the full screen row on the screen
        let stopFollowing = null; // removes the listener of core.fullscreen.onChange

        const rowOf = function (key, place) {
            const row = savedRows.find(function (each) { return each.key === key; });
            if (!row) core.fail(place, show(key) + " is not a key of the settings (" + listOf(keys) + ")");
            return row;
        };

        const tellGame = function (key, value) {
            core.call(where + ": onChange", given.onChange, key, value);
        };

        const save = function () {
            if (isSaved) core.storage.save(storageKey, settings.values());
        };

        // WHY a wrong saved value gives the default: a save of an older version of the game, or one edited by hand
        const load = function () {
            const saved = isSaved ? core.storage.load(storageKey, {}) : {};
            const savedValues = isObject(saved) ? saved : {};
            savedRows.forEach(function (row) {
                const value = fitValue(row, savedValues[row.key]);
                values[row.key] = (value === undefined) ? row.defaultValue : value;
            });
        };

        // A new value from the player, settings.set() or reset(): saved, shown, told
        const change = function (row, value, isFromPlayer) {
            if (values[row.key] === value) return false;
            values[row.key] = value;
            const control = controls[row.key];
            if (!isFromPlayer && control) control.setValue(value);
            return true;
        };

        const settings = {
            name: name,
            get: function (key) {
                return values[rowOf(key, "settings.get()").key];
            },
            // -> the value it has now (a value that does not fit the row: a warning, nothing changes)
            set: function (key, value) {
                const place = "settings.set(" + show(key) + ")";
                const row = rowOf(key, place);
                const fitted = fitValue(row, value);
                if (fitted === undefined) {
                    core.warn(place, show(value) + " is not a value of this " + row.type + " row: it stays " + show(values[key]));
                    return values[key];
                }
                if (!change(row, fitted, false)) return fitted;
                save();
                tellGame(row.key, fitted);
                return fitted;
            },
            values: function () {
                return Object.assign({}, values);
            },
            // Every row to its default; onChange for every one that changed
            reset: function () {
                const changed = savedRows.filter(function (row) { return change(row, row.defaultValue, false); });
                if (changed.length) save();
                changed.forEach(function (row) { tellGame(row.key, values[row.key]); });
            },
        };

        const changeByPlayer = function (row, value) {
            if (!change(row, value, true)) return;
            save();
            tellGame(row.key, value);
        };

        // WHY the browser's own exit too: Escape or F11 end full screen without the row
        const followFullscreen = function (isOn) {
            if (fullscreenControl) fullscreenControl.setValue(isOn);
            tellGame("fullscreen", isOn);
        };

        const makeSettingRow = function (row, index, data) {
            const text = textOf(row.text, data, row.where + ": text");
            const spec = { text: text, width: "100%", where: row.where };
            let made = null;
            if (row.type === "slider") {
                made = makeSliderRow(Object.assign(spec, row.range, { value: values[row.key], format: row.format }), function (value) { changeByPlayer(row, value); });
            } else if (row.type === "toggle") {
                made = makeToggleRow(Object.assign(spec, { value: values[row.key] }), function (value) { changeByPlayer(row, value); });
            } else if (row.type === "choice") {
                made = makeChoiceRow(Object.assign(spec, { options: row.options, value: values[row.key] }), function (value) { changeByPlayer(row, value); });
            } else if (row.type === "fullscreen") {
                made = makeFullscreenRow(row, text);
            } else if (row.type === "button") {
                made = makeButtonRow(row, text, data);
            } else {
                made = makeHeadingRow(text, index);
            }
            if (row.key) controls[row.key] = made;
            return made;
        };

        // GROUP: full screen on / off: not saved; hidden where the browser can not (an iPhone)
        const makeFullscreenRow = function (row, text) {
            if (!core.fullscreen.isAvailable()) return null;
            const label = text || ui.texts.fullscreen;
            const made = makeToggleRow({ text: label, width: "100%", value: core.fullscreen.isOn() }, function (isOn) {
                // WHY then: a refused request (a pad press is no gesture for the browser) puts the toggle back
                core.fullscreen.set(isOn).then(function (isNowOn) { made.setValue(isNowOn); });
            });
            fullscreenControl = made;
            return made;
        };

        // GROUP: a button in the list (confirm: asked first); the screen stays and is made again
        const makeButtonRow = function (row, text, data) {
            const holder = HGroup({ width: "100%", height: "auto", padding: ROW_PADDING, clipContent: 0 });
            holder.elem.classList.add(ROW_CLASS);
                const act = function () {
                    core.call(row.where + ": onClick", row.source.onClick, data);
                    refreshIfTop(name);
                };
                const button = makeButton(text, { width: "100%" }, function () {
                    core.emit("press", row.source, ui.top());
                    if (!row.source.confirm) {
                        act();
                        return;
                    }
                    ui.confirm(row.source.confirm).then(function (isYes) {
                        if (isYes) act();
                    });
                });
                button.grow = 1;
            endGroup();
            return holder;
        };

        // LABEL: a heading over a group of rows
        const makeHeadingRow = function (text, index) {
            const heading = Label({ fontSize: HEADING_FONT_SIZE, textColor: theme.textSoft, bold: 1, padding: HEADING_PADDING });
            heading.elem.classList.add(HEADING_CLASS);
            heading.plainText = text;
            heading.css = { whiteSpace: "normal", overflowWrap: "break-word", textTransform: "uppercase", letterSpacing: "0.06em" };
            if (index > 0) heading.css = { marginTop: HEADING_TOP_SPACE + "px" };
            return heading;
        };

        // The height the list may take: the room at the factor of the screen, without the title and the margins
        const listRoomOf = function (titleHeight) {
            const factor = Math.max(1, core.uiFactor());
            const margins = 2 * core.options.hudMargin;
            const room = roomHeight() / factor - margins - titleHeight - GameUI.CONTENT_GAP;
            return Math.max(LIST_MIN_ROWS * ROW_HEIGHT, Math.floor(room));
        };

        // The row of a focused control in view: the list scrolls by itself (keys, the pad, Tab)
        // WHY not scrollIntoView(): it scrolls the layer and the page too, which must never move
        // WHY the heading over a row too: scrolled up to the first row of a group, its heading stayed hidden
        const scrollIntoList = function (list, item) {
            const row = item.closest("." + ROW_CLASS) || item;
            const before = row.previousElementSibling;
            const top = (before && before.classList.contains(HEADING_CLASS)) ? before : row;
            const listRect = list.elem.getBoundingClientRect();
            const rowRect = { top: top.getBoundingClientRect().top, bottom: row.getBoundingClientRect().bottom };
            const ratio = (list.elem.offsetHeight > 0) ? listRect.height / list.elem.offsetHeight : 1;
            const above = listRect.top + SCROLL_MARGIN * ratio - rowRect.top;
            const below = rowRect.bottom - (listRect.bottom - SCROLL_MARGIN * ratio);
            if (above > 0) list.elem.scrollTop -= above / ratio;
            else if (below > 0) list.elem.scrollTop += below / ratio;
        };

        // BOX: the list of the rows: as high as they are, up to its room; then it scrolls (basic.js scrollY)
        const makeList = function (data, titleHeight) {
            const list = Box({ width: ROW_WIDTH, height: "auto", color: theme.panel, border: 1, borderColor: theme.panelEdge, round: LIST_ROUND });
            list.css = { maxHeight: listRoomOf(titleHeight) + "px" };
            list.scrollY = 1;
            createIn(list, function () {
                // WHY relative: a Box of height "auto" grows only with a child in the flow
                const rowsBox = VGroup({ width: "100%", height: "auto", stretch: 1, padding: [0, LIST_PADDING], clipContent: 0 });
                rowsBox.position = "relative";
                    rows.forEach(function (row, index) { makeSettingRow(row, index, data); });
                    if (given.backButton !== false) makeBackRow();
                endGroup();
            });
            list.on("focusin", function (self, event) { scrollIntoList(list, event.target); });
            return list;
        };

        // build() of the settings screen
        const build = function (box, data) {
            controls = {};
            fullscreenControl = null;
            const title = (given.title === undefined) ? ui.texts.settings : textOf(given.title, data, where + ": title");
            labelScreen(box, title);
            startScreenGroup();
                const lblTitle = title ? ui.title(title) : null;
                const titleHeight = lblTitle ? (lblTitle.elem.offsetHeight || TITLE_FONT_SIZE * TITLE_LINE_GUESS) : 0;
                makeList(data, titleHeight);
            endGroup();
        };

        // GROUP: Back, the last row of the list.
        // WHY in the list: under it, Down from the last row in view went to Back and over the rows hidden by the scroll
        const makeBackRow = function () {
            const holder = HGroup({ width: "100%", height: "auto", padding: ROW_PADDING, clipContent: 0 });
            holder.elem.classList.add(ROW_CLASS);
                makeButton(ui.texts.back, { width: BUTTON_WIDTH }, function () {
                    core.emit("press", "back", ui.top());
                    goBack(name, given.back);
                });
            endGroup();
        };

        const onClose = function (box) {
            controls = {};
            fullscreenControl = null;
            core.call(where + ": onClose", given.onClose, box);
        };

        load();
        const screenOptions = screenOptionsOf(given, false);
        screenOptions.onClose = onClose;
        ui.screen(name, build, screenOptions);
        if (rows.some(function (row) { return row.type === "fullscreen"; })) stopFollowing = core.fullscreen.onChange(followFullscreen);
        // WHY at the start: the game sets its volume and its look from the saved values, in the order of the rows
        savedRows.forEach(function (row) { tellGame(row.key, values[row.key]); });
        settings.stopFollowingFullscreen = function () {
            if (stopFollowing) stopFollowing();
            stopFollowing = null;
        };
        return settings;
    };

    // *** PUBLIC FUNCTIONS: THE READY SCREENS

    // A title, a line of text and a column of buttons. -> ui
    ui.menu = function (name, menuOptions) {
        const where = menuWhere(name);
        const given = core.check(where, menuOptions || {}, MENU_KEYS);
        makeMenu(name, given, where, false);
        return ui;
    };
    // USAGE: ui.menu("over", { title: "Game over", text: function (data) { return "Score: " + data.score; }, root: true, items: [{ text: "Again", main: true, onClick: restart }] })

    // THE pause screen: Escape and Start open it while the game plays (and when() allows), the Menu button of the HUD
    // too. -> ui
    ui.pauseMenu = function (pauseOptions) {
        const where = "ui.pauseMenu()";
        const given = core.check(where, pauseOptions || {}, PAUSE_KEYS);
        const name = (given.name === undefined) ? PAUSE_SCREEN : given.name;
        const menuOptions = {};
        PAUSE_MENU_KEYS.forEach(function (key) {
            if (given[key] !== undefined) menuOptions[key] = given[key];
        });
        // WHY a function: ui.setLanguage() makes the screen again with the new text
        if (menuOptions.title === undefined) menuOptions.title = function () { return ui.texts.paused; };
        const isDefaultItems = (menuOptions.items === undefined);
        if (isDefaultItems) menuOptions.items = PAUSE_ITEMS;
        makeMenu(name, menuOptions, where, isDefaultItems);
        core.setPauseScreen(name, given.when);
        makePauseButton(name, (given.button === undefined) ? DEFAULT_CORNER : given.button, given.when);
        return ui;
    };
    // USAGE: ui.pauseMenu({ when: function () { return !cutScene; }, button: "top-left" })

    // The settings screen, saved. -> the settings: { name, get(key), set(key, value), values(), reset() }
    ui.settings = function (settingsOptions) {
        const where = "ui.settings()";
        const given = core.check(where, settingsOptions || {}, SETTINGS_KEYS);
        if (currentSettings) currentSettings.stopFollowingFullscreen();
        currentSettings = makeSettings(given, where);
        settingsName = currentSettings.name;
        const settings = currentSettings;
        return {
            name: settings.name,
            get: settings.get,
            set: settings.set,
            values: settings.values,
            reset: settings.reset,
        };
    };
    // USAGE: const settings = ui.settings({ items: [{ type: "toggle", key: "shake", text: "Screen shake", value: true }], onChange: apply })

    // A question over the top screen. -> a Promise of true (yes) / false (no, Escape, B, closed by the code, detach)
    ui.confirm = function (textOrOptions) {
        const given = (typeof textOrOptions === "string") ? { text: textOrOptions } : core.check("ui.confirm()", textOrOptions || {}, CONFIRM_KEYS);
        // WHY: a new question takes the place of an open one, which says no
        if (confirmRequest) {
            ui.close(CONFIRM_SCREEN);
            endConfirm();
        }
        return new Promise(function (resolve) {
            confirmRequest = { options: given, resolve: resolve, isYes: false };
            ui.open(CONFIRM_SCREEN, confirmRequest);
            // WHY: after detach (ui.open does nothing) or an error of its build there is no screen to answer
            if (!ui.isOpen(CONFIRM_SCREEN)) endConfirm();
        });
    };
    // USAGE: if (await ui.confirm({ title: "Quit?", text: "The run is lost.", danger: true })) quit();

    // *** PUBLIC FUNCTIONS: THE PARTS (in the current container, the look of the ready screens)

    // LABEL: a title (56 px, bold)
    ui.title = function (text, textOptions) {
        const own = core.check("ui.title()", textOptions || {}, TEXT_KEYS);
        return makeLabel(textOf(text), { fontSize: TITLE_FONT_SIZE, textColor: theme.text, bold: true }, own);
    };

    // LABEL: a line of text (22 px, the soft text color)
    ui.text = function (text, textOptions) {
        const own = core.check("ui.text()", textOptions || {}, TEXT_KEYS);
        return makeLabel(textOf(text), { fontSize: LINE_FONT_SIZE, textColor: theme.textSoft }, own);
    };

    // BUTTON: a SmartButton of the theme: { text, onClick, width (340), main, danger }
    ui.button = function (buttonOptions) {
        const given = core.check("ui.button()", buttonOptions || {}, BUTTON_KEYS);
        const width = (given.width === undefined) ? BUTTON_WIDTH : given.width;
        return makeButton(textOf(given.text), { width: width, main: given.main, danger: given.danger }, function (button) {
            core.emit("press", given, ui.top());
            core.call("ui.button(): onClick", given.onClick, button);
        });
    };

    // GROUP: a slider row: { text, value (5), min (0), max (10), step (1), format(value), onChange(value) }
    ui.slider = function (sliderOptions) {
        const where = "ui.slider()";
        const given = core.check(where, sliderOptions || {}, SLIDER_KEYS);
        const spec = Object.assign({ text: textOf(given.text), width: ROW_WIDTH, where: where, format: given.format }, readSliderRange(given, where));
        return makeSliderRow(spec, function (value) { core.call(where + ": onChange", given.onChange, value); });
    };

    // GROUP: a toggle row: { text, value (false), onChange(value) }
    ui.toggle = function (toggleOptions) {
        const where = "ui.toggle()";
        const given = core.check(where, toggleOptions || {}, TOGGLE_KEYS);
        const spec = { text: textOf(given.text), width: ROW_WIDTH, value: readToggleValue(given.value, where) };
        return makeToggleRow(spec, function (value) { core.call(where + ": onChange", given.onChange, value); });
    };

    // GROUP: a choice row "< Normal >": { text, options (texts or { value, text }), value, onChange(value) }
    ui.choice = function (choiceOptions) {
        const where = "ui.choice()";
        const given = core.check(where, choiceOptions || {}, CHOICE_KEYS);
        const options = readOptions(given.options, where);
        const spec = { text: textOf(given.text), width: ROW_WIDTH, options: options, value: readChoiceValue(options, given.value, where) };
        return makeChoiceRow(spec, function (value) { core.call(where + ": onChange", given.onChange, value); });
    };

    // *** OBJECT INIT CODE:

    ui.screen(CONFIRM_SCREEN, buildConfirm, { overlay: true, onClose: endConfirm, label: ui.texts.sure });
    ui.on("close", refreshLiveMenuOnTop);

    // WHY: the Menu button of the HUD is not a screen, so ui.setLanguage() (which makes the open screens again) left
    //      its text in the old language
    const setLanguageOfCore = ui.setLanguage;
    ui.setLanguage = function () {
        const result = setLanguageOfCore.apply(ui, arguments);
        const button = pauseButton && pauseButton.box;
        if (button && typeof button.setLabelText === "function") button.setLabelText(ui.texts.menu);
        return result;
    };
    // WHY: detach() fires no close; an open question ends with false
    core.onDetach(endConfirm);

});

// ---- src/hud.js ----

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

// ---- src/dialogue.js ----

/* Bismillah */

/*

dialogue.js - OzdenUI Game v0.1 (ui.dialogue())

A box at the bottom of the stage: a name, a portrait, a text that types itself, page after page, then the choices.
The contract is _notes-v0.1-spec.md (section 3, "The dialogue").
- THE SCREEN "dialogue": it pauses (pauses: true), its cover is "transparent" (the game is seen, no click reaches it),
  it is an overlay (a screen under it stays visible), Escape and B do nothing (back: false).
- A PRESS (A, Enter, Space, a click anywhere on the stage) shows the whole page while it types, else goes to the next
  page or ends the dialogue (no choices). After the last page the choices appear (SmartButtons, the first one
  focused, the arrows move between them). A repeated keydown of a held key is never a press.
- THE RESULT (a Promise): the value of the chosen choice (or its text), undefined when there were no choices, null when
  the code closed it (ui.close(), ui.closeAll(), a root screen, another ui.dialogue(), ui.detach()).
- THE SIZE: the box is laid out at the stage width divided by core.uiFactor(), then scaled by it from its bottom, so
  it grows on a phone and still fits; it keeps clear of the safe area.
- A SCREEN READER gets the whole page at once in a polite live copy; the typed letters are aria-hidden.

USAGE:
const choice = await ui.dialogue({
    name: "Mira",
    portrait: "img/mira.png",
    text: ["The storm is coming.", { name: "Captain", portrait: "img/captain.png", side: "right", text: "Then we sail now." }],
    choices: [{ text: "Sail", value: "sail" }, "Wait"],
    onType: function (letter) { blip.play(); },
});

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

GameUI.extend(function (ui, core) {

    // *** NAMED NUMBERS AND NAMES:

    const SCREEN_NAME = "dialogue";
    const WHERE = "ui.dialogue()";
    const OPTIONS = { name: "", portrait: "", text: "", choices: [], speed: 45, side: "left", pauses: true, onType: null };
    const PAGE_KEYS = ["name", "portrait", "side", "text"];
    const CHOICE_KEYS = ["text", "value"];
    const SIDES = ["left", "right"];

    const PANEL_MAX_WIDTH = 1100;
    const PANEL_PADDING = 28;
    const PANEL_ROUND = 16;
    const PANEL_BORDER = 1;
    const PART_GAP = 24; // between the portrait, the text and the column of the choices
    const PORTRAIT_SIZE = 120;
    const PORTRAIT_ROUND = 12;
    const NAME_FONT_SIZE = 24;
    const NAME_LINE_HEIGHT = 1.25;
    const NAME_GAP = 6; // between the name and the text
    const TEXT_FONT_SIZE = 26;
    const TEXT_LINE_HEIGHT = 1.4;
    const TEXT_LINES = 4; // the lines a page shows; a longer page scrolls
    const HINT_FONT_SIZE = 18;
    const HINT_BOTTOM = 4; // the hint sits in the bottom padding of the box
    const HINT_MARK = " ▸"; // texts.next + " ▸"
    const CHOICE_WIDTH = 300;
    const CHOICE_MIN_HEIGHT = 52; // GameUI.DESIGN_BUTTON_PX: the size uiScale "auto" makes a finger wide
    const CHOICE_PADDING = [16, 10];
    const CHOICE_GAP = 10;
    const MIN_TEXT_WIDTH = 360; // narrower than this beside the choices: the choices go under the text
    const ORDER_LEFT = -1; // the CSS order of the portrait: before the text...
    const ORDER_RIGHT = 2; // ...or after the text and the column of the choices
    const MIN_TICK_MS = 16;
    const MAX_STEP_MS = 100; // a late timer (a stall of the page) types at most this much more at once
    const CHAIN_MS = 100; // a dialogue opened this soon after another one closed does not fade in
    const LIVE_DELAY_MS = 100; // a new live region is filled this late (WHY: a reader misses a region filled as it is made)
    const FADE_MOTION = "opacity 0.2s ease-out";
    const FADE_CLASS = "game-ui-fade-in"; // the fade of the core (GameUI.LAYER_CSS): none with reduced motion
    const TEXT_LINE_PX = TEXT_FONT_SIZE * TEXT_LINE_HEIGHT;
    // The last line of a page that goes on below fades out (a sign that a press shows more)
    const MORE_MASK = "linear-gradient(to bottom, #000 calc(100% - " + TEXT_LINE_PX + "px), transparent)";
    const WHITE_SPACE = /\s/;

    // *** PRIVATE VARIABLES:

    let session = null; // the open dialogue: one at a time
    let lastClosedAt = -Infinity;

    // *** PRIVATE FUNCTIONS: THE OPTIONS

    const showValue = function (value) {
        try {
            const text = JSON.stringify(value);
            return (text === undefined) ? String(value) : text;
        } catch (error) {
            return String(value);
        }
    };

    const isText = function (value) {
        return typeof value === "string" || typeof value === "number";
    };

    const textOf = function (value, where) {
        if (value === undefined || value === null) return "";
        if (!isText(value)) core.fail(where, "a text must be a string, not " + showValue(value));
        return String(value);
    };

    const sideOf = function (side, where) {
        if (SIDES.includes(side)) return side;
        core.warn(where, "side: " + showValue(side) + " is not \"left\" or \"right\"; \"left\" is taken");
        return "left";
    };

    // A page is a text or { name, portrait, side, text }. WHY a page with its own name has no portrait of the
    // dialogue: it is another speaker, and the face of the first one would be wrong next to their name.
    const pageOf = function (page, base) {
        if (isText(page)) return { name: base.name, portrait: base.portrait, side: base.side, text: String(page) };
        if (!page || typeof page !== "object" || Array.isArray(page)) {
            core.fail(WHERE, "a page is a text or { name, portrait, side, text }, not " + showValue(page));
        }
        core.check(WHERE + ": a page", page, PAGE_KEYS);
        const isOtherSpeaker = (page.name !== undefined);
        const ownPortrait = (page.portrait !== undefined) ? textOf(page.portrait, WHERE + ": portrait") : null;
        return {
            name: isOtherSpeaker ? textOf(page.name, WHERE + ": name") : base.name,
            portrait: (ownPortrait !== null) ? ownPortrait : (isOtherSpeaker ? "" : base.portrait),
            side: (page.side !== undefined) ? sideOf(page.side, WHERE + ": a page") : base.side,
            text: textOf(page.text, WHERE + ": text"),
        };
    };

    const pagesOf = function (text, base) {
        const list = Array.isArray(text) ? text : [textOf(text, WHERE + ": text")];
        const pages = list.map(function (page) { return pageOf(page, base); });
        return pages.length ? pages : [pageOf("", base)];
    };

    // A choice is a text or { text, value }; the value is the text when it is not given
    const choiceOf = function (choice) {
        if (isText(choice)) return { text: String(choice), value: String(choice) };
        if (!choice || typeof choice !== "object" || Array.isArray(choice)) {
            core.fail(WHERE, "a choice is a text or { text, value }, not " + showValue(choice));
        }
        core.check(WHERE + ": a choice", choice, CHOICE_KEYS);
        const text = textOf(choice.text, WHERE + ": a choice");
        if (!text) core.fail(WHERE, "a choice needs a text: " + showValue(choice));
        return { text: text, value: ("value" in choice) ? choice.value : text };
    };

    const readSpeed = function (speed) {
        if (typeof speed === "number" && speed >= 0 && Number.isFinite(speed)) return speed;
        return core.fail(WHERE, "speed is letters per second (0: the whole text at once), not " + showValue(speed));
    };

    // The resolved options of one dialogue (it throws before anything opens)
    const makeSession = function (given) {
        const options = Object.assign({}, OPTIONS);
        Object.keys(OPTIONS).forEach(function (key) {
            if (given[key] !== undefined) options[key] = given[key];
        });
        if (!Array.isArray(options.choices)) core.fail(WHERE, "choices must be an array, not " + showValue(options.choices));
        if (options.onType !== null && typeof options.onType !== "function") {
            core.fail(WHERE, "onType must be a function (letter), not " + showValue(options.onType));
        }
        const base = {
            name: textOf(options.name, WHERE + ": name"),
            portrait: textOf(options.portrait, WHERE + ": portrait"),
            side: sideOf(options.side, WHERE),
        };
        const pages = pagesOf(options.text, base);
        return {
            pages: pages,
            choices: options.choices.map(choiceOf),
            speed: readSpeed(options.speed),
            pauses: !!options.pauses,
            onType: options.onType,
            label: base.name || pages[0].name,
            hasNames: pages.some(function (page) { return !!page.name; }),
            resolve: null,
            screen: null,
            view: null,
            pageIndex: 0,
            letters: [],
            shown: 0, // the letters typed on the page
            elapsed: 0, // ms of typing on the page (only while the dialogue is the top screen)
            lastStepAt: 0,
            tickMs: 0,
            stopTimer: null,
            cancelAnnounce: null,
            isPageDone: false,
            choicesShownAt: 0,
            isFinished: false,
        };
    };

    // *** PRIVATE FUNCTIONS: THE STATE

    const pageNow = function (current) {
        return current.pages[current.pageIndex];
    };

    const isLastPage = function (current) {
        return current.pageIndex === current.pages.length - 1;
    };

    const hasChoices = function (current) {
        return current.choices.length > 0;
    };

    const isDialogueOnTop = function () {
        const top = ui.top();
        return !!top && top.name === SCREEN_NAME;
    };

    // The end of a dialogue, once: its promise gets its result. isLayerGone: ui.detach() takes the screen with it.
    const finish = function (current, result, isLayerGone) {
        if (current.isFinished) return;
        current.isFinished = true;
        stopTyping(current);
        if (current.cancelAnnounce) current.cancelAnnounce();
        if (session === current) session = null;
        lastClosedAt = performance.now();
        if (!isLayerGone && ui.isOpen(SCREEN_NAME)) ui.close(SCREEN_NAME);
        current.resolve(result);
    };

    // *** PRIVATE FUNCTIONS: THE LAYOUT

    // The part of uiFactor() the core gives the content box. WHY: its scale is capped so its children stay in the
    // room: the room of the dialogue fills the content box, so the core gives 1 and the box takes the factor itself,
    // from its bottom; a factor under 1 (uiScale: 0.8) is never capped up, so the core keeps that one.
    const contentScaleOf = function () {
        return Math.min(core.uiFactor(), 1);
    };

    // In % of the content box: never stale when the core lays the screen out before core.onPlace() runs
    const placeRoom = function (room) {
        const size = 100 / contentScaleOf();
        const offset = (100 - size) / 2;
        room.props({ left: offset + "%", top: offset + "%", width: size + "%", height: size + "%" });
    };

    // The size of the room in its own px (the content box, the stage without the safe area, before the core's scale)
    const roomSizeOf = function () {
        const safe = core.safeArea;
        const contentScale = contentScaleOf();
        return {
            width: Math.max(0, ui.width - safe.left - safe.right) / contentScale,
            height: Math.max(0, ui.height - safe.top - safe.bottom) / contentScale,
        };
    };

    // The box at the factor of the parts; smaller when it would be taller than the room. WHY: a narrow box with its
    // choices under the text grew taller than a short stage at uiScale 2 (never under the design size).
    const layoutView = function (current) {
        const view = current.view;
        if (!view) return;
        const scale = core.uiFactor() / contentScaleOf();
        placeRoom(view.room);
        layoutPanel(current, scale);
        const fitScale = fitScaleOf(view);
        if (scale > 1 && fitScale < scale) layoutPanel(current, Math.max(1, fitScale));
    };

    // The box at a scale: as wide as the room allows after the scale, centered, scaled from its bottom
    const layoutPanel = function (current, scale) {
        const view = current.view;
        const room = roomSizeOf();
        const margin = core.options.hudMargin;
        const panelWidth = Math.max(0, Math.min(PANEL_MAX_WIDTH, (room.width - 2 * margin) / scale));
        view.panel.props({ left: (room.width - panelWidth) / 2, width: panelWidth });
        view.panel.bottom = margin;
        view.panel.css = { transform: (scale === 1) ? "" : "scale(" + scale + ")" };
        layoutParts(current, panelWidth - 2 * (PANEL_PADDING + PANEL_BORDER));
    };

    // The largest scale at which the box fits the height of the room (offsetHeight: before the scale)
    const fitScaleOf = function (view) {
        const height = view.panel.elem.offsetHeight;
        if (!height) return Infinity;
        return (roomSizeOf().height - 2 * core.options.hudMargin) / height;
    };

    // The width of the text beside the portrait and, on the last page, the column of the choices (WHY reserved while
    // the last page types: the text must not wrap again when the choices come)
    const layoutParts = function (current, innerWidth) {
        const view = current.view;
        const portraitPart = pageNow(current).portrait ? PORTRAIT_SIZE + PART_GAP : 0;
        const choicesPart = CHOICE_WIDTH + PART_GAP;
        current.choicesAtRight = (innerWidth - portraitPart - choicesPart >= MIN_TEXT_WIDTH);
        const reservesRight = isLastPage(current) && hasChoices(current) && current.choicesAtRight;
        view.rightColumn.visible = reservesRight ? 1 : 0;
        view.press.width = Math.max(0, innerWidth - portraitPart - (reservesRight ? choicesPart : 0));
        const isMisplaced = view.buttons.length > 0 && view.buttonsAtRight !== current.choicesAtRight;
        if (isMisplaced) showChoices(current); // a turned phone: the choices go beside or under the text
    };

    // *** PRIVATE FUNCTIONS: PAINT

    const paintSpeaker = function (current) {
        const view = current.view;
        const page = pageNow(current);
        view.name.plainText = page.name;
        view.name.visible = current.hasNames ? 1 : 0;
        view.portrait.visible = page.portrait ? 1 : 0;
        view.portrait.css = { order: (page.side === "right") ? ORDER_RIGHT : ORDER_LEFT };
        if (!page.portrait || view.portraitSource === page.portrait) return;
        view.portraitSource = page.portrait;
        view.portrait.load(page.portrait);
    };

    // The typed letters, and the rest of the page in its place, hidden. WHY: a word typed at the end of a line must not
    // jump to the next line when it grows. followsTyping: the last typed line stays in view (not after a skip: the
    // player reads on from where the typing was).
    const paintText = function (current, followsTyping) {
        const view = current.view;
        view.typed.textContent = current.letters.slice(0, current.shown).join("");
        view.rest.textContent = current.letters.slice(current.shown).join("");
        if (followsTyping) keepTypedEndInView(view);
        paintMore(view);
    };

    const hasMoreBelow = function (view) {
        const windowElement = view.textWindow.elem;
        return windowElement.scrollTop + windowElement.clientHeight < windowElement.scrollHeight - 1;
    };

    const paintMore = function (view) {
        const mask = hasMoreBelow(view) ? MORE_MASK : "";
        view.textWindow.css = { maskImage: mask, webkitMaskImage: mask };
    };

    // A press on a whole page that goes on below: the next lines (one line stays, to read on). false: it is at its end.
    const scrollOn = function (current) {
        const view = current.view;
        if (!hasMoreBelow(view)) return false;
        view.textWindow.elem.scrollTop += view.textWindow.elem.clientHeight - TEXT_LINE_PX;
        paintMore(view);
        paintEnd(current);
        return true;
    };

    // A page longer than its lines scrolls: the last typed line stays in view (offsets: not changed by the scale).
    // WHY whole lines: the box of a span ends above the bottom of its line (the half of the line height around it).
    const keepTypedEndInView = function (view) {
        const windowElement = view.textWindow.elem;
        if (windowElement.scrollHeight <= windowElement.clientHeight) return;
        const typedEnd = view.typed.offsetTop + view.typed.offsetHeight;
        const typedBottom = view.text.elem.offsetTop + Math.ceil(typedEnd / TEXT_LINE_PX) * TEXT_LINE_PX;
        const overflow = Math.min(typedBottom, windowElement.scrollHeight) - (windowElement.scrollTop + windowElement.clientHeight);
        if (overflow > 0) windowElement.scrollTop += overflow;
    };

    // The whole page at once for a screen reader (the name first, when the page has one)
    const announce = function (current) {
        const view = current.view;
        const page = pageNow(current);
        const words = page.name ? page.name + ": " + page.text : page.text;
        if (current.cancelAnnounce) current.cancelAnnounce();
        current.cancelAnnounce = null;
        if (!view.isLiveNew) {
            view.live.plainText = words;
            return;
        }
        view.live.plainText = "";
        current.cancelAnnounce = core.after(LIVE_DELAY_MS, function () {
            view.isLiveNew = false;
            if (current.view === view) view.live.plainText = words;
        });
    };

    // The page is shown whole: the hint, or the choices after the last page (WHY only at its end: a keyboard or a pad
    // reaches the lines below only by a press on the box, and the focus goes to the choices)
    const paintEnd = function (current) {
        const view = current.view;
        const endsWithChoices = isLastPage(current) && hasChoices(current);
        const isMore = hasMoreBelow(view);
        const isSeen = current.isPageDone && !isMore;
        view.hint.opacity = (current.isPageDone && (isMore || !endsWithChoices)) ? 1 : 0;
        const isChoiceTime = endsWithChoices && (isSeen || current.choicesShownAt > 0);
        if (!isChoiceTime || view.buttons.length) return;
        showChoices(current);
        layoutView(current); // WHY: the box grew; it must still fit the room
    };

    // *** PRIVATE FUNCTIONS: THE CHOICES

    // WHY a guard: the Enter mashed to skip the typing must not pick the first choice the moment it appears
    const canPickChoice = function (current) {
        if (current.isFinished || !isDialogueOnTop()) return false;
        return performance.now() - current.choicesShownAt >= GameUI.PRESS_GUARD_MS;
    };

    const pickChoice = function (current, choice) {
        if (current.isFinished) return;
        core.emit("press", choice, current.screen);
        finish(current, choice.value);
    };

    // A SmartButton of the theme; a long text wraps (WHY: SmartButton keeps one line, and a choice is never cut)
    const makeChoiceButton = function (current, choice) {
        const button = core.make(SmartButton, SmartButtonDefaults, core.buttonParams({
            text: choice.text,
            width: "100%",
            height: "auto",
            css: { minHeight: CHOICE_MIN_HEIGHT + "px" },
            style: { layout: { padding: CHOICE_PADDING } },
            onBeforeClick: function () { return canPickChoice(current); },
            onClick: function () { pickChoice(current, choice); },
        }));
        if (button.label) button.label.css = { whiteSpace: "normal", textAlign: "center" };
        return button;
    };

    const removeChoiceButtons = function (view) {
        view.buttons.forEach(function (button) { button.remove(); });
        view.buttons = [];
    };

    // The choices beside the text (or under it when there is no room), the first one focused. Made again when the room
    // changes its mind (the focused choice stays).
    const showChoices = function (current) {
        const view = current.view;
        const focusIndex = Math.max(0, view.buttons.findIndex(function (button) { return button.elem === document.activeElement; }));
        if (!current.choicesShownAt) current.choicesShownAt = performance.now();
        removeChoiceButtons(view);
        const column = current.choicesAtRight ? view.rightColumn : view.underColumn;
        view.rightColumn.visible = current.choicesAtRight ? 1 : 0;
        view.underColumn.visible = current.choicesAtRight ? 0 : 1;
        view.buttons = createIn(column, function () {
            return current.choices.map(function (choice) { return makeChoiceButton(current, choice); });
        });
        view.buttonsAtRight = current.choicesAtRight;
        column.elem.classList.add(FADE_CLASS);
        // WHY out of the Tab order: only the choices end the dialogue now
        view.press.tabIndex = -1;
        view.press.role = "";
        view.press.aria = { label: "" };
        if (isDialogueOnTop()) core.focus(view.buttons[focusIndex]);
    };

    // *** PRIVATE FUNCTIONS: TYPING

    const stopTyping = function (current) {
        if (current.stopTimer) current.stopTimer();
        current.stopTimer = null;
    };

    // Up to count letters; onType for every one that is not a space (a sound)
    const typeUpTo = function (current, count) {
        while (current.shown < count && !current.isFinished) {
            const letter = current.letters[current.shown];
            current.shown++;
            if (!WHITE_SPACE.test(letter)) core.call(WHERE + ": onType", current.onType, letter);
        }
        if (!current.isFinished) paintText(current, true);
    };

    // WHY the time, not one letter a tick: a late timer must not slow the speed down. WHY only on top: under a screen
    // of the game (its pause) or in a hidden tab, nobody reads it.
    const typeStep = function (current) {
        const now = performance.now();
        const step = Math.min(now - current.lastStepAt, current.tickMs + MAX_STEP_MS);
        current.lastStepAt = now;
        if (!isDialogueOnTop() || document.hidden) return;
        current.elapsed += step;
        const count = Math.min(current.letters.length, 1 + Math.floor(current.elapsed * current.speed / 1000));
        typeUpTo(current, count);
        if (!current.isFinished && current.shown >= current.letters.length) endPage(current);
    };

    const startTyping = function (current) {
        stopTyping(current);
        current.tickMs = Math.max(MIN_TICK_MS, 1000 / current.speed);
        current.lastStepAt = performance.now();
        current.stopTimer = core.every(current.tickMs, function () { typeStep(current); });
        typeStep(current);
    };

    // The page shown whole (the end of its typing, or a press): no onType for the letters it skipped
    const endPage = function (current) {
        stopTyping(current);
        current.shown = current.letters.length;
        current.isPageDone = true;
        paintText(current, false);
        paintEnd(current);
    };

    const startPage = function (current, index) {
        const view = current.view;
        current.pageIndex = index;
        current.letters = Array.from(pageNow(current).text); // WHY Array.from: a letter outside the BMP is one letter
        current.shown = 0;
        current.elapsed = 0;
        current.isPageDone = false;
        paintSpeaker(current);
        layoutView(current);
        view.textWindow.elem.scrollTop = 0;
        paintText(current, false);
        paintEnd(current);
        announce(current);
        if (current.speed === 0 || !current.letters.length) {
            endPage(current);
            return;
        }
        startTyping(current);
    };

    // *** PRIVATE FUNCTIONS: A PRESS

    const press = function (current) {
        if (current.isFinished || !isDialogueOnTop()) return;
        if (!current.isPageDone) {
            endPage(current);
            return;
        }
        if (scrollOn(current)) return;
        if (isLastPage(current) && hasChoices(current)) {
            // WHY: only a choice ends it; the focus goes back to them (it came back to the box from a screen over it)
            if (current.view.buttons.length) core.focus(current.view.buttons[0]);
            return;
        }
        core.emit("press", { text: ui.texts.next }, current.screen);
        if (!isLastPage(current)) startPage(current, current.pageIndex + 1);
        else finish(current, undefined);
    };

    const isPressKey = function (key) {
        return key === "Enter" || key === " ";
    };

    // A (the pad sends Enter), Enter, Space on the box. The core keeps a repeated key and the first 200 ms from it.
    const onPressKey = function (current, event) {
        if (!isPressKey(event.key)) return;
        event.preventDefault();
        if (event.repeat) return;
        press(current);
    };

    // WHY a fade only for the first one: await ui.dialogue(a); await ui.dialogue(b); must not blink between the two
    const skipFadeAfterAnother = function (screenElement) {
        if (performance.now() - lastClosedAt > CHAIN_MS) return;
        screenElement.classList.remove(FADE_CLASS);
    };

    // *** OBJECT VIEW: made by every build (an open, ui.refresh(), ui.setLanguage())

    const makeView = function (current, contentBox) {
        const theme = core.theme;
        const view = { buttons: [], buttonsAtRight: false, portraitSource: "", isLiveNew: true };

        // BOX: THE ROOM: the content box at the design size of the box (placeRoom)
        view.room = startBox(0, 0, "100%", "100%", { color: "transparent" });
        view.room.position = "absolute";

            // GROUP: THE BOX, at the bottom of the room, scaled from its bottom (layoutView)
            view.panel = VGroup({
                width: PANEL_MAX_WIDTH,
                height: "auto",
                align: "left top",
                gap: PART_GAP,
                padding: PANEL_PADDING,
                color: theme.panel,
                border: PANEL_BORDER,
                borderColor: theme.panelEdge,
                round: PANEL_ROUND,
                clipContent: 0, // WHY: the ring and a pressed choice are not cut
            });
            view.panel.elem.classList.add("game-ui-dialogue");
            view.panel.css = { transformOrigin: "50% 100%" };

                // GROUP: THE ROW: the portrait, the text, the column of the choices
                view.row = HGroup({ width: "100%", height: "auto", align: "left top", gap: PART_GAP, clipContent: 0 });

                    // ICON: THE PORTRAIT (its side: the CSS order)
                    view.portrait = Icon(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE, { round: PORTRAIT_ROUND, color: theme.track });
                    view.portrait.alt = "";
                    view.portrait.imageFit = "cover";
                    view.portrait.shrink = 0;
                    view.portrait.elem.classList.add("game-ui-dialogue-portrait");

                    // GROUP: THE TEXT: the item that takes the focus and the presses while the pages run
                    view.press = VGroup({ width: 0, height: "auto", align: "left top", gap: NAME_GAP, clipContent: 0 });
                    view.press.role = "button";
                    view.press.tabIndex = 0;
                    view.press.aria = { label: ui.texts.next };
                    // WHY important: the ring of the layer is !important; the whole box ringed while it reads is noise
                    view.press.elem.style.setProperty("outline", "none", "important");

                        // LABEL: THE NAME
                        view.name = Label({
                            width: "100%",
                            height: NAME_FONT_SIZE * NAME_LINE_HEIGHT,
                            fontSize: NAME_FONT_SIZE,
                            lineHeight: String(NAME_LINE_HEIGHT),
                            bold: 1,
                            textColor: theme.accent,
                        });
                        view.name.aria = { hidden: true };
                        view.name.elem.classList.add("game-ui-dialogue-name");

                        // GROUP: THE WINDOW OF THE TEXT: four lines; a longer page scrolls
                        view.textWindow = VGroup({ width: "100%", height: TEXT_FONT_SIZE * TEXT_LINE_HEIGHT * TEXT_LINES, align: "left top" });

                            // LABEL: THE TEXT: the typed letters, then the rest of the page hidden in its place
                            view.text = Label({ width: "100%", fontSize: TEXT_FONT_SIZE, lineHeight: String(TEXT_LINE_HEIGHT), textColor: theme.text });
                            view.text.css = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" };
                            view.text.shrink = 0; // WHY: a flex item shrinks to its window, and a long page was cut, not scrolled
                            view.text.aria = { hidden: true };
                            view.text.elem.classList.add("game-ui-dialogue-text");

                        endGroup();
                        view.textWindow.scrollY = 1;

                    endGroup();

                    // GROUP: THE CHOICES BESIDE THE TEXT
                    view.rightColumn = VGroup({ width: CHOICE_WIDTH, height: "auto", align: "center top", gap: CHOICE_GAP, clipContent: 0 });
                    endGroup();
                    view.rightColumn.css = { order: 1, alignSelf: "center" };

                endGroup();

                // GROUP: THE CHOICES UNDER THE TEXT (a narrow box)
                view.underColumn = VGroup({ width: "100%", height: "auto", align: "center top", gap: CHOICE_GAP, clipContent: 0 });
                endGroup();

                // LABEL: THE HINT "Next ▸", in the bottom right corner
                view.hint = Label({ fontSize: HINT_FONT_SIZE, textColor: theme.textSoft, opacity: 0 });
                view.hint.plainText = ui.texts.next + HINT_MARK;
                view.hint.position = "absolute";
                view.hint.right = PANEL_PADDING;
                view.hint.bottom = HINT_BOTTOM;
                view.hint.aria = { hidden: true };
                view.hint.elem.classList.add("game-ui-dialogue-hint");
                if (!core.reducedMotion()) view.hint.setMotion(FADE_MOTION);

                // LABEL: THE LIVE COPY of the page, for a screen reader (visually hidden)
                view.live = Label({ width: 1, height: 1 });
                view.live.position = "absolute";
                view.live.css = { clipPath: "inset(50%)", whiteSpace: "nowrap" };
                view.live.aria = { live: "polite", atomic: true };
                view.live.elem.classList.add("game-ui-dialogue-live");

            endGroup();

        endBox();

        // The typed part and the rest (plain text nodes: a text of the game is never HTML)
        view.typed = document.createElement("span");
        view.typed.className = "game-ui-dialogue-typed";
        view.rest = document.createElement("span");
        view.rest.style.visibility = "hidden";
        view.text.elem.append(view.typed, view.rest);

        view.rightColumn.visible = 0;
        view.underColumn.visible = 0;

        // *** INIT: a press anywhere. WHY on the screen: its cover (the whole stage, also the safe area) is a sibling of
        // the content box, so its clicks bubble only to their parent. The room's listeners go with the room.
        const screenElement = contentBox.elem.parentElement;
        view.room.listenTo(screenElement, "click", function () { press(current); });
        // WHY: a press on the cover must not take the focus off the box (Enter and A would reach nothing after it)
        view.room.listenTo(screenElement, "mousedown", function (self, event) { event.preventDefault(); });
        view.press.on("keydown", function (self, event) { onPressKey(current, event); });
        // A wheel or a drag on a long page: the sign of more text, and the choices at its end
        view.textWindow.on("scroll", function () {
            paintMore(view);
            if (current.view === view && !current.isFinished) paintEnd(current);
        });
        return view;
    };

    // The view of a dialogue: a new one starts its first page; one made again (ui.setLanguage()) goes on where it was
    const buildDialogue = function (current, contentBox) {
        const isFirstBuild = !current.view;
        current.view = makeView(current, contentBox);
        if (isFirstBuild) {
            skipFadeAfterAnother(contentBox.elem.parentElement);
            startPage(current, 0);
            return;
        }
        paintSpeaker(current);
        layoutView(current);
        paintText(current, false);
        paintEnd(current);
        announce(current);
    };

    const registerScreen = function (current) {
        ui.screen(SCREEN_NAME, function (box) { buildDialogue(current, box); }, {
            label: current.label,
            cover: "transparent",
            pauses: current.pauses,
            back: false,
            overlay: true,
            onClose: function () { finish(current, null); },
        });
    };

    // *** PUBLIC FUNCTIONS:

    // ui.dialogue(options) -> Promise: the value of the choice (or its text), undefined (no choices), null (closed by
    // the code). Another dialogue open now ends with null first.
    ui.dialogue = function (options) {
        const given = (options === undefined) ? {} : options;
        if (!given || typeof given !== "object" || Array.isArray(given)) {
            core.fail(WHERE, "give the options { name, portrait, text, choices, speed, side, pauses, onType }, not " + showValue(options));
        }
        core.check(WHERE, given, OPTIONS);
        const current = makeSession(given);
        const promise = new Promise(function (resolve) { current.resolve = resolve; });
        if (session) finish(session, null);
        session = current;
        registerScreen(current);
        current.screen = ui.open(SCREEN_NAME, given);
        // WHY: a detached layer opens nothing, and a build that threw closed its screen without onClose
        if (!current.isFinished && !ui.isOpen(SCREEN_NAME)) finish(current, null, true);
        return promise;
    };

    // *** OBJECT INIT CODE:

    core.onPlace(function () {
        if (session) layoutView(session);
    });

    // WHY: ui.detach() closes no screen (no onClose): an open dialogue still gives null
    core.onDetach(function () {
        if (session) finish(session, null, true);
    });

});

// The objects of basic.js and the components of the page (WHY getters: the page may load them after this file)
GameUI.kit = {
    get Box() { return (typeof Box !== "undefined") ? Box : undefined; },
    get Label() { return (typeof Label !== "undefined") ? Label : undefined; },
    get Button() { return (typeof Button !== "undefined") ? Button : undefined; },
    get Icon() { return (typeof Icon !== "undefined") ? Icon : undefined; },
    get Input() { return (typeof Input !== "undefined") ? Input : undefined; },
    get HGroup() { return (typeof HGroup !== "undefined") ? HGroup : undefined; },
    get VGroup() { return (typeof VGroup !== "undefined") ? VGroup : undefined; },
    get endGroup() { return (typeof endGroup !== "undefined") ? endGroup : undefined; },
    get startBox() { return (typeof startBox !== "undefined") ? startBox : undefined; },
    get endBox() { return (typeof endBox !== "undefined") ? endBox : undefined; },
    get createIn() { return (typeof createIn !== "undefined") ? createIn : undefined; },
    get Black() { return (typeof Black !== "undefined") ? Black : undefined; },
    get White() { return (typeof White !== "undefined") ? White : undefined; },
    get Alpha() { return (typeof Alpha !== "undefined") ? Alpha : undefined; },
    get basic() { return (typeof basic !== "undefined") ? basic : undefined; },
    get SmartButton() { return (typeof SmartButton !== "undefined") ? SmartButton : undefined; },
    get SmartButtonDefaults() { return (typeof SmartButtonDefaults !== "undefined") ? SmartButtonDefaults : undefined; },
    get Slider() { return (typeof Slider !== "undefined") ? Slider : undefined; },
    get SliderDefaults() { return (typeof SliderDefaults !== "undefined") ? SliderDefaults : undefined; },
    get Toggle() { return (typeof Toggle !== "undefined") ? Toggle : undefined; },
    get ToggleDefaults() { return (typeof ToggleDefaults !== "undefined") ? ToggleDefaults : undefined; },
};
window.GameUI = GameUI;
GameUI.bundled = false;
})();
