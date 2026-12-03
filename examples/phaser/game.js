/* Bismillah */

// Glowseed Garden: a small game made with Phaser 4 and OzdenUI Game.
//
// Night falls on a glass garden. Glowing seeds drift around; catch them with your little bot and bring them to the
// planter in the middle. A full basket is worth much more (seeds x seeds points). Beetles love glowseeds: the more
// you carry, the harder they follow you, and a touch costs battery and spills the basket. A pulse pushes them away.
// Three nights of a minute, a shop between them.
//
// Phaser draws the garden and runs the physics; OzdenUI Game gives every screen over it: the title (ui.menu), the
// briefing (ui.dialogue), the HUD (ui.hud), the pause (ui.pauseMenu), the settings (ui.settings), the questions
// (confirm), the shop between the nights (ui.screen and its parts) and the game over (ui.menu).

"use strict";

// *** THE ADDRESS: ?theme=light, ?lang=tr

const query = new URLSearchParams(location.search);
const THEME = (query.get("theme") === "light") ? "light" : "dark";
const LANGUAGE = (query.get("lang") === "tr") ? "tr" : "en";

// *** NAMED NUMBERS (px of the Phaser world, which is the design size of the layer too)

const WIDTH = 1280;
const HEIGHT = 720;
const NIGHTS = 3;
const NIGHT_SECONDS = 60;
const MAX_STEP_MS = 50; // WHY: the first frame after a hidden tab is long; nothing must jump through a beetle

const BOT_START = { x: 640, y: 560 };
const BOT_RADIUS = 22;
const BOT_SPEED = 270; // px per second; every level of "Swift wheels" adds SPEED_STEP
const SPEED_STEP = 45;
const BOT_RESPONSE = 9; // how fast the bot reaches the speed it is asked for (per second)
const POINTER_STOP_DISTANCE = 12; // the bot stops this near the finger or the mouse
const POINTER_SLOW_DISTANCE = 90; // and slows down from this far

const BASKET_SIZE = 4; // every level of "Bigger basket" adds BASKET_STEP
const BASKET_STEP = 2;
const BASKET_RING = 34; // the carried seeds turn around the bot at this distance

const SEED_RADIUS = 11;
const SEED_EVERY_SECONDS = 0.9;
const MAX_SEEDS = 10;
const IDLE_SEEDS = 7; // under the title and the game over
const FIRST_SEEDS = 4;
const SEED_DRIFT = [14, 44]; // px per second
const SPILL_SPEED = 190;
const SPILL_READY_MS = 700; // a spilled seed can be caught again after this
const SAFE_DISTANCE = 150; // a new seed never appears this near the bot or the planter
const EDGE = 60;

const PLANTER = { x: 640, y: 330, radius: 56 };
const FLOWER_RING = [78, 118];
const MAX_FLOWERS = 90;

const BEETLE_RADIUS = 17;
const BEETLES_PER_NIGHT = [2, 3, 4];
const BEETLE_SPEED_PER_NIGHT = [115, 140, 165];
const IDLE_BEETLES = 2;
const IDLE_BEETLE_SPEED = 80;
const CHASE_TURN = 2.6; // radians per second at a full basket
const WANDER_TURN = 1.2;
const STUN_SLOWDOWN = 2.2; // a pushed beetle loses this part of its speed per second

const MAX_BATTERY = 100;
const LOW_BATTERY = 30;
const SAFE_SECONDS = 1.5; // after a hit, the bot blinks and nothing hurts it
const SHAKE_MS = 220;
const SHAKE_STRENGTH = 0.012;

const PULSE_SECONDS = 6; // to charge the pulse; every level of "Quick pulse" takes PULSE_STEP off
const PULSE_STEP = 1.5;
const PULSE_RADIUS = 240;
const PULSE_PUSH = 480;
const STUN_SECONDS = 0.9;

// The size of every texture (a square), and the radius of the ring of the pulse in its texture
const TEXTURE = { bot: 64, seed: 32, dot: 14, beetle: 44, planter: 150, ring: 128, flower: 22, leaf: 90 };
const RING_TEXTURE_RADIUS = 60;

const PAD_DEAD_ZONE = 0.25;
const PAD_A = 0;
const PAD_X = 2;
const PAD_DPAD = { up: 12, down: 13, left: 14, right: 15 };

const DIFFICULTY = {
    easy: { beetles: -1, speed: 0.8, damage: 12, chase: 0.6 },
    normal: { beetles: 0, speed: 1, damage: 18, chase: 1 },
    hard: { beetles: 1, speed: 1.2, damage: 25, chase: 1.4 },
};

// The shop: the price of every next level (no price: the top level). Repair costs the same every time.
const UPGRADES = [
    { key: "wheels", costs: [6, 10, 14] },
    { key: "basket", costs: [5, 9, 13] },
    { key: "pulse", costs: [6, 11] },
    { key: "repair", repairCost: 4, repairAmount: 40 },
];
const SHOP_BUTTON_WIDTH = 480;
const BEST_KEY = "best";

const PALETTES = {
    dark: { page: "#05080e", sky: 0x0b1626, pane: 0x1c3148, leaf: 0x16392b, leafEdge: 0x225440, soil: 0x3b2a1f, rim: 0x6a4b35,
        bot: 0x63d8c8, botDark: 0x1c4f57, seed: 0xffe27a, beetle: 0xd8566b, beetleDark: 0x5c1f2d, flower: 0xffb3d9,
        sprout: 0x7fe3b5, text: "#fff4c2", textEdge: "#0b1626" },
    light: { page: "#c9dccd", sky: 0xdcebdc, pane: 0xb3cdbd, leaf: 0x8cc49a, leafEdge: 0x5e9d71, soil: 0x8a6446, rim: 0x6a4b35,
        bot: 0x168a80, botDark: 0x0c4a46, seed: 0xf0a20f, beetle: 0xb92e4c, beetleDark: 0x5c1f2d, flower: 0xd9468f,
        sprout: 0x2f8f57, text: "#5a3a00", textEdge: "#ffffff" },
};
const PALETTE = PALETTES[THEME];
// WHY lighter than the theme's cover: the title shows the living garden behind it
const SEE_THROUGH_COVER = (THEME === "light") ? "rgba(238, 241, 246, 0.55)" : "rgba(5, 7, 12, 0.5)";

// *** TEXTS: English and Turkish ({name} is filled by say())

