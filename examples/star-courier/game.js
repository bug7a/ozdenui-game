/* Bismillah */

/*

STAR COURIER: the demo of OzdenUI Game

A small game on a plain canvas. Its whole UI is made of the ready parts of the layer: the title menu, the briefing
(a dialogue), the HUD (hull, time, score, the dash ring, notices), the pause menu, the settings (saved), the
questions before a restart or a quit, and the game over menu. Mouse, touch, keyboard and gamepad.

- THE GAME draws itself on the canvas and reads its own keys, pointer and gamepad. It knows the layer only by
  ui.onPause / ui.onResume, by the screens it opens and by the HUD parts it sets every frame.
- THE LAYER (../../dist/game-ui.js) is over the canvas. While a screen is open the game gets no key; Escape, Start
  or the Menu button of the HUD open the pause menu.
- ?lang=tr: the Turkish texts. ?theme=light: the light look of the layer.

*/

"use strict";

// *** NAMED NUMBERS (design px: the size of the canvas; times in ms):

const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 720;

const SHIP_SPEED = 0.42; // px per ms
const SHIP_RADIUS = 22;
const SHIP_START_Y = DESIGN_HEIGHT * 0.72;
const ARRIVED_DISTANCE = 6; // the ship stops at the point of a tap when it is this near
const DASH_SPEED = 1.3; // px per ms
const DASH_TIME_MS = 180;
const DASH_COOLDOWN_MS = 2400;
const STAR_RADIUS = 14;
const STAR_POINTS = 10;
const STAR_COUNT = 4; // on the field at once
const STARS_PER_NOTICE = 10; // "10 stars!", "20 stars!"...
const BONUS_EVERY_MS = 30000; // a star is worth one STAR_POINTS more after every ... of a run
const HULL_MAX = 100;
const HIT_DAMAGE = 25;
const HULL_LOW = 0.3; // the HULL bar turns red under this share: one more hit breaks the ship
const INVULNERABLE_MS = 900; // after a hit
const SHAKE_MS = 260;
const SHAKE_PX = 12;
const FIRST_METEOR_MS = 1200;
const BACKDROP_STAR_COUNT = 90;
const MAX_FRAME_MS = 50; // WHY: a tab that comes back must not make the ship jump
const STICK_DEAD_ZONE = 0.25;
const PAD = { a: 0, up: 12, down: 13, left: 14, right: 15 }; // the buttons of the "standard" gamepad
// The keys of the game that also scroll a page: in a frame (a web page, itch.io) they would scroll the page around it
const SCROLL_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"];
const BEST_KEY = "best"; // saved by the layer as "game-ui:star-courier:best"
// The hint of the controls for the last input the player used (ui.inputMode)
const HINTS = { keys: "hintKeys", pad: "hintPad", mouse: "hintPointer", touch: "hintPointer" };

// The meteors of a difficulty: a new one every ... ms, and their speed (px per ms)
const DIFFICULTIES = {
    easy: { every: 1150, speed: 0.18 },
    normal: { every: 820, speed: 0.24 },
    hard: { every: 520, speed: 0.31 },
};

// The colors of the canvas (the layer has its own theme)
const COLORS = {
    space: "#070B14",
    spaceGlow: "#12203A",
    backdrop: "rgba(255, 255, 255, 0.7)",
    ship: "#F1C74A",
    shipFlame: "#FF8A3D",
    star: "#7FE3B5",
    meteor: "#8B7A6B",
    meteorEdge: "#5E5248",
};

// The face of Mission Control in the briefing: a small SVG (WHY in the code: the game stays two files; a picture
// file, "images/control.png", works the same)
const CONTROL_PORTRAIT = "data:image/svg+xml," + encodeURIComponent([
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">',
    '<rect width="120" height="120" fill="#12203A"/>',
    '<circle cx="60" cy="52" r="22" fill="#7FE3B5"/>',
    '<path d="M20 120 C20 90 40 80 60 80 C80 80 100 90 100 120 Z" fill="#7FE3B5"/>',
    '<path d="M33 54 A27 27 0 0 1 87 54" fill="none" stroke="#F1C74A" stroke-width="6" stroke-linecap="round"/>',
    '<rect x="27" y="46" width="11" height="18" rx="5" fill="#F1C74A"/>',
    '<rect x="82" y="46" width="11" height="18" rx="5" fill="#F1C74A"/>',
    '<path d="M87 62 Q87 74 72 74" fill="none" stroke="#F1C74A" stroke-width="4" stroke-linecap="round"/>',
    '</svg>',
].join(""));

