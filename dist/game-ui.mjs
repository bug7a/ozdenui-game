/* Bismillah */

/*

game-ui.mjs - OzdenUI Game v0.1.0 (the bundle as an ES module)

Menus, pause, settings, a HUD and dialogue boxes for web games, in a layer over the canvas. Mouse, touch,
keyboard and gamepad on every screen.

This file holds, in one function: basic.js v26.11.10 and the components smart-button.js, slider.js, toggle.js
of OzdenUI (the js-components repository, commit b633497), then the layer (src/game-ui.js, src/screens.js, src/hud.js, src/dialogue.js).
The kit never writes a global of the page: the only one this file defines is GameUI.

Made by tools/build.js: never edit this file.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

const GameUI = (function (makeGameUI) {
    "use strict";
    // WHY: where there is no window (Node, server rendering) basic.js can not run; importing the file must still work
    const hasWindow = (typeof window === "object" && window !== null && typeof document === "object");
    const GameUI = hasWindow ? makeGameUI() : {
        version: "0.1.0",
        bundled: true,
        kit: null,
        attach: function () { throw new Error("GameUI needs a browser"); },
        extend: function () {},
    };
    // WHY no window.GameUI: an import gives the name; a module adds no global
    return GameUI;
})(function () {
"use strict";

// WHY: basic.js calls a global start() and loop() of the page (its own pages have them); in a game they are the
// game's own, so basic.js finds these empty names first
var start, loop;
// WHY: the kit asks typeof Tooltip / typeof Dialog; the bundle has none, and one of the page is not the kit's
var Tooltip, Dialog;

// The dynamic globals of basic.js, kept in the bundle (window.that... of the kit are rewritten to them)
let that = null, prevThat = null, previousThat = null, page;

// The names the kit gives to window, kept here instead (window.NAME of the kit is rewritten to GAME_UI_GLOBALS.NAME).
// WHY: the kit never writes or reads a global of the page: one that can not be written (a const property, a getter)
// made the kit throw, and a setter of the page was called with the objects of the kit. The names:
//    basic, println, random, BSound, withPageZoom, setLoopTimer, setDefaultContainerBox,
//    restoreDefaultContainerBox, getDefaultContainerBox, createIn, makeBasicObject,
//    mergeIntoIfMissing, startFlexBox, AutoLayout, HGroup, VGroup, startBox, endBox,
//    endFlexBox, endAutoLayout, endGroup, saveCurrentThat, restoreThatFromSaved, Label, Input,
//    Icon, Box, Button, startObject, endObject, startExtendedObject, endExtendedObject, Black,
//    White, Alpha, waitAndRun
const GAME_UI_GLOBALS = {};

// ---- kit/basic/basic.js (basic.js v26.11.10; window.that, window.prevThat, window.previousThat, window.page and window.NAME rewritten) ----

/* Bismillah */

/*

basic.js (v26.11.10) A lightweight JavaScript library for building web-based applications with simple code. No need to write HTML or CSS — just use basic JavaScript.
- Project Site: https://bug7a.github.io/basic.js/

v26.11.10 is v26.09.18 plus the additions below. Every page and component written for the
previous versions works unchanged (same defaults, same DOM), except the global names moved under
basic.* in v26.10.25 (see below).

WHAT IS NEW IN v26.11.10 (see basic/basic-what-is-new.md):
- Groups:     stretch: 1: the items without a width (VGroup) / a height (HGroup) fill the group across
              (css: { alignItems: "stretch" } in short); group.stretch = 0 / 1 after creation

WHAT IS NEW IN v26.11.07 (see basic/basic-what-is-new.md):
- Props:      border and round take an array too, like padding: border [x, y] / [left, top, right, bottom],
              round [top, bottom] / [topLeft, topRight, bottomRight, bottomLeft]; center() counts each side
- Groups:     gap [x, y]: x between the items of a line, y between the lines (wrap: 1)

WHAT IS NEW IN v26.11.05 (see basic/basic-what-is-new.md):
- basic:      zIndexAbove(obj, minimum): the z-index of a list or a menu that opens from obj, over the layer that holds
              obj (a Dialog, a SidePanel)
- Fix:        remove() of a parent also cleans the panels its components own on page (their ScrollBars leaked)

WHAT IS NEW IN v26.11.01 (see basic/basic-what-is-new.md):
- basic:      uiScale, scaleStyle(style, factor), scaleSize(value, factor): the components drawn in screen px keep
              their size on a page fitted with page.fit() (their "scale" param)

WHAT IS NEW IN v26.10.27 (see basic/basic-what-is-new.md):
- basic:      applyStylePackage: a package with its own "style" key is a package of params (its other keys
              fill the params: an icon file outside the style can be in a package too)

WHAT IS NEW IN v26.10.25 (see basic/basic-what-is-new.md):
- Global:     Alpha(color, percent) - any color made transparent, like Black(0.5) / White(0.5)
- basic:      resolveTheme(themes, name) - the colors of a theme ("auto": the system setting), filled from themes.light
- MOVED:      num, str, isMobile, go, twoDigitFormat -> basic.num(), basic.str(), basic.isMobile(), basic.go(),
              basic.twoDigitFormat(). They are not globals any more.
- REMOVED:    the old globals createBox, createButton, createLabel, createImage, createIcon, createInput,
              createTextBox. Use Box(), Button(), Label(), Icon(), Input() (the same, with props).
              (They are still there as basic.createBox()...)

WHAT IS NEW IN v26.10.24 (see basic/basic-what-is-new.md):
- basic:      applyStylePackage(params, Comp.styles, CompDefaults) - the style packages of a component in one line

WHAT IS NEW IN v26.10.23 (for simpler components; see basic/basic-what-is-new.md):
- Cleaned in remove(): listenTo(target, event, func), onPageResize(func), after(ms, func), every(ms, func), own(obj)
- Methods:    onHoverChange(func), setFocusRing(color)
- Global:     createIn() returns the result of its function
- basic:      isOn(), addCss()
- Props:      role, aria ({ label: "Close", selected: true }), tabIndex (accessibility)
- Fix:        grow, shrink and css in the props of a group are not written over by its flex styles
- Fix:        rotate changes only the rotate() part of the transform (a translate or scale stays)

WHAT IS NEW IN v26.09.18 (see basic/basic-what-is-new.md for examples):
- Fixes:      "100" and "50%" work for left/top/right/bottom/width/height. Children created in a hidden
              HGroup/VGroup are real flex items (visible: 0 at create time). Objects created before the
              page is ready throw a clear error. Timers of a removed object can not run anymore.
              A page variable named like a library helper (const createButton) can not break the library.
- Props:      css, cursor, zIndex, boxShadow, fontFamily, bold, italic, lineHeight, ellipsis, selectable,
              grow, shrink, plainText, isRemoved, children
- Methods:    show(), hide(), toggle(), once(), setSize(), setPosition(), bringToFront(), contains(), animate()
- Input:      value, placeholder, inputType, maxLength, readOnly, focus(), blur(), select(), onEnter()
- Label:      clipContent (0: the text is not cut at the edges)
- Icon:       alt, imageFit
- Groups:     wrap, justify, hug (alternative name for fit) (HGroup / VGroup / AutoLayout)
- Global:     createIn(container, func) - creates objects inside an existing box, then restores the container
- page:       on(), off(), onKeyDown(), title
- basic:      version, isReady, sleep(), nextFrame(), clamp(), lerp(), objectOf(), escapeHtml(), storage.loadOr()

The Art of Fun Coding — With basic.js


Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

(function() {
"use strict";
const basic = {};

basic.version = "26.11.10";
basic.library = "basic.js";
basic.isReady = 0; // 1 after the page object is created (before start() runs).

/*
if ( typeof module === "object" && typeof module.exports === "object" ) {
    module.exports = basic;
} else {
    window.basic = basic;
}
*/

GAME_UI_GLOBALS.basic = basic;
basic.startTime = Date.now();

basic.ACTION_COLOR = "#689BD2";
basic.ACTION2_COLOR = "cadetblue";
basic.WARNING_COLOR = "tomato";
basic.ALERT_COLOR = "gold";
basic.CANCEL_COLOR = "lightgray";
basic.TEXT_COLOR = "rgba(0, 0, 0, 0.8)";
basic.BACKGROUND_COLOR = "whitesmoke";
basic.DARK_BACKGROUND_COLOR = "#141414";
basic.FONT_SIZE = 20;
basic.BUTTON_WIDTH = 130;
basic.BUTTON_HEIGHT = 50;
basic.BUTTON_COLOR = basic.ACTION_COLOR;
basic.BUTTON_TEXT_COLOR = "rgba(0, 0, 0, 0.65)";
basic.TEXTBOX_WIDTH = 270;
basic.TEXTBOX_HEIGHT = 50;

basic.gunler = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
basic.days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
basic.aylar = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
basic.months = ["January","February","March","April","May","June","July","August","September","October","November","December"];

that = null;
previousThat = null;
prevThat = null;

let defaultContainerBox = null;
let previousDefaultContainerBox;
let loopTimer;
const resizeDetection = {};
// remove(): the elements whose cascade runs now. An object inside one of them is removed by that cascade, so it does
// not run its own; any other object (Ex: a panel a component owns on page) runs its own cascade. (v26.11.05)
const removeCascadeRoots = [];

const motionController = {};
// WHY: WITH_MOTION_TIME must stay longer than DONT_MOTION_TIME: withMotion() runs after the transition of setMotion() is on.
motionController.WITH_MOTION_TIME = 50;
motionController.DONT_MOTION_TIME = 40;

basic.start = function () {

    // - windows için ayrı css dosyası olabilir.
    /*
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.type = 'text/css';
    link.href = './basic/basic.min.css';
    document.getElementsByTagName('HEAD')[0].appendChild(link);
    */

    page = new MainBox();
    page.containerBox = null;
    setDefaultContainerBox(page);
    basic.isReady = 1;

    //page.bodyElement.style.margin = "0px";
    //page.bodyElement.style.overflow = "hidden";
    // console.log("basic.js: set body { margin: 0px, overflow: hidden }");
    page.mainBox = createBox(0, 0, page.width, page.height);
    //page.mainBox = createBox(0, 0, "100%", "100%");
    page.mainBox.containerBox = null;
    that.elem.style.position = "fixed";
    that.color = "transparent";
    
    
    page.onResize(function() {
        if (typeof page.refreshSize === "function") {
            page.refreshSize();
        }
    });
    
    
    if (typeof start === "function") {
        start();
        basic.afterStart();
    }

    if (typeof loop === "function") {
        if(!loopTimer) setLoopTimer(1000);
    }

};

basic.afterStart = function () {

    // Hız testi:
    // var timeUsed = (Date.now() - basic.startTime)
    // console.log(timeUsed);

    // Hız testi için kullanılabilecek yöntem.
    //console.time("işlem");
        // ağır işlem
    //console.timeEnd("işlem");
};

// you cant use console.log in *.min.js files but println
const println = function ($message, $type = "log") {
    // type: "error", "warn", "info", "table", "dir", ""
    const _console = console;
    _console[$type]($message);
};
GAME_UI_GLOBALS.println = println;

GAME_UI_GLOBALS.random = function ($first, $second) {

    let result = 0;

    if ($second != undefined) {

        if ($second < $first) {
            println("basic.js: random(): The second parameter (number) must be greater than the first.", "error");
        
        } else {
            // WHY: Math.round ile ilk ve son sayı, diğerlerinin yarısı kadar çıkıyordu.
            result = $first + Math.floor(Math.random() * (($second - $first) + 1));
        }

    } else {
        println("basic.js: random(): Two parameters (numbers) must be sent.", "error");
    }

    return result;

};
//window.random = basic.random;

basic.num = function ($str, $type = "float") {

    if ($type == "float") {
        const i = parseFloat($str);
        return Math.round(i * 100) / 100;
        
    } else if ($type == "integer" || $type == "int") {
        return parseInt($str);
    }

};

basic.str = function ($num) {
    return String($num);
};

basic.isMobile = function () {

    let answer = 0;

    let a = navigator.userAgent || navigator.vendor || window.opera;
    if (/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino|android|ipad|playbook|silk/i.test(a) || /1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(a.substr(0, 4))) { 
        answer = 1;
    }

    return answer;

};

basic.go = function ($url, $windowType = "_self") {

    // window.location.href = $url;
    const openedWindow = window.open($url, $windowType);
    // openedWindow.document.write("<p>Test Message</p>");

    return openedWindow;

};

// Tek haneli sayıyı, başına "0" ekleyerek iki haneli yapar. 03:10:05
basic.twoDigitFormat = function($number) {

    if ($number <= 9) {
        $number = "0" + $number;
    }

    return $number;

};

// WHY: localStorage throws when it can not be used (a sandboxed iframe, blocked site data, a full quota).
//      An error here stopped the code that called it (a theme change, saving a setting). save() returns 1 or 0.
basic.storage = {

    save(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return 1;
        } catch (e) {
            console.warn("storage save error:", key, e.name);
            return 0;
        }
    },

    has(key) {
        try {
            return localStorage.getItem(key) !== null;
        } catch (e) {
            return false;
        }
    },

    load(key) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : null;
        } catch (e) {
            console.warn("storage parse error:", key);
            return null;
        }
    },

    remove(key) {
        try { localStorage.removeItem(key); } catch (e) {}
    },

    clear() {
        try { localStorage.clear(); } catch (e) {}
    }

};
// basic.storage olarak değiştirilebilir.
/*
window.storage = {

    save(key, value) {
        window.localStorage.setItem(key, JSON.stringify(value));
    },
    load(key) {
        return JSON.parse(window.localStorage.getItem(key));
    },
    remove(key) {
        window.localStorage.removeItem(key);
    }

};
*/
//window.storage = basic.storage;

// Zaman bilgisi
basic.time = {

    get hour() {
        let dt = new Date();
        return dt.getHours();
    },
    get minute() {
        let dt = new Date();
        return dt.getMinutes();
    },
    get second() {
        let dt = new Date();
        return dt.getSeconds();
    }, 
    get millisecond() {
        let dt = new Date();
        return dt.getMilliseconds();
    }

};
//window.clock = basic.clock;

// Tarih bilgisi
basic.date = {

    get year() {
        let dt = new Date();
        return dt.getFullYear();
    },
    get monthNumber() {
        let dt = new Date();
        let month = dt.getMonth();
        month++;
        return month;
    },
    get ayAdi() {
        return basic.aylar[this.monthNumber - 1];
    },
    get monthName() {
        return basic.months[this.monthNumber - 1];
    },
    get dayOfWeek() {
        let dt = new Date();
        return dt.getDay(); // 0-6
    },
    get gunAdi() {
        return basic.gunler[this.dayOfWeek];
    },
    get dayName() {
        return basic.days[this.dayOfWeek];
    },
    get dayOfMonth() {
        let dt = new Date();
        return dt.getDate(); // 1-31
    },
    get now() {
        return Date.now();
    }

};
//window.date = basic.date;

// *** v26.09.18: small helpers under the basic namespace (no new globals).

// await basic.sleep(300);
basic.sleep = function ($ms = 0) {
    return new Promise(function (resolve) { setTimeout(resolve, $ms); });
};

// await basic.nextFrame(); -> the browser painted once.
basic.nextFrame = function () {
    return new Promise(function (resolve) { requestAnimationFrame(resolve); });
};

basic.clamp = function ($value, $min, $max) {
    return Math.min(Math.max($value, $min), $max);
};

// 0 -> $a, 1 -> $b
basic.lerp = function ($a, $b, $t) {
    return $a + ($b - $a) * $t;
};

// The basic.js object of a DOM element (or of its nearest parent that has one).
basic.objectOf = function ($elem) {
    let elem = $elem;
    while (elem) {
        if (elem._basicObject) return elem._basicObject;
        elem = elem.parentElement;
    }
    return null;
};

