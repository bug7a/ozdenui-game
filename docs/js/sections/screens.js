/* Bismillah */

/*

OzdenUI Game Website - Screens - v26.11 (2026-11-04)

The ready screens, as pictures of the real demo (tools/make-images.js takes them from demo/index.html).

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const ScreensSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const cardWidth = L.columns(3);
    const imageHeight = Math.round((cardWidth - 2) * 9 / 16);

    SITE.startSection({ key: "screens", color: SITE.BG });

        SITE.sectionIntro(T.screensEyebrow, T.screensTitle, T.screensLead, 1);

        SITE.startGrid();

            T.screenShots.forEach(function (shot) {

                SITE.startCard({ width: cardWidth, dark: 1, padding: 0, gap: 0 });
                that.clipContent = 1;

                    // ICON: The picture of the screen
                    Icon({ width: "100%", height: imageHeight, color: "#05070C" });
                    that.load(CONFIG.imagesPath + shot.name + ".jpg");
                    that.alt = shot.title;

                    // GROUP: Its words
                    VGroup({ width: "100%", height: "auto", align: "left top", gap: 6, padding: L.mobile ? 18 : 20 });
                        SITE.h3(shot.title, 1);
                        that.fontSize = 17;
                        SITE.text(shot.text, "100%", 1, 14);
                    endGroup();

                SITE.endCard();

            });

        SITE.endGrid();

    SITE.endSection();

};