// *** TEXTS (?lang=tr):

const QUERY = new URLSearchParams(location.search);
const LANGUAGE = (QUERY.get("lang") === "tr") ? "tr" : "en";
const THEME = (QUERY.get("theme") === "light") ? "light" : "dark";

const TEXTS = {
    en: {
        title: "STAR COURIER",
        subtitle: "A demo of OzdenUI Game",
        play: "Play",
        settings: "Settings",
        restart: "Restart",
        quit: "Quit to title",
        effects: "Effects",
        shake: "Screen shake",
        difficulty: "Difficulty",
        easy: "Easy",
        normal: "Normal",
        hard: "Hard",
        sureRestart: "Restart the run?",
        sureQuit: "Quit to the title?",
        sureText: "The score of this run is lost.",
        gameOver: "Hull broken",
        score: "Score",
        best: "Best",
        retry: "Try again",
        hull: "HULL",
        dash: "DASH",
        hintKeys: "Arrows / WASD: move · Space: dash · Esc: pause",
        hintPad: "Stick: move · A: dash · Start: pause",
        hintPointer: "Tap or click to fly · Menu: pause",
        speaker: "Mission Control",
        brief1: "Courier, the station needs those stars. Fly through them; keep away from the meteors.",
        brief2: "Your hull takes four hits. A dash makes you fast for a moment; it needs a few seconds to charge again.",
        ready: "Ready!",
        tellMore: "Tell me more",
        noticeDash: "Dash ready",
        noticeHull: "Hull low!",
        noticeStars: "{n} stars!",
    },
    tr: {
        title: "YILDIZ KURYESİ",
        subtitle: "OzdenUI Game'in bir demosu",
        play: "Oyna",
        settings: "Ayarlar",
        restart: "Yeniden başla",
        quit: "Başlığa dön",
        effects: "Efektler",
        shake: "Ekran sarsıntısı",
        difficulty: "Zorluk",
        easy: "Kolay",
        normal: "Normal",
        hard: "Zor",
        sureRestart: "Yeniden başlansın mı?",
        sureQuit: "Başlığa dönülsün mü?",
        sureText: "Bu turun puanı kaybolur.",
        gameOver: "Gövde kırıldı",
        score: "Puan",
        best: "En iyi",
        retry: "Tekrar dene",
        hull: "GÖVDE",
        dash: "ATILMA",
        hintKeys: "Oklar / WASD: uç · Boşluk: atıl · Esc: duraklat",
        hintPad: "Çubuk: uç · A: atıl · Start: duraklat",
        hintPointer: "Uçmak için dokun ya da tıkla · Menü: duraklat",
        speaker: "Görev Merkezi",
        brief1: "Kurye, istasyonun o yıldızlara ihtiyacı var. İçlerinden geç; meteorlardan uzak dur.",
        brief2: "Gövden dört darbe kaldırır. Atılma bir an hızlandırır; yeniden dolması birkaç saniye sürer.",
        ready: "Hazırım!",
        tellMore: "Biraz daha anlat",
        noticeDash: "Atılma hazır",
        noticeHull: "Gövde zayıf!",
        noticeStars: "{n} yıldız!",
    },
};

const tx = function (key) {
    return TEXTS[LANGUAGE][key];
};

// *** VARIABLES:

const canvas = document.getElementById("game");
const draw = canvas.getContext("2d");
let ui = null;
let isPaused = false;
let lastTime = 0;
let audio = null; // made at the first key or click (a browser plays no sound before)
const settings = {}; // the values the settings screen tells the game (its onChange, at the start and after a change)
const hud = {}; // the parts of the HUD
const keysDown = {};
let isDashAsked = false; // Space went down since the last frame
let padDashWasDown = false;
let fieldPresses = 0; // the presses that reached the canvas (the play check counts them)

