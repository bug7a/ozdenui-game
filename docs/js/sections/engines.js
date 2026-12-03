/* Bismillah */

/*

OzdenUI Game Website - Engines - v26.11 (2026-11-04)

The engines the layer sits on, each with the two lines that pause it and let it go on.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const EnginesSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const cardWidth = L.mobile ? L.content : (L.tablet ? L.columns(2) : Math.floor((L.content - L.gap * 3) / 4));

    SITE.startSection({ key: "engines", color: SITE.BG_SOFT, align: "center top" });

        SITE.sectionIntro(T.enginesEyebrow, T.enginesTitle, T.enginesLead, 1);

        SITE.startGrid();

            T.engineCards.forEach(function (engine) {

                SITE.startCard({ width: cardWidth, dark: 1, gap: 10 });

                    SITE.h3(engine.name, 1);
                    if (engine.note) {
                        SITE.text(engine.note, "100%", 1, 14);
                    }
                    EnginesSection.line(T.enginesPause, engine.pause);
                    EnginesSection.line(T.enginesResume, engine.resume);

                SITE.endCard();

            });

        SITE.endGrid();

        SITE.text(T.enginesShip, Math.min(720, L.content), 1, 15);
        that.elem.style.textAlign = "center";
        that.elem.style.marginTop = "6px";

    SITE.endSection();

};

// GROUP: "pause  scene.scene.pause()"
EnginesSection.line = function (name, code) {

    VGroup({ width: "100%", height: "auto", align: "left top", gap: 4, padding: [12, 9], color: SITE.CODE_BG, round: 8 });

        SITE.label(name, { fontSize: 11, textColor: SITE.ON_DARK_FAINT, bold: 1 });
        that.elem.style.letterSpacing = "1.2px";
        that.elem.style.textTransform = "uppercase";
        SITE.label(basic.escapeHtml(code), { fontSize: 13, textColor: SITE.CODE_TEXT });
        that.elem.style.fontFamily = SITE.MONO;
        that.elem.style.whiteSpace = "normal";
        that.elem.style.overflowWrap = "anywhere";

    endGroup();

};