const TEXTS = {
    en: {
        gameName: "Glowseed Garden",
        tagline: "Catch the glowing seeds, plant them, keep the beetles away.",
        best: "Best score: {n}",
        play: "Play",
        fern: "Professor Fern",
        briefing: [
            "Night falls on the glass garden, and the glowseeds wake up. They drift around until someone plants them.",
            "Catch them with your bot and bring them to the planter in the middle. One seed is 1 point, a basket of four is 16: carry many!",
            "But beetles love glowseeds. The more you carry, the harder they follow you, and a touch spills your basket.",
        ],
        controls: {
            keys: "Move with the arrows or WASD. Space sends a pulse that pushes the beetles away.",
            pad: "Move with the left stick or the D-pad. A sends a pulse that pushes the beetles away.",
            mouse: "Hold the mouse button where the bot should go. The Pulse! button pushes the beetles away.",
            touch: "Hold your finger where the bot should go. The Pulse! button pushes the beetles away.",
        },
        ready: "Let's grow!",
        again: "Say it again",
        night: "Night {n} / {total}",
        battery: "Battery",
        score: "Score",
        coins: "Coins",
        pulse: "Pulse",
        pulseButton: "Pulse!",
        basket: "Basket {n} / {max}",
        nightStarts: "Night {n}: the seeds wake up",
        planted: "Planted {n}: +{points}",
        basketFull: "Basket full: go and plant!",
        hit: "Ouch! The basket spilled",
        hitEmpty: "Ouch!",
        lowBattery: "Battery low!",
        pulseReady: "Pulse ready",
        restart: "Start again",
        restartAsk: "Start again from night 1?",
        quit: "Quit to title",
        quitTitle: "Quit the run?",
        quitText: "The garden of this run is lost.",
        sound: "Sound",
        music: "Music",
        effects: "Effects",
        gameHeading: "Game",
        difficulty: "Beetles",
        easy: "Calm",
        normal: "Normal",
        hard: "Wild",
        shake: "Screen shake",
        resetBest: "Forget the best score",
        resetBestAsk: "Forget the best score?",
        shopLabel: "Shop",
        shopTitle: "Night {n} is over",
        shopText: "Coins: {coins}. Spend them before night {next}.",
        coinsLeft: "Coins: {coins}",
        offer: "{name}  ·  {cost} coins",
        top: "{name}  ·  at the top",
        notNeeded: "{name}  ·  full",
        level: "{name} {level}/{levels}",
        upgrades: { wheels: "Swift wheels", basket: "Bigger basket", pulse: "Quick pulse", repair: "Repair the battery" },
        bought: "{name}: done!",
        tooPoor: "Not enough coins.",
        nextNight: "Start night {n}",
        wonTitle: "The garden glows!",
        lostTitle: "The battery is empty",
        scoreLine: "Score {score}  ·  Best {best}",
        newBest: "A new best score: {score}!",
        playAgain: "Play again",
        toTitle: "Title screen",
    },
    tr: {
        gameName: "Işıltı Bahçesi",
        tagline: "Parlayan tohumları yakala, ek, böcekleri uzak tut.",
        best: "En iyi skor: {n}",
        play: "Oyna",
        fern: "Profesör Eğrelti",
        briefing: [
            "Cam bahçeye gece çöküyor ve ışıltı tohumları uyanıyor. Biri onları ekene kadar ortalıkta süzülüyorlar.",
            "Onları robotunla yakala ve ortadaki saksıya getir. Bir tohum 1 puan, dört tohumluk bir sepet 16: çok taşı!",
            "Ama böcekler ışıltı tohumlarını sever. Ne kadar çok taşırsan o kadar peşine düşerler, bir dokunuş sepetini döker.",
        ],
        controls: {
            keys: "Ok tuşları ya da WASD ile hareket et. Boşluk tuşu böcekleri iten bir dalga yollar.",
            pad: "Sol çubuk ya da yön tuşlarıyla hareket et. A böcekleri iten bir dalga yollar.",
            mouse: "Robotun gideceği yerde fare tuşunu basılı tut. Dalga! düğmesi böcekleri iter.",
            touch: "Robotun gideceği yerde parmağını basılı tut. Dalga! düğmesi böcekleri iter.",
        },
        ready: "Hadi büyütelim!",
        again: "Bir daha anlat",
        night: "Gece {n} / {total}",
        battery: "Pil",
        score: "Skor",
        coins: "Jeton",
        pulse: "Dalga",
        pulseButton: "Dalga!",
        basket: "Sepet {n} / {max}",
        nightStarts: "{n}. gece: tohumlar uyanıyor",
        planted: "{n} tohum ekildi: +{points}",
        basketFull: "Sepet dolu: git ve ek!",
        hit: "Ah! Sepet döküldü",
        hitEmpty: "Ah!",
        lowBattery: "Pil azaldı!",
        pulseReady: "Dalga hazır",
        restart: "Baştan başla",
        restartAsk: "1. geceden yeniden başlansın mı?",
        quit: "Başlığa dön",
        quitTitle: "Oyundan çıkılsın mı?",
        quitText: "Bu oyunun bahçesi kaybolur.",
        sound: "Ses",
        music: "Müzik",
        effects: "Efektler",
        gameHeading: "Oyun",
        difficulty: "Böcekler",
        easy: "Sakin",
        normal: "Normal",
        hard: "Vahşi",
        shake: "Ekran sarsıntısı",
        resetBest: "En iyi skoru unut",
        resetBestAsk: "En iyi skor unutulsun mu?",
        shopLabel: "Dükkân",
        shopTitle: "{n}. gece bitti",
        shopText: "Jeton: {coins}. {next}. geceden önce harca.",
        coinsLeft: "Jeton: {coins}",
        offer: "{name}  ·  {cost} jeton",
        top: "{name}  ·  en üstte",
        notNeeded: "{name}  ·  dolu",
        level: "{name} {level}/{levels}",
        upgrades: { wheels: "Hızlı tekerler", basket: "Büyük sepet", pulse: "Çabuk dalga", repair: "Pili onar" },
        bought: "{name}: tamam!",
        tooPoor: "Jeton yetmiyor.",
        nextNight: "{n}. geceyi başlat",
        wonTitle: "Bahçe ışıl ışıl!",
        lostTitle: "Pil bitti",
        scoreLine: "Skor {score}  ·  En iyi {best}",
        newBest: "Yeni en iyi skor: {score}!",
        playAgain: "Yeniden oyna",
        toTitle: "Başlık ekranı",
    },
};
const T = TEXTS[LANGUAGE];

const say = function (text, values) {
    return text.replace(/\{(\w+)\}/g, function (all, name) {
        return (values[name] !== undefined) ? String(values[name]) : all;
    });
};

// Professor Fern, an old gardener robot: an SVG picture in a data address (no picture file to load)
const FERN_PORTRAIT = "data:image/svg+xml;utf8," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 96'>" +
    "<rect width='96' height='96' rx='18' fill='#14283c'/>" +
    "<circle cx='48' cy='104' r='38' fill='#1f4a3c'/>" +
    "<rect x='46.5' y='16' width='3' height='16' rx='1.5' fill='#9fb3c4'/>" +
    "<path d='M48 17c3-9 13-13 22-10-3 9-12 13-22 10z' fill='#7fe3b5'/>" +
    "<rect x='18' y='30' width='60' height='46' rx='17' fill='#c9d6e2'/>" +
    "<rect x='25' y='39' width='46' height='20' rx='10' fill='#0e1b29'/>" +
    "<circle cx='37' cy='49' r='5' fill='#ffe27a'/><circle cx='59' cy='49' r='5' fill='#ffe27a'/>" +
    "<path d='M33 66q7-5 15 0q8-5 15 0' stroke='#6b7d8f' stroke-width='4' fill='none' stroke-linecap='round'/>" +
    "</svg>");

