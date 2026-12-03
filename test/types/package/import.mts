/* Bismillah */

/*

import.mts - OzdenUI Game v0.1 (the package as an ES module imports it: the types of "exports" > "import")

types.test.js checks it with tsc (module nodenext): "ozdenui-game" resolves to dist/game-ui.d.mts, as in a user's
project. Nothing here runs.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

import GameUI, { GameUI as NamedGameUI } from "ozdenui-game";
import type { GameUICore } from "ozdenui-game";

const ui: GameUI.UI = GameUI.attach("#game", { width: 1280, height: 720 });
ui.open("title");
const same: typeof GameUI = NamedGameUI;
GameUI.extend(function (extended: GameUI.UI, core: GameUICore) { core.warn("x", "y"); });
// @ts-expect-error: a mistyped method
GameUI.atach("#game");