const game = {
    mode: "title", // "title", "play", "over"
    hull: HULL_MAX,
    score: 0,
    starsTaken: 0,
    playTime: 0, // the clock of the run: it stands still while the game is paused
    ship: { x: 0, y: 0 },
    target: null, // a point the pointer asks the ship to fly to
    stars: [],
    meteors: [],
    backdrop: [],
    nextMeteorIn: 0,
    dashUntil: 0,
    dashReadyAt: 0,
    dashDirection: { x: 0, y: -1 },
    wasDashReady: true,
    hitUntil: 0,
    shakeUntil: 0,
};

// *** START:

const startGame = function () {

    createBackdrop();

    // The layer over the canvas: the same design size as the game
    ui = GameUI.attach(canvas, { width: DESIGN_WIDTH, height: DESIGN_HEIGHT, theme: THEME, language: LANGUAGE, id: "star-courier" });

    // The game stops while a screen is open (and gets no key)
    ui.onPause(() => { isPaused = true; });
    ui.onResume(() => { isPaused = false; });
    ui.on("press", playPressSound);

    makeHud();
    makeTitle();
    makePauseMenu();
    makeSettings();
    makeGameOver();

    listenToInput();
    goToTitle();
    requestAnimationFrame(frame);

};

// *** THE SCREENS:

// The title: a root screen (it closes every screen under it; Escape and B do nothing here, as with back: false)
const makeTitle = function () {
    ui.menu("title", {
        title: tx("title"),
        text: tx("subtitle"),
        root: true,
        cover: "transparent", // WHY: the stars of the game drift behind it
        items: [
            { text: tx("play"), main: true, onClick: showBriefing },
            { text: tx("settings"), open: "settings" },
        ],
    });
};

// Mission Control talks before the run; "Tell me more" gives the second page
const showBriefing = async function () {
    const choice = await ui.dialogue({
        name: tx("speaker"),
        portrait: CONTROL_PORTRAIT,
        text: tx("brief1"),
        choices: [tx("ready"), tx("tellMore")],
    });
    if (choice === tx("tellMore")) {
        await ui.dialogue({ name: tx("speaker"), portrait: CONTROL_PORTRAIT, text: tx("brief2") });
    }
    startRun();
};

// Escape, Start or the Menu button of the HUD open it. Restart and Quit ask first.
const makePauseMenu = function () {
    const question = function (title) {
        return { title: title, text: tx("sureText"), danger: true };
    };
    ui.pauseMenu({
        items: [
            "resume",
            "settings",
            { text: tx("restart"), confirm: question(tx("sureRestart")), onClick: startRun },
            { text: tx("quit"), confirm: question(tx("sureQuit")), onClick: goToTitle },
        ],
    });
};

// Saved for the next visit; onChange gives every value at the start, then every change
const makeSettings = function () {
    ui.settings({
        items: [
            { type: "slider", key: "effects", text: tx("effects"), value: 6 },
            { type: "toggle", key: "shake", text: tx("shake"), value: 1 },
            // WHY values: the saved choice must not depend on the language of its text
            { type: "choice", key: "difficulty", text: tx("difficulty"), value: "normal", options: [
                { value: "easy", text: tx("easy") },
                { value: "normal", text: tx("normal") },
                { value: "hard", text: tx("hard") },
            ] },
            { type: "fullscreen" },
        ],
        onChange: applySetting,
    });
};

const applySetting = function (key, value) {
    settings[key] = value;
    if (key === "effects") playTone(880, 0.06); // the new volume, heard at once (no sound before the first press)
};

// The score and the best of the run come as the data of ui.open("gameover", data)
const makeGameOver = function () {
    ui.menu("gameover", {
        title: tx("gameOver"),
        text: (run) => tx("score") + ": " + run.score + " · " + tx("best") + ": " + run.best,
        root: true,
        items: [
            { text: tx("retry"), main: true, onClick: startRun },
            { text: tx("quit"), onClick: goToTitle },
        ],
    });
};

