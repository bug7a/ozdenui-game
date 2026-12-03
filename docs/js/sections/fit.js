/* Bismillah */

/*

OzdenUI Game Website - Fit - v26.11 (2026-11-04)

Where the layer is a good choice, and where something else is better: an honest list.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const FitSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const cardWidth = L.columns(2);

    SITE.startSection({ key: "fit", color: SITE.BG, align: "center top" });

        SITE.sectionIntro(T.fitEyebrow, T.fitHeading, "", 1);

        SITE.startGrid();

            FitSection.card(T.fitTitle, T.fitGood, "check", SITE.MINT, cardWidth);
            FitSection.card(T.fitOtherTitle, T.fitOther, "close", SITE.CORAL, cardWidth);

        SITE.endGrid();

        SITE.text(T.fitNote, Math.min(720, L.content), 1, 15);
        that.elem.style.textAlign = "center";

    SITE.endSection();

};

// GROUP: A card of reasons, each with its mark
FitSection.card = function (title, items, icon, color, width) {

    SITE.startCard({ width: width, dark: 1, gap: 16, hover: 0 });

        SITE.h3(title, 1);

        items.forEach(function (item) {
            HGroup({ width: "100%", height: "auto", align: "left top", gap: 12 });
                SITE.icon(icon, color, 18, 2.6);
                SITE.text(item, "auto", 1, 15);
                that.elem.style.flex = "1 1 0";
            endGroup();
        });

    SITE.endCard();

};