// *** SOUND: Web Audio beeps and a small music loop, made in code (no sound file)

const Sound = (function () {
    const MUSIC_GAIN = 0.12; // at the top of the slider (10)
    const EFFECTS_GAIN = 0.3;
    const STEP_SECONDS = 0.3;
    const LOOK_AHEAD_SECONDS = 0.6;
    const SCHEDULE_MS = 150;
    const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33]; // A minor pentatonic
    const MELODY = [0, 2, 4, -1, 5, 4, 2, -1, 1, 2, 4, 6, 5, -1, 4, 2]; // -1: a rest
    const BASS = [110, 87.31, 98, 82.41]; // one note for every 4 steps
    const EFFECTS = { // [frequency, seconds, wave, frequency at the end, volume]
        pick: [[660, 0.05], [990, 0.07]],
        full: [[880, 0.06], [880, 0.08]],
        plant: [[523, 0.07], [659, 0.07], [784, 0.07], [1047, 0.16]],
        hit: [[220, 0.24, "sawtooth", 80]],
        pulse: [[240, 0.34, "sine", 960]],
        notReady: [[150, 0.08, "square", 0, 0.4]],
        ready: [[784, 0.06], [1175, 0.1]],
        focus: [[540, 0.03, "triangle", 0, 0.5]],
        press: [[760, 0.05, "triangle"]],
        type: [[1250, 0.012, "square", 0, 0.12]],
        buy: [[660, 0.06], [990, 0.12]],
        poor: [[170, 0.16, "square", 0, 0.5]],
    };
    const volumes = { music: 4, effects: 7 };
    let context = null;
    let musicOutput = null;
    let effectsOutput = null;
    let nextStepTime = 0;
    let step = 0;

    const setGains = function () {
        if (!context) return;
        musicOutput.gain.value = (volumes.music / 10) * MUSIC_GAIN;
        effectsOutput.gain.value = (volumes.effects / 10) * EFFECTS_GAIN;
    };

    const tone = function (output, from, seconds, at, wave, to, volume) {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        oscillator.type = wave || "sine";
        oscillator.frequency.setValueAtTime(from, at);
        if (to) oscillator.frequency.exponentialRampToValueAtTime(to, at + seconds);
        envelope.gain.setValueAtTime(0.0001, at);
        envelope.gain.exponentialRampToValueAtTime(volume || 1, at + 0.01);
        envelope.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
        oscillator.connect(envelope);
        envelope.connect(output);
        oscillator.start(at);
        oscillator.stop(at + seconds + 0.02);
    };

    const playStep = function (at) {
        const note = MELODY[step % MELODY.length];
        if (note >= 0) tone(musicOutput, SCALE[note], STEP_SECONDS * 1.6, at, "triangle", 0, 0.6);
        if (step % 4 === 0) tone(musicOutput, BASS[Math.floor(step / 4) % BASS.length], STEP_SECONDS * 3.5, at, "sine", 0, 1);
    };

    const scheduleMusic = function () {
        if (context.state !== "running" || volumes.music === 0) return;
        // WHY: after a throttled timer (a hidden tab) the notes of the past are not played all at once
        if (nextStepTime < context.currentTime) nextStepTime = context.currentTime + 0.05;
        while (nextStepTime < context.currentTime + LOOK_AHEAD_SECONDS) {
            playStep(nextStepTime);
            nextStepTime += STEP_SECONDS;
            step = (step + 1) % (MELODY.length * BASS.length);
        }
    };

    // WHY only in a real click or key of the player: an AudioContext made before the first gesture "was not allowed to
    // start" (a warning in the console), and a pad press is not a gesture for the browser
    const unlock = function () {
        if (context) {
            if (context.state === "suspended" && !document.hidden) context.resume();
            return;
        }
        if (navigator.userActivation && !navigator.userActivation.isActive) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        context = new AudioContextClass();
        musicOutput = context.createGain();
        effectsOutput = context.createGain();
        musicOutput.connect(context.destination);
        effectsOutput.connect(context.destination);
        setGains();
        setInterval(scheduleMusic, SCHEDULE_MS);
        document.addEventListener("visibilitychange", function () {
            if (document.hidden) context.suspend();
            else context.resume();
        });
    };

    return {
        unlock: unlock,
        isOn: function () { return !!context && context.state === "running"; },
        setVolume: function (kind, value) {
            volumes[kind] = value;
            setGains();
        },
        effect: function (name) {
            if (!context || context.state !== "running" || volumes.effects === 0) return;
            let at = context.currentTime;
            EFFECTS[name].forEach(function (note) {
                tone(effectsOutput, note[0], note[1], at, note[2], note[3], note[4]);
                at += note[1];
            });
        },
    };
})();

// WHY capture on window, before GameUI.attach: the layer keeps the presses on its buttons from the game, and a sound
// must start with the first click on "Play" too
window.addEventListener("pointerdown", Sound.unlock, true);
window.addEventListener("keydown", Sound.unlock, true);

// *** THE STATE OF THE GAME

let mode = "title"; // "title", "briefing", "playing", "shop", "over"
let garden = null; // the Phaser scene, when it is made
let updates = 0; // the frames the scene ran (the play check sees that a pause stops them)
const options = { music: 4, effects: 7, shake: true, difficulty: "normal" }; // the settings tell them
const run = {};

const resetRun = function () {
    Object.assign(run, {
        night: 1, score: 0, coins: 0, battery: MAX_BATTERY, carried: 0, timeLeft: NIGHT_SECONDS, pulseCharge: 0,
        safeTime: 0, pulses: 0, hits: 0, planted: 0, bought: 0, isFullTold: false, isLowTold: false,
        levels: { wheels: 0, basket: 0, pulse: 0 },
    });
};
resetRun();

const botSpeed = function () { return BOT_SPEED + run.levels.wheels * SPEED_STEP; };
const basketSize = function () { return BASKET_SIZE + run.levels.basket * BASKET_STEP; };
const pulseSeconds = function () { return PULSE_SECONDS - run.levels.pulse * PULSE_STEP; };
const difficulty = function () { return DIFFICULTY[options.difficulty] || DIFFICULTY.normal; };
const beetleSpeed = function () {
    if (mode !== "playing" && mode !== "briefing") return IDLE_BEETLE_SPEED;
    return BEETLE_SPEED_PER_NIGHT[run.night - 1] * difficulty().speed;
};
const MAX_BASKET = BASKET_SIZE + UPGRADES[1].costs.length * BASKET_STEP;

