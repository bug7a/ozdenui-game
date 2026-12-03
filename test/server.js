/* Bismillah */

/*

server.js - OzdenUI Game v0.1 (the static server of the tests)

Serves the folder of the package (or another folder) on 127.0.0.1, on a free port: keep-alive, no caching, the media
types of a web game (.mjs, .wasm, .json, .svg...). test/run.js starts it; a later check of the examples can too.
WHY its own server: Python's http.server drops connections when a page asks for many files at once.

    const { startServer } = require("./server.js");
    const server = await startServer({ root: folder });   // { port, url, close() }

    node test/server.js [port]     serves the package until Ctrl + C

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const PACKAGE_ROOT = path.resolve(__dirname, "..");
const HOST = "127.0.0.1";
const LISTEN_BACKLOG = 511; // WHY: a page asks for many files at once; a small backlog drops connections
const KEEP_ALIVE_MS = 60000;

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".cjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".map": "application/json; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".ts": "text/plain; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".ico": "image/x-icon",
    ".wasm": "application/wasm",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
};

const NO_CACHE = { "Cache-Control": "no-store, max-age=0" };

const send = function (response, status, text) {
    response.writeHead(status, Object.assign({ "Content-Type": "text/plain; charset=utf-8" }, NO_CACHE));
    response.end(text);
};

// The file of a request, inside root (null: outside it)
const resolveFile = function (root, requestUrl) {
    let pathname;
    try {
        pathname = decodeURIComponent(new URL(requestUrl, "http://" + HOST).pathname);
    } catch (error) {
        return null;
    }
    const file = path.resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) return null;
    return file;
};

const handle = function (root, request, response) {
    if (request.method !== "GET" && request.method !== "HEAD") {
        send(response, 405, "Only GET and HEAD");
        return;
    }
    let file = resolveFile(root, request.url);
    if (!file) {
        send(response, 403, "Outside the served folder");
        return;
    }
    fs.stat(file, function (error, stats) {
        if (!error && stats.isDirectory()) {
            file = path.join(file, "index.html");
            stats = fs.existsSync(file) ? fs.statSync(file) : null;
        }
        if (error || !stats || !stats.isFile()) {
            send(response, 404, "Not found: " + request.url);
            return;
        }
        const type = MIME_TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
        response.writeHead(200, Object.assign({ "Content-Type": type, "Content-Length": stats.size }, NO_CACHE));
        if (request.method === "HEAD") {
            response.end();
            return;
        }
        fs.createReadStream(file).on("error", function () { response.destroy(); }).pipe(response);
    });
};

// port 0: a free port of the system
const startServer = function ({ root = PACKAGE_ROOT, port = 0 } = {}) {
    const folder = path.resolve(root);
    const server = http.createServer(function (request, response) {
        handle(folder, request, response);
    });
    server.keepAliveTimeout = KEEP_ALIVE_MS;
    return new Promise(function (resolve, reject) {
        server.once("error", reject);
        server.listen(port, HOST, LISTEN_BACKLOG, function () {
            const address = server.address();
            resolve({
                port: address.port,
                url: "http://" + HOST + ":" + address.port + "/",
                close: function () {
                    return new Promise(function (done) {
                        server.close(function () { done(); });
                        if (server.closeAllConnections) server.closeAllConnections();
                    });
                },
            });
        });
    });
};

module.exports = { startServer, MIME_TYPES, PACKAGE_ROOT };

if (require.main === module) {
    const port = Number(process.argv[2] || 0);
    startServer({ port: port }).then(function (server) {
        console.log("Serving " + PACKAGE_ROOT + " at " + server.url + " (Ctrl + C ends it)");
    }).catch(function (error) {
        console.error("server.js: " + error.message);
        process.exitCode = 1;
    });
}
