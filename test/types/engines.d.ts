/* Bismillah */

/*

engines.d.ts - OzdenUI Game v0.1 (the engines of the examples as any, for tsc --checkJs over their scripts)

The examples load Phaser, PixiJS and three.js from vendor/ (a global, or "three" of an import map). Their own types
are not what test/types checks: only the calls of the API of ozdenui-game are. types.test.js gives this file to tsc
with src/game-ui.d.ts.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

declare const Phaser: any;
declare const PIXI: any;
declare const THREE: any;
declare module "three";

interface Window {
    /** The state of an example for its play check */
    __example: any;
}
