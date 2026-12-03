/* Bismillah */

/*

OzdenUI Game Website - Start - v26.12 (2026-12-02)

Three steps, each with its code: the script (CDN or npm), attach, describe. A line for an AI assistant (npx ozdenui-game
agents). Then the handbook and the demo.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const StartSection = function (params = {}) {

    mergeIntoIfMissing(params, { onNavClick: function (key) { } });

    const L = SITE.L;
    const T = SITE.T;
    const stepWidth = Math.min(860, L.content);

    SITE.startSection({ key: "start", color: SITE.BG_SOFT, align: "center top" });

        SITE.sectionIntro(T.startEyebrow, T.startTitle, "", 1);

        // GROUP: The steps
        VGroup({ width: stepWidth, height: "auto", align: "left top", gap: L.mobile ? 22 : 28 });
        that.clipContent = 0;

            StartSection.step(1, T.startSteps[0], stepWidth, function (width) {
                SITE.codePanel({ title: "index.html", code: SAMPLES.cdn, language: "html", width: width });
                SITE.label(T.startOr, { fontSize: 13, textColor: SITE.ON_DARK_FAINT });
                SITE.codePanel({ title: "terminal", code: SAMPLES.npm, language: "text", width: width });
            });

            StartSection.step(2, T.startSteps[1], stepWidth, function (width) {
                SITE.codePanel({ title: "game.js", code: SAMPLES.attach, language: "js", width: width });
            });

            StartSection.step(3, T.startSteps[2], stepWidth, function (width) {
                SITE.codePanel({ title: "game.js", code: SAMPLES.describe, language: "js", width: width });
            });

        endGroup();

        // LABEL: The rules of the package for the AI assistant of a game
        SITE.text(T.startAgents, stepWidth, 1, 14);

        // GROUP: The buttons
        HGroup({ width: "auto", height: "auto", align: "center center", gap: 12, wrap: 1 });
        that.elem.style.marginTop = "12px";

            SITE.button({ text: T.startDocs, icon: "book", kind: "primary", onClick: function () { location.href = SiteApp.handbookAddress(); } });
            SITE.button({ text: T.startDemo, icon: "play", kind: "ghost-dark", onClick: function () { SITE.scrollToKey("demo"); } });

        endGroup();

    SITE.endSection();

};

// GROUP: A step: its number, its title and text, and what createCode makes (its code)
StartSection.step = function (number, step, width, createCode) {

    const L = SITE.L;
    const badgeSize = 40;
    const bodyWidth = width - badgeSize - 18;

    HGroup({ width: width, height: "auto", align: "left top", gap: 18 });
    that.clipContent = 0;

        // LABEL: The number
        Label({ width: badgeSize, height: badgeSize, text: String(number), fontSize: 18, textColor: SITE.DARK, color: SITE.ACCENT, round: badgeSize / 2, textAlign: "center" });
        that.elem.style.lineHeight = badgeSize + "px";
        that.elem.style.fontFamily = SITE.BOLD;
        that.elem.style.flexShrink = "0";

        VGroup({ width: bodyWidth, height: "auto", align: "left top", gap: 10 });
        that.clipContent = 0;
            SITE.h3(step.title, 1);
            SITE.text(step.text, "100%", 1, 15);
            createCode(L.mobile ? bodyWidth : bodyWidth);
        endGroup();

    endGroup();

};