// The first connected pad: its direction and its pulse button. WHY the game reads the pad itself: while it plays, the
// layer uses only Start (the pause)
const readPad = function () {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
        if (!pad || !pad.connected) continue;
        const isDown = function (index) { return !!(pad.buttons[index] && pad.buttons[index].pressed); };
        let x = Math.abs(pad.axes[0]) > PAD_DEAD_ZONE ? pad.axes[0] : 0;
        let y = Math.abs(pad.axes[1]) > PAD_DEAD_ZONE ? pad.axes[1] : 0;
        if (isDown(PAD_DPAD.left)) x = -1;
        if (isDown(PAD_DPAD.right)) x = 1;
        if (isDown(PAD_DPAD.up)) y = -1;
        if (isDown(PAD_DPAD.down)) y = 1;
        return { x: x, y: y, isPulse: isDown(PAD_A) || isDown(PAD_X) };
    }
    return null;
};

// A direction no longer than 1 (a diagonal of the keys is not faster)
const limitLength = function (x, y) {
    const length = Math.hypot(x, y);
    return (length > 1) ? { x: x / length, y: y / length } : { x: x, y: y };
};

// *** THE PICTURES: textures drawn by Phaser's Graphics (no picture file)

const makeTexture = function (scene, key, draw) {
    const graphics = scene.add.graphics();
    draw(graphics, TEXTURE[key] / 2);
    graphics.generateTexture(key, TEXTURE[key], TEXTURE[key]);
    graphics.destroy();
};

// The offset of a round body of that radius in the middle of its texture
const bodyOffset = function (key, radius) {
    return TEXTURE[key] / 2 - radius;
};

const makeTextures = function (scene) {
    makeTexture(scene, "bot", function (g, c) {
        g.fillStyle(PALETTE.bot, 0.18).fillCircle(c, c, 31);
        g.fillStyle(PALETTE.botDark, 1).fillCircle(c, c, 23);
        g.fillStyle(PALETTE.bot, 1).fillCircle(c, c, 20);
        g.fillStyle(0x0e1b29, 1).fillRoundedRect(c - 13, c - 9, 26, 12, 6);
        g.fillStyle(0xffe27a, 1).fillCircle(c - 6, c - 3, 3).fillCircle(c + 6, c - 3, 3);
        g.fillStyle(PALETTE.sprout, 1).fillEllipse(c + 7, c - 24, 12, 7);
        g.lineStyle(2, PALETTE.botDark, 1).lineBetween(c, c - 20, c + 3, c - 25);
    });
    makeTexture(scene, "seed", function (g, c) {
        g.fillStyle(PALETTE.seed, 0.16).fillCircle(c, c, 16);
        g.fillStyle(PALETTE.seed, 0.32).fillCircle(c, c, 12);
        g.fillStyle(PALETTE.seed, 1).fillCircle(c, c, 8);
        g.fillStyle(0xffffff, 0.9).fillCircle(c - 2, c - 2, 3);
    });
    makeTexture(scene, "dot", function (g, c) {
        g.fillStyle(PALETTE.seed, 0.35).fillCircle(c, c, 7);
        g.fillStyle(PALETTE.seed, 1).fillCircle(c, c, 4);
    });
    makeTexture(scene, "beetle", function (g, c) {
        g.lineStyle(3, PALETTE.beetleDark, 1);
        [-8, 0, 8].forEach(function (dy) { g.lineBetween(c - 16, c + dy - 3, c + 16, c + dy + 3); });
        g.fillStyle(PALETTE.beetleDark, 1).fillCircle(c, c - 13, 7);
        g.fillStyle(PALETTE.beetle, 1).fillEllipse(c, c + 2, 26, 32);
        g.lineStyle(2, PALETTE.beetleDark, 1).lineBetween(c, c - 13, c, c + 18);
        g.fillStyle(PALETTE.beetleDark, 1).fillCircle(c - 6, c + 2, 3).fillCircle(c + 6, c + 8, 3);
    });
    makeTexture(scene, "planter", function (g, c) {
        g.fillStyle(PALETTE.sprout, 0.1).fillCircle(c, c, 74);
        g.fillStyle(PALETTE.rim, 1).fillCircle(c, c, 58);
        g.fillStyle(PALETTE.soil, 1).fillCircle(c, c, 50);
        g.fillStyle(PALETTE.sprout, 1);
        [[-18, -8], [14, -16], [4, 14], [-10, 18], [22, 10]].forEach(function (spot) {
            g.fillEllipse(c + spot[0] - 4, c + spot[1], 9, 5).fillEllipse(c + spot[0] + 4, c + spot[1] - 2, 9, 5);
        });
    });
    makeTexture(scene, "ring", function (g, c) {
        g.lineStyle(6, 0xffffff, 1).strokeCircle(c, c, RING_TEXTURE_RADIUS);
    });
    makeTexture(scene, "flower", function (g, c) {
        g.fillStyle(PALETTE.flower, 1);
        for (let i = 0; i < 5; i++) {
            const angle = i * Math.PI * 2 / 5;
            g.fillCircle(c + Math.cos(angle) * 5, c + Math.sin(angle) * 5, 4);
        }
        g.fillStyle(PALETTE.seed, 1).fillCircle(c, c, 3);
    });
    makeTexture(scene, "leaf", function (g, c) {
        g.fillStyle(PALETTE.leaf, 1).fillEllipse(c, c, 84, 34);
        g.lineStyle(2, PALETTE.leafEdge, 1).lineBetween(c - 38, c, c + 38, c);
    });
};

// *** THE SCENE: the garden

class GardenScene extends Phaser.Scene {
    constructor() {
        super("garden");
        this.seedClock = 0;
        this.isPulseAsked = false; // by Space, Shift or the Pulse! button of the HUD
        this.wasPadPulse = false;
        this.isSteering = false; // a press that began on the garden (the mouse or a finger)
        this.pad = null;
    }

    create() {
        makeTextures(this);
        this.drawGreenhouse();
        this.flowers = this.add.group();
        this.planter = this.physics.add.staticImage(PLANTER.x, PLANTER.y, "planter").setDepth(1);
        this.planter.setCircle(PLANTER.radius, bodyOffset("planter", PLANTER.radius), bodyOffset("planter", PLANTER.radius));
        this.seeds = this.physics.add.group();
        this.beetles = this.physics.add.group();
        this.bot = this.physics.add.image(BOT_START.x, BOT_START.y, "bot").setDepth(5);
        this.bot.setCircle(BOT_RADIUS, bodyOffset("bot", BOT_RADIUS), bodyOffset("bot", BOT_RADIUS)).setCollideWorldBounds(true);
        this.basketDots = [];
        for (let i = 0; i < MAX_BASKET; i++) this.basketDots.push(this.add.image(0, 0, "dot").setDepth(6).setVisible(false));
        this.physics.add.overlap(this.bot, this.seeds, this.pickSeed, null, this);
        this.physics.add.overlap(this.bot, this.beetles, this.touchBeetle, null, this);
        this.physics.add.overlap(this.bot, this.planter, this.plantSeeds, null, this);
        this.physics.add.collider(this.beetles, this.beetles);
        this.keys = this.input.keyboard.addKeys("UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,SHIFT");
        // WHY the "down" event, not JustDown(): a key pressed and let go within one frame (a quick tap on a slow
        // machine) is never JustDown, but it is a "down" event
        this.keys.SPACE.on("down", this.askPulse, this);
        this.keys.SHIFT.on("down", this.askPulse, this);
        // WHY only a press on the garden steers: the layer keeps the presses on its buttons from the game
        this.input.on("pointerdown", function () { this.isSteering = true; }, this);
        garden = this;
        this.showIdle();
    }