const startRun = function () {
    resetGame();
    game.mode = "play";
    ui.hud.visible = 1;
};

const goToTitle = function () {
    game.mode = "title";
    ui.hud.visible = 0; // the HUD shows a run
    ui.open("title");
};

const endRun = function () {
    game.mode = "over";
    ui.open("gameover", { score: game.score, best: saveBest(game.score) });
};

// The best score, saved by the layer under the id of the game
const saveBest = function (score) {
    const best = Math.max(score, ui.storage.load(BEST_KEY, 0));
    ui.storage.save(BEST_KEY, best);
    return best;
};

// *** THE HUD:

const makeHud = function () {
    hud.hull = ui.hud.bar({ corner: "top-left", label: tx("hull"), max: HULL_MAX, low: HULL_LOW });
    hud.time = ui.hud.timer({ corner: "top", format: "mm:ss" });
    hud.score = ui.hud.counter({ corner: "top-right", label: tx("score") });
    hud.dash = ui.hud.ring({ corner: "bottom-left", label: tx("dash") });
    hud.hint = ui.hud.text({ corner: "bottom", text: tx(HINTS[ui.inputMode]) });
    ui.on("input", (mode) => hud.hint.set(tx(HINTS[mode])));
};

// Every frame: a part writes to the page only when what it shows changes
const updateHud = function () {
    hud.hull.set(game.hull);
    hud.time.set(game.playTime / 1000);
    hud.score.set(game.score);
    hud.dash.set(dashCharge()); // 0 ... 1
};

// *** THE LOOP:

const frame = function (time) {
    const delta = Math.min(MAX_FRAME_MS, time - (lastTime || time));
    lastTime = time;
    moveBackdrop(delta);
    if (!isPaused && game.mode === "play") updateGame(delta);
    drawGame();
    updateHud();
    requestAnimationFrame(frame);
};

const createBackdrop = function () {
    for (let i = 0; i < BACKDROP_STAR_COUNT; i++) {
        game.backdrop.push({
            x: Math.random() * DESIGN_WIDTH,
            y: Math.random() * DESIGN_HEIGHT,
            size: 0.6 + Math.random() * 1.8,
            speed: 0.01 + Math.random() * 0.05,
        });
    }
};

// The far stars drift behind the menus too
const moveBackdrop = function (delta) {
    game.backdrop.forEach(function (star) {
        star.y += star.speed * delta;
        if (star.y > DESIGN_HEIGHT) {
            star.y = 0;
            star.x = Math.random() * DESIGN_WIDTH;
        }
    });
};

// *** THE GAME:

const resetGame = function () {
    game.hull = HULL_MAX;
    game.score = 0;
    game.starsTaken = 0;
    game.playTime = 0;
    game.ship = { x: DESIGN_WIDTH / 2, y: SHIP_START_Y };
    game.target = null;
    game.stars = [];
    game.meteors = [];
    game.nextMeteorIn = FIRST_METEOR_MS;
    game.dashUntil = 0;
    game.dashReadyAt = 0;
    game.wasDashReady = true;
    game.hitUntil = 0;
    game.shakeUntil = 0;
    for (let i = 0; i < STAR_COUNT; i++) game.stars.push(newStar());
};

const updateGame = function (delta) {

    game.playTime += delta;
    moveShip(delta);
    tellWhenDashIsReady();

    game.stars.forEach(function (star) {
        star.spin += delta * 0.003;
        if (distance(star, game.ship) < STAR_RADIUS + SHIP_RADIUS) takeStar(star);
    });

    game.nextMeteorIn -= delta;
    if (game.nextMeteorIn <= 0) {
        game.meteors.push(newMeteor());
        game.nextMeteorIn = DIFFICULTIES[settings.difficulty].every;
    }

    const isSafe = game.playTime < game.hitUntil || game.playTime < game.dashUntil;
    game.meteors.forEach(function (meteor) {
        meteor.x += meteor.vx * delta;
        meteor.y += meteor.vy * delta;
        meteor.spin += meteor.turn * delta;
        if (!isSafe && game.mode === "play" && distance(meteor, game.ship) < meteor.radius + SHIP_RADIUS * 0.8) hitShip(meteor);
    });
    game.meteors = game.meteors.filter(function (meteor) { return meteor.y < DESIGN_HEIGHT + 80 && !meteor.isGone; });

};

