/* Bismillah */

/*

OzdenUI Game Website - Code - v26.11 (2026-11-04)

The code of the layer in five tabs (Phaser, a plain canvas, the screens, the HUD, a dialogue) and three points.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const CodeSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const codeWidth = L.stacked ? L.content : Math.round(L.content * 0.62);
    const pointsWidth = L.stacked ? L.content : L.content - codeWidth - L.gap;

    SITE.startSection({ key: "code", color: SITE.BG_SOFT });

        SITE.sectionIntro(T.codeEyebrow, T.codeTitle, T.codeLead, 1);

        // GROUP: The code and the points (one under the other on a phone and a tablet)
        HGroup({ width: "100%", height: "auto", align: "center top", gap: L.gap, wrap: 1 });
        that.clipContent = 0;

            // GROUP: The tabs and their code
            CodeSection.box = VGroup({ width: codeWidth, height: "auto", align: "left top", gap: 12 });
            that.clipContent = 0;
            endGroup();
            CodeSection.showTab("phaser", codeWidth);

            // GROUP: The points
            VGroup({ width: pointsWidth, height: "auto", align: "left top", gap: L.mobile ? 20 : 26 });
            that.elem.style.paddingTop = L.stacked ? "8px" : "56px";

                T.codePoints.forEach(function (point) {
                    CodeSection.point(point.title, TEXTS.fill(point.text), pointsWidth);
                });

            endGroup();

        endGroup();

    SITE.endSection();

};

CodeSection.TAB_KEYS = ["phaser", "canvas", "screens", "hud", "dialogue"];
CodeSection.box = null;

// The tab bar and the code of one tab, made again at every click
CodeSection.showTab = function (key, width) {

    const T = SITE.T;

    CodeSection.box.children.slice().forEach(function (child) { child.remove(); });

    createIn(CodeSection.box, function () {

        // GROUP: The tabs
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 8, wrap: 1 });
        that.clipContent = 0;

            CodeSection.TAB_KEYS.forEach(function (tabKey) {
                const isActive = (tabKey == key);
                SITE.button({
                    text: T.codeTabs[tabKey],
                    kind: isActive ? "primary" : "code",
                    height: 36,
                    fontSize: 14,
                    onClick: function () { CodeSection.showTab(tabKey, width); },
                });
                that.elem.setAttribute("aria-pressed", isActive ? "true" : "false");
            });

        endGroup();

        SITE.codePanel({ title: CodeSection.fileName(key), code: SAMPLES[key], language: "js", width: width });

    });

};

CodeSection.fileName = function (key) {
    const names = { phaser: "main.js", canvas: "game.js", screens: "screens.js", hud: "hud.js", dialogue: "story.js" };
    return names[key];
};

// GROUP: A point: a check, its title and its text
CodeSection.point = function (title, text, width) {

    HGroup({ width: width, height: "auto", align: "left top", gap: 12 });

        SITE.icon("check", SITE.MINT, 18, 2.6);

        VGroup({ width: width - 30, height: "auto", align: "left top", gap: 4 });
            SITE.h3(title, 1);
            that.fontSize = 17;
            SITE.text(text, "100%", 1, 15);
        endGroup();

    endGroup();

};