    update(time, delta) {
        updates += 1;
        const seconds = Math.min(delta, MAX_STEP_MS) / 1000;
        this.glowSeeds(time);
        this.dropSeeds(seconds);
        this.steerBeetles(seconds);
        if (mode !== "playing") return;
        this.pad = readPad();
        this.moveBot(seconds);
        this.chargePulse(seconds);
        this.readPulse();
        this.showBasket(time);
        showHud();
        this.passTime(seconds);
    }

    // The glass of the greenhouse and its leaves (the same leaves every time: a seeded random)
    drawGreenhouse() {
        const PANE = 160;
        const LEAVES = 26;
        const ground = this.add.graphics().setDepth(-10);
        ground.fillStyle(PALETTE.sky, 1).fillRect(0, 0, WIDTH, HEIGHT);
        ground.lineStyle(2, PALETTE.pane, 0.6);
        for (let x = PANE; x < WIDTH; x += PANE) ground.lineBetween(x, 0, x, HEIGHT);
        for (let y = PANE / 2; y < HEIGHT; y += PANE) ground.lineBetween(0, y, WIDTH, y);
        const random = new Phaser.Math.RandomDataGenerator(["glowseed"]);
        for (let i = 0; i < LEAVES; i++) {
            const isSide = random.frac() < 0.4;
            const x = isSide ? random.pick([random.between(-10, 40), random.between(WIDTH - 40, WIDTH + 10)]) : random.between(0, WIDTH);
            const y = isSide ? random.between(0, HEIGHT) : random.pick([random.between(-10, 30), random.between(HEIGHT - 30, HEIGHT + 10)]);
            this.add.image(x, y, "leaf").setRotation(random.rotation()).setScale(random.realInRange(0.7, 1.5)).setDepth(-9);
        }
    }

    // The title and the game over: the garden lives on behind the menu, without the bot
    showIdle() {
        this.bot.disableBody(true, true);
        this.hideBasket();
        if (this.beetles.countActive() === 0) this.addBeetles(IDLE_BEETLES);
    }

    prepareNight(night) {
        this.seeds.clear(true, true);
        this.beetles.clear(true, true);
        this.addBeetles(Math.max(1, BEETLES_PER_NIGHT[night - 1] + difficulty().beetles));
        this.bot.enableBody(true, BOT_START.x, BOT_START.y, true, true);
        this.bot.setVelocity(0, 0).setAlpha(1);
        this.hideBasket();
        this.seedClock = 0;
        this.isPulseAsked = false;
        for (let i = 0; i < FIRST_SEEDS; i++) this.addSeed();
    }

    clearFlowers() {
        this.flowers.clear(true, true);
    }

    // *** THE SEEDS

    addSeed(x, y) {
        const place = (x === undefined) ? this.findFreePlace() : { x: x, y: y };
        const seed = this.seeds.create(place.x, place.y, "seed");
        seed.setCircle(SEED_RADIUS, bodyOffset("seed", SEED_RADIUS), bodyOffset("seed", SEED_RADIUS)).setCollideWorldBounds(true).setBounce(1).setDepth(3);
        const angle = Math.random() * Math.PI * 2;
        const speed = Phaser.Math.FloatBetween(SEED_DRIFT[0], SEED_DRIFT[1]);
        seed.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
        return seed;
    }

    findFreePlace() {
        const TRIES = 20;
        let place = null;
        for (let i = 0; i < TRIES; i++) {
            place = { x: Phaser.Math.Between(EDGE, WIDTH - EDGE), y: Phaser.Math.Between(EDGE, HEIGHT - EDGE) };
            const isNearPlanter = Phaser.Math.Distance.Between(place.x, place.y, PLANTER.x, PLANTER.y) < SAFE_DISTANCE;
            const isNearBot = this.bot.active && Phaser.Math.Distance.Between(place.x, place.y, this.bot.x, this.bot.y) < SAFE_DISTANCE;
            if (!isNearPlanter && !isNearBot) break;
        }
        return place;
    }

    dropSeeds(seconds) {
        this.seedClock += seconds;
        const most = (mode === "playing") ? MAX_SEEDS : IDLE_SEEDS;
        if (this.seedClock < SEED_EVERY_SECONDS || this.seeds.countActive() >= most) return;
        this.seedClock = 0;
        this.addSeed();
    }

    glowSeeds(time) {
        this.seeds.getChildren().forEach(function (seed) {
            seed.setAlpha(0.8 + 0.2 * Math.sin(time * 0.006 + seed.x * 0.05));
        });
    }

    pickSeed(bot, seed) {
        if (mode !== "playing" || this.time.now < (seed.getData("readyAt") || 0)) return;
        if (run.carried >= basketSize()) {
            this.tellBasketFull();
            return;
        }
        seed.destroy();
        run.carried += 1;
        Sound.effect("pick");
        if (run.carried === basketSize()) this.tellBasketFull();
    }

    tellBasketFull() {
        if (run.isFullTold) return;
        run.isFullTold = true;
        ui.hud.notice(T.basketFull, { tone: "info" });
        Sound.effect("full");
    }

    plantSeeds() {
        if (mode !== "playing" || run.carried === 0) return;
        const count = run.carried;
        const points = count * count;
        run.score += points;
        run.coins += count;
        run.planted += count;
        run.carried = 0;
        run.isFullTold = false;
        this.growFlowers(count);
        this.floatText("+" + points, PLANTER.x, PLANTER.y - PLANTER.radius);
        ui.hud.notice(say(T.planted, { points: points, n: count }), { tone: "good" });
        Sound.effect("plant");
    }

