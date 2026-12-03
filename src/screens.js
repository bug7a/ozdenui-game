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
