/* Bismillah */

/*

bundler.ts - OzdenUI Game v0.1 (the package in a project of Vite, webpack or esbuild: module resolution "bundler")

types.test.js checks it with tsc (moduleResolution bundler): import GameUI from "ozdenui-game". Nothing here runs.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

import GameUI from "ozdenui-game";

const ui: GameUI.UI = GameUI.attach("#game", { width: 1280, height: 720 });
ui.hud.bar({ label: "HP" }).set(10);
// @ts-expect-error: a mistyped method
GameUI.atach("#game");