    spillSeeds() {
        const count = run.carried;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + Math.random();
            const seed = this.addSeed(this.bot.x + Math.cos(angle) * 30, this.bot.y + Math.sin(angle) * 30);
            seed.setVelocity(Math.cos(angle) * SPILL_SPEED, Math.sin(angle) * SPILL_SPEED).setDrag(SPILL_SPEED);
            seed.setData("readyAt", this.time.now + SPILL_READY_MS);
        }
        run.carried = 0;
        run.isFullTold = false;
    }

    growFlowers(count) {
        for (let i = 0; i < count && this.flowers.getLength() < MAX_FLOWERS; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = Phaser.Math.Between(FLOWER_RING[0], FLOWER_RING[1]);
            const flower = this.add.image(PLANTER.x + Math.cos(angle) * distance, PLANTER.y + Math.sin(angle) * distance, "flower");
            flower.setDepth(0).setScale(0).setRotation(angle);
            this.flowers.add(flower);
            this.tweens.add({ targets: flower, scale: Phaser.Math.FloatBetween(0.8, 1.3), duration: 400, delay: i * 60, ease: "Back.easeOut" });
        }
    }

    floatText(text, x, y) {
        const label = this.add.text(x, y, text, {
            fontFamily: "system-ui, sans-serif", fontSize: "34px", fontStyle: "bold",
            color: PALETTE.text, stroke: PALETTE.textEdge, strokeThickness: 6,
        }).setOrigin(0.5).setDepth(8);
        this.tweens.add({ targets: label, y: y - 60, alpha: 0, duration: 900, ease: "Cubic.easeOut", onComplete: function () { label.destroy(); } });
    }

    // *** THE BOT

    moveBot(seconds) {
        const wish = this.readMoveWish();
        const speed = botSpeed();
        const velocity = this.bot.body.velocity;
        const response = Math.min(1, BOT_RESPONSE * seconds);
        this.bot.setVelocity(velocity.x + (wish.x * speed - velocity.x) * response, velocity.y + (wish.y * speed - velocity.y) * response);
    }

    readMoveWish() {
        const keys = this.keys;
        let x = 0;
        let y = 0;
        if (keys.LEFT.isDown || keys.A.isDown) x -= 1;
        if (keys.RIGHT.isDown || keys.D.isDown) x += 1;
        if (keys.UP.isDown || keys.W.isDown) y -= 1;
        if (keys.DOWN.isDown || keys.S.isDown) y += 1;
        if (this.pad) {
            x += this.pad.x;
            y += this.pad.y;
        }
        if (x === 0 && y === 0) return this.readPointerWish();
        return limitLength(x, y);
    }

    // The mouse or a finger held on the garden: the bot goes there, slower as it comes near
    readPointerWish() {
        const pointer = this.input.activePointer;
        if (!pointer.isDown) this.isSteering = false;
        if (!this.isSteering) return { x: 0, y: 0 };
        const dx = pointer.worldX - this.bot.x;
        const dy = pointer.worldY - this.bot.y;
        const distance = Math.hypot(dx, dy);
        if (distance < POINTER_STOP_DISTANCE) return { x: 0, y: 0 };
        const strength = Math.min(1, distance / POINTER_SLOW_DISTANCE);
        return { x: dx / distance * strength, y: dy / distance * strength };
    }

    showBasket(time) {
        const count = run.carried;
        this.basketDots.forEach(function (dot, index) {
            dot.setVisible(index < count);
            if (index >= count) return;
            const angle = time * 0.004 + index * Math.PI * 2 / count;
            dot.setPosition(this.bot.x + Math.cos(angle) * BASKET_RING, this.bot.y + Math.sin(angle) * BASKET_RING);
        }, this);
    }

    hideBasket() {
        this.basketDots.forEach(function (dot) { dot.setVisible(false); });
    }

    touchBeetle() {
        if (mode !== "playing" || run.safeTime > 0) return;
        run.battery = Math.max(0, run.battery - difficulty().damage);
        run.safeTime = SAFE_SECONDS;
        run.hits += 1;
        const hadSeeds = run.carried > 0;
        this.spillSeeds();
        Sound.effect("hit");
        if (options.shake) this.cameras.main.shake(SHAKE_MS, SHAKE_STRENGTH);
        const isLowNow = run.battery > 0 && run.battery <= LOW_BATTERY && !run.isLowTold;
        if (isLowNow) run.isLowTold = true;
        ui.hud.notice(isLowNow ? T.lowBattery : (hadSeeds ? T.hit : T.hitEmpty), { tone: "bad" });
    }

    // *** THE PULSE

    chargePulse(seconds) {
        if (run.pulseCharge >= 1) return;
        run.pulseCharge = Math.min(1, run.pulseCharge + seconds / pulseSeconds());
        if (run.pulseCharge < 1) return;
        ui.hud.notice(T.pulseReady, { tone: "good" });
        Sound.effect("ready");
    }

    askPulse() {
        this.isPulseAsked = true;
    }

    // Space, Shift, A (or X) of the pad, or the Pulse! button of the HUD
    readPulse() {
        const isPadPulse = !!(this.pad && this.pad.isPulse);
        const isPadPress = isPadPulse && !this.wasPadPulse;
        this.wasPadPulse = isPadPulse;
        const isAsked = this.isPulseAsked || isPadPress;
        this.isPulseAsked = false;
        if (!isAsked) return;
        if (run.pulseCharge < 1) {
            Sound.effect("notReady");
            return;
        }
        this.pulse();
    }

    pulse() {
        run.pulseCharge = 0;
        run.pulses += 1;
        Sound.effect("pulse");
        const wave = this.add.image(this.bot.x, this.bot.y, "ring").setDepth(4).setTint(PALETTE.bot).setScale(0.2);
        this.tweens.add({ targets: wave, scale: PULSE_RADIUS / RING_TEXTURE_RADIUS, alpha: 0, duration: 420, ease: "Cubic.easeOut", onComplete: function () { wave.destroy(); } });
        this.beetles.getChildren().forEach(function (beetle) {
            const dx = beetle.x - this.bot.x;
            const dy = beetle.y - this.bot.y;
            const distance = Math.hypot(dx, dy);
            if (distance > PULSE_RADIUS || distance === 0) return;
            beetle.setVelocity(dx / distance * PULSE_PUSH, dy / distance * PULSE_PUSH);
            beetle.setData("stun", STUN_SECONDS);
        }, this);
    }

    // *** THE BEETLES

    addBeetles(count) {
        for (let i = 0; i < count; i++) {
            // WHY the top of the garden: far from the bot, which starts at the bottom
            const x = (i % 2 === 0) ? Phaser.Math.Between(EDGE, WIDTH / 3) : Phaser.Math.Between(WIDTH * 2 / 3, WIDTH - EDGE);
            const beetle = this.beetles.create(x, Phaser.Math.Between(EDGE, HEIGHT / 3), "beetle");
            beetle.setCircle(BEETLE_RADIUS, bodyOffset("beetle", BEETLE_RADIUS), bodyOffset("beetle", BEETLE_RADIUS)).setCollideWorldBounds(true).setBounce(1).setDepth(4);
            this.physics.velocityFromRotation(Phaser.Math.FloatBetween(0.3, Math.PI - 0.3), beetleSpeed(), beetle.body.velocity);
        }
    }

    // A beetle wanders at its speed; while the bot carries seeds, it turns toward the bot (harder with a fuller basket)
    steerBeetles(seconds) {
        const isHunting = (mode === "playing" && run.carried > 0);
        const speed = beetleSpeed();
        const chase = CHASE_TURN * difficulty().chase * (run.carried / basketSize()) * seconds;
        this.beetles.getChildren().forEach(function (beetle) {
            const velocity = beetle.body.velocity;
            const stun = beetle.getData("stun") || 0;
            if (stun > 0) {
                beetle.setData("stun", stun - seconds);
                velocity.scale(Math.max(0, 1 - STUN_SLOWDOWN * seconds));
                return;
            }
            let heading = Math.atan2(velocity.y, velocity.x) + (Math.random() - 0.5) * WANDER_TURN * seconds;
            if (isHunting) heading = Phaser.Math.Angle.RotateTo(heading, Phaser.Math.Angle.Between(beetle.x, beetle.y, this.bot.x, this.bot.y), chase);
            this.physics.velocityFromRotation(heading, speed, velocity);
            beetle.setRotation(heading + Math.PI / 2);
        }, this);
    }

    // *** THE TIME OF THE NIGHT

    passTime(seconds) {
        run.timeLeft = Math.max(0, run.timeLeft - seconds);
        run.safeTime = Math.max(0, run.safeTime - seconds);
        const BLINK_SPEED = 0.03;
        this.bot.setAlpha((run.safeTime > 0 && Math.floor(this.time.now * BLINK_SPEED) % 2 === 0) ? 0.35 : 1);
        if (run.battery <= 0) gameOver(false);
        else if (run.timeLeft <= 0) endNight();
    }

    // The pause of the layer ended: the scene goes on.
    // WHY resetKeys: a paused scene reads no key, so a key let go during the pause would stay down in it
    resumeGame() {
        this.scene.resume();
        this.input.keyboard.resetKeys();
        this.wasPadPulse = true; // WHY: the A that pressed "Resume" is not a pulse
    }
}

