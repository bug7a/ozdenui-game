/* Bismillah */

/*

OzdenUI Game Website - Why - v26.11 (2026-11-04)

The walls web games hit around their menus, each with what the layer does about it.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const WhySection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const cardWidth = L.columns(2);

    SITE.startSection({ key: "why", color: SITE.BG });

        SITE.sectionIntro(T.whyEyebrow, T.whyTitle, T.whyLead, 1);

        SITE.startGrid();

            T.whyCards.forEach(function (card) {

                SITE.startCard({ width: cardWidth, dark: 1 });

                    HGroup({ width: "100%", height: "auto", align: "left center", gap: 14 });
                        SITE.iconBadge(card.icon, 1);
                        SITE.h3(card.title, 1, "auto");
                    endGroup();

                    SITE.text(card.text, "100%", 1);

                    // GROUP: What the layer does
                    HGroup({ width: "100%", height: "auto", align: "left top", gap: 10, padding: [14, 10], color: "rgba(127, 227, 181, 0.08)", round: 10 });
                        SITE.icon("check", SITE.MINT, 18, 2.6);
                        SITE.text("<b>" + T.whyFixLabel + "</b> " + card.fix, "auto", 1, 15);
                        that.textColor = SITE.ON_DARK;
                        that.elem.style.flex = "1 1 0";
                    endGroup();

                SITE.endCard();

            });

        SITE.endGrid();

    SITE.endSection();

};