// The keys, the stick or the pointer move the ship; a dash goes on in its direction
const moveShip = function (delta) {

    const way = readDirection();
    if (way.x || way.y) {
        game.target = null;
        game.dashDirection = normalize(way);
    } else if (game.target) {
        const toTarget = { x: game.target.x - game.ship.x, y: game.target.y - game.ship.y };
        if (Math.hypot(toTarget.x, toTarget.y) < ARRIVED_DISTANCE) {
            game.target = null;
        } else {
            Object.assign(way, normalize(toTarget));
            game.dashDirection = normalize(toTarget);
        }
    }

    if (readDashPress() && dashCharge() >= 1) {
        game.dashUntil = game.playTime + DASH_TIME_MS;
        game.dashReadyAt = game.playTime + DASH_COOLDOWN_MS;
        playTone(660, 0.08);
    }

    const isDashing = game.playTime < game.dashUntil;
    const speed = isDashing ? DASH_SPEED : SHIP_SPEED;
    const direction = isDashing ? game.dashDirection : normalize(way);
    game.ship.x = clamp(game.ship.x + direction.x * speed * delta, SHIP_RADIUS, DESIGN_WIDTH - SHIP_RADIUS);
    game.ship.y = clamp(game.ship.y + direction.y * speed * delta, SHIP_RADIUS, DESIGN_HEIGHT - SHIP_RADIUS);

};

const dashCharge = function () {
    const waitLeft = game.dashReadyAt - game.playTime;
    return (waitLeft <= 0) ? 1 : 1 - waitLeft / DASH_COOLDOWN_MS;
};

const tellWhenDashIsReady = function () {
    const isReady = (dashCharge() >= 1);
    if (isReady && !game.wasDashReady) ui.hud.notice(tx("noticeDash"));
    game.wasDashReady = isReady;
};

const takeStar = function (star) {
    game.starsTaken++;
    game.score += STAR_POINTS * (1 + Math.floor(game.playTime / BONUS_EVERY_MS)); // WHY: a long run is worth more
    Object.assign(star, newStar());
    playTone(880 + (game.starsTaken % 5) * 80, 0.06);
    if (game.starsTaken % STARS_PER_NOTICE === 0) ui.hud.notice(tx("noticeStars").replace("{n}", game.starsTaken), { tone: "good" });
};

const hitShip = function (meteor) {
    meteor.isGone = true;
    game.hull = Math.max(0, game.hull - HIT_DAMAGE);
    game.hitUntil = game.playTime + INVULNERABLE_MS;
    if (settings.shake) game.shakeUntil = game.playTime + SHAKE_MS;
    playTone(140, 0.18);
    if (game.hull === HIT_DAMAGE) ui.hud.notice(tx("noticeHull"), { tone: "bad" });
    if (game.hull === 0) endRun();
};

const newStar = function () {
    return {
        x: 60 + Math.random() * (DESIGN_WIDTH - 120),
        y: 90 + Math.random() * (DESIGN_HEIGHT - 180),
        spin: Math.random() * Math.PI,
    };
};

const newMeteor = function () {
    const speed = DIFFICULTIES[settings.difficulty].speed * (0.8 + Math.random() * 0.5);
    return {
        x: Math.random() * DESIGN_WIDTH,
        y: -60,
        vx: (Math.random() - 0.5) * 0.08,
        vy: speed,
        radius: 18 + Math.random() * 22,
        spin: 0,
        turn: (Math.random() - 0.5) * 0.004,
    };
};

// *** DRAWING:

