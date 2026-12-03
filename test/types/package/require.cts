/* Bismillah */

/*

require.cts - OzdenUI Game v0.1 (the package as CommonJS requires it: the types of "exports" > "require")

types.test.js checks it with tsc (module nodenext): require("ozdenui-game") gives GameUI itself (module.exports =
GameUI), never { default }. Nothing here runs.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

import GameUI = require("ozdenui-game");

const ui: GameUI.UI = GameUI.attach("#game", { width: 1280, height: 720 });
ui.open("title");
const version: string = GameUI.version;
// @ts-expect-error: require() gives GameUI, not a module with a default
GameUI.default.attach("#game");
// @ts-expect-error: a mistyped method
GameUI.atach("#game");
