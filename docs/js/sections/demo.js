/* Bismillah */

/*

OzdenUI Game Website - Demo - v26.11 (2026-11-04)

The game Star Courier (demo/index.html: the example of the package, tools/update-demo.sh), playable on the page, with
its keys and a button that opens it in a new tab.
WHY in an iframe: the layer of OzdenUI Game listens to the keys of the whole page (Escape opens the pause screen,
the arrows move the focus). In an iframe it gets them only while the visitor plays; the page keeps its own keys.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const DemoSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const frameWidth = L.content;
    const frameHeight = Math.round(frameWidth * 9 / 16);

    const strip = SITE.startSection({ key: "demo", dark: 1, align: "center top", gap: L.mobile ? 16 : 20 });
    strip.elem.style.paddingTop = (L.mobile ? 24 : 36) + "px";

        SITE.sectionIntro(T.demoEyebrow, T.demoTitle, T.demoLead, 1);

        // BOX: The frame of the game
        const frame = Box({ width: frameWidth, height: frameHeight, color: "#05070C", round: L.mobile ? 10 : 16 });
        frame.elem.style.position = "relative";
        frame.elem.style.flexShrink = "0";
        frame.elem.style.boxShadow = "0px 30px 80px rgba(0, 0, 0, 0.55), 0px 0px 0px 1px rgba(255, 255, 255, 0.1), 0px 0px 60px rgba(241, 199, 74, 0.08)";
        frame.elem.appendChild(DemoSection.createFrame(T.demoFrameTitle));

        // GROUP: The keys and the full screen button
        HGroup({ width: "100%", height: "auto", align: "center center", gap: L.mobile ? 10 : 14, wrap: 1 });
        that.clipContent = 0;

            T.demoKeys.forEach(function (key) {
                DemoSection.keyHint(key.keys, key.text);
            });

            SITE.button({ text: T.demoFullScreen, icon: "expand", kind: "ghost-dark", height: 40, fontSize: 14, onClick: DemoSection.openFullScreen });

        endGroup();

        SITE.text(L.mobile ? T.demoNote + " " + T.demoPhoneNote : T.demoNote, Math.min(720, L.content), 1, 14);
        that.elem.style.textAlign = "center";

    SITE.endSection();

};

DemoSection.address = function () {
    return CONFIG.demoPath + "?lang=" + SITE.lang;
};

// The iframe of the game (raw HTML: basic.js has no iframe object)
DemoSection.createFrame = function (title) {
    const iframe = document.createElement("iframe");
    iframe.src = DemoSection.address();
    iframe.title = title;
    iframe.loading = "lazy";
    iframe.allow = "fullscreen; gamepad; autoplay";
    // WHY pointer-events: basic.css gives every box pointer-events: none, and the frame inherits it
    iframe.style.cssText = "position:absolute; left:0; top:0; width:100%; height:100%; border:0; border-radius:inherit; pointer-events:auto;";
    return iframe;
};

DemoSection.openFullScreen = function () {
    window.open(DemoSection.address(), "_blank", "noopener");
};

// GROUP: A key and what it does: "Esc · Start  pause"
DemoSection.keyHint = function (keys, text) {

    HGroup({ width: "auto", height: "auto", align: "left center", gap: 8 });

        SITE.chip(keys, { color: "rgba(255, 255, 255, 0.08)", textColor: SITE.ON_DARK, fontSize: 12, mono: 1 });
        SITE.label(text, { fontSize: 14, textColor: SITE.ON_DARK_SOFT });

    endGroup();

};
