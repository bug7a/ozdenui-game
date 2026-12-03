/* Bismillah */

/*

require.cjs - OzdenUI Game v0.1 (plain CommonJS JavaScript with // @ts-check: const GameUI = require("ozdenui-game"))

types.test.js checks it with tsc (module nodenext, checkJs): the editor of a JavaScript user sees GameUI itself.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

// @ts-check
const GameUI = require("ozdenui-game");

const ui = GameUI.attach("#game", { width: 1280, height: 720 });
ui.open("title");
// @ts-expect-error: a mistyped method
GameUI.atach("#game");
