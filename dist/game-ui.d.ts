/* Bismillah */

/*

game-ui.d.ts - OzdenUI Game v0.1 (the TypeScript types of the whole public API; the build makes dist/game-ui.d.ts (export =) and dist/game-ui.d.mts (export default) from it)

The types of the API as src/ implements it (_notes-v0.1-spec.md, section 3): GameUI and its names, the options of
attach(), ui and its methods, the screens, the ready screens and their items, the settings rows, confirm, the parts,
ui.hud with its makers and the objects they return, the dialogue, the events, the themes and the texts, GameUI.kit
(the objects of basic.js, typed loosely) and GameUICore (the toolbox of GameUI.extend()).
- A classic <script> (dist/game-ui.js, the CDN): the global GameUI, and its types as GameUI.UI, GameUI.MenuOptions...
  (/// <reference types="ozdenui-game" />, or this file in the "files" of a tsconfig).
- A module: import GameUI from "ozdenui-game" (or import { GameUI } from "ozdenui-game").
- Every option and method has a one-line comment: the editor shows it. test/run.js types checks that every name here
  is there at run time and that every public name at run time is here.

USAGE:
const ui: GameUI.UI = GameUI.attach(canvas, { width: 1280, height: 720 });
const hull: GameUI.HudBar = ui.hud.bar({ label: "HULL" });

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

declare global {

    namespace GameUI {

        // *** SMALL TYPES

        /** A function that removes what it was given for (a listener, a timer) */
        type Remover = () => void;

        /** A value, or a function of the data of the screen that gives it (asked at every open) */
        type Dynamic<T, D = any> = T | ((data: D) => T);

        /** A text of the game: shown as plain text, never as HTML */
        type Text = string | number;

        /** A corner of the HUD */
        type Corner = "top-left" | "top" | "top-right" | "left" | "right" | "bottom-left" | "bottom" | "bottom-right";

        /** The input used last: the mouse, a touch, the keyboard or a gamepad */
        type InputMode = "mouse" | "touch" | "keys" | "pad";

        /** The two looks of the layer */
        type ThemeName = "dark" | "light";

        /** The languages of the built-in texts ("tr" when <html lang> starts with tr, else "en") */
        type Language = "en" | "tr" | (string & {});

        /** What attach() follows: an element, a CSS selector, a function that gives the element, or an engine object */
        type AttachTarget = Element | string | (() => Element | null | undefined) | EngineObject;

        /** An object of an engine with its canvas: a Phaser.Game, a PixiJS Application (canvas), a three.js renderer (domElement) */
        type EngineObject = { readonly canvas?: Element | null } | { readonly domElement?: Element | null };

        /** A point in px */
        interface Point {
            /** From the left */
            x: number;
            /** From the top */
            y: number;
        }

        // *** THE OBJECTS OF BASIC.JS (typed loosely: every prop of basic.js is there)

        /** The params of an object of basic.js (left, top, width, height, color, textColor, css...) */
        type KitParams = { [name: string]: any };

        /** An object of basic.js (a Box, a Label, a group, a component): its DOM element is elem */
        interface KitObject {
            /** The DOM element of the object */
            elem: HTMLElement;
            /** Shown (1) or hidden (0) */
            visible: number | boolean;
            /** Removes the object and every object in it */
            remove(): void;
            /** Listens to an event of the element; returns a function that removes the listener */
            on(name: string, fn: (self: KitObject, event: Event) => void): Remover;
            /** Every other prop of basic.js (left, top, width, height, color, text, css...) */
            [name: string]: any;
        }

        /** A Box of basic.js */
        type Box = KitObject;
        /** A Label of basic.js (its text is plain text with plainText) */
        type Label = KitObject;
        /** A SmartButton of the kit (comp/smart-button.js) */
        type SmartButton = KitObject;
        /** A Slider of the kit (comp/slider.js) */
        type Slider = KitObject;
        /** A Toggle of the kit (comp/toggle.js) */
        type Toggle = KitObject;

        /** A maker of basic.js: (left, top, width, height, params) or (params) */
        type KitMaker = (...args: any[]) => KitObject;

        /** GameUI.kit: the objects of basic.js and the components of the bundle, for a screen of your own */
        interface Kit {
            /** A Box (the only object that holds others) */
            Box: KitMaker;
            /** A Label: a text */
            Label: KitMaker;
            /** A Button of basic.js */
            Button: KitMaker;
            /** An Icon: a picture */
            Icon: KitMaker;
            /** An Input: a field to write in */
            Input: KitMaker;
            /** A row (flexbox); ends with endGroup() */
            HGroup: KitMaker;
            /** A column (flexbox); ends with endGroup() */
            VGroup: KitMaker;
            /** Ends the last HGroup / VGroup */
            endGroup(): KitObject;
            /** Starts a Box that holds the objects made after it; ends with endBox() */
            startBox: KitMaker;
            /** Ends the last startBox() */
            endBox(): KitObject;
            /** Makes objects in that box: fn runs with the box as the container; returns what fn returns */
            createIn<T>(box: KitObject, fn: () => T): T;
            /** Black with an alpha (0 ... 1) */
            Black(alpha?: number): string;
            /** White with an alpha (0 ... 1) */
            White(alpha?: number): string;
            /** A color with an alpha (0 ... 1) */
            Alpha(color: string, alpha: number): string;
            /** The basic object of basic.js (basic.storage, basic.isMobile()...) */
            basic: any;
            /** A SmartButton of the kit */
            SmartButton(params?: KitParams): SmartButton;
            /** The defaults of SmartButton (its param names) */
            SmartButtonDefaults: KitParams;
            /** A Slider of the kit */
            Slider(params?: KitParams): Slider;
            /** The defaults of Slider */
            SliderDefaults: KitParams;
            /** A Toggle of the kit */
            Toggle(params?: KitParams): Toggle;
            /** The defaults of Toggle */
            ToggleDefaults: KitParams;
        }

        // *** THE LOOKS AND THE TEXTS

        /** The color tokens of a theme (ui.theme; the colors option changes any of them) */
        interface Theme {
            /** The text */
            text: string;
            /** A softer text (the line under a title, a label) */
            textSoft: string;
            /** The panel of a card or a list */
            panel: string;
            /** The edge of a panel */
            panelEdge: string;
            /** The cover of a screen over the game */
            cover: string;
            /** The chip under a part of the HUD */
            hud: string;
            /** The main action, the focus ring, a selected item */
            accent: string;
            /** A text on the accent */
            accentText: string;
            /** A good thing (a full bar, a good notice) */
            good: string;
            /** A bad thing (a low bar, a danger button) */
            bad: string;
            /** The empty part of a bar or a ring */
            track: string;
            /** A button */
            button: string;
            /** The text of a button */
            buttonText: string;
        }

        /** The built-in texts (ui.texts; the texts option changes any of them) */
        interface Texts {
            /** Resume / Devam et */
            resume: string;
            /** Settings / Ayarlar */
            settings: string;
            /** Back / Geri */
            back: string;
            /** Paused / Duraklatıldı (the title of the pause menu) */
            paused: string;
            /** Yes / Evet */
            yes: string;
            /** No / Hayır */
            no: string;
            /** OK / Tamam (a confirm with no: false) */
            ok: string;
            /** On / Açık */
            on: string;
            /** Off / Kapalı */
            off: string;
            /** Full screen / Tam ekran */
            fullscreen: string;
            /** Menu / Menü (the Menu button of the HUD) */
            menu: string;
            /** Are you sure? / Emin misin? (a confirm without a text) */
            sure: string;
            /** Next / Devam (the hint of the dialogue) */
            next: string;
            /** The notice when the browser refused full screen */
            fullscreenRefused: string;
        }

        // *** ATTACH

        /** The options of GameUI.attach() */
        interface AttachOptions {
            /** The design width in px: every size of the UI is in design px (default 1280) */
            width?: number;
            /** The design height in px (default 720) */
            height?: number;
            /** "expand" (default): the stage takes the shape of the target; "contain": the shape of the design, letterboxed */
            fit?: "expand" | "contain";
            /** "auto" (default): the parts grow on a small stage (a phone); a number: that factor; 1: the design size */
            uiScale?: "auto" | number;
            /** "dark" (default) or "light" */
            theme?: ThemeName;
            /** Theme tokens to change (Ex: { accent: "#4FC3F7" }) */
            colors?: Partial<Theme>;
            /** The CSS font family of the layer (default a system UI stack) */
            font?: string;
            /** The language of the built-in texts (default: "tr" for <html lang="tr">, else "en") */
            language?: Language;
            /** Built-in texts to change (Ex: { resume: "Continue" }) */
            texts?: Partial<Texts>;
            /** The name of the game in saved data (default document.title); give it (itch.io changes the path at every upload) */
            id?: string;
            /** A hidden tab pauses the game (reason "hidden") and opens the pause screen (default true) */
            pauseWhenHidden?: boolean;
            /** The nonce of a Content-Security-Policy, for the fallback <style> */
            nonce?: string;
            /** false: the layer never reads a gamepad (default true) */
            gamepad?: boolean;
            /** The last pad unplugged while the game plays opens the pause screen (default true) */
            pauseWhenPadLost?: boolean;
            /** The z-index of the layer (default 1000) */
            zIndex?: number;
            /** The space between the HUD and the edges of the stage, in design px (default 24) */
            hudMargin?: number;
        }

        /** The options of attach() after their defaults (core.options) */
        type ResolvedOptions = Required<AttachOptions>;

        // *** THE SCREENS

        /** The options every screen takes */
        interface ReadyScreenOptions<D = any> {
            /** true (default): Escape / B close it; false: they do nothing; a function: it closes unless it returns false */
            back?: boolean | ((box: Box, data: D) => boolean | void);
            /** Its color over the game (default theme.cover); "transparent": none, but it still keeps the clicks */
            cover?: string;
            /** true: the screen under it stays visible under its cover (default false) */
            overlay?: boolean;
            /** It pauses the game while it is open (default true) */
            pauses?: boolean;
            /** Called after it opened */
            onOpen?: (box: Box, data: D) => void;
            /** Called when it closes */
            onClose?: (box: Box) => void;
        }

        /** The options of ui.screen() */
        interface ScreenOptions<D = any> extends ReadyScreenOptions<D> {
            /** Its name for a screen reader */
            label?: string;
            /** true for a title or a game over: it closes the stack first; Escape and B do nothing there (default false) */
            root?: boolean;
        }

        /** An open screen (ui.open(), ui.top(), the events) */
        interface Screen<D = any> {
            /** Its name */
            name: string;
            /** Its content box: the objects of build are in it */
            box: Box;
            /** The data ui.open() gave */
            data: D;
            /** Its options, with their defaults */
            options: ScreenOptions<D>;
        }

        /** build(box, data) of ui.screen(): makes the objects of the screen in box (at every open) */
        type ScreenBuild<D = any> = (box: Box, data: D) => void;

        // *** THE READY SCREENS

        /** A word of a menu: "resume" (closes it), "back", "settings" (opens ui.settings), "fullscreen" (on / off) */
        type MenuItemWord = "resume" | "back" | "settings" | "fullscreen";

        /** A button of a menu: a word or an object */
        type MenuItem<D = any> = MenuItemWord | MenuItemObject<D>;

        /** A button of a menu */
        interface MenuItemObject<D = any> {
            /** Its text, or a function of the data */
            text?: Dynamic<Text, D>;
            /** Runs on a press; without open (and stay) the screen closes first */
            onClick?: (data: D) => void;
            /** The name of a screen to open over this one, with the same data */
            open?: string;
            /** true: the screen stays and is made again after onClick (Ex: "Buy" in a shop) */
            stay?: boolean;
            /** Asked first (a text, the options of ui.confirm, or true); the item acts only on yes */
            confirm?: string | ConfirmOptions | true;
            /** Not pressable (a boolean or a function of the data) */
            disabled?: Dynamic<boolean, D>;
            /** Shown (a boolean or a function of the data; default true) */
            visible?: Dynamic<boolean, D>;
            /** The look of the main action (the accent) */
            main?: boolean;
            /** The bad color (Ex: "Quit") */
            danger?: boolean;
            /** The focus starts on it */
            focus?: boolean;
        }

        /** The options of ui.menu(): a title, a line of text and a column of buttons */
        interface MenuOptions<D = any> extends ReadyScreenOptions<D> {
            /** The title, or a function of the data */
            title?: Dynamic<Text, D>;
            /** A line under the title (Ex: the score of the run), or a function of the data */
            text?: Dynamic<Text, D>;
            /** The buttons */
            items?: MenuItem<D>[];
            /** The width of the buttons in design px (default 340; a longer text makes the column wider) */
            width?: number;
            /** "center" (default) or "left" (the column at the left third, for a title over art) */
            align?: "center" | "left";
            /** true for a title or a game over: it closes the stack first (default false) */
            root?: boolean;
        }

        /** The options of ui.pauseMenu(): THE pause screen, opened by Escape, Start and the Menu button */
        interface PauseMenuOptions extends ReadyScreenOptions {
            /** Its name (default "pause") */
            name?: string;
            /** The title (default texts.paused) */
            title?: Dynamic<Text>;
            /** A line under the title */
            text?: Dynamic<Text>;
            /** The buttons (default ["resume", "settings"]) */
            items?: MenuItem[];
            /** The width of the buttons in design px (default 340) */
            width?: number;
            /** "center" (default) or "left" */
            align?: "center" | "left";
            /** The corner of the Menu button of the HUD (default "top-right"); false: none */
            button?: Corner | false;
            /** It opens only when this returns true (Ex: not during a cut scene) */
            when?: () => boolean;
        }

        /** The value of a setting */
        type SettingValue = number | boolean | string | null;

        /** The value of an option of a choice */
        type ChoiceValue = string | number | boolean | null;

        /** An option of a choice: a text (its value too) or { value, text } */
        type ChoiceOptionInput = Text | ChoiceOption;

        /** An option of a choice */
        interface ChoiceOption {
            /** Its value */
            value: ChoiceValue;
            /** Its text (default its value) */
            text?: Text;
        }

        /** A row of the settings */
        type SettingsRow = SliderRow | ToggleRow | ChoiceRow | FullscreenRow | ButtonRow | HeadingRow;

        /** A slider row of the settings */
        interface SliderRow {
            /** "slider" */
            type: "slider";
            /** Its name in the saved values and in onChange */
            key: string;
            /** Its text */
            text?: Dynamic<Text>;
            /** Its default (5) */
            value?: number;
            /** Its smallest value (0) */
            min?: number;
            /** Its largest value (10) */
            max?: number;
            /** Its step (1) */
            step?: number;
            /** The text of its value (Ex: v => v * 10 + "%") */
            format?: (value: number) => Text;
        }

        /** An on / off row of the settings */
        interface ToggleRow {
            /** "toggle" */
            type: "toggle";
            /** Its name in the saved values and in onChange */
            key: string;
            /** Its text */
            text?: Dynamic<Text>;
            /** Its default (false; 1 / 0 are taken as true / false) */
            value?: boolean | 0 | 1;
        }

        /** A choice row of the settings: < Normal > */
        interface ChoiceRow {
            /** "choice" */
            type: "choice";
            /** Its name in the saved values and in onChange */
            key: string;
            /** Its text */
            text?: Dynamic<Text>;
            /** Its options: texts or { value, text } */
            options: ChoiceOptionInput[];
            /** Its default (the first option) */
            value?: ChoiceValue;
        }

        /** The full screen row of the settings (not saved; hidden where the browser can not) */
        interface FullscreenRow {
            /** "fullscreen" */
            type: "fullscreen";
            /** Its text (default texts.fullscreen) */
            text?: Dynamic<Text>;
        }

        /** A button row of the settings (the screen stays) */
        interface ButtonRow {
            /** "button" */
            type: "button";
            /** Its text */
            text?: Dynamic<Text>;
            /** Runs on a press, with the data of the screen */
            onClick?: (data: any) => void;
            /** Asked first (a text, the options of ui.confirm, or true) */
            confirm?: string | ConfirmOptions | true;
        }

        /** A heading over a group of rows */
        interface HeadingRow {
            /** "heading" */
            type: "heading";
            /** Its text */
            text?: Dynamic<Text>;
        }

        /** The options of ui.settings(): the settings screen, saved */
        interface SettingsOptions extends ReadyScreenOptions {
            /** Its name (default "settings": the item "settings" opens it) */
            name?: string;
            /** The title (default texts.settings) */
            title?: Dynamic<Text>;
            /** The rows */
            items?: SettingsRow[];
            /** The value of a setting: once for every row at the start, then after every change */
            onChange?: (key: string, value: SettingValue) => void;
            /** false: nothing is saved (default true) */
            save?: boolean;
            /** The key of the saved values (default "settings", under the id of the game) */
            storageKey?: string;
            /** A Back button at the end (default true) */
            backButton?: boolean;
        }

        /** What ui.settings() returns */
        interface Settings {
            /** The name of the screen */
            name: string;
            /** The value of a row */
            get(key: string): SettingValue;
            /** Sets a value (saved, onChange called); returns the value it has now */
            set(key: string, value: SettingValue): SettingValue;
            /** A copy of every value */
            values(): { [key: string]: SettingValue };
            /** Every row to its default (onChange for every one that changed) */
            reset(): void;
        }

        /** The options of ui.confirm() */
        interface ConfirmOptions {
            /** The title */
            title?: Text;
            /** The question (default texts.sure) */
            text?: Text;
            /** The text of yes (default texts.yes) */
            yes?: Text;
            /** The text of no (default texts.no); false: one OK button (an alert) */
            no?: Text | false;
            /** Yes in the bad color, the focus on no */
            danger?: boolean;
        }

        // *** THE PARTS, for a screen of your own

        /** The options of ui.title() and ui.text() (props of a basic.js Label) */
        interface TextOptions {
            /** The size of the text in design px */
            fontSize?: number;
            /** The color of the text */
            textColor?: string;
            /** Bold */
            bold?: boolean | number;
            /** "left", "center" or "right" */
            textAlign?: string;
            /** Its width (a number in design px, or a CSS size) */
            width?: number | string;
            /** Its left (in a Box) */
            left?: number | string;
            /** Its top (in a Box) */
            top?: number | string;
            /** CSS of its element */
            css?: { [name: string]: string | number };
            /** Shown (1) or hidden (0) */
            visible?: boolean | number;
            /** Its opacity (0 ... 1) */
            opacity?: number;
            /** "absolute" or "relative" */
            position?: string;
        }

        /** The options of ui.button() */
        interface ButtonOptions {
            /** Its text */
            text?: Dynamic<Text>;
            /** Runs on a press */
            onClick?: (button: SmartButton) => void;
            /** Its width in design px (default 340) or a CSS size */
            width?: number | string;
            /** The look of the main action (the accent) */
            main?: boolean;
            /** The bad color */
            danger?: boolean;
        }

        /** The options of ui.slider() */
        interface SliderOptions {
            /** Its text */
            text?: Dynamic<Text>;
            /** Its value (5) */
            value?: number;
            /** Its smallest value (0) */
            min?: number;
            /** Its largest value (10) */
            max?: number;
            /** Its step (1) */
            step?: number;
            /** The text of its value */
            format?: (value: number) => Text;
            /** Called when the player changes it */
            onChange?: (value: number) => void;
        }

        /** The options of ui.toggle() */
        interface ToggleOptions {
            /** Its text */
            text?: Dynamic<Text>;
            /** Its value (false; 1 / 0 are taken as true / false) */
            value?: boolean | 0 | 1;
            /** Called when the player changes it */
            onChange?: (value: boolean) => void;
        }

        /** The options of ui.choice() */
        interface ChoiceOptions {
            /** Its text */
            text?: Dynamic<Text>;
            /** Its options: texts or { value, text } */
            options: ChoiceOptionInput[];
            /** Its value (default the first option) */
            value?: ChoiceValue;
            /** Called when the player changes it */
            onChange?: (value: ChoiceValue) => void;
        }

        /** A slider row (ui.slider()): a group of basic.js */
        interface SliderPart extends KitObject {
            /** Its value now */
            value: number;
            /** Sets its value (onChange is not called) */
            setValue(value: number): void;
            /** The Label of its text */
            lblText: Label;
            /** The Slider of the kit */
            slider: Slider;
        }

        /** A toggle row (ui.toggle()): a group of basic.js */
        interface TogglePart extends KitObject {
            /** Its value now */
            value: boolean;
            /** Sets its value (onChange is not called) */
            setValue(value: boolean | 0 | 1): void;
            /** The Label of its text */
            lblText: Label;
        }

        /** A choice row (ui.choice()): a group of basic.js */
        interface ChoicePart extends KitObject {
            /** Its value now */
            value: ChoiceValue;
            /** Sets its value (onChange is not called) */
            setValue(value: ChoiceValue): void;
            /** The Label of its text */
            lblText: Label;
            /** The box of < value > (role slider) */
            control: Box;
        }

        // *** THE HUD

        /** The options of ui.hud.bar() */
        interface HudBarOptions {
            /** Its corner (default "top-left") */
            corner?: Corner;
            /** The text before it (Ex: "HULL") */
            label?: Text;
            /** Its value (default its max) */
            value?: number;
            /** Its largest value (100) */
            max?: number;
            /** Its width in design px (240) */
            width?: number;
            /** Its color (default theme.good) */
            color?: string;
            /** Its color under low (default theme.bad) */
            lowColor?: string;
            /** Under this part of max it takes lowColor (0.25) */
            low?: number;
            /** The number next to it (default true) */
            showValue?: boolean;
            /** The text of its number */
            format?: (value: number, max: number) => Text;
        }

        /** A bar of the HUD */
        interface HudBar {
            /** Its value (it writes only when the bar changes: call it every frame) */
            set(value: number): void;
            /** Its largest value */
            setMax(max: number): void;
            /** Its value now */
            readonly value: number;
            /** Its largest value now */
            readonly max: number;
            /** Its chip (a basic.js Box) */
            box: Box;
            /** Takes it off the HUD */
            remove(): void;
        }

        /** The options of ui.hud.counter() */
        interface HudCounterOptions {
            /** Its corner (default "top-right") */
            corner?: Corner;
            /** The text before it (Ex: "Score") */
            label?: Text;
            /** Its value (0) */
            value?: number;
            /** The text of its value */
            format?: (value: number) => Text;
        }

        /** A counter of the HUD */
        interface HudCounter {
            /** Its value (it writes only when the shown text changes) */
            set(value: number): void;
            /** Adds to it (1) */
            add(amount?: number): void;
            /** Its value now */
            readonly value: number;
            /** Its chip (a basic.js Box) */
            box: Box;
            /** Takes it off the HUD */
            remove(): void;
        }

        /** The options of ui.hud.timer() */
        interface HudTimerOptions {
            /** Its corner (default "top") */
            corner?: Corner;
            /** The text before it */
            label?: Text;
            /** Its time in seconds (0) */
            value?: number;
            /** "m:ss" (default), "mm:ss", "s", or a function of the seconds */
            format?: "m:ss" | "mm:ss" | "s" | ((seconds: number) => Text);
        }

        /** A timer of the HUD (the game counts the time and sets it) */
        interface HudTimer {
            /** Its time in seconds (it writes only when the shown text changes) */
            set(seconds: number): void;
            /** Its time now */
            readonly value: number;
            /** Its chip (a basic.js Box) */
            box: Box;
            /** Takes it off the HUD */
            remove(): void;
        }

        /** The options of ui.hud.ring() */
        interface HudRingOptions {
            /** Its corner (default "bottom-left") */
            corner?: Corner;
            /** The text under it (Ex: "DASH") */
            label?: Text;
            /** How full it is, 0 ... 1 (0) */
            value?: number;
            /** Its size in design px (64) */
            size?: number;
            /** Its color (default theme.accent) */
            color?: string;
            /** Its color when full (default theme.good) */
            readyColor?: string;
        }

        /** A ring of the HUD (a cooldown) */
        interface HudRing {
            /** How full it is, 0 ... 1 (drawn in steps of 1 %) */
            set(value: number): void;
            /** Its value now */
            readonly value: number;
            /** Its chip (a basic.js Box) */
            box: Box;
            /** Takes it off the HUD */
            remove(): void;
        }

        /** The options of ui.hud.text() */
        interface HudTextOptions {
            /** Its corner (default "top-left") */
            corner?: Corner;
            /** Its text: one line (a \n is not a line break on the HUD) */
            text?: Text;
        }

        /** A text of the HUD */
        interface HudText {
            /** Its text, one line (it writes only when it changes) */
            set(text: Text): void;
            /** Its chip (a basic.js Box) */
            box: Box;
            /** Takes it off the HUD */
            remove(): void;
        }

        /** The options of ui.hud.button() */
        interface HudButtonOptions {
            /** Its corner (default "top-right") */
            corner?: Corner;
            /** Its text */
            text?: Text;
            /** Runs on a press (it never keeps the focus) */
            onClick?: () => void;
        }

        /** A button of the HUD */
        interface HudButton {
            /** Its SmartButton */
            box: SmartButton;
            /** Takes it off the HUD */
            remove(): void;
        }

        /** The options of ui.hud.notice() */
        interface HudNoticeOptions {
            /** Its corner (default "top") */
            corner?: Corner;
            /** How long it stays, in ms (1600) */
            time?: number;
            /** "info" (default), "good" or "bad" */
            tone?: "info" | "good" | "bad";
        }

        /** ui.hud: a Box over the stage, under the screens, with the makers of the parts (ui.hud.visible = 0 hides it all) */
        interface Hud extends KitObject {
            /** A bar (Ex: the hull): { set, setMax, value, max, box, remove } */
            bar(options?: HudBarOptions): HudBar;
            /** A number (Ex: the score): { set, add, value, box, remove } */
            counter(options?: HudCounterOptions): HudCounter;
            /** A time in seconds: { set, value, box, remove } */
            timer(options?: HudTimerOptions): HudTimer;
            /** A ring 0 ... 1 (Ex: a cooldown): { set, value, box, remove } */
            ring(options?: HudRingOptions): HudRing;
            /** A text of one line: { set, box, remove } */
            text(options?: HudTextOptions): HudText;
            /** A button for the mouse and touch: { box, remove } */
            button(options?: HudButtonOptions): HudButton;
            /** A short message; a new one takes the place of the one on screen */
            notice(text: Text, options?: HudNoticeOptions): void;
            /** Removes every part and the notice (Ex: before a new run makes them again) */
            clear(): void;
            /** Shown (1) or hidden (0): the whole HUD */
            visible: number | boolean;
        }

        // *** THE DIALOGUE

        /** A page of a dialogue: a text, or another speaker for that page */
        type DialoguePageInput = string | DialoguePage;

        /** A page of a dialogue with its own speaker */
        interface DialoguePage {
            /** The speaker of this page */
            name?: string;
            /** The picture of this speaker */
            portrait?: string;
            /** The side of the portrait */
            side?: "left" | "right";
            /** The text of the page (\n breaks a line) */
            text?: string;
        }

        /** A choice of a dialogue */
        interface DialogueChoice<T = string> {
            /** Its text */
            text: Text;
            /** What the promise gives (default its text) */
            value?: T;
        }

        /** The options of ui.dialogue() */
        interface DialogueOptions<T = string> {
            /** The speaker */
            name?: string;
            /** A picture address (left of the text) */
            portrait?: string;
            /** A text, or an array of pages (\n breaks a line) */
            text?: string | DialoguePageInput[];
            /** Shown after the last page: texts or { text, value } */
            choices?: (string | DialogueChoice<T>)[];
            /** Letters per second (45); 0: the whole text at once */
            speed?: number;
            /** The side of the portrait ("left") */
            side?: "left" | "right";
            /** It pauses the game (default true) */
            pauses?: boolean;
            /** Called for every letter (a sound) */
            onType?: (letter: string) => void;
        }

        // *** THE EVENTS

        /** What the "press" event tells: an item, a word ("resume", "yes", "back"...), a row or a choice */
        type PressedItem = string | { text?: unknown; [name: string]: any };

        /** The events of ui.on() and their listeners */
        interface Events {
            /** The first pause reason came */
            pause: (reasons: string[]) => void;
            /** The last pause reason went */
            resume: () => void;
            /** A screen opened */
            open: (screen: Screen) => void;
            /** A screen closed */
            close: (screen: Screen) => void;
            /** A screen went back (Escape, B, a Back item) */
            back: (screen: Screen) => void;
            /** The focus moved by a key or the pad (a sound) */
            focus: (element: HTMLElement) => void;
            /** An item was pressed (a sound) */
            press: (item: PressedItem, screen: Screen | null) => void;
            /** The input mode changed */
            input: (mode: InputMode) => void;
            /** A pad came */
            padconnect: (gamepad: Gamepad) => void;
            /** A pad went */
            paddisconnect: (gamepad: Gamepad) => void;
            /** The stage got another size in design px (fit "expand") */
            resize: (width: number, height: number) => void;
        }

        /** The name of an event */
        type EventName = keyof Events;

        // *** UI

        /** ui.storage: saved data of the game under its id (JSON; it never throws) */
        interface Storage {
            /** A saved value, or fallback */
            load<T = any>(key: string, fallback?: T): T;
            /** Saves a value; true when it is in localStorage too (false: for this visit only) */
            save(key: string, value: unknown): boolean;
        }

        /** ui.fullscreen: full screen of the page (hidden where the browser can not: an iPhone) */
        interface Fullscreen {
            /** The browser can go full screen */
            isAvailable(): boolean;
            /** The page is in full screen now */
            isOn(): boolean;
            /** On or off; a Promise of true when it is on after the call */
            set(on: boolean): Promise<boolean>;
            /** On when it is off, else off */
            toggle(): Promise<boolean>;
            /** fn(isOn) after every change; returns a remover */
            onChange(fn: (isOn: boolean) => void): Remover;
        }

        /** What GameUI.attach() returns: the layer over the game */
        interface UI {
            /** The layer element's object (a child of body, position fixed) */
            layer: Box;
            /** The stage: the design size scaled onto the target */
            stage: Box;
            /** The HUD and its makers */
            hud: Hud;
            /** The target element (null until a function, a selector or an engine gives it) */
            canvas: HTMLElement | null;
            /** The width of the stage now, in design px */
            width: number;
            /** The height of the stage now, in design px */
            height: number;
            /** The color tokens of the theme */
            theme: Theme;
            /** The built-in texts of the language */
            texts: Texts;
            /** The language of the built-in texts */
            language: Language;
            /** The input used last: "mouse", "touch", "keys" or "pad" */
            inputMode: InputMode;
            /** The scale of the stage now (CSS px per design px) */
            scale(): number;
            /** Measures the target again now */
            place(): void;
            /** A point of the window (a pointer of the game) in design px */
            toDesign(clientX: number, clientY: number): Point;
            /** A point in design px in the px of the window */
            toScreen(x: number, y: number): Point;
            /** A screen of your own: build(box, data) makes its objects at every open; returns ui */
            screen<D = any>(name: string, build: ScreenBuild<D>, options?: ScreenOptions<D>): UI;
            /** Opens a screen with data (one already open becomes the top one); returns it (null after detach) */
            open<D = any>(name: string, data?: D): Screen<D> | null;
            /** Closes the top screen, or that screen and the ones over it */
            close(name?: string): void;
            /** The top screen goes back as Escape would; true when it did */
            back(): boolean;
            /** Closes every screen */
            closeAll(): void;
            /** The top screen, or null */
            top(): Screen | null;
            /** A screen is open (that one, or any) */
            isOpen(name?: string): boolean;
            /** A screen is open: it takes the keys and the pad */
            isTakingInput(): boolean;
            /** Makes the top screen again (its functions of data are asked again) */
            refresh(): void;
            /** The built-in texts of another language (and texts to change); the open screens are made again */
            setLanguage(language: Language, texts?: Partial<Texts>): void;
            /** Adds a pause reason (default "game"); onPause when it is the first one */
            pause(reason?: string): void;
            /** Takes a pause reason away (default "game"); onResume when it was the last one */
            resume(reason?: string): void;
            /** There is a pause reason */
            isPaused(): boolean;
            /** The pause reasons now ("screen", "hidden", the game's own) */
            pauseReasons(): string[];
            /** Listens to an event; returns a function that removes the listener */
            on<K extends EventName>(name: K, listener: Events[K]): Remover;
            /** The game must pause (the first pause reason came); returns a remover */
            onPause(listener: (reasons: string[]) => void): Remover;
            /** The game may go on (the last pause reason went); returns a remover */
            onResume(listener: () => void): Remover;
            /** Saved data of the game */
            storage: Storage;
            /** Full screen */
            fullscreen: Fullscreen;
            /** Removes the layer and every listener (an open confirm gives false, a dialogue null) */
            detach(): void;
            /** A menu: a title, a line of text and a column of buttons; returns ui */
            menu<D = any>(name: string, options?: MenuOptions<D>): UI;
            /** THE pause screen (Escape, Start and a Menu button of the HUD open it); returns ui */
            pauseMenu(options?: PauseMenuOptions): UI;
            /** The settings screen, saved; returns { name, get, set, values, reset } */
            settings(options?: SettingsOptions): Settings;
            /** A question over the top screen (screen "game-ui-confirm"): true for yes, false for no, Escape or B */
            confirm(textOrOptions?: Text | ConfirmOptions): Promise<boolean>;
            /** A title (56 px, bold) in the current container */
            title(text: Dynamic<Text, undefined>, options?: TextOptions): Label;
            /** A line of text (22 px, the soft color) in the current container */
            text(text: Dynamic<Text, undefined>, options?: TextOptions): Label;
            /** A button of the theme in the current container */
            button(options?: ButtonOptions): SmartButton;
            /** A slider row in the current container */
            slider(options?: SliderOptions): SliderPart;
            /** An on / off row in the current container */
            toggle(options?: ToggleOptions): TogglePart;
            /** A choice row (< Normal >) in the current container */
            choice(options: ChoiceOptions): ChoicePart;
            /** A dialogue box (screen "dialogue"): the chosen value (or its text), undefined without choices, null when closed by the code */
            dialogue<T = string>(options: DialogueOptions<T>): Promise<T | string | undefined | null>;
        }

        // *** GAMEUI

        /** The GameUI object (the global of the classic script, the default export of the module) */
        interface Static {
            /** The version of the package (Ex: "0.1.0") */
            version: string;
            /** true in dist/game-ui.js (basic.js inside); false in game-ui-layer.js (the page's own basic.js) */
            bundled: boolean;
            /** The objects of basic.js and the components, for a screen of your own (null where there is no window) */
            kit: Kit;
            /** Puts the layer over the game; a second attach detaches the first */
            attach(target: AttachTarget, options?: AttachOptions): UI;
            /** Adds a maker of your own: fn(ui, core) runs at every attach, after the core is ready */
            extend(extension: (ui: UI, core: GameUICore) => void): void;
            /** The built-in texts of every language */
            TEXTS: { en: Texts; tr: Texts; [language: string]: Texts };
            /** The tokens of both themes */
            THEMES: { dark: Theme; light: Theme };
            /** The default design width (1280) */
            DESIGN_WIDTH: number;
            /** The default design height (720) */
            DESIGN_HEIGHT: number;
            /** The default z-index of the layer (1000) */
            Z_LAYER: number;
            /** The default hudMargin (24) */
            HUD_MARGIN: number;
            /** The class of the layer: the scope of every CSS of the bundle ("game-ui-root") */
            ROOT_CLASS: string;
            /** The default font: a system UI stack */
            FONT: string;
            /** fit "contain": a target whose shape differs more than this (0.02) is told once */
            ASPECT_TOLERANCE: number;
            /** The rectangle of the target is measured again every this many frames (30) */
            RECT_CHECK_FRAMES: number;
            /** uiScale "auto": a button is at least this many CSS px (40) */
            MIN_BUTTON_PX: number;
            /** uiScale "auto": the height of a button in design px (52) */
            DESIGN_BUTTON_PX: number;
            /** uiScale "auto": the largest factor (2.5) */
            MAX_UI_FACTOR: number;
            /** The gap between the objects of a screen in design px (16) */
            CONTENT_GAP: number;
            /** The fade of a screen in seconds (0.15) */
            FADE_SECONDS: number;
            /** A new screen ignores presses this long, in ms (200) */
            PRESS_GUARD_MS: number;
            /** The "screen" reason waits for the closing key or button at most this long, in ms (500) */
            RELEASE_WAIT_MS: number;
            /** A stick of the pad moves the focus past this (0.5) */
            STICK_DEAD_ZONE: number;
            /** A held direction of the pad repeats after this, in ms (400) */
            REPEAT_DELAY_MS: number;
            /** ... and then every this many ms (120) */
            REPEAT_EVERY_MS: number;
            /** The navigation: an item that does not overlap comes after every one that does */
            FAR_SCORE: number;
            /** The navigation: the distance across of an overlapping item only breaks a tie */
            NEAR_ACROSS_WEIGHT: number;
            /** The navigation: the distance across of a far item counts this many times */
            FAR_ACROSS_WEIGHT: number;
            /** A button under the mouse: this much toward white (a dark one) or black */
            HOVER_MIX: number;
            /** A color darker than this luminance is dark */
            DARK_LUMINANCE: number;
            /** The arrow keys and their directions [x, y] */
            DIRECTIONS: { [key: string]: [number, number] };
            /** The opposite of every arrow key */
            OPPOSITE: { [key: string]: string };
            /** The roles that use left / right themselves */
            HORIZONTAL_ROLES: string[];
            /** The buttons of the "standard" gamepad mapping the layer uses */
            PAD_BUTTONS: { [name: string]: number };
            /** The keys the buttons of the pad become */
            PAD_KEYS: { [name: string]: string };
            /** The CSS selector of what can take the focus */
            FOCUSABLE: string;
            /** The CSS selector of what a synthetic Enter of the pad presses by a click */
            NATIVE_PRESSABLE: string;
            /** The input types that are not written in */
            NOT_WRITABLE_INPUTS: string[];
            /** The pointer events that stop at the layer */
            PRESS_EVENTS: string[];
            /** "mouse", "touch", "keys", "pad" */
            INPUT_MODES: InputMode[];
            /** The elements in full screen that can not hold the layer */
            NO_CHILDREN: string[];
            /** The names of the events */
            EVENTS: EventName[];
            /** The defaults of attach() ("": found at attach) */
            OPTIONS: ResolvedOptions;
            /** "expand", "contain" */
            FITS: string[];
            /** The defaults of ui.screen() */
            SCREEN_OPTIONS: ScreenOptions;
            /** The props of basic.js every component takes besides its Defaults (core.make) */
            BOX_PARAMS: string[];
            /** The SmartButton template of a theme */
            BUTTON_STYLES: { dark: string; light: string };
            /** The CSS of the layer */
            LAYER_CSS: string;
        }

    }

    /** OzdenUI Game: menus, pause, settings, HUD and dialogue over the canvas of a web game (the global of the classic script) */
    const GameUI: GameUI.Static;

    /** The toolbox of an extension: GameUI.extend(function (ui, core) { ... }) */
    interface GameUICore {
        /** The options of attach() after their defaults */
        options: GameUI.ResolvedOptions;
        /** The color tokens of the theme */
        theme: GameUI.Theme;
        /** The built-in texts */
        texts: GameUI.Texts;
        /** The safe area of a phone over the stage, in design px */
        safeArea: { top: number; right: number; bottom: number; left: number };
        /** Warns once about every name of given that known does not have (with the one it may be); returns given */
        check<T>(where: string, given: T, known: string[] | object): T;
        /** Throws Error("GameUI: where: message") */
        fail(where: string, message: string): never;
        /** console.warn("GameUI: where: message"), once */
        warn(where: string, message: string): void;
        /** Calls a function of the game in a try / catch (an error is a console.error); returns its result */
        call(where: string, fn: unknown, ...args: any[]): any;
        /** Calls the listeners of an event */
        emit(name: string, ...args: any[]): void;
        /** value(data) when value is a function (in a try / catch), else value */
        value<T, D = any>(value: GameUI.Dynamic<T, D>, data?: D, where?: string): T | undefined;
        /** Saved data under the id of the game */
        storage: GameUI.Storage;
        /** Full screen */
        fullscreen: GameUI.Fullscreen;
        /** The focus and the ring, as a key or the pad give them; returns the element (null: nothing to focus) */
        focus(target: Element | GameUI.KitObject): HTMLElement | null;
        /** The focus on the first item in box; returns it (null: none) */
        focusFirst(box: Element | GameUI.KitObject): HTMLElement | null;
        /** The screen Escape and Start open while the game plays (null: none), and when it may open */
        setPauseScreen(name: string | null, when?: () => boolean): void;
        /** fn() after every new place of the stage; returns a remover */
        onPlace(fn: () => void): GameUI.Remover;
        /** fn() after ms (cleaned by detach); returns a function that cancels it */
        after(ms: number, fn: () => void): GameUI.Remover;
        /** fn() every ms (cleaned by detach); returns a function that stops it */
        every(ms: number, fn: () => void): GameUI.Remover;
        /** fn() at the start of detach(); returns a remover */
        onDetach(fn: () => void): GameUI.Remover;
        /** Makes a component of the kit after it checks every param name against its Defaults */
        make(Component: (params: GameUI.KitParams) => GameUI.KitObject, Defaults: GameUI.KitParams, params?: GameUI.KitParams): GameUI.KitObject;
        /** The params of a SmartButton in the look of the theme ({ text, main, danger } and any param of SmartButton) */
        buttonParams(options: GameUI.KitParams): GameUI.KitParams;
        /** The player asked for less motion */
        reducedMotion(): boolean;
        /** The factor of the parts now (uiScale) */
        uiFactor(): number;
    }

}

// WHY export =: dist/game-ui.js sets module.exports = GameUI, so require() gives GameUI itself (the types for
// import are dist/game-ui.d.mts: export default)
import GameUIExport = GameUI;
export = GameUIExport;