const drawGame = function () {

    draw.save();
    // WHY not while paused: the clock of the run stands still, so the shake would never end under a menu
    if (!isPaused && game.playTime < game.shakeUntil) draw.translate((Math.random() - 0.5) * SHAKE_PX, (Math.random() - 0.5) * SHAKE_PX);

    const glow = draw.createRadialGradient(DESIGN_WIDTH / 2, DESIGN_HEIGHT * 0.3, 40, DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, DESIGN_WIDTH * 0.7);
    glow.addColorStop(0, COLORS.spaceGlow);
    glow.addColorStop(1, COLORS.space);
    draw.fillStyle = glow;
    draw.fillRect(-SHAKE_PX, -SHAKE_PX, DESIGN_WIDTH + 2 * SHAKE_PX, DESIGN_HEIGHT + 2 * SHAKE_PX);

    draw.fillStyle = COLORS.backdrop;
    game.backdrop.forEach(function (star) {
        draw.fillRect(star.x, star.y, star.size, star.size);
    });

    if (game.mode !== "title") {
        game.stars.forEach(drawStar);
        game.meteors.forEach(drawMeteor);
        drawShip();
    }

    draw.restore();

};

const drawStar = function (star) {
    draw.save();
    draw.translate(star.x, star.y);
    draw.rotate(star.spin);
    draw.fillStyle = COLORS.star;
    draw.shadowColor = COLORS.star;
    draw.shadowBlur = 16;
    draw.beginPath();
    for (let i = 0; i < 10; i++) {
        const radius = (i % 2 === 0) ? STAR_RADIUS : STAR_RADIUS * 0.45;
        const angle = i * Math.PI / 5 - Math.PI / 2;
        draw.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    draw.closePath();
    draw.fill();
    draw.restore();
};

const drawMeteor = function (meteor) {
    draw.save();
    draw.translate(meteor.x, meteor.y);
    draw.rotate(meteor.spin);
    draw.fillStyle = COLORS.meteor;
    draw.strokeStyle = COLORS.meteorEdge;
    draw.lineWidth = 4;
    draw.beginPath();
    for (let i = 0; i < 8; i++) {
        const radius = meteor.radius * (0.82 + ((i * 37) % 7) / 30);
        const angle = i * Math.PI / 4;
        draw.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    draw.closePath();
    draw.fill();
    draw.stroke();
    draw.restore();
};

const drawShip = function () {
    const isBlinking = game.playTime < game.hitUntil && Math.floor(game.playTime / 80) % 2 === 0;
    if (isBlinking || game.mode === "over") return;
    const isDashing = game.playTime < game.dashUntil;
    draw.save();
    draw.translate(game.ship.x, game.ship.y);
    draw.fillStyle = COLORS.shipFlame;
    draw.globalAlpha = isDashing ? 1 : 0.7 + Math.random() * 0.3;
    draw.beginPath();
    draw.moveTo(-8, 16);
    draw.lineTo(0, 16 + (isDashing ? 34 : 14 + Math.random() * 8));
    draw.lineTo(8, 16);
    draw.fill();
    draw.globalAlpha = 1;
    draw.fillStyle = COLORS.ship;
    draw.shadowColor = COLORS.ship;
    draw.shadowBlur = isDashing ? 26 : 10;
    draw.beginPath();
    draw.moveTo(0, -SHIP_RADIUS);
    draw.lineTo(SHIP_RADIUS * 0.85, SHIP_RADIUS * 0.8);
    draw.lineTo(0, SHIP_RADIUS * 0.4);
    draw.lineTo(-SHIP_RADIUS * 0.85, SHIP_RADIUS * 0.8);
    draw.closePath();
    draw.fill();
    draw.restore();
};

// *** INPUT OF THE GAME (while a screen is open, the layer keeps the keys and the presses from it):

const listenToInput = function () {

    window.addEventListener("keydown", function (event) {
        if (SCROLL_KEYS.includes(event.code)) event.preventDefault();
        keysDown[event.code] = true;
        if (event.code === "Space" && !event.repeat) isDashAsked = true;
        unlockAudio();
    });
    window.addEventListener("keyup", function (event) {
        keysDown[event.code] = false;
    });
    window.addEventListener("blur", function () {
        Object.keys(keysDown).forEach(function (code) { keysDown[code] = false; });
    });

    // WHY on the canvas: a press on an empty place of the layer reaches it; a press on a button of the layer never does
    canvas.addEventListener("pointerdown", function (event) {
        fieldPresses++;
        unlockAudio();
        canvas.setPointerCapture(event.pointerId);
        flyTo(event);
    });
    canvas.addEventListener("pointermove", function (event) {
        if (event.buttons) flyTo(event);
    });

};

const flyTo = function (event) {
    if (isPaused || game.mode !== "play") return;
    game.target = ui.toDesign(event.clientX, event.clientY); // the point in the px of the canvas
};

const firstPad = function () {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    return pads.find(function (pad) { return pad && pad.connected; }) || null;
};

const isPadButtonDown = function (pad, index) {
    return Boolean(pad.buttons[index] && pad.buttons[index].pressed);
};

const readDirection = function () {
    const way = { x: 0, y: 0 };
    if (keysDown.ArrowLeft || keysDown.KeyA) way.x -= 1;
    if (keysDown.ArrowRight || keysDown.KeyD) way.x += 1;
    if (keysDown.ArrowUp || keysDown.KeyW) way.y -= 1;
    if (keysDown.ArrowDown || keysDown.KeyS) way.y += 1;
    const pad = firstPad();
    if (!pad) return way;
    const stickX = pad.axes[0] || 0;
    const stickY = pad.axes[1] || 0;
    if (Math.hypot(stickX, stickY) > STICK_DEAD_ZONE) {
        way.x += stickX;
        way.y += stickY;
    }
    if (isPadButtonDown(pad, PAD.left)) way.x -= 1;
    if (isPadButtonDown(pad, PAD.right)) way.x += 1;
    if (isPadButtonDown(pad, PAD.up)) way.y -= 1;
    if (isPadButtonDown(pad, PAD.down)) way.y += 1;
    return way;
};

// A press of Space or a new press of A. WHY a press, not a held key: a quick tap between two frames still counts,
// and an A held since a menu must not dash
const readDashPress = function () {
    const pad = firstPad();
    const isPadDown = Boolean(pad && isPadButtonDown(pad, PAD.a));
    const isPadPress = isPadDown && !padDashWasDown;
    padDashWasDown = isPadDown;
    const isKeyPress = isDashAsked;
    isDashAsked = false;
    return isKeyPress || isPadPress;
};

// *** SOUND (short tones, no sound files):

const unlockAudio = function () {
    if (audio || !window.AudioContext) return;
    // WHY: a browser starts the sound only in a click or a key (a pad press is not one), and warns otherwise
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    audio = new AudioContext();
};

// A press on a button of the layer: the first one also lets the game make sound
const playPressSound = function () {
    unlockAudio();
    playTone(520, 0.04);
};

const playTone = function (frequency, seconds) {
    if (!audio || !settings.effects) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = "triangle";
    gain.gain.setValueAtTime(0.12 * settings.effects / 10, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + seconds);
};

// *** MATH:

const distance = function (a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
};

const normalize = function (vector) {
    const length = Math.hypot(vector.x, vector.y);
    if (length === 0) return { x: 0, y: 0 };
    return { x: vector.x / length, y: vector.y / length };
};

const clamp = function (value, min, max) {
    return Math.min(Math.max(value, min), max);
};

// *** FOR THE PLAY CHECK (test/examples/star-courier.js): the state, and two hooks that save its time

window.__example = {
    language: LANGUAGE,
    get screen() { return ui.top() ? ui.top().name : ""; },
    get mode() { return game.mode; },
    get paused() { return isPaused; },
    get hull() { return game.hull; },
    get score() { return game.score; },
    get starsTaken() { return game.starsTaken; },
    get stars() { return game.stars.map(function (star) { return { x: star.x, y: star.y }; }); },
    get ship() { return { x: game.ship.x, y: game.ship.y }; },
    get dashCharge() { return dashCharge(); },
    get settings() { return Object.assign({}, settings); },
    get fieldPresses() { return fieldPresses; },
    setHull: function (value) { game.hull = value; },
    dropMeteor: function () { game.meteors.push(Object.assign(newMeteor(), { x: game.ship.x, y: game.ship.y - 100, vx: 0 })); },
};

startGame();
