/* Bismillah */

/*

worker.js - OzdenUI Game v0.1 (a Web Worker that loads the bundle with importScripts (worker.html))

No window and no document here: the bundle must load without an error.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

let result = { file: "", error: "", attachError: "", typeofGameUI: "" };
self.onmessage = function (event) {
    result = { file: event.data, error: "", attachError: "", typeofGameUI: "" };
    try {
        importScripts(event.data);
        result.typeofGameUI = typeof self.GameUI;
    } catch (error) {
        result.error = String(error && error.message);
    }
    postMessage(result);
};