// *** THE GAME AND THE LAYER

const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: PALETTE.page,
    banner: false,
    // WHY: the sounds are made in code (Sound above); Phaser's own AudioContext, made before any click, would warn
    audio: { noAudio: true },
    physics: { default: "arcade" },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: GardenScene,
});
document.body.style.background = PALETTE.page;

// WHY the game object, not game.canvas: Phaser makes its canvas when the page is ready (DOMContentLoaded), so right
// after new Phaser.Game() game.canvas is still undefined. The layer asks the game for its canvas every frame until it
// is there (a function works the same way: GameUI.attach(function () { return game.canvas; }, ...)).
const ui = GameUI.attach(game, { width: WIDTH, height: HEIGHT, theme: THEME, language: LANGUAGE, id: "glowseed-garden" });

// Every screen that pauses (the pause menu, the settings, the dialogue, the shop) stops the scene: its physics, its
// tweens and its update()
ui.onPause(function () {
    if (garden) garden.scene.pause();
});
ui.onResume(function () {
    if (garden) garden.resumeGame();
});
ui.on("focus", function () { Sound.effect("focus"); });
ui.on("press", function () { Sound.effect("press"); });

// *** THE SCREENS

const loadBest = function () {
    return ui.storage.load(BEST_KEY, 0);
};

ui.menu("title", {
    title: T.gameName,
    text: function () { return (loadBest() > 0) ? say(T.best, { n: loadBest() }) : T.tagline; },
    align: "left",
    root: true,
    pauses: false, // WHY: the garden lives on behind the title
    cover: SEE_THROUGH_COVER,
    items: [
        { text: T.play, main: true, onClick: function () { startRun(true); } },
        "settings",
        "fullscreen",
    ],
});

// Escape, Start or the Menu button of the HUD open it while the game plays
ui.pauseMenu({
    when: function () { return mode === "playing"; },
    items: [
        "resume",
        "settings",
        { text: T.restart, confirm: T.restartAsk, onClick: function () { startRun(false); } },
        { text: T.quit, danger: true, confirm: { title: T.quitTitle, text: T.quitText, danger: true }, onClick: function () { showTitle(); } },
    ],
});

const resetBest = function () {
    ui.storage.save(BEST_KEY, 0);
};

// WHY: a screen that shows again when the one over it closes is not made again, and the title tells the best score
ui.on("close", function (screen) {
    if (screen.name === "settings" && mode === "title") ui.refresh();
});

const applySetting = function (key, value) {
    if (!(key in options)) return; // WHY: the full screen row tells its value too
    options[key] = value;
    if (key === "music" || key === "effects") Sound.setVolume(key, value);
    if (key === "effects") Sound.effect("press"); // the new volume is heard (silent before the first click)
};

// Saved under the id of the game; onChange tells every value once now, then every change
const settings = ui.settings({
    items: [
        { type: "heading", text: T.sound },
        { type: "slider", key: "music", text: T.music, value: options.music, format: function (value) { return value * 10 + " %"; } },
        { type: "slider", key: "effects", text: T.effects, value: options.effects, format: function (value) { return value * 10 + " %"; } },
        { type: "heading", text: T.gameHeading },
        { type: "choice", key: "difficulty", text: T.difficulty, value: options.difficulty,
            options: [{ value: "easy", text: T.easy }, { value: "normal", text: T.normal }, { value: "hard", text: T.hard }] },
        { type: "toggle", key: "shake", text: T.shake, value: options.shake },
        { type: "fullscreen" },
        { type: "button", text: T.resetBest, confirm: { text: T.resetBestAsk, danger: true }, onClick: resetBest },
    ],
    onChange: applySetting,
});

const briefingPages = function () {
    const controls = T.controls[ui.inputMode] || T.controls.keys;
    return T.briefing.concat([controls]);
};

// "Say it again" plays the briefing again. -> the answer, or null when the code closed it
const brief = async function () {
    let answer = "again";
    while (answer === "again") {
        answer = await ui.dialogue({
            name: T.fern,
            portrait: FERN_PORTRAIT,
            text: briefingPages(),
            choices: [{ text: T.ready, value: "go" }, { text: T.again, value: "again" }],
            onType: function (letter) { if (letter !== " ") Sound.effect("type"); },
        });
    }
    return answer;
};

// THE SHOP between the nights: a screen of our own, made of the parts of the layer
let shopMessage = "";

const upgradeName = function (upgrade) {
    const name = T.upgrades[upgrade.key];
    if (!upgrade.costs) return name;
    return say(T.level, { name: name, level: run.levels[upgrade.key], levels: upgrade.costs.length });
};

// The price of the next level; null when there is nothing to buy
const priceOf = function (upgrade) {
    if (upgrade.repairCost) return (run.battery < MAX_BATTERY) ? upgrade.repairCost : null;
    const level = run.levels[upgrade.key];
    return (level < upgrade.costs.length) ? upgrade.costs[level] : null;
};

const offerText = function (upgrade) {
    const price = priceOf(upgrade);
    if (price !== null) return say(T.offer, { name: upgradeName(upgrade), cost: price });
    return say(upgrade.repairCost ? T.notNeeded : T.top, { name: upgradeName(upgrade) });
};