// For user data in .text / .html: basic.escapeHtml(userName)
basic.escapeHtml = function ($str) {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(($str === null || $str === undefined) ? "" : $str).replace(/[&<>"']/g, function (c) { return map[c]; });
};

// v26.10.23: An "on" value of a param: 1, "1", true. (Components wrote (v == 1 || v === true) again and again.)
// basic.isOn(box.closable)
basic.isOn = function ($value) {
    return $value === true || $value === 1 || $value === "1";
};

// v26.10.23: Adds a <style> to the page once (the same id again: nothing, unless $replace). Returns the element.
// For what inline styles can not do: :hover, :focus-visible, ::placeholder, ::-webkit-scrollbar, @keyframes.
// basic.addCss("tabs-css", ".tabs-strip::-webkit-scrollbar { display: none; }")
basic.addCss = function ($id, $cssText, $replace = 0) {
    let style = document.getElementById($id);
    if (style && !$replace) return style;
    if (!style) {
        style = document.createElement("style");
        style.id = $id;
        document.head.appendChild(style);
    }
    style.textContent = $cssText;
    return style;
};

// The colors of a theme: $themes[name], the missing keys filled from $themes.light (a new theme needs only the keys
// that differ). "auto": the system setting (light or dark). Used by the components with a theme param (Modal, Toast).
// USAGE: const colors = basic.resolveTheme(Modal.THEMES, "auto");
basic.resolveTheme = function ($themes, $name = "light") {
    let name = $name || "light";
    if (name === "auto") {
        const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        name = (prefersDark) ? "dark" : "light";
    }
    const theme = $themes[name];
    if (!theme) console.warn("Theme not found: " + name);
    const colors = {};
    mergeIntoIfMissing(colors, theme || {});
    mergeIntoIfMissing(colors, $themes.light || {});
    return colors;
};

// v26.10.24: The style of a component from its style packages. The first line of a component, before
// mergeIntoIfMissing(params, Defaults): params.style > $packages[params.styleName] > Defaults.style (by that merge).
// WHY: params.style becomes a new object, so a package given as it is (style: Tabs.styles.dark) is never changed:
//      the merges after it would write into the package of every object of the page.
// v26.10.27: A package with its own "style" key is a package of params: its "style" goes into params.style as
// above, its other keys go into the params that were not given (Ex: an icon file outside the style).
// A package without a "style" key is the style itself, as before.
// basic.applyStylePackage(params, Tabs.styles, TabsDefaults)
// Tabs.styles.dark = { style: { tab: { textColor: "white" } }, closeIconFile: "tabs/close-white.svg" }
basic.applyStylePackage = function ($params, $packages, $defaults) {
    const name = $params.styleName || $defaults.styleName;
    const stylePackage = $packages[name];
    if (!stylePackage) console.warn("Style package not found: " + name);

    const isParamsPackage = !!stylePackage && Object.prototype.hasOwnProperty.call(stylePackage, "style");
    const packageStyle = isParamsPackage ? stylePackage.style : stylePackage;

    const ownStyle = {};
    mergeIntoIfMissing(ownStyle, $params.style || {});
    mergeIntoIfMissing(ownStyle, packageStyle || {});
    $params.style = ownStyle;

    if (isParamsPackage) {
        // WHY: mergeIntoIfMissing copies the objects of the package, but it gives an array as it is:
        //      the arrays are copied here, so the package is never changed (editor.colorPalette.push()).
        const packageParams = Object.assign({}, stylePackage);
        delete packageParams.style;
        for (const key in packageParams) {
            if (Array.isArray(packageParams[key])) packageParams[key] = packageParams[key].slice();
        }
        mergeIntoIfMissing($params, packageParams);
    }
    return $params;
};

// v26.11.01: THE SCALE OF THE COMPONENTS ON A FITTED PAGE
// WHY: page.fit(600) on a 390 px phone zooms the page to 0.65, so a component made for screen px is 0.65 as big
//      (its texts too small to read). A page sets basic.uiScale = 1 / page.zoom once; such a component takes it as
//      the default of its "scale" param and multiplies its sizes with basic.scaleStyle(), so it keeps its size.
// USAGE: page.fit(600, 800); basic.uiScale = 1 / page.zoom;
basic.uiScale = 1;

// The keys of a style that are sizes: fontSize, width, height, size, gap, padding, margin, round, top, border...
// (lineHeight is not: it is often a ratio)
basic.SIZE_KEY_ENDINGS = ["size", "width", "height", "gap", "space", "spacing", "padding", "margin", "round", "radius",
    "offset", "thickness", "top", "left", "right", "bottom", "border"];

basic.isSizeKey = function ($key) {
    const key = String($key).toLowerCase();
    if (key === "lineheight") return false;
    return basic.SIZE_KEY_ENDINGS.some((ending) => key.endsWith(ending));
};

// A size multiplied: a number, or an array of numbers ([x, y] padding). Text values ("100%", "auto") stay.
// USAGE: basic.scaleSize(20, 1.5) -> 30, basic.scaleSize([12, 4], 1.5) -> [18, 6]
basic.scaleSize = function ($value, $factor) {
    if (typeof $value === "number") return $value * $factor;
    if (Array.isArray($value)) return $value.map((item) => (typeof item === "number") ? item * $factor : item);
    return $value;
};

// The px of a CSS text multiplied (a shadow, a border). Other texts and values stay.
// USAGE: basic.scaleCssText("0 8px 24px rgba(0, 0, 0, 0.12)", 2) -> "0 16px 48px rgba(0, 0, 0, 0.12)"
basic.scaleCssText = function ($text, $factor) {
    if ($factor === 1 || typeof $text !== "string") return $text;
    return $text.replace(/(\d*\.?\d+)px/g, (found, number) => (Number(number) * $factor) + "px");
};

// A copy of a style package with its sizes multiplied (the package is not changed). factor 1: the same object.
// WHY not the texts: a size key can hold "100%" or "auto"; a page multiplies a shadow with basic.scaleCssText().
// USAGE: params.style = basic.scaleStyle(params.style, params.scale);
basic.scaleStyle = function ($style, $factor) {
    if ($factor === 1 || !$style || typeof $style !== "object") return $style;
    const scaled = {};
    for (const key in $style) {
        const value = $style[key];
        const isGroup = (value !== null && typeof value === "object" && !Array.isArray(value));
        if (isGroup) {
            scaled[key] = basic.scaleStyle(value, $factor);
            continue;
        }
        scaled[key] = basic.isSizeKey(key) ? basic.scaleSize(value, $factor) : value;
    }
    return scaled;
};

// v26.11.05: the z-index of a layer (a list, a menu) that opens from obj: over the layer that holds obj, and at least
// $minimum. The layer of obj is its ancestor that is a direct child of page (a Dialog, a SidePanel, a popover); an
// object in the normal content of the page has no layer (the result is $minimum).
// WHY: the popups of the components are made on page with a fixed z-index (1000 - 3000), so a list opened from a field
//      in a Dialog (4000 and up) or in a SidePanel (1001) opened behind it and could not be used.
// USAGE: box.panel.zIndex = basic.zIndexAbove(box, 1001);   (when the panel opens: the field may have moved)
basic.zIndexAbove = function ($obj, $minimum = 0) {
    let node = ($obj && $obj.elem) ? $obj.elem : $obj;
    while (node && node.parentElement && node.parentElement !== page.elem) node = node.parentElement;
    const isInLayer = (node && node.parentElement === page.elem);
    const layerZIndex = isInLayer ? (parseInt(getComputedStyle(node).zIndex, 10) || 0) : 0;
    return Math.max($minimum, layerZIndex + 1);
};

// basic.storage.loadOr("settings", { theme: "light" })
basic.storage.loadOr = function ($key, $fallback) {
    const value = basic.storage.load($key);
    return (value === null) ? $fallback : value;
};

// Position and size values: 100 -> "100px", "100" -> "100px", "50%" / "calc(100% - 10px)" / "auto" -> as is.
const toCssLength = function ($value) {
    if (typeof $value == "string") {
        const s = $value.trim();
        if (s !== "" && !isNaN(Number(s))) return Number(s) + "px";
        return s;
    }
    return parseFloat($value) + "px"; // WHY: Same as basic.js for numbers. (NaN is ignored by the browser.)
};

// The four sides of a padding or a border: 4 (every side), [x, y] (left and right x, top and bottom y) or
// [left, top, right, bottom]. null: a value basic.js does not read (the style stays as it was).
// WHY three values are [x, y]: the padding of basic.js has always read them so.
const toFourSides = function ($value) {
    if (typeof $value === "number") return { left: $value, top: $value, right: $value, bottom: $value };
    if (!Array.isArray($value)) return null;
    const [first, second, third, fourth] = $value;
    if ($value.length === 1) return { left: first, top: first, right: first, bottom: first };
    if ($value.length === 2 || $value.length === 3) return { left: first, top: second, right: first, bottom: second };
    if ($value.length === 4) return { left: first, top: second, right: third, bottom: fourth };
    return null;
};

// The four corners of a round given as an array: [top, bottom] (the two top corners, the two bottom corners) or
// [topLeft, topRight, bottomRight, bottomLeft] (clockwise from the top left, as in CSS). Three values are read as
// two, as in padding. null: not read.
// WHY [top, bottom], not the diagonals of CSS: a sheet, a tab or the head of a card is round only at the top, a list
//      under a field only at the bottom. Only the left corners: [8, 0, 0, 8].
const toFourCorners = function ($value) {
    const [first, second, third, fourth] = $value;
    const isTopAndBottom = ($value.length === 2 || $value.length === 3);
    if ($value.length === 1) return { topLeft: first, topRight: first, bottomRight: first, bottomLeft: first };
    if (isTopAndBottom) return { topLeft: first, topRight: first, bottomRight: second, bottomLeft: second };
    if ($value.length === 4) return { topLeft: first, topRight: second, bottomRight: third, bottomLeft: fourth };
    return null;
};

// Adds a new object's element to the current default container.
const attachToContainer = function ($obj, $element) {
    if (!defaultContainerBox) {
        throw new Error("basic.js: The library is not ready yet. Create objects in start() or window.onload.");
    }
    $obj._containerBox = defaultContainerBox;
    defaultContainerBox.elem.appendChild($element);
};

// Is the container an HGroup / VGroup / AutoLayout?
// WHY: basic.js checked elem.style.display == "flex". A hidden group (visible: 0) has display "none",
//      so the children created in it were absolutely positioned instead of flex items.
const isFlexContainer = function ($box) {
    return !!($box && ($box._isFlex || ($box.elem && $box.elem.style.display == "flex")));
};

// Common methods and properties of basic objects.
// "translateY(4px) rotate(10deg)" + ("rotate", "45deg") -> "translateY(4px) rotate(45deg)"
// The part is changed in its place (the order of a transform matters); a new part is added at the end.
const setTransformPart = function ($transform, $name, $value) {
    const part = $name + "(" + $value + ")";
    const current = ($transform === "none") ? "" : ($transform || "");
    const pattern = new RegExp("(^|\\s|\\))" + $name + "\\([^)]*\\)"); // WHY: Not "rotateX(": the name must start a part.
    if (pattern.test(current)) {
        return current.replace(pattern, function (found, space) { return space + part; });
    }
    return (current.trim()) ? current.trim() + " " + part : part;
};

// role / aria: true / false -> "true" / "false"; null, undefined or "" -> the attribute is removed.
const setOrRemoveAttribute = function ($elem, $name, $value) {
    if ($value === null || $value === undefined || $value === "") {
        $elem.removeAttribute($name);
        return;
    }
    $elem.setAttribute($name, String($value));
};

class Basic_UIComponent {

    /*
    _type;
    _containerBox;

    _element;
    _visible;
    _displayType;
    _opacity;
    _rotate;

    _backgroundColor;

    _border;
    _borderColor;
    _round;
    
    _fontSize;
    _textColor;
    _textAlign;

    _motionString;
    _clickable;
    _eventFuncList;

    NOTE: Browsers perform "render optimization." JavaScript collects many small changes you make to the DOM or style attributes while it's running, then applies these changes all at once. But be careful! If you force Reflow/Style (for example, by calling .offsetHeight), the browser will be forced to apply all the changes at once.

    */

    constructor($type) {

        this._type = $type;

        this._visible = 1;
        this._displayType = "block";
        this._opacity = 1;
        this._rotate = 0;
        this._padding = 0;

        this._motionString = "none";
        this._clickable = 0;
        this._eventFuncList = []; // for _addEventListener() - Otomatik temizleme
        
    }

    // alternative for containerBox
    get parentBox() {
        return this._containerBox;
    }

    // alternative for containerBox
    set parentBox($value) {
        this._containerBox = $value;
    }

    get containerBox() {
        return this._containerBox;
    }

    set containerBox($value) {
        this._containerBox = $value;
    }

    // Hizalama ve boyutlandırma.

    get left() {
        if (this.position == "absolute") {
            return parseFloat(this.elem.style.left);
        } else {
            return this.elem.offsetLeft;
        }
    }

    set left($value) {
        this.elem.style.right = "";
        this.elem.style.left = toCssLength($value);
    }

    get top() {
        if (this.position == "absolute") {
            return parseFloat(this.elem.style.top);
        } else {
            return this.elem.offsetTop;
        }
    }

    set top($value) {
        this.elem.style.bottom = "";
        this.elem.style.top = toCssLength($value);
    }

    get right() {
        return parseFloat(this.elem.style.right);
    }

    set right($value) {
        this.elem.style.left = "";
        this.elem.style.right = toCssLength($value);
    }

    get bottom() {
        return parseFloat(this.elem.style.bottom);
    }

    set bottom($value) {
        this.elem.style.top = "";
        this.elem.style.bottom = toCssLength($value);
    }

    get totalLeft() {
        return calcSpace(this.elem, "Left");
    }

    get totalTop() {
        return calcSpace(this.elem, "Top");
    }
    
    get width() {

        if (typeof this._width != "string") {
            return this._width || 0;
        } else {
            return this.elem.offsetWidth;
        }

    }

    set width($value) {

        // VALUES TYPE:
        // 100
        // "auto"
        // "100%"
        // "calc(100% - 10px)"
        
        // "100" (numeric string) is stored as the number 100.
        if (typeof $value == "string" && $value.trim() !== "" && !isNaN(Number($value))) $value = Number($value);
        this._width = $value;
        this.elem.style.width = toCssLength($value);
        
    }

    get height() {

        if (typeof this._height != "string") {
            return this._height || 0;
        } else {
            return this.elem.offsetHeight;
        }
        
    }

    set height($value) {
        
        if (typeof $value == "string" && $value.trim() !== "" && !isNaN(Number($value))) $value = Number($value);
        this._height = $value;
        this.elem.style.height = toCssLength($value);

    }

    get rotate() {
        return this._rotate;
    }

    set rotate($value) {
        this._rotate = parseInt($value);
        // WHY: Only the rotate() part changes; a translate() or scale() in the transform stays (v26.10.23).
        this.elem.style.transform = setTransformPart(this.elem.style.transform, "rotate", $value + "deg");
    }

    // -- Hizalama ve boyutlandırma SONU

    // Genel özellikler

    get visible() {
        return this._visible;
    }

    set visible($value) {

        this._visible = $value;

        // display tipini daha sonra kullanmak üzere sakla.
        if (this.elem.style.display && this.elem.style.display != "none") {
            this._displayType = this.elem.style.display;
        }

        this.elem.style.display = ($value == 1) ? this._displayType : "none";

    }

    get clickable() {
        return this._clickable;
    }

    set clickable($value) {
        this._clickable = $value;
        this._textElem.style.pointerEvents = ($value == 1) ? "auto" : "none";
    }

    get opacity() {
        return this._opacity;
    }

    set opacity($value) {
        this._opacity = $value;
        this.elem.style.opacity = $value;
    }

    get color() {
        return this._backgroundColor;
    }

    set color($value) {
        this._backgroundColor = $value;
        this._textElem.style.backgroundColor = $value;
    }

    get padding() {
        return this._padding || 0;
    }

    // USAGE: padding: 10   padding: [12, 4] (x, y)   padding: [12, 4, 12, 8] (left, top, right, bottom)
    set padding($value) {
        this._padding = $value;
        const sides = toFourSides($value);
        if (!sides) return;
        this.elem.style.paddingLeft = sides.left + "px";
        this.elem.style.paddingTop = sides.top + "px";
        this.elem.style.paddingRight = sides.right + "px";
        this.elem.style.paddingBottom = sides.bottom + "px";
    }

    // -- Genel özellikler SONU

    // Kenarlık

    get border() {
        return this._border;
    }

    // USAGE: border: 1   border: [0, 1] (x, y)   border: [0, 0, 0, 1] (left, top, right, bottom: a line at the bottom)
    set border($value) {
        this._border = $value;
        if (!Array.isArray($value)) {
            this._textElem.style.borderWidth = $value + "px";
            return;
        }
        const sides = toFourSides($value);
        if (!sides) return;
        this._textElem.style.borderLeftWidth = sides.left + "px";
        this._textElem.style.borderTopWidth = sides.top + "px";
        this._textElem.style.borderRightWidth = sides.right + "px";
        this._textElem.style.borderBottomWidth = sides.bottom + "px";
    }

    get borderColor() {
        return this._borderColor;
    }

    set borderColor($value) {
        this._borderColor = $value;
        this._textElem.style.borderColor = $value;
    }

    get round() {
        return this._round;
    }

    // USAGE: round: 8   round: [12, 0] (top, bottom)   round: [12, 12, 4, 12] (topLeft, topRight, bottomRight, bottomLeft)
    set round($value) {
        this._round = $value;
        if (!Array.isArray($value)) {
            this._textElem.style.borderRadius = $value + "px";
            return;
        }
        const corners = toFourCorners($value);
        if (!corners) return;
        this._textElem.style.borderTopLeftRadius = corners.topLeft + "px";
        this._textElem.style.borderTopRightRadius = corners.topRight + "px";
        this._textElem.style.borderBottomRightRadius = corners.bottomRight + "px";
        this._textElem.style.borderBottomLeftRadius = corners.bottomLeft + "px";
    }

    // -- Kenarlık SONU
    
    // Metin özellikleri
    
    get fontSize() {
        return this._fontSize;
    }

    set fontSize($value) {
        this._fontSize = $value;
        this._textElem.style.fontSize = $value + "px";
    }

    // fontSize Alternatif kullanım.
    get textSize() {
        return this.fontSize;
    }

    set textSize($value) {
        this.fontSize = $value;
    }
    
    get textColor() {
        return this._textColor;
    }

    set textColor($value) {
        this._textColor = $value;
        this._textElem.style.color = $value;
    }

    get textAlign() {
        return this._textAlign;
    }

    set textAlign($value) {
        this._textAlign = $value;
        this._textElem.style.textAlign = $value;
    }
    
    // Metin özellikleri SONU

    get position() {
        return (this.elem.style.position) ? this.elem.style.position : "absolute";
    }

    set position($value) {
        this.elem.style.position = $value;

        if ($value == "relative") {
            this.left = 0;
            this.top = 0;
        }
    }

    // Otomatik hizalama metodları

    center($position) {
        moveToCenter(this, $position);
    }

    centerBy($obj, $position) {
        moveToCenterBy(this, $obj, $position);
    }

    aline($obj, $position, $space = 0, $secondPosition) {
        moveToAline(this, $obj, $position, $space, $secondPosition);
    }

    // -- Otomatik hizalama metodları SONU

    // *** v26.09.18 ADDITIONS (all objects) ***

    // The element that carries the color, border, click and text styles and the events: TextBox overrides it with its <input>.
    get _textElem() {
        return this.elem;
    }

    // Raw CSS without touching .elem:
    // obj.css = { whiteSpace: "nowrap" }   obj.css.whiteSpace = "nowrap"   obj.css = "white-space: nowrap"
    get css() {
        return this.elem.style;
    }

    set css($value) {
        if (!$value) return;
        if (typeof $value == "string") {
            this.elem.style.cssText += "; " + $value;
            return;
        }
        for (let key in $value) this.elem.style[key] = $value[key];
    }

    // "pointer", "default", "text", "move", "grab", "not-allowed"...
    get cursor() {
        return this._cursor || "";
    }

    set cursor($value) {
        this._cursor = $value || "";
        this.elem.style.cursor = this._cursor;
        if (this._textElem !== this.elem) this._textElem.style.cursor = this._cursor;
    }

    get zIndex() {
        const z = parseInt(this.elem.style.zIndex);
        return isNaN(z) ? 0 : z;
    }

    set zIndex($value) {
        this.elem.style.zIndex = ($value === "" || $value === null || $value === undefined) ? "" : String($value);
    }

    // "0 2px 8px rgba(0, 0, 0, 0.2)" or "none"
    get boxShadow() {
        return this.elem.style.boxShadow;
    }

    set boxShadow($value) {
        this.elem.style.boxShadow = $value || "";
    }

    // "opensans" (default), "opensans-bold", or any font family name.
    get fontFamily() {
        return this._fontFamily || "";
    }

    set fontFamily($value) {
        this._fontFamily = $value || "";
        this._applyFont();
    }

    // bold: 1 -> opensans-bold (the bundled bold font). With another fontFamily -> font-weight: bold.
    get bold() {
        return this._bold ? 1 : 0;
    }

    set bold($value) {
        this._bold = ($value) ? 1 : 0;
        this._applyFont();
    }

    _applyFont() {
        const family = this._fontFamily || "";
        const el = this._textElem;
        if (family === "" || family.indexOf("opensans") === 0) {
            el.style.fontFamily = (this._bold) ? "opensans-bold" : family;
            el.style.fontWeight = "";
        } else {
            el.style.fontFamily = family;
            el.style.fontWeight = (this._bold) ? "bold" : "";
        }
    }

    get italic() {
        return this._italic ? 1 : 0;
    }

    set italic($value) {
        this._italic = ($value) ? 1 : 0;
        this._textElem.style.fontStyle = ($value) ? "italic" : "";
    }

    // Number -> px (lineHeight: 24). String -> as is (lineHeight: "1.4" = 1.4 x font size).
    get lineHeight() {
        return this._lineHeight;
    }

    set lineHeight($value) {
        this._lineHeight = $value;
        this._textElem.style.lineHeight = (typeof $value == "number") ? $value + "px" : ($value || "");
    }

    // ellipsis: 1 -> one line, "..." at the end when the text does not fit the width.
    get ellipsis() {
        return this._ellipsis ? 1 : 0;
    }

    set ellipsis($value) {
        this._ellipsis = ($value) ? 1 : 0;
        const el = this._textElem;
        el.style.whiteSpace = ($value) ? "nowrap" : "";
        el.style.textOverflow = ($value) ? "ellipsis" : "";
        // WHY: Off -> back to clipContent (Label, Box: 0 -> visible), or to basic.css.
        el.style.overflow = ($value) ? "hidden" : ((this._clipContent === 0) ? "visible" : "");
    }

    // selectable: 1 -> the user can select and copy the text. (basic.css turns selection off for every object.)
    get selectable() {
        return this._selectable ? 1 : 0;
    }

    set selectable($value) {
        this._selectable = ($value) ? 1 : 0;
        this.elem.style.userSelect = ($value) ? "text" : "";
        this.elem.style.webkitUserSelect = ($value) ? "text" : "";
        if ($value) this.clickable = 1; // WHY: pointer-events: none blocks the selection too.
    }

    // Flex child (inside HGroup / VGroup): grow: 1 -> takes the free space. shrink: 1 -> can get smaller.
    get grow() {
        return this._grow || 0;
    }

    set grow($value) {
        this._grow = $value;
        this.elem.style.flexGrow = String($value);
    }

    get shrink() {
        return this._shrink || 0;
    }

    set shrink($value) {
        this._shrink = $value;
        this.elem.style.flexShrink = String($value);
    }

    // Text without HTML. Safe for user data (.text is innerHTML).
    get plainText() {
        return this._textElem.textContent;
    }

    set plainText($value) {
        this._textElem.textContent = ($value === null || $value === undefined) ? "" : String($value);
    }

    // *** v26.10.23 ADDITIONS: ACCESSIBILITY ***
    // On the element that takes the focus (the <input> of an Input).

    // role: "button", "tab", "tree"... "" or null removes it.
    get role() {
        return this._textElem.getAttribute("role") || "";
    }

    set role($value) {
        setOrRemoveAttribute(this._textElem, "role", $value);
    }

    // aria: { label: "Close", selected: true, level: 2 } -> aria-label, aria-selected, aria-level.
    // Only the given keys change. true / false -> "true" / "false". null, undefined or "" removes the attribute.
    // The keys are the ARIA names without "aria-" (activedescendant, labelledby: one word, as in ARIA).
    get aria() {
        const out = {};
        for (const attribute of this._textElem.attributes) {
            if (attribute.name.indexOf("aria-") === 0) out[attribute.name.slice(5)] = attribute.value;
        }
        return out;
    }

    set aria($value) {
        if (!$value) return;
        for (let key in $value) {
            setOrRemoveAttribute(this._textElem, "aria-" + key.toLowerCase(), $value[key]);
        }
    }

    // tabIndex: 0 -> the Tab key reaches it, -1 -> only focus() of the code. null or "" -> the default of the element.
    get tabIndex() {
        return this._textElem.tabIndex;
    }

    set tabIndex($value) {
        if ($value === null || $value === undefined || $value === "") {
            this._textElem.removeAttribute("tabindex");
            return;
        }
        this._textElem.tabIndex = Number($value);
    }

    // 1 after remove().
    get isRemoved() {
        return this._isRemoved ? 1 : 0;
    }

    // The basic.js objects directly inside this object (not the deeper ones).
    get children() {
        const list = [];
        const elems = this.elem.children;
        for (let i = 0; i < elems.length; i++) {
            if (elems[i]._basicObject) list.push(elems[i]._basicObject);
        }
        return list;
    }

    show() {
        this.visible = 1;
        return this;
    }

    hide() {
        this.visible = 0;
        return this;
    }

    toggle() {
        this.visible = (this.visible == 1) ? 0 : 1;
        return this;
    }

    setSize($width, $height) {
        if ($width !== undefined && $width !== null) this.width = $width;
        if ($height !== undefined && $height !== null) this.height = $height;
        return this;
    }

    setPosition($left, $top) {
        if ($left !== undefined && $left !== null) this.left = $left;
        if ($top !== undefined && $top !== null) this.top = $top;
        return this;
    }

    // Puts the object above its siblings (zIndex = highest sibling + 1). The DOM order does not change.
    bringToFront() {
        let max = 0;
        const parent = this.elem.parentElement;
        if (parent) {
            for (let i = 0; i < parent.children.length; i++) {
                const z = parseInt(parent.children[i].style.zIndex);
                if (!isNaN(z) && z > max) max = z;
            }
        }
        this.zIndex = max + 1;
        return this;
    }

    // Is $obj inside this object (at any depth)?
    contains($obj) {
        return !!($obj && $obj !== this && $obj.elem && this.elem.contains($obj.elem));
    }

    // Like on(), but the function runs only once. Returns the remover function.
    once($eventName, $func, $useCapture = false) {
        let removeEvent = null;
        removeEvent = this.on($eventName, function (self, event) {
            if (removeEvent) removeEvent();
            $func(self, event);
        }, $useCapture);
        return removeEvent;
    }

    // Animates property changes and returns a Promise:
    // await box.animate({ left: 100, opacity: 0.5 }, 300);   box.animate({ width: 200 }, 500, "ease-out").then(...)
    // The transition set by setMotion() is restored when the animation ends.
    animate($props = {}, $duration = 300, $easing = "ease") {

        const _that = this;

        return new Promise(function (resolve) {

            if (_that._isRemoved) { resolve(_that); return; }

            // The transition to restore is the one before the first animate() call (chained calls keep it).
            if (_that._animateTimeout) {
                clearTimeout(_that._animateTimeout);
                // WHY: The animation is cut by this one: its Promise is resolved now (await must not wait forever).
                if (_that._animateResolve) _that._animateResolve(_that);
            } else {
                _that._animateBaseTransition = _that.elem.style.transition;
            }

            _that.elem.style.transition = "all " + $duration + "ms " + $easing;
            void _that.elem.offsetWidth; // WHY: Forces a reflow, so the transition starts from the current values.

            for (let key in $props) _that[key] = $props[key];

            _that._animateResolve = resolve;
            _that._animateTimeout = setTimeout(function () {
                _that._animateTimeout = null;
                _that._animateResolve = null;
                if (!_that._isRemoved) _that.elem.style.transition = _that._animateBaseTransition || "";
                resolve(_that);
            }, $duration + 20);

        });

    }

    // *** v26.10.23 ADDITIONS (all objects): THE GLOBAL THINGS OF AN OBJECT ARE CLEANED BY ITS remove() ***
    // WHY: A component had to clean its window / document events, its timers, its page.onResize and the objects it
    //      made on the page in its own remove() (42 components overrode remove() for it; a forgotten one leaked).

    // An event of another element (window, document...): func(self, event). Returns the remover function.
    // obj.listenTo(window, "keydown", function (self, event) {})
    listenTo($target, $eventName, $func, $useCapture = false) {
        return this._addEventListener($eventName, $func, $target, $useCapture);
    }

    // The resize of the window: func(self, event). Returns the remover function. (page.onResize is not cleaned.)
    onPageResize($func) {
        return this.listenTo(window, "resize", $func);
    }

    // A timer of the object: func(self) once after ms. Returns the cancel function.
    after($ms, $func) {
        const _that = this;
        if (!this._timerList) this._timerList = new Set();
        const id = setTimeout(function () {
            _that._timerList.delete(id);
            if (!_that._isRemoved) $func(_that);
        }, $ms);
        this._timerList.add(id);
        return function () { clearTimeout(id); _that._timerList.delete(id); };
    }

    // A timer of the object: func(self) every ms. Returns the stop function.
    every($ms, $func) {
        const _that = this;
        if (!this._intervalList) this._intervalList = new Set();
        const id = setInterval(function () { if (!_that._isRemoved) $func(_that); }, $ms);
        this._intervalList.add(id);
        return function () { clearInterval(id); _that._intervalList.delete(id); };
    }

    // An object made somewhere else (Ex: a menu on the page) is removed with this one. Returns the object.
    // const menu = obj.own(createIn(page, function () { return Box(...); }))
    own($obj) {
        if (!$obj) return $obj;
        if (!this._ownedList) this._ownedList = [];
        this._ownedList.push($obj);
        return $obj;
    }

    // The mouse comes on / leaves the object: func(self, isOver, event). Returns the remover function.
    // obj.onHoverChange(function (self, isOver) { self.color = isOver ? "#EEE" : "white"; })
    onHoverChange($func) {
        const removeEnter = this.on("mouseenter", function (self, event) { $func(self, 1, event); });
        const removeLeave = this.on("mouseleave", function (self, event) { $func(self, 0, event); });
        return function () { removeEnter(); removeLeave(); };
    }

    // A focus ring for the keyboard only (:focus-visible: not after a mouse click). "" or 0: no ring.
    // WHY: Components drew it by hand with focus / blur / mousedown events.
    setFocusRing($color = "rgba(95, 158, 160, 0.8)") {
        basic.addCss("basic-focus-ring", ".basic-focus-ring:focus { outline: none; }" +
            ".basic-focus-ring:focus-visible { outline: 2px solid var(--basic-focus-ring); outline-offset: -2px; }");
        const el = this._textElem;
        el.classList.toggle("basic-focus-ring", !!$color);
        if ($color) el.style.setProperty("--basic-focus-ring", $color);
        return this;
    }

    // *** v26.10.23 ADDITIONS END ***

    // *** v26.09.18 ADDITIONS END ***

    // Nesneyi sil.
    remove() {

        // WHY: A child can be removed by its parent (below) and by its own code. Only the first call works.
        if (this._isRemoved) return;
        this._isRemoved = 1;

        // 0. Remove the basic.js objects inside this object too.
        // WHY: Only this object was cleaned before. Its children kept their global registrations
        //      (resizeDetection list and ResizeObserver, page.onResize of ScrollBar, DatePicker, TimePicker,
        //      static lists like RadioButton groups...), so a removed page stayed in the memory with all
        //      of its objects (about 400 DOM nodes and 250 event listeners for every page change).
        // v26.11.05 WHY containment, not a global counter: a component removed by the cascade of its parent removes
        //      the panel it owns on page (own(), or its remove()). That panel is not inside the parent, but the old
        //      counter skipped its cascade too, so its ScrollBars and components leaked (a page.onResize listener, a
        //      MutationObserver and the DOM of every list) at every page change.
        const thisElem = this.elem;
        const isInCascade = removeCascadeRoots.some(function (rootElem) { return rootElem !== thisElem && rootElem.contains(thisElem); });

        if (!isInCascade) {

            removeCascadeRoots.push(thisElem);

            try {

                const childElements = this.elem.querySelectorAll("*");

                // Parents first (document order).
                // WHY: destroy() of a component can clean its own children, then they are skipped here.
                for (let i = 0; i < childElements.length; i++) {

                    const child = childElements[i]._basicObject;
                    if (!child || child === this || child._isRemoved) continue;

                    try {
                        // Components clean their global events in destroy(). (Component template)
                        if (typeof child.destroy === "function") child.destroy();
                        if (!child._isRemoved) child.remove();
                    } catch (error) {
                        println("basic.js: A child object could not be removed: " + error.message, "warn");
                    }

                }

            } finally {
                removeCascadeRoots.pop();
            }

        }

        // v26.09.18: Pending timers of this object must not run after it is removed.
        if (this._setMotionTimeout) clearTimeout(this._setMotionTimeout);
        if (this._withMotionTimeout) clearTimeout(this._withMotionTimeout);
        if (this._dontMotionTimeout) clearTimeout(this._dontMotionTimeout);
        if (this._animateTimeout) clearTimeout(this._animateTimeout);
        if (this._animateResolve) { this._animateResolve(this); this._animateResolve = null; } // WHY: await animate() ends.

        // v26.10.23: the timers of after() / every() and the objects of own(). (listenTo / onPageResize are events: step 1)
        if (this._timerList) { this._timerList.forEach(function (id) { clearTimeout(id); }); this._timerList.clear(); }
        if (this._intervalList) { this._intervalList.forEach(function (id) { clearInterval(id); }); this._intervalList.clear(); }
        if (this._ownedList) {
            const owned = this._ownedList;
            this._ownedList = null;
            owned.forEach(function (obj) {
                try { if (obj && !obj._isRemoved && typeof obj.remove === "function") obj.remove(); }
                catch (error) { println("basic.js: An owned object could not be removed: " + error.message, "warn"); }
            });
        }

        // 1.  Eklenmiş tüm eventleri kaldır. _addEventListener() - Otomatik temizleme
        if (this._eventFuncList && this._eventFuncList.length) {
            for (let i = this._eventFuncList.length - 1; i >= 0; i--) {
                const ev = this._eventFuncList[i];
                ev.elem.removeEventListener(ev.eventName, ev.eventFunc, ev.capture);
                this._eventFuncList.pop();
            }
        }

        // 2. Eğer resizeDetection kaydı varsa, onu da kaldır
        if (resizeDetection && typeof resizeDetection.remove_onResize === "function") {
            resizeDetection.remove_onResize(this.elem, null); // null ile tüm fonksiyonları sil
        }

        // NOTE: Eğer page.onResize kullanılmış ise manuel kaldırılmalı.

        // 3. DOM'dan sil
        this.elem.remove();

        // 4. Tüm özellikleri sil:
        /*
        const _this = this;
        setTimeout(function() {
            for (let key in _this) {
                delete _this[key];  // Tüm özellikleri sil
            }
        }, 1000); // WHY: May be have a css animation
        */

    }

    // Toplu özellik değiştirmesi.
    props($defaultParams, $params, $props) {
        setProparties(this, $defaultParams, $params, $props);
        return this;
    }

    // Olay ekleme: onClick, onResize da kullanılıyor.
    _addEventListener($eventName, $func, $element, $useCapture = false) {

        /* // More options:
        $useCapture =
        {
            capture: false,    // Event capture mı bubbling mi? (varsayılan: false)
            once: false,       // Sadece 1 defa mı çalışsın? (true ise dinleyici otomatik kaldırılır)
            passive: false     // `event.preventDefault()` çağrılmayacaksa true yapılabilir
        }
        */

        let _that = this;

        const eventFunc = function (event) {
            $func(_that, event); // İlk parametre nesnenin kendisi.
        }
        $element.addEventListener($eventName, eventFunc, $useCapture);

        // Otomatik temizleme için kaydet.
        const eventDataItem = {};
        eventDataItem.eventName = $eventName;
        eventDataItem.originalFunc = $func;
        eventDataItem.eventFunc = eventFunc;
        eventDataItem.elem = $element;
        // WHY: removeEventListener() must get the same capture value, or a capture listener stays.
        eventDataItem.capture = (typeof $useCapture == "object" && $useCapture !== null) ? !!$useCapture.capture : !!$useCapture;

        this._eventFuncList.push(eventDataItem); // Nesne .remove() edilirken, hepsi temizlenir.

        // WHY: The remover removes its own listener (the same function can be added to several events).
        const removeEvent = function() {
            const index = _that._eventFuncList ? _that._eventFuncList.indexOf(eventDataItem) : -1;
            if (index < 0) return;
            _that._eventFuncList.splice(index, 1);
            eventDataItem.elem.removeEventListener(eventDataItem.eventName, eventDataItem.eventFunc, eventDataItem.capture);
        };

        return removeEvent; // Eklenen olayı kolayca silmek için fonksiyon döndür.

    };

    // Olay silme: remove_onClick, remove_onResize da kullanılıyor.
    _removeEventListener($eventName, $func, $element) {

        //Otomatik temizleme
        // WHY: The event name and the element must match too: the same function can be on click and keydown.
        for (let i = 0; i < this._eventFuncList.length; i++) {
            const item = this._eventFuncList[i];
            if (item.originalFunc == $func && item.eventName == $eventName && item.elem == $element) {
                this._eventFuncList.splice(i, 1);
                $element.removeEventListener($eventName, item.eventFunc, item.capture);
                break;
            }
        }
        
        //$element.removeEventListener($eventName, $func);

    };

    // NEW: Olay ekleme: object.on("click", function);
    on($eventName, $func, $useCapture = false) {

        const _elem = this._textElem; // WHY: textbox için olayları input elementine bağla.
        this.clickable = 1; // WHY: Clickable bazen 0 da unutulabilir, otomatik 1 ver. Gerekirse kullanıcı 0 yapar.
        
        return this._addEventListener($eventName, $func, _elem, $useCapture);

        /* #1
        _elem.addEventListener($eventName, $func, $useCapture);

        // Olayı kolayca silebilmek için hazır bir fonksiyon oluştur.
        const removeEvent = function() {
            _elem.removeEventListener($eventName, $func);
        };

        return eventInfo;

        */
        
        // TODO: $eventName resize ise, resizeDetection.onResize ile ekleme yapılabilir.

    }
    // NOTE: Bir olay eklendiğinde, silme fonksiyonunu oluşturup, return ediyor.

    // NEW: Olay ekleme: object.off("click", function);
    off($eventName, $func) {

        // Eğer ihityaç olursa, manuel olarak da, tek tek eventler silinebilir.
        const _elem = this._textElem;
        
        //_elem.removeEventListener($eventName, $func);
        this._removeEventListener($eventName, $func, _elem);

    }

    onResize($func) {
        resizeDetection.onResize(this, $func);
    }

    remove_onResize($func) {
        resizeDetection.remove_onResize(this.elem, $func);
    }

    // Hareket
    setMotion($motionString) {

        // example motionString: "left 1s, top 1s, width 1s, height 1s, transform 1s, background-color 1s, border-radius 1s, opacity 1s"
        // example motionString: "all 0.3s"
        //this.setMotionNow($motionString);
        const _that = this;

        if(this._setMotionTimeout) clearTimeout(this._setMotionTimeout);
        this._setMotionTimeout = setTimeout(function(){
            _that.setMotionNow($motionString);
        }, motionController.DONT_MOTION_TIME);

    }

    getMotion() {
        return this._motionString;
    }

    setMotionNow($motionString) {

        this._motionString = $motionString;
        this.elem.style.transition = $motionString;

    }

    // Özellik değişimi, hareket ile olsun.
    withMotion($func) {

        const _that = this;

        if(this._withMotionTimeout) clearTimeout(this._withMotionTimeout);
        this._withMotionTimeout = setTimeout(function() {
            _that.canMotionNow();
             $func(_that);
         }, motionController.WITH_MOTION_TIME);

    }

    // Harekete, belli bir süre ara ver.
    dontMotion() {

        this.elem.style.transition = "none";
        const _that = this;

        if(this._dontMotionTimeout) clearTimeout(this._dontMotionTimeout);
        this._dontMotionTimeout = setTimeout(function(){
            _that.elem.style.transition = _that._motionString;
        }, motionController.DONT_MOTION_TIME);

    }

    // Harekete arayı, süresi dolmadan iptal et.
    canMotionNow() {
        this.elem.style.transition = this._motionString;
    }

}

/* MAINBOX COMPONENT (page) */
class MainBox {

    /*
    _box;
    _element;
    _bodyElement;
    _backgroundColor;
    _zoom;
    */

    constructor() {

        this._bodyElement = document.getElementsByTagName("BODY")[0];
        this._element = this._bodyElement;

        this._backgroundColor = "white";
        this._zoom = 1;

    }

    // short usage of element
    get elem() {
        return this._element;
    }

    get element() {
        return this._element;
    }

    /*
    get contElement() {
        return this._element;
    }
    */
    // NOTE: .elem, .elem, .elem all the same. You can delete contElement --> element

    get bodyElement() {
        return this._bodyElement;
    }

    get mainBox() {
        return this._box;
    }

    set mainBox($value) {
        this._box = $value;
        this._element = this._box.elem;
    }

    get width() {
        let _w;
        _w = window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth;
        return withPageZoom(_w);
    }

    get height() {
        let _h;
        _h = window.innerHeight || document.documentElement.clientHeight || document.body.clientHeight;
        return withPageZoom(_h);
    }

    // .text alternatif kullanım:
    get html() {
        return this._box.elem.innerHTML;
    }

    set html($value) {
        this._box.elem.innerHTML = $value;
    }

    get zoom() {
        return this._zoom;
    }

    set zoom($value) {
        this._zoom = $value;
        this.bodyElement.style.transformOrigin = "top left";
        this.bodyElement.style.transform = "scale(" + $value + ")";

        page.refreshSize();

    }

    get color() {
        return this._backgroundColor;
    }

    set color($value) {
        this._backgroundColor = $value;
        this.bodyElement.style.backgroundColor = $value;
    }

    // fit
    fit($value = document.body.clientWidth, $maxValue) {

        // WHY: onResize da hesaplama yaparken, zoom değerini hesaba katmasın diye.
        // mesela page.width zoom değeri hesaba katıldığında farklı oluyor.
        page.zoom = 1; 
        let _w = page.width;

        // ikinci değer yok ise,
        $maxValue = $maxValue || $value;

        // ekran genişliği izin verilenden fazla ise,
        if (_w > $maxValue) {
            page.zoom = $maxValue / $value;
        } else {
            page.zoom = _w / $value;
        }

    };

    // fit
    autoFit($contentWidth, $contentHeight) {

        // WHY: onResize da hesaplama yaparken, zoom değerini hesaba katmasın diye.
        // mesela page.width zoom değeri hesaba katıldığında farklı oluyor.
        page.zoom = 1; 

        const _currentCarpan = page.width / page.height;
        const _carpan = $contentWidth / $contentHeight;

        let _width = 0;

        // Yeterli genişlik yok ise; Genişliğe sığdır.
        if (_currentCarpan <= _carpan) {
            _width = page.width;

        // Yüksekliğe sığdır.
        } else {
            _width = page.height * _carpan;
            
        }

        page.fit($contentWidth, _width);

    };

    
    refreshSize() {
        page.mainBox.width = page.width;
        page.mainBox.height = page.height;
    }   
    

    onClick($func) {
        this._box._addEventListener("click", $func, window);
    }

    remove_onClick($func) {
        this._box._removeEventListener("click", $func, window);
    }

    onResize($func) {
        this._box._addEventListener("resize", $func, window);
    }

    remove_onResize($func) {
        this._box._removeEventListener("resize", $func, window);
    }

    // *** v26.09.18 ADDITIONS (page) ***

    // Window events: page.on("keydown", function (self, event) {}). Returns the remover function.
    on($eventName, $func, $useCapture = false) {
        return this._box._addEventListener($eventName, $func, window, $useCapture);
    }

    off($eventName, $func) {
        this._box._removeEventListener($eventName, $func, window);
    }

    onKeyDown($func) {
        return this.on("keydown", $func);
    }

    remove_onKeyDown($func) {
        this.off("keydown", $func);
    }

    // The browser tab title.
    get title() {
        return document.title;
    }

    set title($value) {
        document.title = $value;
    }

    // *** v26.09.18 ADDITIONS END ***

    add($obj) {
        // Eklenen nesnenin, üst nesnesi değişiyor.
        if ($obj.containerBox != this) {
            $obj.containerBox = this;
            // this.box.clickable = 1;
            this.elem.appendChild($obj.elem);
        }
    }

}

/* BOX COMPONENT */
class BBox extends Basic_UIComponent {

    constructor($left = -1000, $top = -1000, $width = 100, $height = 100) {
        
        super("box");

        // Renk
        this._backgroundColor = "whitesmoke";

        // Kenarlık
        this._border = 0;
        this._borderColor = "rgba(0, 0, 0, 0.6)";
        this._round = 0;
        
        // Text
        this._fontSize = 16;
        this._textColor = "rgba(0, 0, 0, 0.8)";
        this._textAlign = "left";

        this._clipContent = 1;

        const divElement = document.createElement("DIV");
        divElement.classList.add("basic_box");

        divElement.style.left = toCssLength($left);
        divElement.style.top = toCssLength($top);

        this._element = divElement;
        attachToContainer(this, this._element);

        this.width = $width;
        this.height = $height;

        if (isFlexContainer(defaultContainerBox)) {
            this.position = "relative";
        }

        makeBasicObject(this);

    }

    get elem() {
        return this._element;
    }

    get element() {
        return this._element;
    }

    /*
    get contElement() {
        return this._element;
    }
    */

    get text() {
        return this.elem.innerHTML;
    }

    set text($value) {
        this.elem.innerHTML = $value;
    }

    // .text alternatif kullanım:
    get html() {
        return this.elem.innerHTML;
    }

    set html($value) {
        this.elem.innerHTML = $value;
    }

    get clipContent() {
        return this._clipContent;
    }

    set clipContent($value) {
        this._clipContent = $value;
        if ($value) {
            this.elem.style.overflowX = "hidden";
            this.elem.style.overflowY = "hidden";
        } else {
            this.elem.style.overflowX = "visible";
            this.elem.style.overflowY = "visible";
        }
    }
    
    get scrollX() {
        return (this.elem.style.overflowX == "auto") ? 1 : 0;
    }

    get scrollY() {
        return (this.elem.style.overflowY == "auto") ? 1 : 0;
    }

    set scrollX($value) {
        this.elem.style.overflowX = "hidden";

        if ($value == 1) {
            this.clickable = 1;
            this.elem.style.overflowX = "auto";
        }
    }

    set scrollY($value) {
        this.elem.style.overflowY = "hidden";

        if ($value == 1) {
            this.clickable = 1;
            this.elem.style.overflowY = "auto";
        }
    }

    onClick($func) {
        this.clickable = 1;
        this._addEventListener("click", $func, this.elem);
    }

    remove_onClick($func) {
        this._removeEventListener("click", $func, this.elem);
    }

    add($obj) {
        //if ($obj.containerBox != this) {
            // Eklenen nesnenin, üst nesnesini değiştir.
            $obj.containerBox = this;
            // İçine başka bir nesne eklendiğinde, artık basılabilir.
            //this.clickable = 1;
            this.elem.appendChild($obj.elem);
        //}
    }

    // Ağaç şeklinde kod blokları oluştumak için bir teknik. (Deneysel Teknik)
    in($func) {
        createIn(this, $func);
    }

}
//window.Box = Box;

// Alternatif kullanım
const createBox = function ($left, $top, $width, $height) {
    return new BBox($left, $top, $width, $height);
};
basic.createBox = createBox;

// Alternatif kullanım
/*
window.cbox = function ($left, $top, $width, $height) {
    return new BBox($left, $top, $width, $height);
}
*/

/* BUTTON COMPONENT */
class BButton extends Basic_UIComponent {

    constructor($left = -1000, $top = -1000, $width = basic.BUTTON_WIDTH, $height = basic.BUTTON_HEIGHT) {

        super("button");

        // renk
        this._backgroundColor = basic.BUTTON_COLOR;

        // kenarlık
        this._border = 1;
        this._borderColor = "rgba(0, 0, 0, 0.40)";
        this._round = 4;
        
        // text
        this._fontSize = 20;
        this._textColor = basic.BUTTON_TEXT_COLOR;
        this._textAlign = "center";

        this._clickable = 1;

        const buttonElement = document.createElement("BUTTON");
        buttonElement.innerHTML = "Button";
        buttonElement.classList.add("basic_button");
        buttonElement.setAttribute("type", "button");

        buttonElement.style.left = toCssLength($left);
        buttonElement.style.top = toCssLength($top);

        this._element = buttonElement;
        attachToContainer(this, this._element);

        this.width = $width;
        this.height = $height;

        if (isFlexContainer(defaultContainerBox)) {
            this.position = "relative";
        }

        makeBasicObject(this);

    }

    get elem() {
        return this._element;
    }

    get element() {
        return this._element;
    }

    /*
    get contElement() {
        return this._element;
    }*/

    get buttonElement() {
        return this._element;
    }

    get text() {
        return this.buttonElement.innerHTML;
    }

    set text($value) {
        this.buttonElement.innerHTML = $value;
    }

    // Buttonun value özelliğini kullan.
    get value() {
        return this.buttonElement.value;
    }

    set value($value) {
        this.buttonElement.value = $value;
    }

    get enabled() {
        return (this.buttonElement.disabled) ? 0 : 1;
    }

    set enabled($value) {
        this.buttonElement.disabled = ($value) ? 0 : 1;
    }

    get minimal() {
        return (this.buttonElement.classList.contains("minimal")) ? 1 : 0;
    }

    set minimal($value) {
        if ($value) {
            this.buttonElement.classList.add("minimal");
        } else {
            this.buttonElement.classList.remove("minimal");
        }
        // WHY (v26.10.27): basic.css gives a minimal one no border (0) and the others 1: border reads it (it read 1
        //      with minimal). A border written on it (border: 2) is stronger than the CSS: it stays.
        if (this.buttonElement.style.borderWidth === "") this._border = ($value) ? 0 : 1;
    }

    get spaceX() {
        return parseInt(this.elem.style.paddingLeft) || 0;
    }

    set spaceX($value) {
        this.elem.style.paddingLeft = $value + "px";
        this.elem.style.paddingRight = $value + "px";
    }

    onClick($func) {
        this.clickable = 1;
        this._addEventListener("click", $func, this.buttonElement);
    }

    remove_onClick($func) {
        this._removeEventListener("click", $func, this.buttonElement);
    }

    add($obj) {
        println("basic.js: add(): Insertion cannot be made inside the Button object.", "error");
    }

}
//window.Button = Button;

// Alternatif kullanım1
const createButton = function ($left, $top, $width, $height) {
    return new BButton($left, $top, $width, $height);
};
basic.createButton = createButton;

// Alternatif kullanım 2
/*
window.cbtn = function ($left, $top, $width, $height) {
    return new BButton($left, $top, $width, $height);
}
*/

/* TEXTBOX COMPONENT */
class BTextBox extends Basic_UIComponent {

    /*
    _titleElement;
    _mainElement;
    */

    constructor($left = -1000, $top = -1000, $width = basic.TEXTBOX_WIDTH, $height = basic.TEXTBOX_HEIGHT) {

        super("textbox");

        // renk
        this._backgroundColor = "white";

        // kenarlık
        this._border = 1;
        this._borderColor = "#4A4A4A";
        this._round = 4;
        
        // Text
        this._fontSize = 20;
        this._textColor = "#4A4A4A";
        this._textAlign = "left";

        this._clickable = 1;

        const mainElement = document.createElement("DIV");
        mainElement.classList.add("basic_textbox-main");
        this._mainElement = mainElement;

        const titleElement = document.createElement("DIV");
        titleElement.classList.add("basic_textbox-title");
        titleElement.innerHTML = "";
        this._titleElement = titleElement;

        const element = document.createElement("INPUT");
        element.value = "";
        element.classList.add("basic_textbox");
        element.setAttribute("type", "text");
        element.style.width = "100%";
        element.style.height = "100%";
        this._element = element;

        mainElement.style.left = toCssLength($left);
        mainElement.style.top = toCssLength($top);

        mainElement.appendChild(this._titleElement);
        mainElement.appendChild(this._element);

        attachToContainer(this, this._mainElement);

        this.width = $width;
        this.height = $height;

        if (isFlexContainer(defaultContainerBox)) {
            this.position = "relative";
        }

        makeBasicObject(this);

    }

    get elem() {
        return this._mainElement;
    }

    get element() {
        return this._mainElement;
    }
    /*
    get contElement() {
        return this._mainElement;
    }*/

    get inputElement() {
        return this._element;
    }

    set inputElement(elem) {
        this._element = elem;
    }

    get titleElement() {
        return this._titleElement;
    }

    get text() {
        return this.inputElement.value;
    }

    set text($value) {
        // WHY: null / undefined gelir ise hata vermek yerine alanı boşaltsın.
        this.inputElement.value = ($value === null || $value === undefined) ? "" : String($value);
    }

    // ÖZEL: renk, kenarlık, clickable ve metin özellikleri <input>'a gider (base setters use _textElem).
    get _textElem() {
        return this.inputElement || this.elem;
    }

    get title() {
        return this.titleElement.innerHTML;
    }

    set title($value) {
        this.titleElement.innerHTML = $value;
    }

    get enabled() {
        return (this.inputElement.disabled) ? 0 : 1;
    }

    set enabled($value) {
        this.inputElement.disabled = ($value) ? 0 : 1;
    }

    get minimal() {
        return (this.inputElement.classList.contains("minimal")) ? 1 : 0;
    }

    set minimal($value) {
        if ($value) {
            this.inputElement.classList.add("minimal");
        } else {
            this.inputElement.classList.remove("minimal");
        }
        // WHY (v26.10.27): basic.css gives a minimal one no border (0) and the others 1: border reads it (it read 1
        //      with minimal). A border written on it (border: 2) is stronger than the CSS: it stays.
        if (this.inputElement.style.borderWidth === "") this._border = ($value) ? 0 : 1;
    }

    // *** v26.09.18 ADDITIONS (Input / TextBox) ***

    // .value = .text (what most developers expect from an input)
    get value() {
        return this.text;
    }

    set value($value) {
        this.text = $value;
    }

    get plainText() {
        return this.text;
    }

    set plainText($value) {
        this.text = $value;
    }

    get placeholder() {
        return this.inputElement.placeholder;
    }

    set placeholder($value) {
        this.inputElement.placeholder = ($value === null || $value === undefined) ? "" : String($value);
    }

    // "text" (default), "password", "number", "email", "tel", "search", "url"
    get inputType() {
        return this.inputElement.type;
    }

    set inputType($value) {
        this.inputElement.type = $value || "text";
    }

    // 0 -> no limit
    get maxLength() {
        return (this.inputElement.maxLength > 0) ? this.inputElement.maxLength : 0;
    }

    set maxLength($value) {
        if ($value > 0) {
            this.inputElement.maxLength = $value;
        } else {
            this.inputElement.removeAttribute("maxlength");
        }
    }

    get readOnly() {
        return (this.inputElement.readOnly) ? 1 : 0;
    }

    set readOnly($value) {
        this.inputElement.readOnly = ($value) ? true : false;
    }

    focus() {
        this.inputElement.focus();
        return this;
    }

    blur() {
        this.inputElement.blur();
        return this;
    }

    // Selects the whole text.
    select() {
        this.inputElement.select();
        return this;
    }

    // Enter key: input.onEnter(function (self, event) {}). Returns the remover function.
    onEnter($func) {
        const wrapper = function (self, event) {
            if (event.key === "Enter") $func(self, event);
        };
        wrapper._enterFunc = $func;
        return this._addEventListener("keydown", wrapper, this.inputElement);
    }

    remove_onEnter($func) {
        for (let i = this._eventFuncList.length - 1; i >= 0; i--) {
            const item = this._eventFuncList[i];
            if (item.eventName == "keydown" && item.originalFunc._enterFunc === $func) {
                item.elem.removeEventListener("keydown", item.eventFunc, item.capture);
                this._eventFuncList.splice(i, 1);
            }
        }
    }

    // *** v26.09.18 ADDITIONS END ***

    onChange($func) {
        this._addEventListener("input", $func, this.inputElement);
    }

    remove_onChange($func) {
        this._removeEventListener("input", $func, this.inputElement);
    }

    add($obj) {
        println("basic.js: add(): Insertion cannot be made inside the TextBox object.", "error");
    }

}
//window.TextBox = TextBox;

// Alternatif kullanım
const createTextBox = function ($left, $top, $width, $height) {
    return new BTextBox($left, $top, $width, $height);
};
basic.createTextBox = createTextBox;
basic.createInput = createTextBox;

// Alternatif kullanım
/*
window.ctxt = function ($left, $top, $width, $height) {
    return new BTextBox($left, $top, $width, $height);
}
*/

/* LABEL COMPONENT */
class BLabel extends Basic_UIComponent {

    constructor($left = -1000, $top = -1000, $width = "auto", $height = "auto") {

        super("label");

        //this._value = "";
        this._backgroundColor = "transparent";

        // Kenarlık
        this._border = 0;
        this._borderColor = "rgba(0, 0, 0, 0.6)";
        this._round = 0;
        
        // Text
        this._fontSize = 20;
        this._textColor = "rgba(0, 0, 0, 0.8)";
        this._textAlign = "left";

        const divElement = document.createElement("DIV");

        //divElement.innerHTML = "";
        divElement.classList.add("basic_label");

        divElement.style.left = toCssLength($left);
        divElement.style.top = toCssLength($top);

        this._element = divElement;
        attachToContainer(this, this._element);

        this.width = $width;
        this.height = $height;

        if (isFlexContainer(defaultContainerBox)) {
            this.position = "relative";
        }

        makeBasicObject(this);

    }

    //sample: <b>text</b><br />

    get elem() {
        return this._element;
    }

    get element() {
        return this._element;
    }
    /*
    get contElement() {
        return this._element;
    }*/

    get text() {
        return this.elem.innerHTML;
    }

    set text($value) {
        this.elem.innerHTML = $value;
    }

    // clipContent: 1 (default) -> the text is cut at the edges of the label (basic.css: overflow hidden).
    // 0 -> not cut: the letters that go out of the line box (g, ş, ğ, Ö), text shadows, a text that does not fit.
    // WHY: ellipsis: 1 always cuts ("..." needs it).
    get clipContent() {
        return (this._clipContent === 0) ? 0 : 1;
    }

    set clipContent($value) {
        this._clipContent = ($value) ? 1 : 0;
        if (this._ellipsis) return;
        this.elem.style.overflow = ($value) ? "" : "visible";
    }

    get space() {
        return parseInt(this.elem.style.padding) || 0;
    }

    set space($value) {
        this.elem.style.padding = $value + "px";
    }

    get spaceX() {
        return parseInt(this.elem.style.paddingLeft) || 0;
    }

    set spaceX($value) {
        this.elem.style.paddingLeft = $value + "px";
        this.elem.style.paddingRight = $value + "px";
    }

    get spaceY() {
        return parseInt(this.elem.style.paddingTop) || 0;
    }

    set spaceY($value) {
        this.elem.style.paddingTop = $value + "px";
        this.elem.style.paddingBottom = $value + "px";
    }

    onClick($func) {
        this.clickable = 1;
        this._addEventListener("click", $func, this.elem);
    }

    remove_onClick($func) {
        //this.clickable = 0;
        this._removeEventListener("click", $func, this.elem);
    }

    add($obj) {
        println("basic.js: add(): Insertion cannot be made inside the Label object.", "error");
    }

}
//window.Label = Label;

// Alternatif kullanım
const createLabel = function ($left, $top, $width, $height) {
    return new BLabel($left, $top, $width, $height);
};
basic.createLabel = createLabel;

// Alternatif kullanım
/*
window.clbl = function ($left, $top, $width, $height) {
    return new BLabel($left, $top, $width, $height);
}
*/

//window.ImageObj = window.Image;

/* IMAGE COMPONENT */
class BImage extends Basic_UIComponent {

    // Not: CheckBox resim nesnesi ile yapılabilir.
    /*
    _autoSize;
    */

    constructor($left = -1000, $top = -1000, $width = 0, $height = 0) {

        super("image");

        this._autoSize = 1;
        this._space = 0;

        // Renk
        this._backgroundColor = "transparent";

        // kenarlık
        this._border = 0;
        this._borderColor = "rgba(0, 0, 0, 0.6)";
        this._round = 0;

        const imageElement = document.createElement("IMG");
        imageElement.classList.add("basic_image");

        imageElement.style.left = toCssLength($left);
        imageElement.style.top = toCssLength($top);

        this._element = imageElement;
        attachToContainer(this, this._element);

        super.width = $width;
        super.height = $height;

        const _that = this;

        if ($width || $height) {
            this.autoSize = 0;
        }

        // Resim yüklendiğinde, Otomatik boyutlandır.
        //if (this.autoSize > 0) {
            
            imageElement.addEventListener('load', function () {

                // if auto size
                if (_that.autoSize > 0) {
                    
                    const _autoSize = _that.autoSize;

                    _that.width = parseInt(_that.naturalWidth / _autoSize) + "px";
                    _that.height = parseInt(_that.naturalHeight / _autoSize) + "px";

                    // WHY: .width ve .height, autoSize değerini 0 yapar.
                    // Geri konmaz ise; aynı nesneye ikinci bir resim yüklendiğinde, eski ölçüde kalır.
                    _that.autoSize = _autoSize;

                }

            });
            
        //}

        if (isFlexContainer(defaultContainerBox)) {
            this.position = "relative";
        }

        makeBasicObject(this);

    }

    get elem() {
        return this._element;
    }

    get element() {
        return this._element;
    }
    /*
    get contElement() {
        return this._element;
    }*/

    get imageElement() {
        return this._element;
    }

    // Özel boyutlandırma komutları
    
    get width() {
        return super.width;
    }

    set width($value) {
        this.autoSize = 0;
        super.width = $value;
    }
    
    get height() {
        return super.height;
    }
    
    set height($value) {
        this.autoSize = 0;
        super.height = $value;
    }

    // *** v26.09.18 ADDITIONS (Icon / Image) ***

    // Alternative text. (Without it, load() writes the file path, as basic.js does.)
    get alt() {
        return this._alt;
    }

    set alt($value) {
        this._alt = $value;
        this.imageElement.setAttribute("alt", ($value === null || $value === undefined) ? "" : String($value));
    }

    // How the image fills its width and height: "cover", "contain", "fill", "none", "scale-down"
    get imageFit() {
        return this._imageFit || "";
    }

    set imageFit($value) {
        this._imageFit = $value || "";
        this.imageElement.style.objectFit = this._imageFit;
    }

    // *** v26.09.18 ADDITIONS END ***

    // Resim yüklendikten sonra, çalışır.
    get naturalWidth() {
        return this.imageElement.naturalWidth;
    }

    get naturalHeight() {
        return this.imageElement.naturalHeight;
    }

    // Resmi orjinal boyutuna ölçekler. 1: orjinal, 2: 2 kat küçült, 3: 3 kat küçült.
    get autoSize() {
        return this._autoSize;
    }

    set autoSize($value) {
        this._autoSize = $value;
    }

    get space() {
        return this._space;
        // return parseInt(this.elem.style.padding) || 0;
    }
    
    set space($value) {

        if ($value > 50) {
            $value = 50;
        }

        if ($value < 0) {
            $value = 0;
        }

        this._space = $value;
        //this.elem.style.padding = String($value + "%");
        const spaceX = parseInt((this.width / 100) * $value);
        const spaceY = parseInt((this.height / 100) * $value);

        this.elem.style.paddingLeft = spaceX + "px";
        this.elem.style.paddingRight = spaceX + "px";
        this.elem.style.paddingTop = spaceY + "px";
        this.elem.style.paddingBottom = spaceY + "px";

    }

    onClick($func) {
        this.clickable = 1;
        this._addEventListener("click", $func, this.elem);
    }

    remove_onClick($func) {
        //this.clickable = 0;
        this._removeEventListener("click", $func, this.elem);
    }

    onLoad($func) {
        this._addEventListener("load", $func, this.imageElement);
    }

    remove_onLoad($func) {
        this._removeEventListener("load", $func, this.imageElement);
    }

    load($imagePath) {
        this.imageElement.setAttribute("src", $imagePath);
        if (this._alt === undefined) this.imageElement.setAttribute("alt", $imagePath);
    }

    add($obj) {
        println("basic.js: add(): Insertion cannot be made inside the Image object.", "error");
    }

}
//window.BImage = BImage;

// Alternatif kullanım
const createImage = function ($left, $top, $width, $height) {
    return new BImage($left, $top, $width, $height);
};
basic.createImage = createImage;
basic.createIcon = createImage;

// Alternatif kullanım
/*
window.cimg = function ($left, $top, $width, $height) {
    return new BImage($left, $top, $width, $height);
}
*/

class BSound {

    /*
    _element;
    */

    constructor() {

        const element = document.createElement("AUDIO");
        const source = document.createElement("SOURCE");

        element.appendChild(source);

        this._element = element;
        document.body.appendChild(this._element);

        makeBasicObject(this);

    }

    get elem() {
        return this._element;
    }

    get element() {
        return this._element;
    }
    /*
    get contElement() {
        return this._element;
    }*/

    get soundElement() {
        return this._element;
    }

    // Sesin toplam süresi (saniye). Dosya hazır değil ise 0 döner.
    get time() {
        return (isNaN(this.elem.duration)) ? 0 : this.elem.duration;
    }

    // Sesin kalan süresi (saniye).
    get timeLeft() {
        return (isNaN(this.elem.duration)) ? 0 : (this.elem.duration - this.elem.currentTime);
    }

    get currentTime() {
        return this.elem.currentTime;
    }

    get paused() {
        return this.elem.paused;
    }

    get playing() {
        return !this.elem.paused;
    }

    get loop() {
        return (this.elem.getAttribute("loop") == "loop") ? 1 : 0;
    }

    set loop($value) {
        if ($value == 1) {
            this.elem.setAttribute("loop", "loop");
        } else {
            // WHY: loop bir "boolean attribute" tur. Boş değer verilir ise bile açık sayılır, silinmeli.
            this.elem.removeAttribute("loop");
        }
    }

    play() {
        if (this.paused) {
            this.elem.play();
        }
    }

    pause($value) {
        if (!this.paused) {
            this.elem.pause();
        }
    }

    stop() {
        if (!this.paused) {
            this.elem.pause();
        }
        this.elem.currentTime = 0; // WHY: A paused sound goes back to the start too.
    }
    
    onLoad($func) {
        let _that = this;
        this.elem.addEventListener("canplaythrough", function () {
            $func(_that);
        });
    }

    load($path) {

        const types = { mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", oga: "audio/ogg", m4a: "audio/mp4", aac: "audio/aac", webm: "audio/webm" };
        const extension = String($path).split(/[?#]/)[0].split(".").pop().toLowerCase();
        const source = this.elem.children[0];

        source.setAttribute("src", $path);
        // WHY: A wrong type (an .ogg file as "audio/wav") makes some browsers skip the file. Unknown: no type.
        if (types[extension]) source.setAttribute("type", types[extension]); else source.removeAttribute("type");

        // WHY: A changed <source> is not read again by itself: the second load() kept playing the first file.
        this.elem.load();

    }

    remove() {
        this.elem.remove();
    }

};
// WHY: Kütüphane bir IIFE içinde. Dışarı açılmaz ise new BSound() çalışmaz.
GAME_UI_GLOBALS.BSound = BSound;


/* ### FUNCTIONS ### */

// - bir elementin verilen yöne doğru ekran sınırına olan uzaklığını hesaplar.
// elem: box.elem, lbl.elem
// dir: "Left", "Top"
const calcSpace = function(elem, dir) {

    const _firstDiv = elem;

    let _space = 0;
    let _currentDiv = _firstDiv;

    while (_currentDiv.offsetParent) {
        _space += _currentDiv["offset" + dir];
        _currentDiv = _currentDiv.offsetParent;
    }

    return _space;

};

// Merges the sources into a new object, the first source wins.
const mergeLayers = function (...sources) {
    const out = {};
    for (const source of sources) {
        if (source) mergeIntoIfMissing(out, source);
    }
    return out;
};

// Set styles with style object.
const setProparties = function ($this, $defaultParams, $params, $props) {

    // Tüm özellikleri bu değişkende topla.
    const _params = mergeLayers($props, $params, $defaultParams);

    // Tüm özellikleri tek seferde nesneye uygula.
    for (let propName in _params) {
        $this[propName] = _params[propName];
    }

};


// Centering one object to box.
// WHY parseInt: an object on half a pixel is blurred.
const moveToCenter = function ($this, $position) {

    // WHY Number(): a border given as a text ("2") was counted too. An array basic.js does not read is no border.
    const border = $this.containerBox.border || 0;
    const borderSides = toFourSides(Array.isArray(border) ? border : Number(border)) || toFourSides(0);

    if ($position == "left" || !$position) {
        const insideWidth = $this.containerBox.width - borderSides.left - borderSides.right;
        $this.left = parseInt((insideWidth - $this.width) / 2);
    }

    if ($position == "top" || !$position) {
        const insideHeight = $this.containerBox.height - borderSides.top - borderSides.bottom;
        $this.top = parseInt((insideHeight - $this.height) / 2);
    }

};

// Centering one object to an other object.
const moveToCenterBy = function ($this, $obj, $position) {

    if ($position == "left" || !$position) {
        const _w = $obj.width;
        $this.left = parseInt((_w - $this.width) / 2) + $obj.left;

        if ($position) {
            $this.top = $obj.top;
        }

    }

    if ($position == "top" || !$position) {
        const _h = $obj.height;
        $this.top = parseInt((_h - $this.height) / 2) + $obj.top;

        if ($position) {
            $this.left = $obj.left;
        }

    }

};

// Alignment of one object with respect to another object.
const moveToAline = function ($this, $obj, $position, $space, $secondPosition) {

    if ($position == "left") {
        if (!isNaN($obj.left)) {
            $this.left = parseInt($obj.left - $this.width - $space);

        } else if (!isNaN($obj.right)) {
            $this.right = parseInt($obj.right + $obj.width + $space);

        }

        if (!isNaN($obj.top)) {
            $this.top = parseInt($obj.top);

        } else {
            $this.bottom = parseInt($obj.bottom);

        }

    } else if ($position == "top") {
        if (!isNaN($obj.top)) {
            $this.top = parseInt($obj.top - $this.height - $space);

        } else if (!isNaN($obj.bottom)) {
            $this.bottom = parseInt($obj.bottom + $obj.height + $space);

        }

        if (!isNaN($obj.left)) {
            $this.left = parseInt($obj.left);

        } else {
            $this.right = parseInt($obj.right);

        }


    } else if ($position == "right") {
        if (!isNaN($obj.left)) {
            $this.left = parseInt($obj.left + $obj.width + $space);

        } else if (!isNaN($obj.right)) {
            $this.right = parseInt($obj.right - $this.width - $space);

        }

        if (!isNaN($obj.top)) {
            $this.top = parseInt($obj.top);

        } else {
            $this.bottom = parseInt($obj.bottom);

        }

    } else if ($position == "bottom") {
        if (!isNaN($obj.top)) {
            $this.top = parseInt($obj.top + $obj.height + $space);

        } else if (!isNaN($obj.bottom)) {
            $this.bottom = parseInt($obj.bottom - $this.height - $space);

        }

        if (!isNaN($obj.left)) {
            $this.left = parseInt($obj.left);

        } else {
            $this.right = parseInt($obj.right);

        }


    } else {

        if (!isNaN($obj.top)) {
            $this.top = parseInt($obj.top);

        } else if (!isNaN($obj.bottom)) {
            $this.bottom = parseInt($obj.bottom);

        }

        if (!isNaN($obj.left)) {
            $this.left = parseInt($obj.left);

        } else if (!isNaN($obj.right)) {
            $this.right = parseInt($obj.right);

        }

    }

    if ($position == "left" || $position == "right") {

        const _difference = $obj.height - $this.height;

        switch ($secondPosition) {
            case "top":
                if (!isNaN($obj.top)) {
                    //$this.top += parseInt($obj.top);
        
                } else if (!isNaN($obj.bottom)) {
                    $this.bottom += parseInt(_difference);
        
                }
                break;
            case "bottom":
                if (!isNaN($obj.top)) {
                    $this.top += parseInt(_difference);
        
                } else if (!isNaN($obj.bottom)) {
                    //$this.bottom = parseInt($obj.bottom);
        
                }
                break;
            case "center":
                if (!isNaN($obj.top)) {
                    $this.top += parseInt(_difference / 2);
        
                } else if (!isNaN($obj.bottom)) {
                    $this.bottom += parseInt(_difference / 2);
        
                }
                break;
        }

    } else if ($position == "top" || $position == "bottom") {

        const _difference = $obj.width - $this.width;

        switch ($secondPosition) {
            case "left":
                if (!isNaN($obj.left)) {
                    //$this.left = parseInt($obj.left);
        
                } else if (!isNaN($obj.right)) {
                    $this.right = parseInt($obj.right + _difference);
        
                }
                break;
            case "right":
                if (!isNaN($obj.left)) {
                    $this.left += parseInt(_difference);
        
                } else if (!isNaN($obj.right)) {
                    //$this.right = parseInt($obj.right);
        
                }
                break;
            case "center":
                if (!isNaN($obj.left)) {
                    $this.left += parseInt(_difference / 2);
        
                } else if (!isNaN($obj.right)) {
                    $this.right += parseInt(_difference / 2);
        
                }
                break;
        }

    }
    
};

const withPageZoom = function ($value) {
    return parseFloat($value * (1 / page.zoom));
};
GAME_UI_GLOBALS.withPageZoom = withPageZoom;

const setLoopTimer = function ($time) {
    
    if (typeof loop === "function") {

        // Daha önceden oluşturulmuş ise temizle.
        if (loopTimer) { 
            loopTimer = clearInterval(loopTimer);
        }

        // Yenisini oluştur.
        if ($time == 0) {
            // Eğer tekrarlama zamanı 0 ise yenisini oluşturma.
        } else {
            loopTimer = setInterval(loop, $time);
        }
        
    }

};
GAME_UI_GLOBALS.setLoopTimer = setLoopTimer;

// Yeni eklenen nesneler, seçili box nesnesinin içinde oluşturulur.
const setDefaultContainerBox = function ($box) {

    previousDefaultContainerBox = defaultContainerBox || page;
    defaultContainerBox = $box;

};
GAME_UI_GLOBALS.setDefaultContainerBox = setDefaultContainerBox;

GAME_UI_GLOBALS.restoreDefaultContainerBox = function() {
    defaultContainerBox = previousDefaultContainerBox || page;
};
//window.restoreDefaultContainerBox = basic.restoreDefaultContainerBox;

// Nesne hangi kutu nesnesinin içine eklendiği.
const getDefaultContainerBox = function () {
    return defaultContainerBox;
};
GAME_UI_GLOBALS.getDefaultContainerBox = getDefaultContainerBox;

// Creates objects inside an existing container and then restores the default container.
// For example, adding rows to a component's list box after the component is created:
// createIn(box.list, function () { Label({ text: "Row" }); });
// NOTE: setDefaultContainerBox() alone is not part of the start/end stack; this function puts it back for you,
//       also when $func throws.
const createIn = function ($container, $func) {

    const previous = getDefaultContainerBox();
    // WHY: $func has its own start stack, so a group started and ended in it goes back to $container.
    // With the stack of the caller (createIn called between a startBox and its endBox), endGroup() went back
    // to the caller's box and the next objects were created there (the 2nd row of a list went to the page).
    const previousStartedBoxList = startedBoxList;
    startedBoxList = [];
    setDefaultContainerBox($container);

    try {
        // v26.10.23: the result of $func is returned. (const menu = createIn(page, function () { return Box(...); }))
        return $func($container);
    } finally {
        startedBoxList = previousStartedBoxList;
        setDefaultContainerBox(previous);
    }

};
GAME_UI_GLOBALS.createIn = createIn;

// Add your custom object to basic.js ecosystem.
const makeBasicObject = function($newObject) {

    // Element -> object link.
    // WHY: remove() finds the basic.js objects inside a removed object with it, to clean them too.
    if ($newObject && $newObject.elem) $newObject.elem._basicObject = $newObject;

    // Object can be called as that.
    previousThat = that;
    prevThat = previousThat;
    that = $newObject;

};
GAME_UI_GLOBALS.makeBasicObject = makeBasicObject;

const mergeIntoIfMissing = function (target, source, depth = 1, maxDepth = 4) {

    if (depth > maxDepth) return; // Maksimum derinlik sınırı

    for (let key in source) {
        // WHY: JSON.parse('{"__proto__": {...}}') gives an own "__proto__" key; target["__proto__"] is
        //      Object.prototype, so the merge would write into every object of the page.
        if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
        const sourceVal = source[key];
        const targetVal = target[key];

        if (
            typeof sourceVal === 'object' &&
            sourceVal !== null &&
            !Array.isArray(sourceVal)
        ) {
            // Eğer class instance ise → doğrudan referansla ata
            const isPlainObject = Object.getPrototypeOf(sourceVal)?.constructor?.name === 'Object';

            if (!isPlainObject) {
                if (!(key in target)) {
                    target[key] = sourceVal; // referansla ekle
                }
                continue;
            }

            // WHY: At the depth limit the object was replaced by an empty {} (the keys under it were lost).
            //      Now it is added as it is (by reference) when the target does not have it.
            if (depth >= maxDepth) {
                if (!(key in target)) target[key] = sourceVal;
                continue;
            }

            // Sıradan obje ise → katmanlı birleştir
            if (
                typeof targetVal !== 'object' ||
                targetVal === null ||
                Array.isArray(targetVal)
            ) {
                target[key] = {};
            }

            mergeIntoIfMissing(target[key], sourceVal, depth + 1, maxDepth);

        } else {
            if (!(key in target)) {
                target[key] = sourceVal;
            }
        }
    }

};

GAME_UI_GLOBALS.mergeIntoIfMissing = mergeIntoIfMissing;

// Sadece 1 kat derine inerek objeyi birleştirir.
/*
window.mergeInto = function (target, source) {

        for (let key in source) {
            if (
                typeof source[key] === 'object' &&
                source[key] !== null &&
                !Array.isArray(source[key]) &&
                typeof target[key] === 'object' &&
                target[key] !== null &&
                !Array.isArray(target[key])
            ) {
                // Sadece bir seviye derine inerek birleştir
                target[key] = { ...target[key], ...source[key] };
            } else {
                target[key] = source[key];
            }
        }       

};
*/

/*
window.mergeObject = function ($target, $source) {

    let result = {};
    
    const mergeShallow = function(target, source) {
        for (let key in source) {
            if (
                typeof source[key] === 'object' &&
                source[key] !== null &&
                !Array.isArray(source[key]) &&
                typeof target[key] === 'object' &&
                target[key] !== null &&
                !Array.isArray(target[key])
            ) {
                // Sadece bir seviye derine inerek birleştir
                target[key] = { ...target[key], ...source[key] };
            } else {
                target[key] = source[key];
            }
        }           
    }

    mergeShallow(result, $target);
    mergeShallow(result, $source);

    return result;

};
*/

// v26.09.18: one list per element (Map) instead of one flat list for all elements.
// WHY: The ResizeObserver callback looked at every registration for every resized element.
resizeDetection.map = new Map(); // elem -> [{ obj, func }]

resizeDetection.onResize = function($object, $func) {

    const list = resizeDetection.map.get($object.elem) || [];
    list.push({ obj: $object, func: $func });
    resizeDetection.map.set($object.elem, list);
    resizeDetection.whenDetected.observe($object.elem);

};

resizeDetection.remove_onResize = function($element, $func) {

    const list = resizeDetection.map.get($element);
    if (!list) return;

    // null -> every function of the element.
    const rest = ($func) ? list.filter(function (item) { return item.func != $func; }) : [];

    // Aynı nesnede başka dinleyici kalmış ise izlemeyi bırakma.
    if (rest.length) {
        resizeDetection.map.set($element, rest);
    } else {
        resizeDetection.map.delete($element);
        resizeDetection.whenDetected.unobserve($element);
    }

};

resizeDetection.whenDetected = new ResizeObserver(function(entries) {

    for (let i = 0; i < entries.length; i++) {
        const list = resizeDetection.map.get(entries[i].target);
        if (!list) continue;
        const copy = list.slice(); // WHY: A function may remove itself while we loop.
        for (let j = 0; j < copy.length; j++) {
            copy[j].func(copy[j].obj);
        }
    }

});

let startedBoxList = [];
let startedBoxAlertTimeout = null;
const checkStartedBox = function() {

    if (startedBoxAlertTimeout) {
        clearTimeout(startedBoxAlertTimeout);
    }

    startedBoxAlertTimeout = setTimeout(function() {

        const startedBoxCount = startedBoxList.length - 1;

        if (startedBoxCount > 0) {
            println("basic.js: Some started boxes were not ended. Count: " + startedBoxCount, "warn");
        }

    }, 100);

}
// Starts a box: it becomes the default container until its end call.
const pushStartedBox = function(box) {

    if (startedBoxList.length == 0) {
        startedBoxList.push(getDefaultContainerBox());
    }

    setDefaultContainerBox(box);
    startedBoxList.push(box);

    checkStartedBox();

    return box;

};

// AutoLayout helpers (shared by every group, created once).

const FLEX_DEFAULTS = {
    color: "transparent",
};

const FLEX_STYLES = {
    flexDirection: "row", // row, column
    flexWrap: "nowrap", // wrap, nowrap
    alignContent: "center",
    justifyContent: "center", // flex-start, center, flex-end (row)
    alignItems: "center", // flex-start, center, flex-end (column)
    gap: "0px",
    flexBasis: "auto", // Öğenin doğal boyutuna göre yer kaplamasını sağlar.
    flexGrow: 0, // Öğenin büyümesini engeller.
    flexShrink: 0, // Öğenin küçülmesini engeller.
};

// JUSTIFY: "left" / "start", "center", "right" / "end", "space-between", "space-around", "space-evenly"
const getJustifyContent = function(justify) {
    switch (justify) {
        case "left":
        case "top":
        case "start":
            return "flex-start";
        case "right":
        case "bottom":
        case "end":
            return "flex-end";
        case "center":
            return "center";
        default:
            return justify; // space-between, space-around, space-evenly
    }
};

const getFlexDirection = function(flow) {
    return (flow == "vertical") ? "column" : "row";
};

// align -> [justifyContent, alignItems] for flexDirection "row". (alignContent is always "center")
const FLEX_ALIGN = {
    "left top": ["flex-start", "flex-start"],
    "center top": ["center", "flex-start"],
    "right top": ["flex-end", "flex-start"],
    "left center": ["flex-start", "center"],
    "center center": ["center", "center"],
    "right center": ["flex-end", "center"],
    "left bottom": ["flex-start", "flex-end"],
    "center bottom": ["center", "flex-end"],
    "right bottom": ["flex-end", "flex-end"],
};
FLEX_ALIGN["center"] = FLEX_ALIGN["center center"];
for (const key of Object.keys(FLEX_ALIGN)) {
    const words = key.split(" ");
    if (words.length == 2) FLEX_ALIGN[words[1] + " " + words[0]] = FLEX_ALIGN[key];
}

// Writes the align styles into a style object (props or elem.style).
// NOTE: The list is for flexDirection "row", if it is not row, justifyContent and alignItems change places.
const applyFlexAlign = function($style, align, isRow) {
    const alignList = FLEX_ALIGN[align] || FLEX_ALIGN["center"];
    $style.alignContent = "center";
    $style.justifyContent = (isRow) ? alignList[0] : alignList[1];
    $style.alignItems = (isRow) ? alignList[1] : alignList[0];
};

// The gap of a group as a CSS text: 8 -> "8px", a text as it is, [x, y] -> "y x" (CSS writes the row gap first).
// x is the space between the items of a line, y between the lines (wrap: 1), as in padding; [8] is both, three
// values are read as two. null: an array basic.js does not read.
const checkGap = function(gap) {
    if (typeof gap == "number" && isFinite(gap)) return gap + "px"; // WHY: 2.5 -> "2.5px" too (not only integers).
    if (!Array.isArray(gap)) return gap;
    const [x, y] = gap;
    if (gap.length === 1) return x + "px";
    if (gap.length === 2 || gap.length === 3) return y + "px " + x + "px";
    return null;
};

// .flow, .align, .gap, .wrap, .justify of every group.
const FLEX_ACCESSORS = {
    flow: {
        get: function() {
            return this._flow;
        },
        set: function(flow) {
            this._flow = flow;
            this.elem.style.flexDirection = getFlexDirection(flow);
            this.align = this.align;
        }
    },
    align: {
        get: function() {
            return this._align;
        },
        set: function(align) {
            this._align = align;
            applyFlexAlign(this.elem.style, align, this.elem.style.flexDirection == "row");
            if (this._justify) this.elem.style.justifyContent = getJustifyContent(this._justify); // v26.09.18: justify wins
            if (this._stretch) this.elem.style.alignItems = "stretch"; // WHY: flow and align write alignItems again.
        }
    },
    // WHY a number reads as its text ("8px"): basic.js has always read it so. An array reads as it was given, as padding.
    // USAGE: gap: 8   gap: [12, 8] (12 between the items of a line, 8 between the lines of a wrap: 1 group)
    gap: {
        get: function() {
            return this._gap;
        },
        set: function(gap) {
            const gapText = checkGap(gap);
            if (gapText === null) return;
            this._gap = Array.isArray(gap) ? gap : gapText;
            this.elem.style.gap = gapText;
        }
    },
    // (v26.09.18)
    wrap: {
        get: function() {
            return this._wrap || 0;
        },
        set: function(wrap) {
            this._wrap = (wrap) ? 1 : 0;
            this.elem.style.flexWrap = (wrap) ? "wrap" : "nowrap";
        }
    },
    // (v26.09.18)
    justify: {
        get: function() {
            return this._justify || "";
        },
        set: function(justify) {
            this._justify = justify;
            this.elem.style.justifyContent = getJustifyContent(justify);
        }
    },
    // (v26.11.10) stretch: 1 -> the items without a width (VGroup) / a height (HGroup) fill the group across.
    // 0 gives the cross place of align back.
    stretch: {
        get: function() {
            return this._stretch || 0;
        },
        set: function(stretch) {
            this._stretch = (stretch) ? 1 : 0;
            if (this._stretch) {
                this.elem.style.alignItems = "stretch";
                return;
            }
            const alignStyles = {};
            applyFlexAlign(alignStyles, this._align, this.elem.style.flexDirection == "row");
            this.elem.style.alignItems = alignStyles.alignItems;
        }
    },
};

const startFlexBox = function(p1 = {}, p2, p3, p4, p5) {

    // - Hiç bir parametre girilmez ise boş obje girilmiş gibi işlem yapar.
    // - The first object parameter is the props, the missing positions before it are 0, 0, "100%", "100%".

    const args = [p1, p2, p3, p4, p5];
    const propsIndex = args.findIndex(arg => typeof arg == "object");
    let props = {};
    let box = null;

    if (propsIndex == -1) {
        box = createBox(p1, p2, p3, p4);
    } else {
        props = args[propsIndex];
        box = createBox(...[0, 0, "100%", "100%"].map((value, i) => (i < propsIndex) ? args[i] : value));
    }

    // Eğer fit:1 ise, objeyi otomatik olarak sar (shrink-to-fit).
    // hug: fit ile aynıdır, alternatif kullanım. (Figma'daki "hug contents")
    if (props.fit || props.hug) {
        props.fit = 1;
        props.hug = 1; // WHY: İkisi de aynı anlamda; box.fit ve box.hug aynı değeri versin.
        props.width = "auto";
        props.height = "auto";
    };

    // align; flow a ihtiyaç duyuyor. Eğer align verilmiş ama flow boş geçilmiş ise; default flow is "horizontal".
    if (props.align) {
        if (!props.flow) {
            props.flow = "horizontal";
        }
    }

    // FLOW:
    if (props.flow) {
        box._flow = props.flow;
        props.flexDirection = getFlexDirection(props.flow);
    }

    // ALIGN:
    if (props.align) {
        box._align = props.align;
        applyFlexAlign(props, props.align, props.flexDirection == "row");
    };

    // WRAP (v26.09.18): wrap: 1 -> the items continue on the next line / column when there is no space.
    if (props.wrap !== undefined) {
        box._wrap = (props.wrap) ? 1 : 0;
        props.flexWrap = (props.wrap) ? "wrap" : "nowrap";
    }

    // JUSTIFY (v26.09.18): the main axis placement, overrides the one from align.
    if (props.justify) {
        box._justify = props.justify;
        props.justifyContent = getJustifyContent(props.justify);
    }

    // STRETCH (v26.11.10): the cross axis of align is "stretch" (css: { alignItems: "stretch" } in short).
    if (props.stretch) {
        box._stretch = 1;
        props.alignItems = "stretch";
    }

    if (typeof props.gap == "number") {
        props.gap = checkGap(props.gap);
    }

    that.elem.style.display = "flex";
    box._isFlex = 1; // WHY: isFlexContainer() - the children stay flex items even when the group is hidden.
    box.props(FLEX_DEFAULTS, FLEX_STYLES, props);

    for (let parameterName in FLEX_STYLES) {
        box.elem.style[parameterName] = box[parameterName];
    }

    // WHY: The loop above writes the flex styles (alignItems, flexGrow, flexShrink...) again, over the props.
    //      grow, shrink and css of the props are applied after it, so they are not lost.
    //      Ex: VGroup({ align: "left top", css: { alignItems: "stretch" } }), HGroup({ grow: 1 })
    if (props.grow !== undefined) box.grow = props.grow;
    if (props.shrink !== undefined) box.shrink = props.shrink;
    if (props.css) box.css = props.css;
    box._propsCss = props.css; // WHY: VGroup() sets the flow after this, and the flow writes alignItems again.

    // GAP:
    if (box.gap) {
        box._gap = box.gap;
    };

    Object.defineProperties(box, FLEX_ACCESSORS);
    // WHY: the flex styles above wrote [x, y] as a text CSS does not read; the accessor writes its CSS text. The props
    //      of the page keep their array (a style package may be scaled again later).
    if (Array.isArray(props.gap)) box.gap = props.gap;

    return pushStartedBox(box);

};
GAME_UI_GLOBALS.startFlexBox = startFlexBox;
GAME_UI_GLOBALS.AutoLayout = startFlexBox;

GAME_UI_GLOBALS.HGroup = function(...args) {
    const group = startFlexBox(...args);
    //group.flow = "horizontal"; // WHY: It is default value "horizontal"
    return group;
};

GAME_UI_GLOBALS.VGroup = function(...args) {
    const group = startFlexBox(...args);
    group.flow = "vertical";
    if (group._propsCss) group.css = group._propsCss;
    return group;
};

const startBox = function(...args) {
    return pushStartedBox(Box(...args));
};
GAME_UI_GLOBALS.startBox = startBox;

const endBox = function() {

    // Açılmış kutu yok ise (fazladan end çağrısı) hiçbir şey yapma.
    // WHY: Aksi halde defaultContainerBox boşalıyor ve sonradan hiçbir nesne oluşturulamıyordu.
    if (startedBoxList.length == 0) {
        println("basic.js: There is no started box to end. (Extra end call)", "warn");
        return;
    }

    if (startedBoxList.length > 1) {
        startedBoxList.pop();
    }

    setDefaultContainerBox(startedBoxList[startedBoxList.length - 1]);

    if (startedBoxList.length == 1) {
        startedBoxList = [];
    }

};

GAME_UI_GLOBALS.endBox = endBox;
GAME_UI_GLOBALS.endFlexBox = endBox;
GAME_UI_GLOBALS.endAutoLayout = endBox;
GAME_UI_GLOBALS.endGroup = endBox;

let savedThat = null;
let savedExThat = null;
const savedThatStack = []; // WHY: A component created inside another one must not overwrite the saved that of the outer one.

const saveCurrentThat = function() {

    savedThat = that;
    savedExThat = previousThat;
    savedThatStack.push({ that: that, previousThat: previousThat });

};
GAME_UI_GLOBALS.saveCurrentThat = saveCurrentThat;

const restoreThatFromSaved = function() {

    const saved = savedThatStack.pop();
    if (saved) {
        savedThat = saved.that;
        savedExThat = saved.previousThat;
    }
    that = savedThat;
    previousThat = savedExThat;
    prevThat = previousThat;

};
GAME_UI_GLOBALS.restoreThatFromSaved = restoreThatFromSaved;

// Objects: Label, Input, Icon, Box, Button
// Shorts: lbl, inp, ico, box, btn

// Positional parameters, then an optional props object as the last parameter.
const withProps = function($create) {
    return function(...args) {

        let props = {};
        if (args.length && typeof args[args.length - 1] === "object") {
            props = args.pop();
        }

        const obj = $create(...args);
        obj.props(props);

        return obj;

    };
};

GAME_UI_GLOBALS.Label = withProps(createLabel);
GAME_UI_GLOBALS.Input = withProps(createTextBox);
GAME_UI_GLOBALS.Icon = withProps(createImage);
const Box = withProps(createBox);
GAME_UI_GLOBALS.Box = Box;
GAME_UI_GLOBALS.Button = withProps(createButton);

GAME_UI_GLOBALS.startObject = function($defaults, $params) {

    const _params = mergeLayers($params, $defaults);

    // Defaults values
    if (!_params.color) {
        _params.color = "transparent";
    }
    /*
    mergeIntoIfMissing(_params, {
        color: "transparent",
    });
    */

    saveCurrentThat();
    return startBox(_params);

};

GAME_UI_GLOBALS.endObject = function(box) {

    endBox();
    restoreThatFromSaved();
    makeBasicObject(box);
    return box;

};

// Başka bir Basic Object ten miras alarak yeni bir Basic Object oluşturma.
GAME_UI_GLOBALS.startExtendedObject = function(uiComponent, defaults, params) {

    const _params = mergeLayers(params, defaults);

    const _box = uiComponent(_params);
    saveCurrentThat();

    return _box;

};

GAME_UI_GLOBALS.endExtendedObject = function(box) {

    restoreThatFromSaved();
    makeBasicObject(box);
    return box;

};

GAME_UI_GLOBALS.Black = function(percent = 1) {
    if (percent == 0) return "transparent";
    if (percent == 1) return "black";
    return `rgba(0,0,0,${percent})`;
};

GAME_UI_GLOBALS.White = function(percent = 1) {
    if (percent == 0) return "transparent";
    if (percent == 1) return "white";
    return `rgba(255,255,255,${percent})`;
};

// Any color made transparent, like Black() / White(): Alpha("#456789", 0.5) -> "rgba(69,103,137,0.5)"
// A hex color (#RGB, #RGBA, #RRGGBB, #RRGGBBAA) becomes rgba. Any other color (a name, rgb(), var(--token))
// goes through color-mix. An alpha the color already has is multiplied: Alpha("#00000080", 0.5) is 25%.
GAME_UI_GLOBALS.Alpha = function(color, percent = 1) {

    if (percent == 0) return "transparent";
    if (percent == 1) return color;

    const text = String(color).trim();
    const isHex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text);
    if (!isHex) {
        const mixPercent = Math.round(percent * 1000) / 10;
        return "color-mix(in srgb, " + color + " " + mixPercent + "%, transparent)";
    }

    // WHY: #RGB is the short form of #RRGGBB: every digit is doubled.
    const hex = text.slice(1);
    const fullHex = (hex.length <= 4) ? hex.split("").map(function (digit) { return digit + digit; }).join("") : hex;
    const red = parseInt(fullHex.slice(0, 2), 16);
    const green = parseInt(fullHex.slice(2, 4), 16);
    const blue = parseInt(fullHex.slice(4, 6), 16);
    const ownAlpha = (fullHex.length === 8) ? parseInt(fullHex.slice(6, 8), 16) / 255 : 1;
    const alpha = Math.round(ownAlpha * percent * 1000) / 1000;

    return `rgba(${red},${green},${blue},${alpha})`;

};

// Çok fazla arka arkaya çağırılan fonksiyonların daha verimli çalışmasını sağlar. 
GAME_UI_GLOBALS.waitAndRun = function (timer, callback, delay = 3) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(callback, delay);
    return timer;
};


// When content is loaded,
window.addEventListener("load", function () {
    basic.start();
});

})();

// The names basic.js gave to GAME_UI_GLOBALS: the components and the layer use these
const basic = GAME_UI_GLOBALS.basic;
const println = GAME_UI_GLOBALS.println;
const random = GAME_UI_GLOBALS.random;
const BSound = GAME_UI_GLOBALS.BSound;
const withPageZoom = GAME_UI_GLOBALS.withPageZoom;
const setLoopTimer = GAME_UI_GLOBALS.setLoopTimer;
const setDefaultContainerBox = GAME_UI_GLOBALS.setDefaultContainerBox;
const restoreDefaultContainerBox = GAME_UI_GLOBALS.restoreDefaultContainerBox;
const getDefaultContainerBox = GAME_UI_GLOBALS.getDefaultContainerBox;
const createIn = GAME_UI_GLOBALS.createIn;
const makeBasicObject = GAME_UI_GLOBALS.makeBasicObject;
const mergeIntoIfMissing = GAME_UI_GLOBALS.mergeIntoIfMissing;
const startFlexBox = GAME_UI_GLOBALS.startFlexBox;
const AutoLayout = GAME_UI_GLOBALS.AutoLayout;
const HGroup = GAME_UI_GLOBALS.HGroup;
const VGroup = GAME_UI_GLOBALS.VGroup;
const startBox = GAME_UI_GLOBALS.startBox;
const endBox = GAME_UI_GLOBALS.endBox;
const endFlexBox = GAME_UI_GLOBALS.endFlexBox;
const endAutoLayout = GAME_UI_GLOBALS.endAutoLayout;
const endGroup = GAME_UI_GLOBALS.endGroup;
const saveCurrentThat = GAME_UI_GLOBALS.saveCurrentThat;
const restoreThatFromSaved = GAME_UI_GLOBALS.restoreThatFromSaved;
const Label = GAME_UI_GLOBALS.Label;
const Input = GAME_UI_GLOBALS.Input;
const Icon = GAME_UI_GLOBALS.Icon;
const Box = GAME_UI_GLOBALS.Box;
const Button = GAME_UI_GLOBALS.Button;
const startObject = GAME_UI_GLOBALS.startObject;
const endObject = GAME_UI_GLOBALS.endObject;
const startExtendedObject = GAME_UI_GLOBALS.startExtendedObject;
const endExtendedObject = GAME_UI_GLOBALS.endExtendedObject;
const Black = GAME_UI_GLOBALS.Black;
const White = GAME_UI_GLOBALS.White;
const Alpha = GAME_UI_GLOBALS.Alpha;
const waitAndRun = GAME_UI_GLOBALS.waitAndRun;

// basic.js starts once. WHY: attach() starts it when a game attaches before the "load" event, and the "load"
// listener of basic.js must not make a second page then
const GAME_UI_KIT_START = basic.start;
basic.start = function () {
    if (basic.isReady) return;
    GAME_UI_KIT_START.call(basic);
    // WHY: the main box of basic.js covers the whole window; until the CSS of the layer comes (at the first
    // attach) nothing makes it let the clicks of the page through
    if (page && page.mainBox) page.mainBox.elem.style.pointerEvents = "none";
};

// basic.css for the layer: every selector under .game-ui-root, no body rule, no font files (tools/build.js)
const GAME_UI_KIT_CSS = [
    ".game-ui-root .basic_box, .game-ui-root.basic_box, .game-ui-root .basic_label, .game-ui-root.basic_label, .game-ui-root .basic_button, .game-ui-root.basic_button, .game-ui-root .basic_textbox-main, .game-ui-root.basic_textbox-main, .game-ui-root .basic_image, .game-ui-root.basic_image { -webkit-tap-highlight-color: rgba(0, 0, 0, 0); touch-action: manipulation; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; -webkit-touch-callout: none; -webkit-text-size-adjust: auto; user-select: none; -webkit-user-select: none; }",
    ".game-ui-root .basic_box, .game-ui-root.basic_box { position: absolute; display: block; overflow-x: hidden; overflow-y: hidden; background-color: whitesmoke; border-radius: 0px; border: 0px solid rgba(0, 0, 0, 0.6); font-family: var(--game-ui-font); font-size: 16px; text-align: left; color: rgba(0, 0, 0, 0.8); padding: 0px; margin: 0px; box-sizing: border-box; pointer-events: none; }",
    ".game-ui-root .basic_label, .game-ui-root.basic_label { position: absolute; display: block; overflow: hidden; font-family: var(--game-ui-font); font-size: 20px; text-align: left; color: rgba(0, 0, 0, 0.8); background-color: transparent; border: 0px solid rgba(0, 0, 0, 0.6); padding: 0px; box-sizing: border-box; pointer-events: none; }",
    ".game-ui-root .basic_button, .game-ui-root.basic_button { position: absolute; display: block; overflow: hidden; font-family: var(--game-ui-font); font-size: 20px; text-align: center; color: rgba(0, 0, 0, 0.65); border: 1px solid rgba(0, 0, 0, 0.40); box-shadow: inset 0px -2px 0px 0px rgba(0, 0, 0, 0.40); margin: 0px; box-sizing: border-box; border-radius: 4px; background-color: #689BD2; background-image: linear-gradient(to bottom, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.02) 60%, rgba(0, 0, 0, 0.055)); background-position: left top; background-repeat: no-repeat; background-size: 100% 100%; pointer-events: auto; cursor: pointer; }",
    ".game-ui-root .basic_button.minimal, .game-ui-root.basic_button.minimal { border: 0px solid rgba(0, 0, 0, 0.40); box-shadow: none; background-image: none; }",
    ".game-ui-root .basic_button:focus, .game-ui-root.basic_button:focus { outline: none; }",
    ".game-ui-root .basic_button:disabled, .game-ui-root.basic_button:disabled { opacity: 0.6 !important; cursor: default; }",
    ".game-ui-root .basic_textbox-main, .game-ui-root.basic_textbox-main { position: absolute; display: block; }",
    ".game-ui-root .basic_textbox, .game-ui-root.basic_textbox { position: absolute; font-family: var(--game-ui-font); font-size: 20px; text-align: left; color: #4A4A4A; background-color: #FFFFFF; left: 0px; right: 0px; border: 1px solid #4A4A4A; width: 270px; height: 50px; padding: 12px 15px; margin: 0px; box-sizing: border-box; border-radius: 4px; background-image: linear-gradient(to top, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.02) 60%, rgba(0, 0, 0, 0.055)); background-position: left top; background-repeat: no-repeat; background-size: 100% 100%; pointer-events: auto; }",
    ".game-ui-root .basic_textbox.minimal, .game-ui-root.basic_textbox.minimal { border: 0px solid #4A4A4A; background-image: none; }",
    ".game-ui-root .basic_textbox:focus, .game-ui-root.basic_textbox:focus { outline: none; padding: 12px 14px; background-color: #FFFFFF; border: 2px solid #689BD2; }",
    ".game-ui-root .basic_textbox.minimal:focus, .game-ui-root.basic_textbox.minimal:focus { outline: none; padding: 12px 15px; border: 0px solid steelblue; }",
    ".game-ui-root .basic_textbox:disabled, .game-ui-root.basic_textbox:disabled { opacity: 0.6 !important; }",
    ".game-ui-root .basic_textbox-title, .game-ui-root.basic_textbox-title { position: absolute; background-color: transparent; font-family: var(--game-ui-font); font-size: 16px; text-align: left; color: #4A4A4A; height: 28px; top: -28px; left: 0px; padding: 2px; padding-left: 0px; border: 0px; border-top-left-radius: 6px; border-top-right-radius: 6px; border-bottom-left-radius: 0px; border-bottom-right-radius: 0px; background-image: none; }",
    ".game-ui-root .basic_image, .game-ui-root.basic_image { position: absolute; display: block; overflow: hidden; background-color: transparent; border: 0px solid rgba(0, 0, 0, 0.6); padding: 0px; margin: 0px; box-sizing: border-box; border-radius: 0px; pointer-events: none; }",
    ".game-ui-root .basic_box::-webkit-scrollbar, .game-ui-root.basic_box::-webkit-scrollbar { width: 0px; height: 0px; }",
    ".game-ui-root .basic_box::-webkit-scrollbar-thumb, .game-ui-root.basic_box::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.15); border-radius: 6px; border: 2px solid rgba(0, 0, 0, 0); background-clip: padding-box; }",
    ".game-ui-root .basic_box::-webkit-scrollbar-thumb:hover, .game-ui-root.basic_box::-webkit-scrollbar-thumb:hover { background: rgba(0, 0, 0, 0.2); border-radius: 6px; border: 2px solid rgba(0, 0, 0, 0); background-clip: padding-box; }",
    ".game-ui-root .basic_box::-webkit-scrollbar-thumb:active, .game-ui-root.basic_box::-webkit-scrollbar-thumb:active { background: rgba(0, 0, 0, 0.25); border-radius: 6px; border: 2px solid rgba(0, 0, 0, 0); background-clip: padding-box; }",
    ".game-ui-root .basic_box::-webkit-scrollbar-track, .game-ui-root.basic_box::-webkit-scrollbar-track { background: transparent; border-radius: 0px; background-clip: padding-box; }",
    ".game-ui-root .basic_box::-webkit-scrollbar-corner, .game-ui-root.basic_box::-webkit-scrollbar-corner { background-color: transparent; }",
    ".game-ui-root { --game-ui-font: system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif; }",
    ".game-ui-root, .game-ui-root * { font-family: var(--game-ui-font); }",
    ".game-ui-root[style*=\"opensans\"], .game-ui-root [style*=\"opensans\"] { font-family: var(--game-ui-font) !important; }",
    ".game-ui-root[style*=\"opensans-bold\"], .game-ui-root [style*=\"opensans-bold\"] { font-weight: 700 !important; }",
].join("\n");

// ---- kit/comp/smart-button.js ----

/* Bismillah */

/*

Smart Button - v26.11

THE DEFAULT BUTTON of new pages and projects.

THE MODEL PAGE: 02-comp-examples/smart-button.htm: new pages and projects take their buttons from it.
The other samples: smart-button-alternatif.htm (pill and outlined with the colors of the page), smart-button-3-ozden.htm
(the templates), smart-button-4-dark.htm (the dark templates and tones), smart-button-5-features.htm.

- A button with an icon and a text (or only one of them); the icon on the left or on top (iconPosition).
- THE LOOK IN THREE STEPS. The order: style > tone > the template.
  1. styleName: the template (the shape), gray. "ozden" (THE DEFAULT: #E3E3E3, a thin dark edge and a darker
     line at the bottom), "ozden2" (no bottom line), "ozden3" (a faint edge), "ozden4" (a ghost: no
     surface, no edge, only its hover is gray), "pill" (round, no edge, a bold text), "outlined" (round, a thicker
     edge with a line at its bottom). For a dark page (the draft _designs/smart-button-dark.htm):
     "ozdenDark" ... "ozden4Dark" (#2E2E2C, a white text and icon, the dark waiting clock).
     "minimal" / "minimalDark" (the minimal theme, _designs/minimal-theme.htm): 28 px high, a 13 px text, only a line
     that gets darker under the mouse; the main action takes the tone "ink" / "inkDark"; a delete "minimalDanger" /
     "minimalDangerDark" (the line and the text in the danger color).
     A template is only a style (SmartButton.styles); the minimal ones also give the height.
  2. tone: a color of the kit (SmartButton.tones), three colors: the button, the button under the mouse, its text.
     "white", "cyan" (the main action), "orange" (a delete, a reject), "yellow" (go on, but look first), "green"
     (after a good result), "blue" (nothing changes). For a dark page: "cyanDark", "orangeDark", "yellowDark",
     "greenDark", "blueDark" (deeper, a light text and a white icon). "": the gray of the template. setTone().
     "ink" / "inkDark" (the main action of the minimal templates) color the edge too (a tone with edge / hoverEdge).
     A tone looks the same on every template: its text (and its icon) come with it.
  3. style: your own look, only the keys you change. A color is two colors: the button and the button under the mouse.
     style: { box: { color: "#9DC7B5" }, hover: { color: "#91BCA9" } }
  Pressed, a button gets a little smaller and darker (animated: 1, style.press): a press has no color of its own.
- AN ICON BUTTON: labelText: "" -> the icon in the middle, no room at the sides; with no width it is a square
  (44 x 44). The same template and tone as a text button. Give it an ariaLabel.
  An "auto" height keeps the room of style.layout.padding (Ex: padding [10, 10] -> 44 x 44).
- HEIGHT: 44 by default (40 looked narrow); every template, pill and outlined too. An icon on
  top of a text makes it "auto" (as high as its padding and content).
- KEYBOARD AND ACCESSIBILITY: role "button", Tab reaches it, Enter / Space press it (Space when it goes up), a focus
  ring only for the keyboard; a click of the mouse does not take the focus (as the buttons of macOS: Enter and Space
  stay with the page or the field that had them); ariaLabel for a button with only an icon (else labelText is read).
- setEnabled(0): no click, no hover, out of the Tab order (aria-disabled): a flat light gray button, a faint edge, no
  bottom line, the text and the icon faint gray (the same for every color; chosen on
  experimental/smart-button-bench.htm).
- ASK (two clicks): ask: "Click again to delete." -> the first click turns the button orange (style.ask.button) and
  shows the text in a bubble over it (comp/tooltip.js, Tooltip.show(): it stays inside the screen; without
  tooltip.js only the orange button); the second click runs onClick. It forgets after style.ask.time. One button asks
  at a time. setAsk(text), cancelAsk(), isAsking. onBeforeClick(self) returns false: no ask and no onClick (Ex: a
  form with an error must not ask "Sure?" first). press(): a press like a click (the ask too), Ex: Enter in a field.
- WAITING: setWaiting(1) while a job runs (a download, a save): the text and the icon fade and a small animation is
  in the middle; the button can not be clicked. waitingType: "clock" (the default: the clock of the waiting views
  with moving hands; style.waiting.clock "ozden", or "ozdenDark" in the dark templates) or "dots" (three dots one
  after the other).
  setWaiting(0) ends it (after delay ms, if given). Nothing turns with prefers-reduced-motion.
  (comp/loading-screen.js draws its clock and its dots with SmartButton.createClockSvg / createDots)
- MOTION: animated: 1 (default): pressed 0.94 and a little darker. ripple: 0 (default; 1 gives a wave from the
  pressed point, from the middle for the keyboard; its color fits the button). setAnimated(0/1), setRipple(0/1).
- setStyle(style): changes the look after create with only the keys it gets.

USAGE:
SmartButton({ labelText: "Cancel", onClick: function (self) { } }); // the default: ozden, gray
SmartButton({ tone: "cyan", labelText: "Send", iconFile: "../assets/icons/send.png", onClick: send });
SmartButton({ styleName: "pill", tone: "blue", labelText: "Follow" });
SmartButton({ styleName: "ozdenDark", tone: "blueDark", labelText: "Send" }); // on a dark page
SmartButton({ styleName: "ozden2", tone: "white", labelText: "", iconFile: "trash.svg", ariaLabel: "Delete", ask: "Click again to delete.", onClick: deleteFile });
SmartButton({ labelText: "Archive", style: { box: { color: "#C3DBCE" }, hover: { color: "#B5D0C1" } } }); // your own color
const btnDownload = SmartButton({ labelText: "Download", onClick: function (self) {
    self.setWaiting(1);
    download().then(function () { self.setWaiting(0); });
} });
btnSave.setTone("green"); // another color after create ("": the gray of its template)

Started Date: January 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const SmartButtonDefaults = {
    key: "0",
    styleName: "ozden", // the template (SmartButton.styles): "ozden" (the default) ... "ozden4", "pill", "outlined", "ozdenDark" ... "ozden4Dark", "minimal", "minimalDark", "minimalDanger", "minimalDangerDark"
    tone: "", // a color of the kit (SmartButton.tones): "white", "cyan", "orange", "yellow", "green", "blue", "cyanDark"..., "ink" / "inkDark" (minimal). "": the gray of the template. setTone()
    width: "auto", // an icon button (labelText: "") is a square
    height: 44, // "auto": as high as its padding and content (an icon on top of a text is "auto")
    labelText: "Button", // "": an icon button
    allowHtml: 0, // 1: labelText is HTML (only for your own texts)
    iconFile: "", // "": no icon (Ex: "../comp/smart-button/alert-black.png")
    iconPosition: "left", // "left", "top"
    enabled: 1, // 0: gray, can not be pressed (set later with setEnabled)
    ariaLabel: "", // "": labelText is read. An icon button needs it (Ex: "Delete")
    waiting: 0, // 1: it waits (set later with setWaiting)
    waitingType: "clock", // "clock" (the default wait) or "dots"
    animated: 1, // 1: pressed it gets smaller and darker (style.press). setAnimated()
    ripple: 0, // 1: a wave from the pressed point (it works with animated: 0 too). setRipple()
    ask: "", // "Click again to delete.": two clicks (the first one asks with an orange button and this text in a bubble). setAsk()
    onBeforeClick: null, // function (self): false stops the press, with no ask either
    onClick: function (self) { }, // Not called while waiting
    onWaitingEnd: function (self) { }, // The wait ended (setWaiting(0))
    style: { // ozden (the default template)
        layout: {
            gap: 8,
            padding: [16, 0],
            align: "center center",
            // px less space on the side of the icon (an icon left of a text): the empty edge in an icon file and its
            // thin lines made that side look wider (measured 1 - 3 px). 0: the same on both sides
            iconSideTrim: 2,
        },
        icon: {
            width: 24,
            height: 24,
            opacity: 0.8,
            filter: "none", // a CSS filter: the dark templates turn the icon white ("brightness(0) invert(1)")
        },
        label: {
            fontSize: 20,
            textColor: Black(0.7),
            fontFamily: "opensans",
        },
        box: {
            color: "#E3E3E3",
            border: 1,
            borderColor: Black(0.35),
            round: 4,
            boxShadow: "inset 0 -2px 0 rgba(0, 0, 0, 0.25)",
        },
        hover: {
            color: "#D9D9D9", // under the mouse (pressed: this color, darker)
            borderColor: "", // the edge under the mouse. "": the edge of box (the minimal templates darken it)
        },
        // ask: the look of the button while it asks, and the bubble over it (Tooltip.BUBBLE_LOOK keys).
        // #DE815B (the orange of danger); its own value, not the orange tone,
        // so the two can be changed apart.
        ask: {
            button: {
                color: "#DE815B", // also under the mouse and pressed
                // WHY no border width: the edge of the template stays, so a pill (0) or an outlined (2) button keeps
                //     its size while it asks (border: 1 made an "auto" pill 2 px wider)
                borderColor: "#DE815B",
                boxShadow: "none",
                textColor: "white",
                iconFilter: "brightness(0) invert(1)", // the icon turns white, whatever color its file has
            },
            bubble: { color: "#DE815B", textColor: "white", fontSize: 13, bold: 1, round: 8, padding: [12, 7], border: 0, borderColor: "", shadow: "0 6px 16px rgba(0, 0, 0, 0.18)", arrow: 12, gap: 6, edge: 8, grow: 1 },
            time: 5000, // ms: it forgets the question
        },
        focus: {
            ringColor: "rgba(95, 158, 160, 0.6)", // the ring of the keyboard focus
        },
        disabled: {
            color: "#EBEBEA",
            borderColor: "rgba(0, 0, 0, 0.1)",
            textColor: "rgba(0, 0, 0, 0.3)",
            iconOpacity: 0.25, // (and no color)
        },
        // The press (animated: 1). WHY no color for it: two colors are enough, the press
        // only darkens the color of the moment
        press: {
            scale: 0.94, // while pressed
            brightness: 0.92, // while pressed
            time: 0.15, // s
        },
        ripple: {
            color: "", // "": light on a dark button, dark on a light one
            lightColor: White(0.45),
            darkColor: Black(0.12),
            time: 0.6, // s
        },
        waiting: {
            clock: "ozden", // the look of the clock: "ozden" (a white face, dark lines), "ozdenDark", or the ring of "minimal" / "minimalDark" (SmartButton.clocks)
            contentOpacity: 0.18, // the text and the icon while waiting
            clockSize: 30, // at most; a small button gets a smaller clock
            space: 14, // the room around the clock in a small button
            dots: { size: 6, gap: 4, color: "indianred" },
        },
    }
};

const SmartButton = function (params = {}) {

    // Merge params: style > tone > the template (styleName) > the defaults
    SmartButton.applyLook(params);
    const hasText = (params.labelText !== "");
    // WHY: 44 is the height of a row; an icon above its text needs more (about 60)
    if (params.iconPosition === "top" && hasText && params.height === undefined) params.height = "auto";
    mergeIntoIfMissing(params, SmartButtonDefaults);
    // AN ICON BUTTON (no text): a square when no width is given.
    // WHY only with a number height: an "auto" one is as big as its padding and its icon (Ex: 10 + 24 + 10)
    const isIconButton = !hasText && (typeof params.height === "number");
    if (isIconButton && params.width === "auto") params.width = params.height;

    // BOX: Component container
    const box = startObject(params);

    // *** PRIVATE VARIABLES:
    const WAITING_MOTION = "opacity 0.2s"; // the content fades while waiting
    const ASK_ANSWER_DELAY = 400; // ms: a click this soon after the question is the second click of a double click
    const STILL_MOTION = "background-color 0.2s"; // the color under the mouse (animated: 0 too)
    let cancelWaitingEnd = null;
    let cancelAskTimer = null;
    let askBubble = null;
    let askStartTime = 0; // when the question was shown (isAnswerTooSoon)
    let isHover = 0;
    let isPressed = 0;
    let isSpaceDown = 0; // Space went down on this button (it presses when it goes up, like a real button)
    let isMotionStarted = 0; // the transitions are on after the first view (startMotion)

    // *** PRIVATE FUNCTIONS:

    const setText = function (label, text) {
        const value = (text === undefined || text === null) ? "" : String(text);
        if (box.allowHtml == 1) label.text = value;
        else label.plainText = value;
    };

    const canPress = function () {
        return box.enabled == 1 && box.waiting != 1;
    };

    const isReducedMotion = function () {
        return SmartButton.isReducedMotion();
    };

    const isMotionOn = function () {
        return box.animated == 1 && !isReducedMotion();
    };

    // THE LOOK OF THE STATE: the normal look, and over it the keys of the state: disabled > asking > under the mouse.
    // (style.disabled and style.ask.button have the key names of the look; pressed: getPressCss darkens it)
    // WHY one order: an ask never meets a disabled or waiting button (setEnabled(0) and setWaiting(1) end it)
    const getLook = function () {
        const _s = box.style;
        const look = {
            color: _s.box.color,
            border: _s.box.border,
            borderColor: _s.box.borderColor,
            boxShadow: _s.box.boxShadow,
            textColor: _s.label.textColor,
            iconOpacity: _s.icon.opacity,
            iconFilter: _s.icon.filter,
        };
        // WHY no shadow when disabled: a flat button is not one that can be pressed in
        if (box.enabled != 1) return Object.assign(look, _s.disabled, { boxShadow: "none" });
        if (box.isAsking == 1) return Object.assign(look, _s.ask.button);
        // WHY not while waiting: the button stays in its own color under the animation
        if (isHover && box.waiting != 1) {
            look.color = _s.hover.color;
            if (_s.hover.borderColor) look.borderColor = _s.hover.borderColor;
        }
        return look;
    };

    // The press: smaller and darker while pressed (only with animated: 1)
    const getPressCss = function () {
        const isPressedNow = isPressed && canPress() && isMotionOn();
        return {
            transform: isPressedNow ? "scale(" + box.style.press.scale + ")" : "none",
            filter: isPressedNow ? "brightness(" + box.style.press.brightness + ")" : "none",
        };
    };

    // Everything that changes with the state: the box, the content, the press, the keyboard and the screen reader
    const render = function () {
        const isEnabled = (box.enabled == 1);
        const look = getLook();
        box.color = look.color;
        box.border = look.border;
        box.borderColor = look.borderColor;
        box.boxShadow = look.boxShadow;
        box.css = getPressCss();
        if (box.label) box.label.textColor = look.textColor;
        if (box.icon) {
            box.icon.opacity = look.iconOpacity;
            box.icon.css = { filter: look.iconFilter };
        }
        box.layout.css = { filter: isEnabled ? "none" : "grayscale(1)" };
        box.layout.opacity = (box.waiting == 1) ? box.style.waiting.contentOpacity : 1;
        box.cursor = isEnabled ? "pointer" : "default";
        box.tabIndex = isEnabled ? 0 : -1;
        box.aria = { disabled: !isEnabled, label: box.ariaLabel || box.labelText || "" };
    };

    // The room inside: an icon button has none (its icon in the middle); an icon left of a text has a little less
    // on its side (style.layout.iconSideTrim)
    const paintPadding = function () {
        if (isIconButton) {
            box.layout.padding = 0;
            return;
        }
        const _l = box.style.layout;
        const isIconLeft = box.icon && box.label && box.iconPosition !== "top";
        const padding = Array.isArray(_l.padding) ? _l.padding[0] : _l.padding;
        const trim = isIconLeft ? _l.iconSideTrim : 0;
        box.layout.css = { paddingLeft: Math.max(0, padding - trim) + "px" };
    };

    // The style on the objects (box, layout, icon, label, focus ring); render() gives the colors of the state.
    const applyStyle = function () {
        const _s = box.style;
        box.props(_s.box);
        box.layout.props(_s.layout);
        paintPadding();
        if (box.icon) box.icon.props(_s.icon);
        if (box.label) box.label.props(_s.label);
        box.setFocusRing(_s.focus.ringColor);
        render();
    };

    // WHY: the second click of a double click answered the ask before it was read (SmartButton({ ask }) and a
    //      Dialog.confirm with danger and ask ran at once)
    const isAnswerTooSoon = function (event) {
        if (event && event.detail > 1) return true;
        return (Date.now() - askStartTime < ASK_ANSWER_DELAY);
    };

    const press = function (event) {
        if (!canPress()) return;
        if (box.isAsking == 1 && isAnswerTooSoon(event)) return;
        if (typeof box.onBeforeClick === "function" && box.onBeforeClick(box) === false) return;
        if (box.ask && box.isAsking != 1) {
            startAsk();
            return;
        }
        box.cancelAsk();
        if (box.onClick) box.onClick(box, event);
    };

    // *** ASK (two clicks): the orange look (render) and the bubble (Tooltip.show)

    const startAsk = function () {
        // WHY one at a time: the bubble of another button would stay over this one
        if (SmartButton.askingButton) SmartButton.askingButton.cancelAsk();
        SmartButton.askingButton = box;
        box.isAsking = 1;
        askStartTime = Date.now();
        render();
        if (typeof Tooltip !== "undefined") askBubble = Tooltip.show(box, box.ask, box.style.ask.bubble);
        cancelAskTimer = box.after(box.style.ask.time, box.cancelAsk);
    };

    // *** THE RIPPLE (a wave from the pressed point)

    const getRippleColor = function () {
        const _r = box.style.ripple;
        if (_r.color) return _r.color;
        return SmartButton.isDarkColor(getComputedStyle(box.elem).backgroundColor) ? _r.lightColor : _r.darkColor;
    };

    // The pressed point in the button (px), also when the page is zoomed (page.fit) or the button is pressed (scale)
    const getLocalPoint = function (event) {
        const elem = box.elem;
        if (!event || event.clientX === undefined) return { x: elem.clientWidth / 2, y: elem.clientHeight / 2 };
        const rect = elem.getBoundingClientRect();
        const scaleX = rect.width ? elem.offsetWidth / rect.width : 1;
        const scaleY = rect.height ? elem.offsetHeight / rect.height : 1;
        return { x: (event.clientX - rect.left) * scaleX - elem.clientLeft, y: (event.clientY - rect.top) * scaleY - elem.clientTop };
    };

    // A layer for a moment over the content; the mouse goes through it
    const showRipple = function (event) {
        if (box.ripple != 1 || !canPress() || isReducedMotion()) return;
        const elem = box.elem;
        const point = getLocalPoint(event);
        // WHY: the radius reaches the farthest corner, so the wave covers the whole button
        const radius = Math.hypot(Math.max(point.x, elem.clientWidth - point.x), Math.max(point.y, elem.clientHeight - point.y));
        const layer = document.createElement("span");
        layer.style.cssText = "position: absolute; left: 0; top: 0; right: 0; bottom: 0; overflow: hidden; border-radius: inherit; pointer-events: none;";
        const dot = document.createElement("span");
        dot.style.cssText = "position: absolute; border-radius: 50%; pointer-events: none; background: " + getRippleColor() + ";" +
            " left: " + (point.x - radius) + "px; top: " + (point.y - radius) + "px; width: " + (radius * 2) + "px; height: " + (radius * 2) + "px;";
        layer.appendChild(dot);
        // WHY under the waiting cover: onClick often starts it (no cover yet: the layer goes last, the cover comes over it)
        elem.insertBefore(layer, box.waitingCover ? box.waitingCover.elem : null);
        const wave = dot.animate([
            { transform: "scale(0)", opacity: 1 },
            { transform: "scale(1)", opacity: 0.7, offset: 0.6 },
            { transform: "scale(1)", opacity: 0 },
        ], { duration: box.style.ripple.time * 1000, easing: "cubic-bezier(0.2, 0.6, 0.35, 1)" });
        wave.onfinish = function () { layer.remove(); };
    };

    // *** THE MOTION

    // The transitions: the press (animated: 1, not with reduced motion) and the color under the mouse (always)
    // WHY not setMotion(): it starts after a timer, and the press must answer the first click
    const applyAnimated = function () {
        if (!isMotionStarted) return; // (startMotion turns them on)
        const time = box.style.press.time + "s";
        const pressMotion = isMotionOn() ? "transform " + time + ", filter " + time + ", box-shadow " + time + ", " : "";
        box.setMotionNow(pressMotion + STILL_MOTION);
    };

    // The transitions start after the first view: a state set while the button is made (Ex: setEnabled(0) right
    // after a Dialog is made) is drawn at once, not as a move from its first look (the Save
    // button of a dialog turned from blue to gray when the dialog opened)
    // WHY the frame and the read: the look of now must be the start of a transition, not the look before it
    const startMotion = function () {
        requestAnimationFrame(function () {
            if (box._isRemoved) return;
            void box.elem.offsetWidth; // (the browser takes the look of now)
            isMotionStarted = 1;
            box.layout.setMotionNow(WAITING_MOTION);
            applyAnimated();
        });
    };

    // *** WAITING

    // The clock fits the button: at most its size, smaller in a small button (the dots keep their size)
    const fitWaitingIcon = function () {
        const icon = box.waitingCover.icon;
        if (box.waitingType == "clock") {
            const _w = box.style.waiting;
            const room = Math.min(box.width, box.height) - _w.space;
            const size = basic.clamp(room, 0, _w.clockSize);
            icon.setSize(size, size);
        }
        icon.center();
    };

    // BOX: Waiting cover, made at the first wait: most buttons never wait (it is 2/3 of the objects of a button).
    // Clear: the content fades under it; it holds the animation and takes the mouse.
    const createWaitingCover = function () {
        saveCurrentThat(); // WHY: a wait must not change `that` (Ex: that.setWaiting(1) right after create)
        box.waitingCover = createIn(box, function () {
            const cover = startBox(0, 0, "100%", "100%", {
                color: "transparent",
                clickable: 1, // WHY: it takes the mouse, so its "progress" cursor shows (the hover color: render())
                cursor: "progress",
            });
                if (box.waitingType == "dots") {
                    cover.icon = SmartButton.createDots(box.style.waiting.dots);
                } else {
                    const clockStyle = SmartButton.clocks[box.style.waiting.clock] || SmartButton.clocks.ozden;
                    cover.icon = Box(0, 0, 0, 0, { color: "transparent", html: SmartButton.createClockSvg(clockStyle) });
                }
            endBox();
            return cover;
        });
        restoreThatFromSaved();
        box.onResize(function () {
            if (box.waiting == 1) fitWaitingIcon();
        });
    };

    const startWaiting = function () {
        box.cancelAsk();
        box.waiting = 1;
        box.aria = { busy: true };
        if (!box.waitingCover) createWaitingCover();
        box.waitingCover.visible = 1;
        fitWaitingIcon();
        render();
    };

    const endWaiting = function () {
        box.waiting = 0;
        box.aria = { busy: false };
        box.waitingCover.visible = 0;
        render();
        if (typeof box.onWaitingEnd === "function") box.onWaitingEnd(box);
    };

    // *** PUBLIC FUNCTIONS:

    box.isAsking = 0; // 1: the first click of ask was made, the button is red

    box.setLabelText = function (text) {
        box.labelText = text;
        if (box.label) setText(box.label, text);
        render(); // (the label read by a screen reader)
    };
 // USAGE: button.setLabelText("Save")

    box.setIcon = function (file) {
        box.iconFile = file;
        if (box.icon) box.icon.load(file);
    };
    // USAGE: button.setIcon("../comp/smart-button/alert-black.png")

    box.setAnimated = function (value) {
        box.animated = basic.isOn(value) ? 1 : 0;
        applyAnimated();
        render(); // WHY: a button pressed now loses its press look with animated: 0
    };
    // USAGE: get: button.animated, set: button.setAnimated(0)

    box.setRipple = function (value) {
        box.ripple = basic.isOn(value) ? 1 : 0;
    };
    // USAGE: get: button.ripple, set: button.setRipple(1)

    box.setEnabled = function (value) {
        box.enabled = basic.isOn(value) ? 1 : 0;
        if (box.enabled != 1) {
            box.cancelAsk();
            isPressed = 0;
            isSpaceDown = 0;
        }
        render();
    };
    // USAGE: get: button.enabled, set: button.setEnabled(0)

    // Back to its own look, without onClick (the ask is forgotten)
    box.cancelAsk = function () {
        if (box.isAsking != 1) return;
        box.isAsking = 0;
        if (cancelAskTimer) cancelAskTimer();
        cancelAskTimer = null;
        if (askBubble) askBubble.remove();
        askBubble = null;
        if (SmartButton.askingButton === box) SmartButton.askingButton = null;
        render();
    };
    // USAGE: button.cancelAsk()

    box.setAsk = function (text) {
        box.ask = text || "";
        if (!box.ask) box.cancelAsk();
    };
    // USAGE: button.setAsk("Click again to delete."), button.setAsk("") (one click)

    // A press like a click: onBeforeClick, the ask, onClick (Ex: Enter in a field of a dialog)
    box.press = function () {
        press(null);
    };
    // USAGE: button.press()

    // WHY its own remove: the bubble is on the page and SmartButton.askingButton is static
    const superRemove = box.remove;
    box.superRemove = superRemove;
    box.remove = function () {
        if (box.isRemoved) return;
        box.cancelAsk();
        superRemove.call(box);
    };

    // Only the given keys change; the other keys of the style stay, inside a part too (ask.button, waiting.dots).
    // WHY a new object for each part: the old one can be shared with other buttons (the same style object of a page)
    // WHY not Object.assign: it replaces ask.button whole, so { ask: { button: { color } } } would lose
    //     the white text and the white icon of the ask
    box.setStyle = function (style) {
        Object.keys(style || {}).forEach(function (part) {
            const merged = {};
            mergeIntoIfMissing(merged, style[part]); // the new keys first
            mergeIntoIfMissing(merged, box.style[part]); // then the old ones under them
            box.style[part] = merged;
        });
        applyStyle();
        applyAnimated(); // WHY: style.press.time is in the transitions
    };
    // USAGE: button.setStyle({ box: { color: "tomato", borderColor: "red" }, hover: { color: "tomato" } })

    // The two colors of a tone (a color of the page given with style goes)
    box.setTone = function (toneName) {
        box.tone = toneName || "";
        box.setStyle(SmartButton.getToneStyle(box.tone, box.styleName));
    };
    // USAGE: button.setTone("green"), button.setTone("") (the gray of its template)

    // delay: ms before the wait ends (only for 0)
    box.setWaiting = function (value, delay = 0) {
        if (cancelWaitingEnd) cancelWaitingEnd();
        cancelWaitingEnd = null;
        if (basic.isOn(value)) {
            startWaiting();
            return;
        }
        if (box.waiting != 1) return;
        if (delay <= 0) {
            endWaiting();
            return;
        }
        cancelWaitingEnd = box.after(delay, endWaiting);
    };
    // USAGE: get: button.waiting, set: button.setWaiting(1) / button.setWaiting(0, 1000)

    // *** OBJECT VIEW:

    // BOX: Container (its look: applyStyle(), when its objects are made)
    box.clickable = 1;
    box.role = "button";

    // GROUP: Layout (icon, label). iconPosition "top" puts the icon above the label.
    // WHY "100%" for a fixed size: the group fills the inside of the border; with the size of the box itself it was
    //     as big as the border box and its content sat 1 px too low (a border of 1 px)
    box.layout = AutoLayout({
        flow: (box.iconPosition === "top") ? "vertical" : "horizontal",
        width: (params.width === "auto") ? "auto" : "100%",
        height: (params.height === "auto") ? "auto" : "100%",
        position: "relative", // WHY: The box (width / height "auto") grows with it.
        ...box.style.layout,
    });

        // ICON: only when there is an icon file
        if (box.iconFile) {
            box.icon = Icon(0, 0, box.style.icon);
            box.icon.load(box.iconFile);
        }

        // LABEL: only when there is a text
        if (box.labelText) {
            box.label = Label(0, 0, box.style.label);
            setText(box.label, box.labelText);
            box.label.css.whiteSpace = "nowrap";
        }

    endAutoLayout();
    // (the waiting cover: createWaitingCover(), at the first wait)

    // *** OBJECT INIT CODE:

    // WHY the look before the transitions: nothing fades in at the first view
    applyStyle();
    startMotion();

    box.on("click", function (self, event) {
        press(event);
    });

    // KEYBOARD: Enter / Space press it (Space: when the key goes up, like a real button)
    box.on("keydown", function (self, event) {
        if (event.key == "Enter") {
            event.preventDefault();
            if (event.repeat) return; // WHY: a held Enter must not pass an ask (two clicks)
            showRipple(null);
            press(event);
        }
        if (event.key == " ") {
            event.preventDefault(); // WHY: no page scroll
            isSpaceDown = 1;
        }
    });
    box.on("keyup", function (self, event) {
        if (event.key != " " || !isSpaceDown) return;
        isSpaceDown = 0;
        showRipple(null);
        press(event);
    });
    box.on("blur", function () {
        isSpaceDown = 0;
    });

    // THE MOUSE: hover, pressed, back to normal (render)
    box.onHoverChange(function (self, isOver) {
        isHover = isOver;
        if (!isOver) isPressed = 0;
        render();
    });
    box.on("mousedown", function (self, event) {
        // WHY: a button clicked with the mouse kept the focus, and a later Enter pressed it again (a calculator that
        //      takes Enter as "=" pressed the clicked key too). The focus stays where it was.
        event.preventDefault();
        if (!canPress() || event.button !== 0) return; // WHY: a right click gives no click
        isPressed = 1;
        render();
        showRipple(event);
    });
    box.on("mouseup", function () {
        isPressed = 0;
        render();
    });

    if (box.waiting == 1) box.setWaiting(1);

    return endObject(box);

};

// *** STATIC FUNCTIONS:

SmartButton.askingButton = null; // the button that asks now (ask: one at a time)

// WHY one query for the page: render() asks it at every hover and press
SmartButton.isReducedMotion = function () {
    if (!window.matchMedia) return false;
    if (!SmartButton.reducedMotionQuery) SmartButton.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    return SmartButton.reducedMotionQuery.matches;
};

// 1: a dark color (the ripple is light on it). A color of the browser: "rgb(r, g, b)" or "rgba(r, g, b, a)".
// A transparent color is not dark (the page under it shows).
SmartButton.DARK_LIMIT = 0.45; // the brightness (0 - 1) under it a color is dark
SmartButton.isDarkColor = function (cssColor) {
    const text = String(cssColor).trim();
    const isSrgb = /^color\(srgb\s/.test(text);
    if (!isSrgb && !/^rgba?\(/.test(text)) return 0; // WHY: oklch(), lab()... are not read (0: not dark)
    // WHY the scale: color-mix() (Alpha(), UI.alpha) is computed as color(srgb 0.95 0.95 0.95 / 0.9), channels 0 - 1
    const channelScale = isSrgb ? 255 : 1;
    const parts = (isSrgb ? text.slice(11) : text).match(/[\d.]+/g);
    if (!parts || parts.length < 3) return 0;
    const alpha = (parts.length > 3) ? parseFloat(parts[3]) : 1;
    if (alpha < 0.5) return 0;
    for (let i = 0; i < 3; i++) parts[i] = parseFloat(parts[i]) * channelScale;
    // WHY these weights: the eye sees green brighter than red, and red brighter than blue
    const brightness = (0.299 * parts[0] + 0.587 * parts[1] + 0.114 * parts[2]) / 255;
    return (brightness < SmartButton.DARK_LIMIT) ? 1 : 0;
};

// The turns of the clock and the dots (once for the page). Nothing moves with reduced motion.
SmartButton.injectCss = function () {
    basic.addCss("smart-button-css",
        "@keyframes smart-button-turn { to { transform: rotate(360deg); } }" +
        "@keyframes smart-button-dot { 0%, 80%, 100% { transform: scale(0.6); opacity: 0.35; } 40% { transform: scale(1); opacity: 1; } }" +
        // WHY view-box: a hand of the clock turns around the middle of the clock, not around its own box
        ".smart-button-hand { transform-box: view-box; transform-origin: 50% 50%; animation-name: smart-button-turn;" +
        " animation-timing-function: linear; animation-iteration-count: infinite; }" +
        "@media (prefers-reduced-motion: reduce) { .smart-button-hand, .smart-button-dot { animation: none !important; } }");
};

// *** THE TEMPLATES (the shapes), all gray. A template is a style with only the keys that differ from the default
// (ozden); its color comes from a tone or from style. Every template has the default height (44).
SmartButton.WHITE_ICON = "brightness(0) invert(1)"; // a CSS filter: any icon file turns white
SmartButton.ROUND = 100; // pill, outlined: always round, at any height
SmartButton.EDGE_WIDTH = 2; // outlined: the edge and the line at its bottom

SmartButton.styles = {
    // (the buttons of 02-comp-examples/smart-button-3-ozden.htm)
    ozden: SmartButtonDefaults.style, // an edge and a bottom line
    ozden2: { box: { boxShadow: "none" } }, // only the edge
    ozden3: { box: { borderColor: Black(0.1), boxShadow: "none" } }, // a faint edge
    ozden4: { box: { color: White(0), border: 0, borderColor: "transparent", boxShadow: "none" } }, // a ghost
    // ROUND (the buttons of 02-comp-examples/smart-button-alternatif.htm). WHY a smaller text
    // and icon: they were 52 px high with a 30 px icon; now as high as the other buttons
    pill: { // no edge, a bold text
        layout: { gap: 10, padding: [18, 0] },
        icon: { width: 26, height: 26, opacity: 1 },
        label: { fontSize: 18, fontFamily: "opensans-bold" },
        box: { border: 0, borderColor: "transparent", round: SmartButton.ROUND, boxShadow: "none" },
    },
    outlined: { // a thicker edge with a line at its bottom
        layout: { gap: 8, padding: [14, 0] },
        icon: { width: 26, height: 26, opacity: 1 },
        label: { fontSize: 18 },
        box: { border: SmartButton.EDGE_WIDTH, round: SmartButton.ROUND, boxShadow: "inset 0 -" + SmartButton.EDGE_WIDTH + "px 0 " + Black(0.35) },
    },
};

// THE DARK TEMPLATES (the draft _designs/smart-button-dark.htm): the shapes of ozden ... ozden4 with the
// colors of a dark page (the cards of Ozden Panel / Ozden Manager, #1A1A19). The icon turns white, the waiting clock
// is the dark one, the dots yellow; the ask stays orange.
// THE EDGE AND THE BOTTOM LINE: the edge of ozden in white and its 2 px line in white, a
// little fainter. A light tone on a dark template keeps them too.
// WHY 0.2 / 0.12 (0.35 / 0.2 were too bright on a dark page; a white edge on a dark page is
//     much stronger than the same black on a light one): still twice the faint edge of ozden3Dark (0.1).
SmartButton.DARK_EDGE = White(0.2);
SmartButton.DARK_BOTTOM_LINE = "inset 0 -2px 0 " + White(0.12);
// boxKeys: only the keys of the box that differ from ozdenDark (as the light templates from ozden)
SmartButton.createDarkTemplate = function (boxKeys, hoverColor = "#383835") {
    return {
        box: Object.assign({ color: "#2E2E2C", borderColor: SmartButton.DARK_EDGE, boxShadow: SmartButton.DARK_BOTTOM_LINE }, boxKeys),
        hover: { color: hoverColor },
        label: { textColor: White(0.85) },
        icon: { opacity: 0.85, filter: SmartButton.WHITE_ICON },
        focus: { ringColor: "rgba(101, 162, 147, 0.75)" },
        disabled: { color: "#232322", borderColor: White(0.06), textColor: White(0.28), iconOpacity: 0.25 },
        press: { brightness: 0.88 },
        waiting: { clock: "ozdenDark", dots: { color: "#F1C74A" } },
    };
};
SmartButton.styles.ozdenDark = SmartButton.createDarkTemplate({}); // an edge and a bottom line
SmartButton.styles.ozden2Dark = SmartButton.createDarkTemplate({ boxShadow: "none" }); // only the edge
SmartButton.styles.ozden3Dark = SmartButton.createDarkTemplate({ borderColor: White(0.1), boxShadow: "none" }); // a faint edge: the 0.1 of ozden3 in white
SmartButton.styles.ozden4Dark = SmartButton.createDarkTemplate({ color: White(0), border: 0, borderColor: "transparent", boxShadow: "none" }, White(0.08)); // a ghost

// THE MINIMAL TEMPLATES (the draft _designs/minimal-theme.htm): small (28 px, a 13 px text, a 14 px icon) and made of
// lines: no fill, the edge gets darker under the mouse, a blue focus ring, a ring that waits. The main action takes the
// tone "ink" (inkDark on a dark page): the only filled button of the theme.
SmartButton.MINIMAL_DANGER = "#C24A36"; // the ask of the minimal templates (on light and dark windows: a white text)
SmartButton.createMinimalTemplate = function (colors) {
    const danger = SmartButton.MINIMAL_DANGER;
    return {
        height: 28,
        style: {
            layout: { gap: 6, padding: [10, 0], iconSideTrim: 0 },
            icon: { width: 14, height: 14, opacity: 1, filter: colors.iconFilter },
            label: { fontSize: 13, textColor: colors.text },
            box: { color: "transparent", border: 1, borderColor: colors.line, round: 4, boxShadow: "none" },
            hover: { color: "transparent", borderColor: colors.lineHover },
            focus: { ringColor: colors.focus },
            disabled: { color: "transparent", borderColor: colors.disabledLine, textColor: colors.disabledText, iconOpacity: 0.4 },
            press: { scale: 0.97, brightness: 1 },
            waiting: { clock: colors.clock, contentOpacity: 0.12, clockSize: 16, space: 6 },
            ask: {
                button: { color: danger, borderColor: danger, boxShadow: "none", textColor: "white", iconFilter: SmartButton.WHITE_ICON },
                bubble: { color: danger, textColor: "white", fontSize: 12, bold: 0, round: 4, padding: [8, 4], border: 0, borderColor: "", shadow: "none", arrow: 8, gap: 4, edge: 6 },
            },
        },
    };
};
SmartButton.styles.minimal = SmartButton.createMinimalTemplate({
    text: Black(0.85), line: Black(0.2), lineHover: Black(0.45), focus: "#3D8BD9",
    disabledLine: Black(0.08), disabledText: Black(0.34), iconFilter: "none", clock: "minimal",
});
SmartButton.styles.minimalDark = SmartButton.createMinimalTemplate({
    text: White(0.88), line: White(0.18), lineHover: White(0.42), focus: "#7FB6DE",
    disabledLine: White(0.07), disabledText: White(0.35), iconFilter: SmartButton.WHITE_ICON, clock: "minimalDark",
});
// A delete in the minimal theme: the line and the text in the danger color (the line half of it, all of it under the
// mouse). The icon keeps the color of its file: give it an icon drawn in the danger color.
SmartButton.styles.minimalDanger = SmartButton.createMinimalTemplate({
    text: "#C24A36", line: "rgba(194, 74, 54, 0.5)", lineHover: "#C24A36", focus: "#3D8BD9",
    disabledLine: Black(0.08), disabledText: Black(0.34), iconFilter: "none", clock: "minimal",
});
SmartButton.styles.minimalDangerDark = SmartButton.createMinimalTemplate({
    text: "#FF9F93", line: "rgba(255, 159, 147, 0.5)", lineHover: "#FF9F93", focus: "#7FB6DE",
    disabledLine: White(0.07), disabledText: White(0.35), iconFilter: "none", clock: "minimalDark",
});

// *** THE TONES: the colors of the kit, with simple color names; a tone for a dark page ends
// with "Dark". A tone is three colors: the button, the button under the mouse and its text (DARK_TEXT, or LIGHT_TEXT:
// it turns the icon white too). The light ones are white and the colors of the situations (chosen on the draft
// _designs/smart-button-colors.htm). Any other color: style (Ex: 02-comp-examples/smart-button-alternatif.htm).
SmartButton.DARK_TEXT = Black(0.75);
SmartButton.LIGHT_TEXT = White(0.9);
SmartButton.tones = {
    white: { color: "white", hover: "whitesmoke", text: SmartButton.DARK_TEXT },
    cyan: { color: "#5BBAC1", hover: "#50AEB5", text: SmartButton.DARK_TEXT }, // the main action: Save, Send
    orange: { color: "#DE815B", hover: "#D4724B", text: SmartButton.DARK_TEXT }, // a delete, a reject
    yellow: { color: "#F1C74A", hover: "#E6BB3C", text: SmartButton.DARK_TEXT }, // go on, but look first
    green: { color: "#7BC362", hover: "#70B756", text: SmartButton.DARK_TEXT }, // after a good result: Done
    blue: { color: "#52A8D0", hover: "#479CC4", text: SmartButton.DARK_TEXT }, // nothing changes: Details, Help
    // For a dark page: the same colors, 45 % over the dark card #1A1A19 (53 % under the mouse); chosen by the user on
    // the draft _designs/smart-button2-dark-tones.htm.
    // WHY 45 %: the light text reads on every one of them (contrast 4.8 - 6.7; 4.5 is enough)
    cyanDark: { color: "#376265", hover: "#3C6F72", text: SmartButton.LIGHT_TEXT },
    orangeDark: { color: "#724837", hover: "#82513C", text: SmartButton.LIGHT_TEXT },
    yellowDark: { color: "#7B682F", hover: "#8C7633", text: SmartButton.LIGHT_TEXT },
    greenDark: { color: "#46663A", hover: "#4D7440", text: SmartButton.LIGHT_TEXT },
    blueDark: { color: "#335A6B", hover: "#38657A", text: SmartButton.LIGHT_TEXT },
    // The main action of the minimal templates (the ink of the theme). edge / hoverEdge: the edge in the color of the
    // button (a line of the template around a filled button looked like a frame)
    ink: { color: "#1F1F1F", hover: "#3A3A3A", text: SmartButton.LIGHT_TEXT, edge: "#1F1F1F", hoverEdge: "#3A3A3A" },
    inkDark: { color: "#EDEDEB", hover: "#FFFFFF", text: "#1A1A19", edge: "#EDEDEB", hoverEdge: "#FFFFFF" },
};

// THE LOOK, the one place of its order: style > tone > the template (styleName) > the defaults. It fills params.style
// and returns params (getTemplateColors reads a template with it too).
SmartButton.applyLook = function (params) {
    SmartButton.applyTone(params);
    basic.applyStylePackage(params, SmartButton.styles, SmartButtonDefaults);
    mergeIntoIfMissing(params.style, SmartButtonDefaults.style);
    return params;
};

// A tone as a style. No tone: the colors of the template (setTone("") makes a button gray again).
SmartButton.getToneStyle = function (toneName, styleName) {
    if (!toneName) return SmartButton.getTemplateColors(styleName);
    const tone = SmartButton.tones[toneName];
    if (!tone) {
        console.warn("SmartButton: tone not found: " + toneName);
        return {};
    }
    // WHY the icon: an icon file is drawn dark; with a light text it turns white
    const isLightText = (tone.text === SmartButton.LIGHT_TEXT);
    const toneStyle = {
        box: { color: tone.color },
        hover: { color: tone.hover },
        label: { textColor: tone.text },
        icon: { filter: isLightText ? SmartButton.WHITE_ICON : "none" },
    };
    if (tone.edge) {
        toneStyle.box.borderColor = tone.edge;
        toneStyle.hover.borderColor = tone.hoverEdge || tone.edge;
    }
    return toneStyle;
};

// The colors of a template: the button, the button under the mouse, its text and its icon
SmartButton.getTemplateColors = function (styleName) {
    const template = SmartButton.applyLook({ styleName: styleName }).style;
    return {
        box: { color: template.box.color },
        hover: { color: template.hover.color },
        label: { textColor: template.label.textColor },
        icon: { filter: template.icon.filter },
    };
};

// The tone goes under the style of the page, so a color the page gives still wins.
// WHY a new object: params.style can be a template given as it is (style: SmartButton.styles.ozden2)
SmartButton.applyTone = function (params) {
    if (!params.tone) return;
    const ownStyle = {};
    mergeIntoIfMissing(ownStyle, params.style || {});
    mergeIntoIfMissing(ownStyle, SmartButton.getToneStyle(params.tone));
    params.style = ownStyle;
};

// *** THE WAITING DRAWINGS: the clock and the dots (comp/loading-screen.js uses them too)

// The clocks of the waiting views with moving hands. The sizes are px on a 30 px clock.
SmartButton.clocks = {
    ozden: { // a white face, dark lines
        faceColor: "#FFFFFF",
        lineColor: "#141414", // the edge (and the hour hand, when there is no hourColor)
        edgeWidth: 2,
        hourWidth: 2, // the short hand
        hourLength: 7.5, // from the middle
        minuteWidth: 2, // the long hand
        minuteLength: 10,
        minuteColor: "indianred",
        centerColor: "indianred", // the dot in the middle: it hides where the hands meet
        centerSize: 4,
        minuteTurn: 1.6, // seconds for one turn of the minute hand
        hourTurn: 19.2, // seconds for one turn of the hour hand (12 x minuteTurn: a real clock)
    },
};
// a dark face, light lines; WHY yellow: indianred was weak on the dark face (contrast 3.6,
// #F1C74A 8.9); the hour hand is dimmer, so the yellow minute hand leads (as the red one on the light clock)
SmartButton.clocks.ozdenDark = Object.assign({}, SmartButton.clocks.ozden, {
    faceColor: "#2A2A2A",
    lineColor: "rgba(255, 255, 255, 0.9)",
    hourColor: "rgba(255, 255, 255, 0.6)",
    minuteColor: "#F1C74A",
    centerColor: "#F1C74A",
});

// The waiting ring of the minimal templates: a faint circle and a quarter arc turning on it, in the color of the text
// (isRing: SmartButton.createRingSvg draws it in place of a clock).
SmartButton.clocks.minimal = {
    isRing: 1,
    lineColor: Black(0.85),
    edgeWidth: 3, // on the 30 px drawing (1.6 px at 16 px)
    trackOpacity: 0.2, // the circle under the arc
    turnTime: 0.8, // seconds for one turn of the arc
};
SmartButton.clocks.minimalDark = Object.assign({}, SmartButton.clocks.minimal, { lineColor: White(0.88) });

// The clock as an SVG text (as wide as its box): a face with an edge, the minute hand up, the hour hand to the right.
SmartButton.CLOCK_SIZE = 30; // the px of the drawing
SmartButton.createClockSvg = function (clockStyle) {
    SmartButton.injectCss();
    if (clockStyle.isRing) return SmartButton.createRingSvg(clockStyle);
    const c = clockStyle;
    const size = SmartButton.CLOCK_SIZE;
    const middle = size / 2;
    const faceRadius = middle - c.edgeWidth / 2; // WHY: the edge is drawn on the circle line: it stays inside
    const hand = function (x2, y2, width, color, turnTime) {
        return '<line class="smart-button-hand" x1="' + middle + '" y1="' + middle + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color +
            '" stroke-width="' + width + '" stroke-linecap="round" style="animation-duration: ' + turnTime + 's"/>';
    };
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="100%" height="100%" aria-hidden="true" style="display: block">' +
        '<circle cx="' + middle + '" cy="' + middle + '" r="' + faceRadius + '" fill="' + c.faceColor + '" stroke="' + c.lineColor + '" stroke-width="' + c.edgeWidth + '"/>' +
        hand(middle + c.hourLength, middle, c.hourWidth, c.hourColor || c.lineColor, c.hourTurn) + // the hour hand (under)
        hand(middle, middle - c.minuteLength, c.minuteWidth, c.minuteColor, c.minuteTurn) + // the minute hand
        '<circle cx="' + middle + '" cy="' + middle + '" r="' + (c.centerSize / 2) + '" fill="' + c.centerColor + '"/>' +
        "</svg>";
};

// A ring that waits: a faint circle and a quarter arc turning on it (the turn of the hands of the clock)
SmartButton.createRingSvg = function (ring) {
    const size = SmartButton.CLOCK_SIZE;
    const middle = size / 2;
    const radius = middle - ring.edgeWidth / 2;
    const arc = "M" + middle + " " + (middle - radius) + " A" + radius + " " + radius + " 0 0 1 " + (middle + radius) + " " + middle;
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="100%" height="100%" aria-hidden="true" style="display: block">' +
        '<circle cx="' + middle + '" cy="' + middle + '" r="' + radius + '" fill="none" stroke="' + ring.lineColor + '" stroke-opacity="' + ring.trackOpacity + '" stroke-width="' + ring.edgeWidth + '"/>' +
        '<path class="smart-button-hand" d="' + arc + '" fill="none" stroke="' + ring.lineColor + '" stroke-width="' + ring.edgeWidth + '" stroke-linecap="round" style="animation-duration: ' + ring.turnTime + 's"/>' +
        "</svg>";
};

// GROUP: Three dots that grow one after the other. dots: { size, gap, color }
SmartButton.DOT_COUNT = 3;
SmartButton.DOT_TIME = 1.2; // seconds for one bounce of a dot
SmartButton.DOT_DELAY = 0.16; // seconds between two dots
SmartButton.createDots = function (dots) {
    SmartButton.injectCss();
    const group = HGroup({ hug: 1, align: "center center", gap: dots.gap });
        for (let i = 0; i < SmartButton.DOT_COUNT; i++) {
            const dot = Box({ width: dots.size, height: dots.size, color: dots.color, round: 100 });
            dot.elem.classList.add("smart-button-dot");
            dot.css = { animation: "smart-button-dot " + SmartButton.DOT_TIME + "s ease-in-out " + (i * SmartButton.DOT_DELAY) + "s infinite" };
        }
    endGroup();
    return group;
};

// ---- kit/comp/slider.js ----

/* Bismillah */

/*

Slider - v26.11

UI COMPONENT TEMPLATE
- NEW PROJECTS: a page or a project that needs a slider uses this component with styleName
  "round" (02-comp-examples/slider.htm), unless the user asks for another look. "split" stays the default
  of the file, for the pages made before. On a dark page: "roundDark". SliderField (comp/slider-field.js, a
  slider in the shape of a field) is a parallel design: only when a page asks for that shape.
- A value from minValue to maxValue (0 - 100 by default) on a step (1), chosen by dragging the thumb. The value
  bubble over the thumb shows the value while it is dragged (showValueOnDrag) and for a while after setValue()
  (showValueOnSet). (minValue, maxValue, step, setMinValue(), setMaxValue(), setStep().)
- A press on the track: the mouse moves the thumb there and drags from there. A finger: a move to the
  side drags from there, a tap moves the thumb there, a move up or down scrolls the page (touch-action: pan-y).
- The keyboard: ArrowRight / ArrowUp one step, ArrowLeft / ArrowDown one step back, PageUp / PageDown
  ten steps, Home / End the ends. role "slider" with aria-valuenow / valuemin / valuemax (ariaLabel: its name);
  a ring around the thumb only for the keyboard (style.focus).
- A key, a tap and a click on the track are short drags for the page: onChangeStart(self), onChange(self),
  onChangeEnd(self), so a page that saves in onChangeEnd saves them too.
- Style packages: "split" (the default: inspired by Google Material 3: a thick track split in two at the
  thumb, a thin line for the thumb, a dot at the end), "splitDark" (split for a dark page), "round" (a thin track and
  a round white knob: the look of most web and phone sliders; a ring in the track color while it is dragged) and
  "roundDark" (round for a dark page).
  Select with styleName. (Slider.styles)
  The colors and the height of the track stay params (trackColor, trackHeight...): a package fills the ones the
  page does not give, so Slider({ styleName: "round", trackColor: "tomato" }) is a tomato round slider.
- Needs basic.js v26.10.27 (a package of params).

USAGE:
const volume = Slider({ width: 280, value: 70, onChange: function (self) { println(self.value); } });
volume.setValue(40);
Slider({ styleName: "round", width: "100%", value: 30 });
Slider({ styleName: "round", minValue: 12, maxValue: 24, step: 0.5, value: 16 }); // 12, 12.5 ... 24

Started Date: June 2024
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values
const SliderDefaults = {
    key: 0,
    width: 250,

    value: 0, // Current selected value
    minValue: 0, // The value at the left end (setMinValue)
    maxValue: 100, // The value at the right end (setMaxValue)
    step: 1, // The values are min + n * step (Ex: 0.5). setStep()
    
    minThumbHeight: 44,
    thumbColor: "rgba(0,0,0,0.7)", // Color of the draggable button
    
    trackHeight: 16, // Ex: 16, 50
    trackColor: "cadetblue", // Color of the filled part
    trackBackgroundColor: "rgba(0,0,0,0.05)", // Color of the unfilled part

    onChangeStart: function(self) {}, // A drag starts (a tap and a key are short drags)
    onChange: function(self) {}, // self.value changed: while dragging, a tap, a key. Not at create time, not by setValue()
    onChangeEnd: function(self) {}, // The drag ends: a page that saves, saves here

    showValueAtStart: 0,
    showValueOnSet: 1,
    showValueOnDrag: 1,

    ariaLabel: "", // The name a screen reader says (Ex: "Volume"). "": none

    styleName: "split", // "split", "splitDark", "round", "roundDark", "minimal", "minimalDark" or a name added to Slider.styles
    style: { // The split style package (default): inspired by Material 3
        thumb: { // The part that is dragged: a line (split) or a knob (round)
            areaWidth: 20, // px: the part that takes the mouse and the finger (the thumb is in its middle)
            width: 4,
            height: 0, // 0: as high as the slider
            round: 2,
            boxShadow: "", // "": none
        },
        dragging: { // The thumb while it is dragged ("": as it is)
            width: 2, // the line gets thinner
            trackSpace: 3, // the tracks come closer
            ringSize: 0, // px: a ring in the track color around the thumb (0: none)
            ringOpacity: 0.2,
        },
        track: {
            space: 6, // px between the thumb and the tracks (negative: the tracks go under the thumb)
            outerRound: 16, // the ends of the slider
            innerRound: 4, // the ends at the thumb
        },
        trackDot: { // The dot at the end of the empty track (size 0: none)
            size: 4,
            right: 4,
        },
        value: { // The bubble of the value over the thumb
            color: "rgba(0,0,0,0.9)",
            textColor: "white",
            fontSize: 14,
            padding: [11, 9],
            round: 16,
            space: 6, // px between the bubble and the thumb
        },
        focus: { // The ring around the thumb when the slider has the focus of the keyboard
            ringColor: "", // "": the track color
            ringWidth: 2,
            ringSpace: 2, // px between the thumb and the ring
        },
    },

};

const Slider = function(params = {}) {

    // Merge style package: params.style > Slider.styles[styleName] > SliderDefaults.style (split)
    basic.applyStylePackage(params, Slider.styles, SliderDefaults);

    // Merge params:
    mergeIntoIfMissing(params, SliderDefaults);

    // BOX: Component container
    const box = startObject(params);

    const _s = box.style;
    // WHY: A value from a page can be a text ("12"): "12" + 1 * 0.5 would be "120.5".
    box.minValue = Number(box.minValue);
    box.maxValue = Number(box.maxValue);
    box.step = Number(box.step);
    const thumbHeight = (box.minThumbHeight > box.trackHeight) ? box.minThumbHeight : box.trackHeight;
    box.height = thumbHeight;
    box.clipContent = 0;

    // *** PRIVATE VARIABLES:
    let isDragging = false;
    let isKeyboardFocus = 0; // The ring of the focus shows only for the keyboard
    let isTrackClick = false; // A mouse press on the track that has not moved yet (its value stays shown after it)
    let pendingTouch = null; // { x, y } of a finger on the track, until its direction is known

    let startX = 0;
    let startLeft = 0;
    let dragScale = 1; // Screen px of one px of the slider, measured when a drag starts (getScreenScale)
    let cancelHideValue = null; // the timer of showValue() (box.after)

    const VALUE_SHOW_DURATION = 1200; // ms: the value bubble is hidden after it (showValue)
    const TOUCH_SLOP = 6; // px: a smaller move of a finger is still a tap
    const PAGE_STEPS = 10; // PageUp / PageDown
    const FOCUS_RING_OPACITY = 0.8; // of the track color (style.focus.ringColor "")

    let trackSpace = _s.track.space;
    let isFirstRun = 1;

    // *** PRIVATE FUNCTIONS:

    // Maximum left position of the thumb (px).
    // WHY: Read every time: with width: "100%" the real width comes after the layout and changes with the page.
    //      (A value read at create time let the thumb be dragged out of the slider.)
    const getMaxLeft = function() {
        const max = box.width - thumbBox.width;
        return (max > 0) ? max : 0;
    };

    // WHY: Read every time: setMinValue() / setMaxValue() change the range. (A range of 0 would divide by 0.)
    const getValueRange = function() {
        const range = box.maxValue - box.minValue;
        return (range > 0) ? range : 1;
    };

    // The number of decimals of the step (0.5 -> 1), so 0.1 + 0.2 is written 0.3, not 0.30000000000000004
    const getStepDecimals = function() {
        const text = String(box.step);
        const dot = text.indexOf(".");
        return (dot < 0) ? 0 : text.length - dot - 1;
    };

    const getStep = function() {
        return (box.step > 0) ? box.step : 1;
    };

    // A value inside the range, on a step.
    const toStepValue = function(value) {
        value = Number(value);
        if (!isFinite(value)) value = box.minValue;
        const step = getStep();
        const steps = Math.round((value - box.minValue) / step);
        let stepValue = Number((box.minValue + steps * step).toFixed(getStepDecimals()));
        if (stepValue < box.minValue) stepValue = box.minValue;
        if (stepValue > box.maxValue) stepValue = box.maxValue;
        return stepValue;
    };

    const getLeftOfValue = function(value) {
        return (value - box.minValue) * (getMaxLeft() / getValueRange());
    };

    // How many screen px is one px of the slider? (page.fit() zooms the page, a parent can have a scale)
    // WHY: The mouse moves in screen px: on a page zoomed to 2 the thumb went twice as far as the mouse.
    const getScreenScale = function() {
        if (box.elem.offsetWidth <= 0) return 1;
        return (box.elem.getBoundingClientRect().width / box.elem.offsetWidth) || 1;
    };

    // The value under a point of the screen: the middle of the thumb goes there.
    const getValueAtClientX = function(clientX) {
        const maxLeft = getMaxLeft();
        if (maxLeft <= 0) return box.value;
        const pointLeft = (clientX - box.elem.getBoundingClientRect().left) / getScreenScale();
        const thumbLeft = Math.min(Math.max(pointLeft - thumbBox.width / 2, 0), maxLeft);
        return toStepValue((thumbLeft / maxLeft) * getValueRange() + box.minValue);
    };

    // The value, its text in the bubble and for a screen reader. (Only this function writes them.)
    const writeValue = function(value) {
        box.value = value;
        valueBox.text = value;
        box.aria = {
            valuenow: String(value),
            valuemin: String(box.minValue),
            valuemax: String(box.maxValue),
        };
    };

    const updateTrack = function(animated = 0) {
        if (animated == 0) trackBox.dontMotion();
        trackBox.width = thumbBox.left + thumbLineBox.left - trackSpace;
        if (animated == 0) emptyTrackBox.dontMotion();
        emptyTrackBox.width = box.width - (thumbBox.left + thumbBox.width) + thumbLineBox.left - trackSpace;
    };

    // The value bubble over the thumb: it grows out of the thumb and shrinks back into it.
    const showValueBubble = function() {
        valueBox.css.transform = "translateY(0px) scale(1)";
        valueBox.opacity = 1;
    };

    const hideValueBubble = function() {
        valueBox.css.transform = "translateY(25px) scale(0.1)";
        valueBox.opacity = 0;
    };

    // WHY "- thumbLineBox.top": the space is over the thumb you see (a knob is lower than the top of its area).
    const placeValueBubble = function() {
        valueBox.aline(thumbBox, "top", _s.value.space - thumbLineBox.top, "center");
    };

    const updateThumbPosition = function(newLeft, animated = 0) {
        const maxLeft = getMaxLeft();
        if (newLeft < 0 || !isFinite(newLeft)) newLeft = 0;
        if (newLeft > maxLeft) newLeft = maxLeft;
        // WHY round: parseInt cut the fraction of the position, so setValue(50) gave 49 (46 of 101 values were one less)
        // WHY only with a width: a slider not drawn yet (a closed tab, a hidden group: width 0) has no position to read;
        //     its value became the minimum, and a settings page saved 0
        let value = box.value;
        if (maxLeft > 0) {
            value = toStepValue(((newLeft / maxLeft) * getValueRange()) + box.minValue);
            newLeft = getLeftOfValue(value); // WHY: the thumb stands on its step (a step of 1 on 0 - 10 is 30 px)
        }
        if (animated == 0) thumbBox.dontMotion();
        thumbBox.left = newLeft;
        updateTrack(animated);
        if (animated == 0) valueBox.dontMotion();
        writeValue(value);
        placeValueBubble();
    };

    // The thumb on a value (setValue, a key, a press on the track, a resize, a new range).
    // WHY writeValue after: updateThumbPosition() reads the value back from the position (0 while it is hidden).
    const moveThumbToValue = function(value, animated) {
        showHideTracks(value, animated);
        updateThumbPosition(getLeftOfValue(value), animated);
        writeValue(value);
    };

    // The look of the thumb and of the tracks: style.thumb and style.track, or style.dragging while it is dragged.
    const getThumbWidth = function($isDragging) {
        if ($isDragging && _s.dragging.width !== "") return _s.dragging.width;
        return _s.thumb.width;
    };

    const getTrackSpace = function($isDragging) {
        if ($isDragging && _s.dragging.trackSpace !== "") return _s.dragging.trackSpace;
        return _s.track.space;
    };

    // Its own shadow, and the ring in the track color while it is dragged ("": no shadow)
    const getThumbShadow = function($isDragging) {
        const shadows = [];
        if (_s.thumb.boxShadow) shadows.push(_s.thumb.boxShadow);
        if ($isDragging && _s.dragging.ringSize) {
            const ringColor = Alpha(box.trackColor, _s.dragging.ringOpacity);
            shadows.push("0 0 0 " + _s.dragging.ringSize + "px " + ringColor);
        }
        return shadows.join(", ");
    };

    // While dragging: the look of style.dragging (split: a thinner thumb line, closer tracks) and the value bubble (showValueOnDrag).
    // $isValueKept: at the end, the bubble stays for a while (a click on the track: it was there only for a moment).
    const setIsDragging = function($isDragging, $isValueKept = false) {
        isDragging = $isDragging;
        trackSpace = getTrackSpace(isDragging);
        // NOTE: withMotion() runs later: the callback reads the values of this call ($isDragging, $isValueKept).
        thumbLineBox.withMotion(function(){
            thumbLineBox.width = getThumbWidth($isDragging);
            thumbLineBox.boxShadow = getThumbShadow($isDragging);
            thumbLineBox.center("left");
            updateTrack(1);
            box.showValueClean();
            if (!$isDragging && $isValueKept) {
                box.showValue();
                return;
            }
            if (!$isDragging) {
                hideValueBubble();
                return;
            }
            if (box.showValueOnDrag) showValueBubble();
        });
    };

    // The ring around the thumb, only for the keyboard (style.focus).
    const paintFocus = function() {
        const ringColor = _s.focus.ringColor || Alpha(box.trackColor, FOCUS_RING_OPACITY);
        thumbLineBox.css.outline = (isKeyboardFocus) ? _s.focus.ringWidth + "px solid " + ringColor : "";
        thumbLineBox.css.outlineOffset = _s.focus.ringSpace + "px";
    };

    // WHY try: matches() throws in an old browser that does not know :focus-visible.
    const isFocusOfKeyboard = function() {
        try {
            return box.elem.matches(":focus-visible") ? 1 : 0;
        } catch (error) {
            return 0;
        }
    };

    const showHideTracks = function($currentLeft, animated) {
        if (animated == 0) {
            trackBox.dontMotion();
            emptyTrackBox.dontMotion();
        }
        trackBox.opacity = ($currentLeft <= box.minValue) ? 0 : 1;
        emptyTrackBox.opacity = ($currentLeft >= box.maxValue) ? 0 : 1;
    }

    // *** PUBLIC FUNCTIONS:
    box.setValue = function(val) {

        moveThumbToValue(toStepValue(val), 1); // WHY: the value is the truth, not the position (width 0 while hidden)

        if (isFirstRun) {
            isFirstRun = 0;
            if (box.showValueAtStart && box.showValueOnSet) box.showValue();
            return;
        }
        if (box.showValueOnSet) box.showValue();

    };
    // Sets the current slider value and updates UI

    box.getValue = function() {
        return box.value;
    };
    // Returns the current slider value

    // Shows the value bubble for a while.
    box.showValue = function() {
        box.showValueClean();
        showValueBubble();
        cancelHideValue = box.after(VALUE_SHOW_DURATION, hideValueBubble);
    };

    // Stops the timer of showValue() (the bubble is not hidden by it).
    box.showValueClean = function() {
        if (cancelHideValue) cancelHideValue();
        cancelHideValue = null;
    }

    // The value is put inside the new range and on a step; the thumb moves to it without the bubble.
    const applyRange = function() {
        moveThumbToValue(toStepValue(box.value), 0);
    };

    // The value at the left end. USAGE: slider.setMinValue(12)
    box.setMinValue = function(val) {
        box.minValue = Number(val);
        applyRange();
    };

    // The value at the right end. USAGE: slider.setMaxValue(24)
    box.setMaxValue = function(val) {
        box.maxValue = Number(val);
        applyRange();
    };

    // The values are min + n * step. USAGE: slider.setStep(0.5)
    box.setStep = function(val) {
        box.step = Number(val);
        applyRange();
    };

    // Sets the color of the filled portion of the slider
    box.setTrackColor = function(color) {
        box.trackColor = color;
        trackBox.color = color;
        trackDot.color = color;
    };

    // Sets the color of the unfilled portion of the slider
    box.setTrackBackgroundColor = function(color) {
        box.trackBackgroundColor = color;
        emptyTrackBox.color = color;
    };

    // Sets the color of the draggable thumb
    box.setThumbColor = function(color) {
        box.thumbColor = color;
        thumbLineBox.color = color;
    };

    // *** OBJECT VIEW:

        // BOX: Track
        const trackBox = Box({
            height: box.trackHeight,
            width: 0,
            left: 0,
            top: 0,
            color: box.trackColor,
            borderColor: "rgba(0, 0, 0, 0.4)",
        });
        that.css = {
            borderTopRightRadius: _s.track.innerRound + "px",
            borderTopLeftRadius: _s.track.outerRound + "px",
            borderBottomRightRadius: _s.track.innerRound + "px",
            borderBottomLeftRadius: _s.track.outerRound + "px",
        };
        that.setMotion("width 0.2s, opacity 0.2s");
        that.center("top");

        // BOX: Empty track
        const emptyTrackBox = Box({
            height: box.trackHeight,
            width: 0,
            right: 0,
            top: 0,
            color: box.trackBackgroundColor,
        });
        that.css = {
            borderTopRightRadius: _s.track.outerRound + "px",
            borderTopLeftRadius: _s.track.innerRound + "px",
            borderBottomRightRadius: _s.track.outerRound + "px",
            borderBottomLeftRadius: _s.track.innerRound + "px",
        };
        that.setMotion("width 0.2s, opacity 0.2s");
        that.center("top");

        // BOX: Track dot
        const trackDot = Box({
            color: box.trackColor,
            width: _s.trackDot.size,
            height: _s.trackDot.size,
            round: _s.trackDot.size,
        });
        emptyTrackBox.add(that);
        that.center("top");
        that.right = _s.trackDot.right;

        // BOX: Thumb (the draggable part)
        const thumbBox = startBox({
            width: _s.thumb.areaWidth,
            height: thumbHeight,
            top: 0,
            left: 0,
            color: "transparent",
            clickable: 1,
            clipContent: 0, // WHY: the ring of a dragged knob (style.dragging.ringSize) is wider than the thumb
        });
        that.cursor = "pointer";
        that.setMotion("left 0.2s");

            // BOX: Thumb line (split) or knob (round)
            const thumbLineBox = Box({
                top: 0,
                width: _s.thumb.width,
                height: _s.thumb.height || thumbHeight,
                color: box.thumbColor,
                round: _s.thumb.round,
                borderColor: "rgba(0, 0, 0, 0.4)",
                boxShadow: getThumbShadow(false),
            });
            that.setMotion("width 0.2s, left 0.2s, box-shadow 0.2s");
            that.center("left");
            that.center("top");

        endBox();

        // LABEL: Value
        const valueBox = Label({
            text: "67",
            color: _s.value.color,
            textColor: _s.value.textColor,
            fontSize: _s.value.fontSize,
            padding: _s.value.padding,
            round: _s.value.round,
        });
        placeValueBubble();
        hideValueBubble();
        valueBox.setMotion("transform 0.2s, opacity 0.2s, left 0.2s");

    // *** OBJECT INIT CODE:

    // Mouse Events
    // WHY: "e.clientX || e.touches[0]" threw at the left edge of the screen: clientX 0 is falsy, a mouse event has no touches.
    const getClientX = (e) => (e.touches && e.touches.length) ? e.touches[0].clientX : e.clientX;
    const getClientY = (e) => (e.touches && e.touches.length) ? e.touches[0].clientY : e.clientY;

    // The removers of the document events of a drag (box.listenTo: remove() cleans them too)
    let dragEventRemovers = [];

    const removeDragEvents = () => {
        dragEventRemovers.forEach((removeEvent) => removeEvent());
        dragEventRemovers = [];
    };

    const startDrag = (clientX) => {
        setIsDragging(true);
        startX = clientX;
        startLeft = parseFloat(thumbBox.left) || 0; // (not parseInt: a click on the thumb moved it a part of a pixel)
        dragScale = getScreenScale();

        removeDragEvents(); // WHY: a second touch before the end of a drag must not add the events twice
        dragEventRemovers = [
            box.listenTo(document, "mousemove", onMouseMove),
            box.listenTo(document, "mouseup", onMouseUp),
            box.listenTo(document, "touchmove", onMouseMove, { passive: false }),
            box.listenTo(document, "touchend", onMouseUp),
            // WHY: The system can take a touch (a call, a gesture of the screen): its touchend never comes, and the
            //      next touch anywhere on the page moved the thumb and could not scroll the page.
            box.listenTo(document, "touchcancel", onMouseUp),
        ];
        box.onChangeStart(box);
    };

    // The thumb goes to a point of the track; the page hears it when the value changes (onChange).
    const moveThumbToPoint = (clientX, animated) => {
        const value = getValueAtClientX(clientX);
        if (value === box.value) return;
        moveThumbToValue(value, animated);
        box.onChange(box);
    };

    // A press on the thumb starts a drag. A press of the mouse on the track moves the thumb there and drags from there.
    const onPress = (self, e) => {
        // WHY: Only the main button: the right one (its menu) started a drag too.
        const isOtherButton = (e.type === "mousedown" && e.button !== 0);
        if (isOtherButton) return;
        isKeyboardFocus = 0;
        paintFocus();
        const isOnThumb = thumbBox.elem.contains(e.target);
        if (!isOnThumb && e.type === "touchstart") {
            waitForTouchDirection(e);
            return;
        }
        // WHY: After a touch the browser sends mousedown and mouseup too: a tap gave two onChangeStart and two onChangeEnd.
        if (e.type === "touchstart") e.preventDefault();
        if (isOnThumb) {
            startDrag(getClientX(e));
            return;
        }
        isTrackClick = true;
        startDrag(getClientX(e));
        moveThumbToPoint(getClientX(e), 1);
        startLeft = parseFloat(thumbBox.left) || 0; // the drag goes on from the new place
    };

    // A finger on the track: a move to the side drags from there, a lift is a tap there, a move up or down is the
    // scroll of the page. WHY: a finger that scrolls a page of sliders must not change their values.
    const waitForTouchDirection = (e) => {
        pendingTouch = { x: getClientX(e), y: getClientY(e) };
        removeDragEvents();
        dragEventRemovers = [
            box.listenTo(document, "touchmove", onPendingTouchMove, { passive: false }),
            box.listenTo(document, "touchend", onPendingTouchEnd),
            box.listenTo(document, "touchcancel", cancelPendingTouch),
        ];
    };

    const cancelPendingTouch = () => {
        pendingTouch = null;
        removeDragEvents();
    };

    const onPendingTouchMove = (self, e) => {
        const dx = getClientX(e) - pendingTouch.x;
        const dy = getClientY(e) - pendingTouch.y;
        const isSmallMove = (Math.abs(dx) < TOUCH_SLOP && Math.abs(dy) < TOUCH_SLOP);
        if (isSmallMove) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
            cancelPendingTouch(); // the page scrolls
            return;
        }
        e.preventDefault();
        pendingTouch = null;
        startDrag(getClientX(e));
        moveThumbToPoint(getClientX(e), 0);
        startLeft = parseFloat(thumbBox.left) || 0;
    };

    // A tap on the track: a short drag for the page (onChangeStart, onChange, onChangeEnd).
    const onPendingTouchEnd = (self, e) => {
        e.preventDefault(); // WHY: the mousedown and mouseup of the browser after a tap would be a second press
        const tapX = pendingTouch.x;
        cancelPendingTouch();
        box.onChangeStart(box);
        moveThumbToPoint(tapX, 1);
        box.onChangeEnd(box);
        if (box.showValueOnDrag) box.showValue();
    };

    const onMouseMove = (self, e) => {
        if (!isDragging) return;
        e.preventDefault();
        isTrackClick = false;
        const clientX = getClientX(e);
        const maxLeft = getMaxLeft();
        let dx = (clientX - startX) / dragScale;
        let newLeft = startLeft + dx;

        if (newLeft < 0) newLeft = 0;
        if (newLeft > maxLeft) newLeft = maxLeft;

        updateThumbPosition(newLeft);
        showHideTracks(box.value, 0);
        box.onChange(box);
    };

    const onMouseUp = () => {
        removeDragEvents();
        setIsDragging(false, isTrackClick && box.showValueOnDrag);
        isTrackClick = false;
        box.onChangeEnd(box);
    };

    // The keys that change the value (a key is a short drag for the page: onChangeStart, onChange, onChangeEnd).
    const keyValues = {
        ArrowRight: () => box.value + getStep(),
        ArrowUp: () => box.value + getStep(),
        ArrowLeft: () => box.value - getStep(),
        ArrowDown: () => box.value - getStep(),
        PageUp: () => box.value + getStep() * PAGE_STEPS,
        PageDown: () => box.value - getStep() * PAGE_STEPS,
        Home: () => box.minValue,
        End: () => box.maxValue,
    };

    const onKeyDown = (self, e) => {
        if (!Object.prototype.hasOwnProperty.call(keyValues, e.key)) return;
        e.preventDefault(); // WHY: the arrows and PageUp / PageDown scrolled the page too
        isKeyboardFocus = 1;
        paintFocus();
        const value = toStepValue(keyValues[e.key]());
        if (value === box.value) return;
        box.onChangeStart(box);
        moveThumbToValue(value, 1);
        if (box.showValueOnDrag) box.showValue();
        box.onChange(box);
        box.onChangeEnd(box);
    };

    const onFocus = () => {
        isKeyboardFocus = isFocusOfKeyboard();
        paintFocus();
    };

    const onBlur = () => {
        isKeyboardFocus = 0;
        paintFocus();
    };

    box.role = "slider";
    box.tabIndex = 0;
    box.aria = { label: box.ariaLabel };
    box.cursor = "pointer";
    // WHY pan-y: a finger that moves up or down on the slider scrolls the page; a move to the side is ours.
    // WHY outline none: the ring of the focus is around the thumb (paintFocus), not around the whole slider.
    box.css = { touchAction: "pan-y", outline: "none" };

    box.on("mousedown", onPress);
    box.on("touchstart", onPress, { passive: false });
    box.on("keydown", onKeyDown);
    box.on("focus", onFocus);
    box.on("blur", onBlur);

    // WHY: With width: "100%" the slider gets its real width after the layout, and it changes with
    //      the page. The thumb must stay on its value. (No animation and no value bubble here.)
    box.onResize(function() {
        if (isDragging) return;
        moveThumbToValue(box.value, 0);
    });

    box.setValue(box.value);

    return endObject(box);

};

// *** STYLE PACKAGES:
// USAGE: Slider({ styleName: "round" })
// USAGE: Slider({ styleName: "round", trackColor: "tomato" }) // The colors and the height of the track are params.
// USAGE: Slider({ styleName: "round", style: { value: { color: "tomato" } } }) // Change only some keys.
// NOTE: A new package needs only the keys that differ from the default (split) style.
// USAGE: Slider.styles.myStyle = { trackColor: "tomato", style: { trackDot: { size: 0 } } };
Slider.styles = {

    // Inspired by Google Material 3: a thick track in two parts with a space at the thumb, a thin line for the
    // thumb (thinner while it is dragged), a dot at the end of the empty track.
    split: SliderDefaults.style,

    // The split look for a dark page: a light empty track, the main cyan of the kit, a light thumb line and a light
    // value bubble with a dark text (a dark bubble was lost on the page).
    splitDark: {
        trackColor: "#5BBAC1",
        trackBackgroundColor: White(0.12),
        thumbColor: White(0.85),
        style: {
            value: {
                color: "#F2F2F2",
                textColor: "#232323",
            },
        },
    },

    // The look of most web and phone sliders: a thin round track, a round white knob with a soft
    // shadow, a ring in the track color while it is dragged, a small value bubble. A package of params: the colors
    // and the height of the track are params, a page can give its own.
    round: {
        trackHeight: 6,
        trackBackgroundColor: "rgba(0, 0, 0, 0.12)",
        thumbColor: "white",
        style: {
            thumb: {
                areaWidth: 24, // as wide as the knob: the knob goes to the ends of the track
                width: 24,
                height: 24,
                round: 12,
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(0, 0, 0, 0.04)",
            },
            dragging: {
                width: "",
                trackSpace: "",
                ringSize: 6,
                ringOpacity: 0.2,
            },
            track: {
                space: -12, // the tracks meet under the middle of the knob
                outerRound: 3,
                innerRound: 3,
            },
            trackDot: {
                size: 0,
            },
            value: {
                color: "#232323",
                fontSize: 13,
                padding: [9, 5],
                round: 8,
                space: 10, // (over the ring of the drag)
            },
        },
    },

    // The round look for a dark page: a light empty track, the main cyan of the kit, a stronger ring
    // and a light value bubble with a dark text (a dark bubble was lost on the page).
    roundDark: {
        trackHeight: 6,
        trackColor: "#5BBAC1",
        trackBackgroundColor: White(0.16),
        thumbColor: "white",
        style: {
            thumb: {
                areaWidth: 24,
                width: 24,
                height: 24,
                round: 12,
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.5)",
            },
            dragging: {
                width: "",
                trackSpace: "",
                ringSize: 6,
                ringOpacity: 0.3,
            },
            track: {
                space: -12,
                outerRound: 3,
                innerRound: 3,
            },
            trackDot: {
                size: 0,
            },
            value: {
                color: "#F2F2F2",
                textColor: "#232323",
                fontSize: 13,
                padding: [9, 5],
                round: 8,
                space: 10,
            },
        },
    },

};

// The minimal theme (_designs/minimal-theme.htm): a 2 px track, the chosen part in ink, a 12 px knob in the ground of
// the window with a thin ink line around it (a line, not a shadow), a small ink value bubble, a blue focus ring.
Slider.createMinimalStyle = function (colors) {
    return {
        minThumbHeight: 20,
        trackHeight: 2,
        trackColor: colors.ink,
        trackBackgroundColor: colors.track,
        thumbColor: colors.ground,
        style: {
            thumb: { areaWidth: 12, width: 12, height: 12, round: 6, boxShadow: "0 0 0 1px " + colors.ink },
            dragging: { width: "", trackSpace: "", ringSize: 0, ringOpacity: 0 },
            track: { space: -6, outerRound: 1, innerRound: 1 },
            trackDot: { size: 0 },
            value: { color: colors.ink, textColor: colors.onInk, fontSize: 11, padding: [6, 2], round: 3, space: 6 },
            focus: { ringColor: colors.focus, ringWidth: 2, ringSpace: 2 },
        },
    };
};
Slider.MINIMAL_COLORS = { ground: "#FFFFFF", ink: "#1F1F1F", onInk: "#FFFFFF", track: Black(0.12), focus: "#3D8BD9" };
Slider.styles.minimal = Slider.createMinimalStyle(Slider.MINIMAL_COLORS);
Slider.MINIMAL_DARK_COLORS = { ground: "#1A1A19", ink: "#EDEDEB", onInk: "#1A1A19", track: White(0.14), focus: "#7FB6DE" };
Slider.styles.minimalDark = Slider.createMinimalStyle(Slider.MINIMAL_DARK_COLORS);

// ---- kit/comp/toggle.js ----

/* Bismillah */

/*
Toggle - v25.08

UI COMPONENT TEMPLATE
- An on / off switch: a round knob (box.button) slides on a track (box.background). A click switches it.
- Style packages: "ozden" (default: the knob is smaller when off), "ozdenDark" (for a dark page), "light" and
  "dark" (the light and dark look of the kit), "classic" and more shapes (toggle-2.htm). Select with styleName.
  (Toggle.styles)
-- "ozden": a darker line around the colored track when on (selectedBorderColor: the light
   look had no clear edge when on). Its size: 70 x 40, a round knob.
   When on, a shadow to the left of the knob and a thin line around it, so the white knob stands
   out on the track (buttonStyle.selectedShadow). A page with its own selectedShadow keeps that.
-- "light" / "dark" (_designs/toggle.htm): a flat pill track of 52 x 30 that turns to the accent of the kit when on, a
   white (dark: light gray) knob of the same size on and off with a soft shadow, 12 px marks. A mark in the knob
   (markPlace "knob"): give it a dark color, markStyle: { color: Black(0.6), selectedColor: Black(0.6) }.
-- "classic": for a 600 px design: 60 x 40, a light
   gray track that turns blue, a white knob of the same size on and off, with a shadow.
-- A package is a package of params (basic.js v26.10.27): its keys fill the params you did not give, also the
   keys inside backgroundStyle and buttonStyle (Ex: the classic package with your own selectedColor).
-- "float", "round", "slim", "outline", "square": other shapes, with their sizes, in soft colors
   (the "Soft" palette of basic.js Designer). "float": a knob bigger than its track, "round": a big knob, "slim": a low
   track, "outline": a line around the track when off, "square": small corners.
-- "tick", "badge", "label": with marks. "tick": a check or a cross on the track, "badge": in the knob, on a green or
   red track, "label": ON / OFF on the track, small corners.
- onMark, offMark: what shows when on / off: "check", "cross" or a text ("ON"). "": nothing. setMarks() changes them.
  markPlace: "track" (on the free side of the track) or "knob" (in the knob). markStyle: its size and colors.
- animated: 1 (the default) gives a toggle with marks small motions (not at the first view): a drawn mark (check,
  cross) on the track grows in behind the knob, in the knob it turns in with a small spring, it grows a little under
  the mouse; the knob gets flatter while pressed. A text mark (ON / OFF) has no motion: it shows and goes at once. A
  toggle without marks does not change. Off with prefers-reduced-motion. setAnimated().
- offButtonScale: the size of the knob when off (1: the same size as on).
- focusRingColor: the ring of the keyboard focus ("": the ring of basic.js). The ring follows the round of the track.
- backgroundStyle.selectedBorderColor: the line of the track when on ("": the same as borderColor). A page that gives
  its own borderColor and no selectedBorderColor keeps that line when on too (the line of "ozden" when on is for
  its own colors).
- backgroundStyle.left, top, width, height: a track of another size than the box (Ex: "float").
- buttonStyle.shadow / buttonStyle.selectedShadow: the shadow of the knob when off / on.

USAGE:
const toggle = Toggle({ value: 1, onChange: (self) => println(self.value) });
toggle.switch();
toggle.setValue(0);                             // onChange is called
toggle.setValue(1, 1);                          // silent: onChange is not called
toggle.setBackgroundSelectedColor("tomato");
Toggle({ styleName: "classic" });
Toggle({ styleName: "classic", backgroundStyle: { selectedColor: "#6AC966" } }); // A green classic toggle
Toggle({ styleName: "outline" });
Toggle({ onMark: "check", offMark: "cross", markPlace: "knob" });
Toggle({ styleName: "label", onMark: "AÇIK", offMark: "KAPALI", width: 92 }); // A param you give wins.
Toggle({ styleName: "badge", animated: 0 });    // No motion

Started Date: August 2025
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const ToggleDefaults = {
    key: "0",
    width: 70, // Standard box features are added automatically.
    height: 40,
    spacing: 3, // px: between the track and the knob
    value: 0,
    invertColor: 0,
    offButtonScale: 0.6, // The size of the knob when off. (1: the same size as on)
    onMark: "", // Shows when on: "check", "cross" or a text ("ON"). "": nothing
    offMark: "", // Shows when off
    markPlace: "track", // "track": on the free side of the track, "knob": in the knob (Only at create time)
    animated: 1, // 1: small motions of a toggle with marks. (box.setAnimated(0/1))
    focusRingColor: "", // the ring of the keyboard focus. "": the ring of basic.js
    markStyle: {
        size: 16, // px: a check or a cross
        lineWidth: 3.5, // of a check or a cross, on a 24 px grid
        fontSize: 12, // a text
        color: Black(0.5), // off
        selectedColor: White(0.95), // on
    },
    onChange: function(self) {}, // self.value changed (a click, a key, setValue()). Not at create time, not with setValue(value, 1)
    backgroundStyle: { // The track
        color: "whitesmoke", // off
        selectedColor: "#689BD2", // on
        border: 1,
        borderColor: Black(0.05),
        selectedBorderColor: "", // on. "": the same as borderColor
        round: 100,
    },
    buttonStyle: { // The knob
        color: Black(0.15), // off
        selectedColor: White(0.95), // on
        border: 0,
        round: 100,
        shadow: "none", // off
        selectedShadow: "-1px 0px 4px rgba(0, 0, 0, 0.15)", // on
    },
    styleName: "ozden", // "ozden", "ozdenDark", "light", "dark", "classic", "float", "round", "slim", "outline", "square", "tick", "badge", "label", "minimal", "minimalDark" or a name added to Toggle.styles
    style: {}, // WHY: the look is in the params above; the packages are packages of params (see Toggle.styles).
};

const Toggle = function(params = {}) {

    // WHY copies: a page gives the same styles to many toggles ({ ...DARK_TOGGLE }); the merges below and
    //      setBackgroundSelectedColor() wrote into them, so one toggle changed the others.
    ["backgroundStyle", "buttonStyle", "markStyle"].forEach(function(name) {
        if (params[name]) params[name] = Object.assign({}, params[name]);
    });
    // WHY: a page that gives its own line of the track (borderColor) keeps it when on too, as before: the line
    //      of a package when on (ozden: selectedBorderColor) is for the colors of that package.
    const ownStyle = params.backgroundStyle || {};
    const keepsOwnLine = (ownStyle.borderColor !== undefined && ownStyle.selectedBorderColor === undefined);

    // Merge style package: your params > Toggle.styles[styleName] (a package of params) > ToggleDefaults
    basic.applyStylePackage(params, Toggle.styles, ToggleDefaults);

    // Merge params:
    mergeIntoIfMissing(params, ToggleDefaults);
    if (keepsOwnLine) params.backgroundStyle.selectedBorderColor = ""; // ("": the line of borderColor)

    // Edit params, if needed:
    // WHY: a switch keeps its size in a row: a narrow row made it narrower than its knob needs (the knob is placed
    //      for its width). A page can give shrink: 1.
    if (params.shrink === undefined) params.shrink = 0;
    params.color = "transparent";
    params.clickable = 1;
    params.clipContent = 0;

    // BOX: Component container
    let box = startObject(params);

    // NOTE: Parent container is box.containerBox

    // *** PRIVATE VARIABLES:
    let buttonSize = 0; // Set by box.refresh() from the size of the box.
    let distance = 0; // How far the button moves when it is on.
    const HOVER_BRIGHTNESS = "103%";
    const DISABLED_BRIGHTNESS = "90%";
    const DISABLED_OPACITY = 0.75;

    const isMarkInKnob = (box.markPlace === "knob");
    let isPressed = false; // The knob gets flatter while it is pressed (animated)
    let wasAnimated = false;

    // animated: 1
    const MOTION_TIME = "0.2s";
    const MOTION_EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)"; // a fast start and a soft stop
    const SPRING_TIME = "0.25s";
    const SPRING_EASE = "cubic-bezier(0.34, 1.56, 0.64, 1)"; // a small overshoot: a mark that turns in the knob
    const HIDDEN_MARK_SCALE = 0.6;
    const HIDDEN_MARK_TURN = 90; // deg: a mark in the knob
    const HIDDEN_MARK_SHIFT = 6; // px: a mark on the track stays behind the knob that leaves
    const HOVER_ICON_SCALE = 1.1;
    const PRESSED_KNOB_SCALE_X = 1.1;
    const PRESSED_KNOB_SCALE_Y = 0.92;

    // *** PRIVATE FUNCTIONS:

    const hasMarks = () => !!(box.onMark || box.offMark);

    // WHY only a drawn mark (check, cross) moves: a small motion of a text (ON / OFF) looked like a fault.
    const isMovingMark = (mark) => !!Toggle.MARK_PATHS[mark];

    const isMotionOn = function() {
        if (box.animated != 1 || !hasMarks()) return false;
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        return !reduceMotion;
    };

    // The knob: its size and its place. Flatter while it is pressed (animated).
    const getKnobTransform = function() {
        const isOn = (box.state === "selected");
        const moved = `translateX(${isOn ? distance : 0}px)`;
        if (isPressed && isMotionOn()) return `${moved} scale(${PRESSED_KNOB_SCALE_X}, ${PRESSED_KNOB_SCALE_Y})`;
        // WHY this order: with animated: 0 the transform text stays as it always was.
        return `scale(${isOn ? 1 : box.offButtonScale}) ${moved}`;
    };

    const getHiddenMarkTransform = function(isOnMark) {
        const direction = isOnMark ? 1 : -1;
        if (isMarkInKnob) return `rotate(${direction * HIDDEN_MARK_TURN}deg) scale(${HIDDEN_MARK_SCALE})`;
        return `translateX(${-direction * HIDDEN_MARK_SHIFT}px) scale(${HIDDEN_MARK_SCALE})`;
    };

    const getShownMarkTransform = function() {
        if (box.secondState !== "mouseover") return "none";
        return `scale(${HOVER_ICON_SCALE})`;
    };

    const getMarkTransform = function(mark, isShown, isOnMark) {
        if (!isMovingMark(mark)) return "none";
        return isShown ? getShownMarkTransform() : getHiddenMarkTransform(isOnMark);
    };

    // The look of the state of the marks. (Nothing when animated is off.)
    const paintMotion = function() {
        box.button.css.transform = getKnobTransform();
        if (!isMotionOn()) return;
        const isOn = (box.state === "selected");
        box.onMarkBox.css.transform = getMarkTransform(box.onMark, isOn, true);
        box.offMarkBox.css.transform = getMarkTransform(box.offMark, !isOn, false);
    };

    const setPressed = function(value) {
        isPressed = value;
        paintMotion();
    };

    // The transitions and the still look of animated: 0.
    const applyAnimated = function() {
        const isOn = isMotionOn();
        if (!isOn && !wasAnimated) return;
        const transformMotion = isMarkInKnob ? SPRING_TIME + " " + SPRING_EASE : MOTION_TIME + " " + MOTION_EASE;
        [[box.onMarkBox, box.onMark], [box.offMarkBox, box.offMark]].forEach(function([markBox, mark]) {
            const isMoving = isOn && isMovingMark(mark);
            markBox.setMotion(isMoving ? `opacity ${MOTION_TIME} ${MOTION_EASE}, transform ${transformMotion}` : "none");
            if (!isMoving) markBox.css.transform = "none";
        });
        wasAnimated = isOn;
        paintMotion();
    };

    // The picture of a mark: Toggle.MARK_PATHS, drawn in its color.
    const getMarkIcon = function(path, color) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}"`
            + ` stroke-width="${box.markStyle.lineWidth}" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
        return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    };

    const drawMark = function(markBox, mark, color) {
        const _m = box.markStyle;
        markBox.children.forEach((child) => child.remove());
        if (!mark) return;
        const path = Toggle.MARK_PATHS[mark];
        createIn(markBox, function() {
            if (path) {
                Icon({ width: _m.size, height: _m.size }).load(getMarkIcon(path, color));
                return;
            }
            Label({ plainText: mark, fontSize: _m.fontSize, bold: 1, textColor: color, css: { whiteSpace: "nowrap" } });
        });
    };

    const createMarkBox = function() {
        const markBox = HGroup({ left: 0, top: 0, width: "100%", height: "100%", align: "center center", opacity: 0 });
        endGroup();
        return markBox;
    };

    const createMarks = function() {
        box.onMarkBox = createMarkBox();
        box.offMarkBox = createMarkBox();
    };

    // WHY only on the track: a mark in the knob fills the knob and moves with it.
    const placeMarks = function() {
        if (isMarkInKnob) return;
        box.onMarkBox.props({ left: box.spacing, width: distance });
        box.offMarkBox.props({ left: box.spacing + buttonSize, width: distance });
    };

    // *** PUBLIC VARIABLES:
    box.state = ""; // "normal", "selected"
    box.secondState = ""; // "normal", "mouseover", "disabled"

    // *** PUBLIC FUNCTIONS:
    box.switch = function() {
        box.setValue((box.value === 1) ? 0 : 1);
    };
    
    // silent: 1 -> onChange is not called.
    box.setValue = function(value, silent = 0) {

        if (value === box.value) return; // the same value: nothing to draw, no onChange
        box.value = value;

        box.setState((value === 1) ? "selected" : "normal");
        if (!silent) box.onChange(box);

    };

    box.setBackgroundSelectedColor = function(color) {
        box.backgroundStyle.selectedColor = color;
        if (box.value === 1) box.background.color = color;
    };

    box.setState = function(state) {
        
        box.state = state;
        box.aria = { checked: state === "selected" };

        switch(state) {

            case "normal":

                box.button.color = box.buttonStyle.color;
                box.button.boxShadow = box.buttonStyle.shadow;
                box.background.color = box.backgroundStyle.color;
                box.background.borderColor = box.backgroundStyle.borderColor;
                box.onMarkBox.opacity = 0;
                box.offMarkBox.opacity = 1;

                break;

            case "selected":

                box.button.color = box.buttonStyle.selectedColor;
                box.button.boxShadow = box.buttonStyle.selectedShadow;
                box.background.color = box.backgroundStyle.selectedColor;
                box.background.borderColor = box.backgroundStyle.selectedBorderColor || box.backgroundStyle.borderColor;
                box.onMarkBox.opacity = 1;
                box.offMarkBox.opacity = 0;
                
                break;

        }

        paintMotion();
    };

    box.setMarks = function(onMark, offMark) {
        box.onMark = onMark;
        box.offMark = offMark;
        drawMark(box.onMarkBox, onMark, box.markStyle.selectedColor);
        drawMark(box.offMarkBox, offMark, box.markStyle.color);
        applyAnimated();
    };
    // USAGE: toggle.setMarks("ON", "OFF")

    box.setAnimated = function(value) {
        box.animated = (value == 1) ? 1 : 0;
        applyAnimated();
    };
    // USAGE: toggle.setAnimated(0)

    box.setSecondState = function(state) {
        
        box.secondState = state;
        if (state !== "disabled") {
            box.tabIndex = 0;
            box.aria = { disabled: null };
        }

        switch(state) {

            case "normal":

                box.background.css.filter = "brightness(100%)";
                box.opacity = 1;
                box.clickable = 1;
                paintMotion();

                break;

            case "mouseover":
                
                box.background.css.filter = `brightness(${HOVER_BRIGHTNESS})`;
                box.opacity = 1;
                box.clickable = 1;
                paintMotion();
            
                break;

            case "disabled":

                box.background.css.filter = `brightness(${DISABLED_BRIGHTNESS})`;
                box.opacity = DISABLED_OPACITY;
                box.clickable = 0;
                box.tabIndex = -1;
                box.aria = { disabled: true };

                break;

        }
    };

    box.refresh = function() {

        buttonSize = box.height - (box.spacing * 2);
        distance = box.width - (box.spacing * 2) - buttonSize;

        box.button.props({
            left: box.spacing,
            top: box.spacing,
            width: buttonSize,
            height: buttonSize,
        });
        placeMarks();

        box.setState((box.value === 1) ? "selected" : "normal");
        box.setSecondState(box.secondState || "normal");

    };

    // *** OBJECT VIEW:
    box.cursor = "pointer";
    box.role = "switch";
    box.setFocusRing(box.focusRingColor || undefined);
    box.round = box.backgroundStyle.round; // WHY: the ring of the focus follows the shape of the track
    if(box.invertColor === 1) box.css.filter = "invert(100%)";

        // BOX: background
        box.background = Box(0, 0, "100%", "100%", box.backgroundStyle);
        box.background.setMotion("background-color 0.2s, border-color 0.2s");

        // GROUPS: The marks on the track (under the knob)
        if (!isMarkInKnob) createMarks();

        // BOX: The round button (it slides to the right when on)
        box.button = Box(box.buttonStyle);
        that.setMotion("transform 0.2s");

        // GROUPS: The marks in the knob
        if (isMarkInKnob) createIn(box.button, createMarks);

    // *** OBJECT INIT CODE:
    box.setMarks(box.onMark, box.offMark);
    box.on("pointerdown", () => setPressed(true));
    ["pointerup", "pointerleave", "pointercancel"].forEach((name) => box.on(name, () => setPressed(false)));
    box.on("click", function(self, event) {
        if (box.secondState === "disabled") return; // WHY: as the keys: a click from code or assistive tools
        box.switch();
    });
    box.on("keydown", function(self, event) {
        const isPressKey = (event.key === " " || event.key === "Enter");
        if (!isPressKey || event.repeat || box.secondState === "disabled") return;
        event.preventDefault(); // WHY: Space would scroll the page.
        box.switch();
    });
    // WHY the disabled check: a toggle disabled under the mouse (in its own onChange, while saving) was enabled again
    //     by the next mouseout (clickable 0 itself fires one; on a phone: the next tap anywhere)
    box.on("mouseover", function(self, event) {
        if (box.secondState === "disabled") return;
        box.setSecondState("mouseover");
    });
    box.on("mouseout", function(self, event) {
        if (box.secondState === "disabled") return;
        box.setSecondState("normal");
    });
    box.onResize(function(self) {
        box.refresh();
    });

    box.refresh();
    applyAnimated(); // WHY after refresh(): the first paint has its place; the transitions do not move it.
    
    return endObject(box);

};

// *** STYLE PACKAGES:
// The marks that are drawn: Toggle({ onMark: "check" }). (24 x 24, a line)
Toggle.MARK_PATHS = {
    check: "M5 12.5l4.5 4.5L19 7.5",
    cross: "M6.5 6.5l11 11M17.5 6.5l-11 11",
};

// USAGE: Toggle({ styleName: "classic" })
// USAGE: Toggle({ styleName: "classic", backgroundStyle: { selectedColor: "#6AC966" } }) // A param you give wins.
// NOTE: Every package has "style: {}": that is the mark of a package of params (basic.js v26.10.27).
//       Without it the keys would go into params.style and change nothing.
// NOTE: A package needs only the params that differ from ToggleDefaults.
// USAGE: Toggle.styles.myStyle = { style: {}, backgroundStyle: { selectedColor: "tomato" } };
Toggle.styles = {

    // The look of ToggleDefaults: a whitesmoke track that turns blue, a small gray knob that grows when on.
    // A darker line around the colored track when on (the light look had no clear edge when on);
    // a page with its own line (borderColor) keeps it.
    // WHY the two shadows of the knob when on (the white knob did not stand out on its track):
    // the first falls only to the left, its negative spread keeps it inside the track. The second is the thin line
    // around the knob, in the strength of the line of the track. A real border would be gray over the white knob (no
    // sharper edge), and it would need a color for each state.
    ozden: {
        style: {},
        height: 36,
        width: 65,
        onMark: "ON", // Shows when on: "check", "cross" or a text ("ON"). "": nothing
        offMark: "OFF", // Shows when off
        backgroundStyle: { selectedBorderColor: Black(0.2) }, // over the color: a darker line of it
        buttonStyle: {
            selectedShadow: "-4px 0px 6px -1px rgba(0, 0, 0, 0.5), 0px 0px 0px 1px rgba(0, 0, 0, 0.2)",
        },
    },

    // For a dark page: a black track that turns green, a soft knob (the dark card of toggle.htm).
    ozdenDark: {
        style: {},
        height: 36,
        width: 65,
        onMark: "ON", // Shows when on: "check", "cross" or a text ("ON"). "": nothing
        offMark: "OFF", // Shows when off
        backgroundStyle: { color: "black", selectedColor: "#2C5A38", borderColor: White(0.25) },
        buttonStyle: { color: White(0.25), selectedColor: White(0.75) },
        markStyle: { color: White(0.6) }, // WHY: OFF on the black track; the black of the default was not seen
    },

    // The light look of the kit (_designs/toggle.htm): a flat gray pill that turns to the accent, a white knob of the
    // same size on and off with a soft shadow.
    light: {
        style: {},
        width: 52,
        height: 30,
        spacing: 3,
        offButtonScale: 1,
        focusRingColor: "rgba(61, 122, 107, 0.5)",
        markStyle: { size: 12, lineWidth: 3, fontSize: 11, color: Black(0.45), selectedColor: "#FFFFFF" },
        backgroundStyle: { color: "#D4D5D1", selectedColor: "#3D7A6B", border: 0, borderColor: "transparent", selectedBorderColor: "", round: 100 },
        buttonStyle: { color: "#FFFFFF", selectedColor: "#FFFFFF", round: 100, shadow: "0 1px 2px rgba(0, 0, 0, 0.25)", selectedShadow: "0 1px 2px rgba(0, 0, 0, 0.25)" },
    },

    // The dark look of the kit: the same shapes on a dark page, a dark gray pill and a light knob.
    dark: {
        style: {},
        width: 52,
        height: 30,
        spacing: 3,
        offButtonScale: 1,
        focusRingColor: "rgba(101, 162, 147, 0.55)",
        markStyle: { size: 12, lineWidth: 3, fontSize: 11, color: White(0.7), selectedColor: "#0F1F1B" },
        backgroundStyle: { color: "#3A3A38", selectedColor: "#65A293", border: 0, borderColor: "transparent", selectedBorderColor: "", round: 100 },
        buttonStyle: { color: "#CFCFCD", selectedColor: "#FFFFFF", round: 100, shadow: "0 1px 2px rgba(0, 0, 0, 0.5)", selectedShadow: "0 1px 2px rgba(0, 0, 0, 0.5)" },
    },

    // For a 600 px design:
    // a light gray track that turns blue, a white knob of the same size on and off; its shadow falls to the
    // middle of the track.
    classic: {
        style: {},
        width: 60,
        height: 40,
        spacing: 4, // WHY: a 32 px knob (40 - 2 x spacing)
        offButtonScale: 1,
        backgroundStyle: {
            color: "lightgray",
            selectedColor: "#3871E0",
            border: 0,
        },
        buttonStyle: {
            color: "white",
            selectedColor: "white",
            shadow: "1px 0px 6px rgba(0, 0, 0, 0.3)",
            selectedShadow: "-1px 0px 6px rgba(0, 0, 0, 0.6)",
        },
    },

    // WHY the track has its own place: the 30 px knob is bigger than the 26 px track.
    float: {
        style: {},
        width: 56,
        height: 30,
        spacing: 0,
        offButtonScale: 1,
        backgroundStyle: {
            left: 1,
            top: 2,
            width: 54,
            height: 26,
            color: "#F1F1F1",
            selectedColor: "#CFC3DD", // lavender
            border: 0,
            round: 20,
        },
        buttonStyle: {
            color: "white",
            selectedColor: "#8E8EB3", // periwinkle
            round: 16,
            shadow: "0px 0px 6px rgba(0, 0, 0, 0.4)",
            selectedShadow: "0px 0px 6px rgba(0, 0, 0, 0.4)",
        },
    },

    round: {
        style: {},
        width: 60,
        height: 40,
        spacing: 2,
        offButtonScale: 1,
        backgroundStyle: {
            color: "lightgray",
            selectedColor: "#68AF8E", // jade
            border: 0,
            round: 20,
        },
        buttonStyle: {
            color: "white",
            selectedColor: "white",
            round: 18,
            shadow: "2px 0px 4px rgba(0, 0, 0, 0.3)",
            selectedShadow: "-2px 0px 4px rgba(0, 0, 0, 0.5)",
        },
    },

    slim: {
        style: {},
        width: 56,
        height: 28,
        spacing: 2,
        offButtonScale: 1,
        backgroundStyle: {
            color: "lightgray",
            selectedColor: "#60AEAC", // teal
            border: 0,
            round: 28,
        },
        buttonStyle: {
            color: "white",
            selectedColor: "white",
            round: 16,
            shadow: "none",
            selectedShadow: "0px 0px 8px rgba(0, 0, 0, 0.4)",
        },
    },

    // WHY selectedBorderColor: the line stays when on, in the color of the track: the knob does not move.
    outline: {
        style: {},
        width: 60,
        height: 30,
        spacing: 5,
        offButtonScale: 1,
        backgroundStyle: {
            color: "white",
            selectedColor: "#8FA6BE", // fog blue
            border: 3,
            borderColor: "#8FA6BE",
            selectedBorderColor: "#8FA6BE",
            round: 20,
        },
        buttonStyle: {
            color: "#8FA6BE",
            selectedColor: "white",
            round: 16,
            shadow: "none",
            selectedShadow: "none",
        },
    },

    square: {
        style: {},
        width: 56,
        height: 34,
        spacing: 1,
        offButtonScale: 1,
        backgroundStyle: {
            color: "lightgray",
            selectedColor: "#C08BBE", // orchid
            border: 0,
            round: 3,
        },
        buttonStyle: {
            color: "white",
            selectedColor: "white",
            round: 3,
            shadow: "2px 0px 3px rgba(0, 0, 0, 0.2)",
            selectedShadow: "-2px 0px 3px rgba(0, 0, 0, 0.2)",
        },
    },

    // A check or a cross on the free side of the track.
    tick: {
        style: {},
        width: 72,
        height: 36,
        spacing: 3,
        offButtonScale: 1,
        onMark: "check",
        offMark: "cross",
        markStyle: { size: 18, lineWidth: 2.5, color: "#5F6577", selectedColor: "white" },
        backgroundStyle: {
            color: "#D9DCE3",
            selectedColor: "#7A60F0",
            border: 0,
        },
        buttonStyle: {
            color: "white",
            selectedColor: "white",
            shadow: "0px 1px 4px rgba(0, 0, 0, 0.2)",
            selectedShadow: "0px 1px 4px rgba(0, 0, 0, 0.2)",
        },
    },

    // A check or a cross in the knob: the track tells the state too (green / red).
    badge: {
        style: {},
        width: 72,
        height: 36,
        spacing: 3,
        offButtonScale: 1,
        onMark: "check",
        offMark: "cross",
        markPlace: "knob",
        markStyle: { size: 18, color: "#B55449", selectedColor: "#3A7756" },
        backgroundStyle: {
            color: "#EBC9C4",
            selectedColor: "#C3DBCE",
            border: 0,
        },
        buttonStyle: {
            color: "#F4F4F2",
            selectedColor: "#F4F4F2",
            shadow: "0px 1px 3px rgba(0, 0, 0, 0.25)",
            selectedShadow: "0px 1px 3px rgba(0, 0, 0, 0.25)",
        },
    },

    // ON / OFF on the free side of the track, small corners.
    label: {
        style: {},
        width: 68,
        height: 30,
        spacing: 2,
        offButtonScale: 1,
        onMark: "ON",
        offMark: "OFF",
        markStyle: { fontSize: 11, color: "#5F6577", selectedColor: "white" },
        backgroundStyle: {
            color: "#D9DBE1",
            selectedColor: "#D46864",
            border: 0,
            round: 6,
        },
        buttonStyle: {
            color: "white",
            selectedColor: "white",
            round: 5,
            shadow: "0px 1px 2px rgba(0, 0, 0, 0.2)",
            selectedShadow: "0px 1px 2px rgba(0, 0, 0, 0.2)",
        },
    },

};

// The minimal theme (_designs/minimal-theme.htm): a 28 x 16 track of a line, no fill; the 10 px knob is at the left in
// the line color when off, at the right in ink with an ink line around the track when on.
Toggle.createMinimalStyle = function (colors) {
    return {
        style: {},
        width: 28,
        height: 16,
        spacing: 3, // WHY: a 10 px knob (16 - 2 x 3)
        offButtonScale: 1,
        focusRingColor: colors.focus,
        backgroundStyle: { color: "transparent", selectedColor: "transparent", border: 1, borderColor: colors.line, selectedBorderColor: colors.ink, round: 100 },
        buttonStyle: { color: colors.knob, selectedColor: colors.ink, border: 0, round: 100, shadow: "none", selectedShadow: "none" },
        markStyle: { color: colors.knob, selectedColor: colors.ink },
    };
};
// WHY a strong line: the line of the track shows the toggle (3:1 at least, as WCAG asks of a control)
Toggle.MINIMAL_COLORS = { line: Black(0.45), knob: Black(0.45), ink: "#1F1F1F", focus: "#3D8BD9" };
Toggle.styles.minimal = Toggle.createMinimalStyle(Toggle.MINIMAL_COLORS);
Toggle.MINIMAL_DARK_COLORS = { line: White(0.42), knob: White(0.42), ink: "#EDEDEB", focus: "#7FB6DE" };
Toggle.styles.minimalDark = Toggle.createMinimalStyle(Toggle.MINIMAL_DARK_COLORS);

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

GameUI.bundled = true;
GameUI.kit = {
    Box: Box,
    Label: Label,
    Button: Button,
    Icon: Icon,
    Input: Input,
    HGroup: HGroup,
    VGroup: VGroup,
    endGroup: endGroup,
    startBox: startBox,
    endBox: endBox,
    createIn: createIn,
    Black: Black,
    White: White,
    Alpha: Alpha,
    basic: basic,
    SmartButton: SmartButton,
    SmartButtonDefaults: SmartButtonDefaults,
    Slider: Slider,
    SliderDefaults: SliderDefaults,
    Toggle: Toggle,
    ToggleDefaults: ToggleDefaults,
};
return GameUI;
});

export default GameUI;
export { GameUI };
