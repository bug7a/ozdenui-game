/* Bismillah */

/*

worker-module.js - OzdenUI Game v0.1 (a module Worker that imports the ES module of the bundle (worker.html))

No window and no document here: the bundle must load without an error.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

import GameUI from "../../dist/game-ui.mjs";
let attachError = "";
try {
    GameUI.attach({});
} catch (error) {
    attachError = error.message;
}
postMessage({ version: GameUI.version, attachError: attachError });
