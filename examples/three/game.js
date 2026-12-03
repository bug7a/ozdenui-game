/* Bismillah */

// A low-poly knot made with three.js, with the pause menu, the settings and a HUD timer of OzdenUI Game.
// Click, tap, Space or A on a gamepad gives it a spin. Escape, Start or the Menu button pause: the animation loop
// of the renderer stops (setAnimationLoop(null)), so the knot and the timer stand still until the game goes on.

import * as THREE from "three";

const query = new URLSearchParams(location.search);
const LANGUAGE = (query.get("lang") === "tr") ? "tr" : "en";
const THEME = (query.get("theme") === "light") ? "light" : "dark";
const TEXTS = {
    en: {
        time: "Time", speed: "Rotation speed", wireframe: "Wireframe",
        hintMouse: "Click or press Space to spin it", hintTouch: "Tap to spin it", hintPad: "Press A to spin it",
    },
    tr: {
        time: "Süre", speed: "Dönme hızı", wireframe: "Tel kafes",
        hintMouse: "Döndürmek için tıkla ya da Boşluk'a bas", hintTouch: "Döndürmek için dokun", hintPad: "Döndürmek için A'ya bas",
    },
}[LANGUAGE];

const BACKGROUND = (THEME === "light") ? 0xe8edf5 : 0x0b1020;
const KNOT_COLOR = 0x22d3ee;
const STEP_SPEED = 0.25; // radians per second for one step of the speed slider
const SPIN = 8; // the extra speed of a spin, in steps; it fades away
const SPIN_FADE = 2.5; // per second
const PAD_A = 0; // the "standard" mapping of the Gamepad API

const state = { speed: 4, spin: 0, spins: 0, seconds: 0, frames: 0, lastTime: null, wasPadA: false };

// *** THE SCENE

// The canvas takes the window, in device pixels (sharp on a Retina screen)
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(BACKGROUND);
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 8);

const material = new THREE.MeshStandardMaterial({ color: KNOT_COLOR, flatShading: true, roughness: 0.45 });
const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.5, 0.5, 64, 8), material);
scene.add(knot);
scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(3, 4, 5);
scene.add(sun);

// *** THE LAYER

// width / height: the DESIGN SIZE of the UI, never canvas.width (the window times devicePixelRatio: 2560 x 1440 on a
// Retina screen). The layer follows the CSS rectangle of the canvas, not its pixels. fit "expand" (the default) fits
// 1280 x 720 in the window and lets the other side grow, so a window of any shape works and the HUD stays in its
// corners. The aspect rule: with fit "contain" give width / height the SHAPE of the canvas (16:9 for 1280 x 720).
const ui = GameUI.attach(renderer.domElement, { width: 1280, height: 720, theme: THEME, language: LANGUAGE, id: "three-example" });

const timer = ui.hud.timer({ label: TEXTS.time });
const hint = ui.hud.text({ corner: "bottom", text: TEXTS.hintMouse });

const applySetting = function (key, value) {
    if (key === "speed") state.speed = value;
    if (key === "wireframe") material.wireframe = Boolean(value);
    // WHY: the loop is stopped under the settings; one frame shows the change behind the menu
    if (ui.isPaused()) renderer.render(scene, camera);
};
ui.settings({
    items: [
        { type: "slider", key: "speed", text: TEXTS.speed, value: 4, min: 0, max: 10 },
        { type: "toggle", key: "wireframe", text: TEXTS.wireframe, value: false },
    ],
    onChange: applySetting,
});
ui.pauseMenu(); // Resume and Settings; Escape, Start and the Menu button open it

const hintOf = function (mode) {
    if (mode === "touch") return TEXTS.hintTouch;
    if (mode === "pad") return TEXTS.hintPad;
    return TEXTS.hintMouse;
};
ui.on("input", function (mode) { hint.set(hintOf(mode)); });

// *** THE INPUT: a spin

const spin = function () {
    state.spin = SPIN;
    state.spins++;
};

// The empty places of the layer let the pointer through to the canvas (a press on a button of the UI never)
renderer.domElement.addEventListener("pointerdown", spin);

// While a screen is open the layer keeps the keys, so Space does nothing under the pause menu
window.addEventListener("keydown", function (event) {
    if (event.code !== "Space" || event.repeat) return;
    event.preventDefault();
    spin();
});

// The game reads A itself while it plays (Start is the layer's)
const readPad = function () {
    const pad = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).find(function (found) { return found && found.mapping === "standard"; });
    const isPadA = Boolean(pad && pad.buttons[PAD_A].pressed);
    if (isPadA && !state.wasPadA) spin();
    state.wasPadA = isPadA;
};

// *** THE LOOP

const draw = function (time) {
    const seconds = (state.lastTime === null) ? 0 : Math.min((time - state.lastTime) / 1000, 0.05);
    state.lastTime = time;
    state.spin = Math.max(0, state.spin - SPIN_FADE * seconds);
    const turn = (state.speed + state.spin) * STEP_SPEED * seconds;
    knot.rotation.x += turn * 0.6;
    knot.rotation.y += turn;
    state.seconds += seconds;
    timer.set(state.seconds); // it writes only when the shown second changes
    readPad();
    renderer.render(scene, camera);
    state.frames++;
};

ui.onPause(function () { renderer.setAnimationLoop(null); });
ui.onResume(function () {
    state.lastTime = null; // WHY: the time of the pause is not time of the game
    renderer.setAnimationLoop(draw);
});
renderer.setAnimationLoop(draw);

window.addEventListener("resize", function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (ui.isPaused()) renderer.render(scene, camera);
});

// The state for the play check (test/examples/three.js)
window.__example = {
    get frames() { return state.frames; },
    get seconds() { return state.seconds; },
    get speed() { return state.speed; },
    get spins() { return state.spins; },
    get wireframe() { return material.wireframe; },
    get rotationY() { return knot.rotation.y; },
    get pixelRatio() { return renderer.getPixelRatio(); },
    get paused() { return ui.isPaused(); },
    get screen() { return ui.top() ? ui.top().name : null; },
    get inputMode() { return ui.inputMode; },
};
