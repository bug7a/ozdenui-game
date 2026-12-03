/* Bismillah */

/*

global.ts - OzdenUI Game v0.1 (the API as a classic <script> uses it: the global GameUI and its types, no import)

A script (no import, no export): the global GameUI of dist/game-ui.js and the types under its name (GameUI.UI...)
must be there for a page that names the d.ts (/// <reference types="ozdenui-game" />). tsc --noEmit checks it with
usage.ts (test/types/tsconfig.json).

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

/// <reference path="../../src/game-ui.d.ts" />

const globalUi: GameUI.UI = GameUI.attach("#game", { id: "global-check" });
const globalOptions: GameUI.MenuOptions<{ score: number }> = { title: "Game over", text: function (data) { return "Score: " + data.score; }, root: true };
globalUi.menu("over", globalOptions);
const globalCore: (ui: GameUI.UI, core: GameUICore) => void = function (ui, core) { core.warn("x", "y"); };
GameUI.extend(globalCore);
// @ts-expect-error: a mistyped method
GameUI.atach("#game");
