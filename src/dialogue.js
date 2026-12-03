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
