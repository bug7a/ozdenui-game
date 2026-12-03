/* Bismillah */

/*

OzdenUI Game Website - Hero - v26.11 (2026-11-04)

The title of the page, its two buttons, the install line and the facts. The demo comes right under it.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const HeroSection = function (params = {}) {

    mergeIntoIfMissing(params, { onNavClick: function (key) { } });

    const L = SITE.L;
    const T = SITE.T;

    const strip = SITE.startSection({ key: "top", dark: 1, align: "center top", gap: L.mobile ? 18 : 24 });
    strip.elem.style.paddingTop = (L.headerH + (L.mobile ? 44 : 84)) + "px";
    strip.elem.style.paddingBottom = (L.mobile ? 28 : 40) + "px";
    // A light behind the title: the yellow of the focus ring and the mint of the stars, faint
    strip.elem.style.backgroundImage = "radial-gradient(ellipse 55% 45% at 50% 0%, rgba(241, 199, 74, 0.16), rgba(241, 199, 74, 0) 70%),"
        + " radial-gradient(ellipse 40% 35% at 85% 30%, rgba(127, 227, 181, 0.08), rgba(127, 227, 181, 0) 70%)";

        // GROUP: The pill of the version
        HGroup({ width: "auto", height: "auto", align: "left center", gap: 8, padding: [14, 7], color: "rgba(241, 199, 74, 0.12)", round: 100 });
        that.border = 1;
        that.borderColor = "rgba(241, 199, 74, 0.3)";

            SITE.icon("gamepad", SITE.ACCENT, 15);
            SITE.label(TEXTS.fill(T.heroEyebrow), { fontSize: 13, textColor: SITE.ACCENT });

        endGroup();

        // LABEL: The title
        SITE.h1(T.heroTitle, 1, Math.min(900, L.content));
        that.elem.style.textAlign = "center";

        // LABEL: The lead
        SITE.lead(T.heroLead, Math.min(740, L.content), 1, 1);

        // GROUP: The buttons
        HGroup({ width: "auto", height: "auto", align: "center center", gap: 12, wrap: 1 });
        that.elem.style.marginTop = "8px";

            SITE.button({ text: T.heroPrimary, icon: "play", kind: "primary", onClick: function () { params.onNavClick("demo"); } });
            SITE.button({ text: T.heroSecondary, icon: "arrow", iconRight: 1, kind: "ghost-dark", onClick: function () { params.onNavClick("start"); } });

        endGroup();

        HeroSection.createInstallLine();

        // GROUP: The facts
        HGroup({ width: "100%", height: "auto", align: "center center", gap: L.mobile ? 12 : 22, wrap: 1 });

            T.heroFacts.forEach(function (fact) {
                HGroup({ width: "auto", height: "auto", align: "left center", gap: 6 });
                    SITE.icon("check", SITE.MINT, 15, 2.6);
                    SITE.label(TEXTS.fill(fact), { fontSize: 14, textColor: SITE.ON_DARK_SOFT });
                endGroup();
            });

        endGroup();

    SITE.endSection();

};

// GROUP: "npm install ozdenui-game" with a copy button
HeroSection.createInstallLine = function () {

    const T = SITE.T;

    const line = HGroup({ width: "auto", height: "auto", align: "left center", gap: 12, padding: [16, 8], color: "rgba(255, 255, 255, 0.06)", round: 10 });
    line.border = 1;
    line.borderColor = SITE.ON_DARK_LINE;

        SITE.label("$", { fontSize: 15, textColor: SITE.ON_DARK_FAINT });
        that.elem.style.fontFamily = SITE.MONO;
        SITE.label(SAMPLES.npm, { fontSize: 15, textColor: SITE.ON_DARK });
        that.elem.style.fontFamily = SITE.MONO;
        SITE.button({ icon: "copy", kind: "code", height: 30, fontSize: 13, hint: T.copy, onClick: function () { SITE.copy(SAMPLES.npm); } });

    endGroup();

    return line;

};
