/* Bismillah */

/*

OzdenUI Game Website - Features - v26.11 (2026-11-04)

The parts of v0.1 (ozdenui-game/plan.md, "v0.1 kapsamı"), a card each.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const FeaturesSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const cardWidth = L.columns(3);

    SITE.startSection({ key: "features", color: SITE.BG_SOFT });

        SITE.sectionIntro(T.featuresEyebrow, T.featuresTitle, T.featuresLead, 1);

        SITE.startGrid();

            T.featureCards.forEach(function (card) {

                SITE.startCard({ width: cardWidth, dark: 1 });

                    SITE.iconBadge(card.icon, 1);
                    SITE.h3(card.title, 1);
                    SITE.text(card.text, "100%", 1, 15);

                SITE.endCard();

            });

        SITE.endGrid();

    SITE.endSection();

};
