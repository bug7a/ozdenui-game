/* Bismillah */

/*

OzdenUI Game Website - Input - v26.11 (2026-11-04)

What every input does on a screen: the gamepad, the mouse and touch, the keyboard.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const InputSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const panelWidth = Math.min(860, L.content);
    const inputWidth = L.mobile ? panelWidth - 44 : 210;

    SITE.startSection({ key: "input", color: SITE.BG, align: "center top" });

        SITE.sectionIntro(T.inputEyebrow, T.inputTitle, T.inputLead, 1);

        // GROUP: The table of the inputs
        const panel = VGroup({ width: panelWidth, height: "auto", align: "left top", gap: 0, color: SITE.CARD, round: 16, border: 1, borderColor: SITE.LINE });
        panel.clipContent = 1;

            T.inputRows.forEach(function (row, index) {

                const line = HGroup({ width: "100%", height: "auto", align: "left center", gap: L.mobile ? 8 : 20, padding: [22, 16], wrap: 1 });
                if (index > 0) line.elem.style.borderTop = "1px solid " + SITE.LINE;

                    // GROUP: The input (a fixed column on a wide screen)
                    HGroup({ width: inputWidth, height: "auto", align: "left center", gap: 10 });
                    that.elem.style.flexShrink = "0";
                        SITE.icon(InputSection.iconOf(index), SITE.ACCENT, 18);
                        SITE.label(row.input, { fontSize: 15, textColor: SITE.ON_DARK, bold: 1 });
                    endGroup();

                    SITE.text(row.action, "auto", 1, 15);
                    that.elem.style.flex = "1 1 260px";

                endGroup();

            });

        endGroup();

        SITE.text(T.inputNote, Math.min(720, L.content), 1, 14);
        that.elem.style.textAlign = "center";

    SITE.endSection();

};

// The rows of T.inputRows: four buttons of the pad, the mouse, the keyboard
InputSection.iconOf = function (index) {
    const icons = ["gamepad", "gamepad", "gamepad", "pause", "hand", "keyboard"];
    return icons[index] || "gamepad";
};