const buy = function (upgrade) {
    const price = priceOf(upgrade);
    if (price === null) return;
    if (run.coins < price) {
        shopMessage = T.tooPoor;
        Sound.effect("poor");
    } else {
        run.coins -= price;
        run.bought += 1;
        if (upgrade.repairCost) run.battery = Math.min(MAX_BATTERY, run.battery + upgrade.repairAmount);
        else run.levels[upgrade.key] += 1;
        shopMessage = say(T.bought, { name: T.upgrades[upgrade.key] });
        Sound.effect("buy");
    }
    showHud();
    ui.refresh(); // the shop again, with the new prices (the focus stays on the same button)
};

// The line under the title: the coins (the counter of the HUD shows them too, dimmed under the cover), and what the
// last press did
const shopLine = function () {
    const values = { coins: run.coins, next: run.night + 1 };
    return shopMessage ? shopMessage + "  ·  " + say(T.coinsLeft, values) : say(T.shopText, values);
};

ui.screen("shop", function () {
    ui.title(say(T.shopTitle, { n: run.night }));
    ui.text(shopLine());
    UPGRADES.forEach(function (upgrade) {
        ui.button({ text: offerText(upgrade), width: SHOP_BUTTON_WIDTH, onClick: function () { buy(upgrade); } });
    });
    ui.button({ text: say(T.nextNight, { n: run.night + 1 }), main: true, width: SHOP_BUTTON_WIDTH, onClick: leaveShop });
}, { label: T.shopLabel, back: false });

ui.menu("gameover", {
    title: function (data) { return data.isWon ? T.wonTitle : T.lostTitle; },
    text: function (data) { return say(data.isNewBest ? T.newBest : T.scoreLine, data); },
    root: true,
    pauses: false, // the garden lives on, under the darker cover of the theme (the score reads better)
    items: [
        { text: T.playAgain, main: true, onClick: function () { startRun(false); } },
        { text: T.toTitle, onClick: function () { showTitle(); } },
    ],
});

// *** THE HUD: made once; showHud() sets it every frame (a set() writes only when what it shows changes)

const hud = {
    battery: ui.hud.bar({ label: T.battery, max: MAX_BATTERY, low: LOW_BATTERY / MAX_BATTERY }),
    night: ui.hud.text({ text: "" }),
    timer: ui.hud.timer({ value: NIGHT_SECONDS }),
    score: ui.hud.counter({ label: T.score }),
    coins: ui.hud.counter({ label: T.coins }),
    pulse: ui.hud.ring({ label: T.pulse }),
    basket: ui.hud.text({ corner: "bottom", text: "" }),
    pulseButton: ui.hud.button({ corner: "bottom-right", text: T.pulseButton, onClick: function () { if (garden) garden.askPulse(); } }),
};

ui.hud.visible = 0; // shown when a run starts

const showHud = function () {
    hud.battery.set(run.battery);
    hud.night.set(say(T.night, { n: run.night, total: NIGHTS }));
    hud.timer.set(Math.ceil(run.timeLeft));
    hud.score.set(run.score);
    hud.coins.set(run.coins);
    hud.pulse.set(run.pulseCharge);
    hud.basket.set(say(T.basket, { n: run.carried, max: basketSize() }));
};

// *** THE FLOW: title -> briefing -> night 1 -> shop -> night 2 -> shop -> night 3 -> game over

const showTitle = function () {
    mode = "title";
    ui.hud.visible = 0;
    if (garden) garden.showIdle();
    ui.open("title");
};

const startRun = async function (withBriefing) {
    resetRun();
    garden.clearFlowers();
    garden.prepareNight(1);
    showHud();
    if (withBriefing) {
        mode = "briefing";
        const answer = await brief();
        if (answer === null || mode !== "briefing") return; // closed by the code
    }
    startNight(1, true);
};

const startNight = function (night, isPrepared) {
    run.night = night;
    run.timeLeft = NIGHT_SECONDS;
    run.carried = 0;
    run.safeTime = 0;
    run.isFullTold = false;
    if (!isPrepared) garden.prepareNight(night);
    mode = "playing";
    ui.hud.visible = 1;
    showHud();
    ui.hud.notice(say(T.nightStarts, { n: night }), { tone: "info" });
};

const endNight = function () {
    if (run.night >= NIGHTS) {
        gameOver(true);
        return;
    }
    mode = "shop";
    run.carried = 0; // WHY: seeds not planted when the night ends are lost
    garden.hideBasket();
    showHud();
    shopMessage = "";
    ui.open("shop");
};

const leaveShop = function () {
    ui.close("shop");
    startNight(run.night + 1, false);
};

const gameOver = function (isWon) {
    mode = "over";
    const best = loadBest();
    const isNewBest = run.score > best;
    if (isNewBest) ui.storage.save(BEST_KEY, run.score);
    ui.hud.visible = 0;
    garden.showIdle();
    ui.open("gameover", { isWon: isWon, isNewBest: isNewBest, score: run.score, best: Math.max(best, run.score) });
};

// *** FOR THE PLAY CHECK (test/examples/phaser.js): the state of the game, and a few shortcuts that save its time

window.__example = {
    get ready() { return !!garden; },
    get mode() { return mode; },
    get screen() { const top = ui.top(); return top ? top.name : null; },
    get updates() { return updates; },
    get scenePaused() { return garden ? garden.scene.isPaused() : null; },
    get score() { return run.score; },
    get coins() { return run.coins; },
    get battery() { return run.battery; },
    get night() { return run.night; },
    get carried() { return run.carried; },
    get timeLeft() { return run.timeLeft; },
    get pulseCharge() { return run.pulseCharge; },
    get pulses() { return run.pulses; },
    get bought() { return run.bought; },
    get levels() { return Object.assign({}, run.levels); },
    get bot() { return garden ? { x: Math.round(garden.bot.x), y: Math.round(garden.bot.y), active: garden.bot.active } : null; },
    get beetles() { return garden ? garden.beetles.countActive() : 0; },
    get settings() { return settings.values(); },
    get options() { return Object.assign({}, options); },
    get sound() { return Sound.isOn(); },
    theme: THEME,
    language: LANGUAGE,
    cheats: {
        seedAt: function (x, y) { garden.addSeed(x, y).setVelocity(0, 0); },
        noBeetles: function () { garden.beetles.clear(true, true); },
        chargePulse: function () { run.pulseCharge = 1; },
        giveCoins: function (amount) { run.coins += amount; showHud(); },
        setBattery: function (value) { run.battery = value; },
        endNight: function () { run.timeLeft = 0; },
    },
};

// The title when the scene is made (Play needs the garden) and the layer has the canvas. WHY the canvas too: a screen
// opened while the layer still waits for it gets no focus (GameUI 0.1.0), so Enter or A on the title did nothing
// before a click or an arrow
const whenReady = function (fn) {
    if (garden && ui.canvas) fn();
    else requestAnimationFrame(function () { whenReady(fn); });
};
whenReady(showTitle);
