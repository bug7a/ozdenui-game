/* Bismillah */

/*

OzdenUI Game Website - Texts - v26.12 (2026-12-02)

The texts of the page in English and Turkish (the same keys). TEXTS.fill(text) writes the facts of CONFIG into
{version}, {size}, {license}.
NOTE: every name of the API here is in ../ozdenui-game/src/game-ui.d.ts with this spelling and does what the text
says (checked 2026-12-02, webpage-game-ui/plan.md): change a text here when the package does a thing in another way.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const TEXTS = {

    en: {

        htmlLang: "en",
        pageTitle: "OzdenUI Game – Gamepad-ready menus, pause and HUD for web games",
        pageDescription: "A layer over the canvas of any web game: title, pause and settings screens, a HUD and dialogue boxes that work with a mouse, touch, a keyboard and a gamepad. One script, no dependencies.",
        languageButton: "TR",
        languageHint: "Türkçe",
        nav: { demo: "Demo", features: "Features", code: "Code", engines: "Engines", start: "Start" },
        navBasicJs: "basic.js",
        navHandbook: "Handbook",
        navComponents: "Components of basic.js",
        menu: "Menu",
        copy: "Copy",
        copied: "The code is copied.",
        copyFailed: "The code could not be copied.",

        // HERO
        heroEyebrow: "v{version} · for every web game",
        heroTitle: "Menus your players can use with a gamepad",
        heroLead: "OzdenUI Game puts a layer over the canvas of your game: title, pause and settings screens, a HUD and dialogue boxes. A mouse, touch, a keyboard and a gamepad work on every screen. One script, no dependencies, any engine.",
        heroPrimary: "Play the demo",
        heroSecondary: "Get started",
        heroFacts: ["Phaser · PixiJS · three.js · canvas", "{size} gzipped", "No dependencies", "{license}"],

        // DEMO
        demoEyebrow: "Play it",
        demoTitle: "Try it with your keys, your mouse or a gamepad",
        demoLead: "Click into the game first. Plug in a controller at any time: the menus follow it.",
        demoFrameTitle: "Star Courier, a demo of OzdenUI Game",
        demoFullScreen: "Open in a new tab",
        demoKeys: [
            { keys: "Arrows · WASD · stick", text: "move" },
            { keys: "Space · A", text: "dash" },
            { keys: "Esc · Start", text: "pause" },
            { keys: "Tap · click", text: "fly there" },
        ],
        demoNote: "Everything over the canvas is OzdenUI Game: the title, the HUD, the briefing, the pause, the settings and the game over screen. The game itself is a plain canvas.",
        demoPhoneNote: "On a phone the demo is small: open it in a new tab and turn the phone sideways.",

        // WHY
        whyEyebrow: "The problem",
        whyTitle: "The menu is the part nobody has time for",
        whyLead: "A jam ends, a deadline comes, and the pause menu is still a TODO. These are the walls web games hit, and what the layer does about them.",
        whyCards: [
            { icon: "keyboard", title: "Keys leak into the game", text: "Press Space on a menu button and the ship jumps too: the UI and the game hear the same keys.", fix: "While a screen is open, the game gets no key." },
            { icon: "gamepad", title: "No gamepad, no Steam Deck", text: "A controller can not click. Without a focus that moves with the D-pad, a web game is a mouse-only game.", fix: "Every screen works with a D-pad, a stick, A and B." },
            { icon: "pause", title: "No pause, no settings", text: "Players ask for the same things again and again: a pause, the volume, full screen.", fix: "Ready pause and settings screens; the settings are saved." },
            { icon: "scale", title: "A scaled canvas breaks clicks", text: "Fit the canvas to the window and a hand-made UI drifts away from its buttons.", fix: "The layer follows the canvas: its size, its letterbox, full screen." },
        ],
        whyFixLabel: "game-ui:",

        // FEATURES
        featuresEyebrow: "What you get",
        featuresTitle: "Everything around the game, ready",
        featuresLead: "The parts every game needs and nobody wants to write again. Each one works with every input.",
        featureCards: [
            { icon: "layers", title: "A layer over your canvas", text: "<code>GameUI.attach(canvas, { width, height })</code> follows the rectangle of the canvas and scales your design size onto it. A click on an empty place still reaches the game." },
            { icon: "stack", title: "A stack of screens", text: "Title, pause, settings, game over, a question. The top one takes the input, Escape and B go back, and the focus comes back where it was." },
            { icon: "gamepad", title: "One navigation for all", text: "A mouse, touch, a keyboard, a gamepad. The arrows go to the nearest button, a held direction repeats, and the focus ring shows only for keys and pads." },
            { icon: "pause", title: "A pause that tells the game", text: "<code>onPause</code> and <code>onResume</code>, with reasons: a menu, a hidden tab. Your loop stops, and no key reaches it." },
            { icon: "menu", title: "Ready screens", text: "<code>ui.menu</code>, <code>ui.pauseMenu</code>, <code>ui.settings</code>, <code>ui.confirm</code>: a screen from a few lines of settings, no basic.js to learn." },
            { icon: "hud", title: "A HUD you set every frame", text: "Bars, counters, a timer, a cooldown ring and notices in the corners. Call <code>set()</code> every frame: a part writes to the page only when what it shows changes." },
            { icon: "chat", title: "Dialogue boxes", text: "A name, a text that types itself and choices for a mouse, keys and a pad. <code>await</code> it: it returns the choice." },
            { icon: "save", title: "Saved settings", text: "Sliders, toggles and choosers, kept for the next visit, with an <code>onChange</code> for your sound. A full screen row where the browser has one (not on an iPhone); the browser keeps that one, so it is not saved." },
            { icon: "theme", title: "Dark and light", text: "Two themes in the look of the components of basic.js; your colors in a few keys." },
        ],

        // INPUT
        inputEyebrow: "Every input",
        inputTitle: "A gamepad is one more keyboard",
        inputLead: "The buttons of the pad become keys, so every control of the layer that works with the keyboard works with a controller too: buttons, sliders, toggles, choosers.",
        inputRows: [
            { input: "D-pad · left stick", action: "Moves the focus to the nearest item; a held direction repeats." },
            { input: "A", action: "Presses the item (Enter)." },
            { input: "B", action: "Goes back (Escape)." },
            { input: "Start", action: "Opens the pause screen, or closes it." },
            { input: "Mouse · touch", action: "Clicks as always. An empty place goes to the game." },
            { input: "Keyboard", action: "Arrows, Tab, Enter, Escape. While a screen is open, the game gets none." },
        ],
        inputNote: "Any pad the browser gives with its standard mapping. A pad can come and go during the game: when the last one goes during play, the game pauses.",

        // CODE
        codeEyebrow: "The code",
        codeTitle: "A few lines to a pause menu",
        codeLead: "Attach the layer to the canvas, tell your loop when to stop, and describe the screens. The layer builds them.",
        codeTabs: { phaser: "Phaser", canvas: "Plain canvas", screens: "Screens", hud: "HUD", dialogue: "Dialogue" },
        codePoints: [
            { title: "No basic.js to learn", text: "The ready screens and the HUD take plain settings. When you want a screen of your own, every object of basic.js is there." },
            { title: "Your engine keeps its loop", text: "The layer only says <code>onPause</code> and <code>onResume</code>. It never touches your scenes, sprites or physics." },
            { title: "One file", text: "basic.js, the components it needs and the layer in one script of {size} gzipped. No build step, no npm needed." },
        ],

        // SCREENS
        screensEyebrow: "Ready screens",
        screensTitle: "The screens of the demo, from the box",
        screensLead: "These are real screens of the demo above, made with the ready parts: your texts, your items, your colors.",
        screenShots: [
            { name: "title", title: "Title", text: "<code>ui.menu</code>: a title and its items." },
            { name: "briefing", title: "Dialogue", text: "<code>ui.dialogue</code>: a speaker, typed text, choices." },
            { name: "play", title: "HUD", text: "<code>ui.hud</code>: a bar, a timer, a score, a cooldown ring." },
            { name: "pause", title: "Pause", text: "<code>ui.pauseMenu</code>: Esc, Start or the Menu button." },
            { name: "settings", title: "Settings", text: "<code>ui.settings</code>: a slider, a toggle, a chooser (saved) and full screen." },
            { name: "gameover", title: "Game over", text: "<code>ui.menu</code> again, with the score of the run." },
        ],

        // ENGINES
        enginesEyebrow: "Any engine",
        enginesTitle: "It sits on top; your engine stays",
        enginesLead: "The layer needs only a canvas. Tell it how your engine stops and goes on.",
        engineCards: [
            { name: "Phaser", note: "A complete example game in the repository.", pause: "scene.scene.pause()", resume: "scene.scene.resume()" },
            { name: "PixiJS", note: "An example in the repository.", pause: "app.ticker.stop()", resume: "app.ticker.start()" },
            { name: "three.js", note: "An example in the repository.", pause: "renderer.setAnimationLoop(null)", resume: "renderer.setAnimationLoop(draw)" },
            { name: "Plain canvas", note: "The demo of this page.", pause: "isPaused = true", resume: "isPaused = false" },
        ],
        enginesPause: "pause",
        enginesResume: "resume",
        enginesShip: "Shipping on Steam with Electron, Tauri or NW.js? The layer is a part of the page, so it goes with it.",

        // FIT
        fitEyebrow: "Where it fits",
        fitHeading: "Made for the menus of web games",
        fitTitle: "A good choice when…",
        fitGood: [
            "You make a web game and want menus, pause and settings without writing them for the tenth time.",
            "Your game should work with a controller: on a TV, on a Steam Deck, on a desktop build.",
            "You make a jam game and have one evening for everything around it.",
        ],
        fitOtherTitle: "Look elsewhere when…",
        fitOther: [
            "The UI must live inside the 3D world (a sign on a wall): draw it with your engine.",
            "Every pixel of the UI must be drawn by the canvas (a pixel-art font in the shader).",
            "You need a screen to change the keys and buttons: it is not in v0.1.",
        ],
        fitNote: "The layer is HTML over the canvas: crisp text at every size, and screen readers can read the menus.",

        // START
        startEyebrow: "Get started",
        startTitle: "Three steps",
        startSteps: [
            { title: "Add the script", text: "One file from the CDN, or the package from npm." },
            { title: "Attach it to your canvas", text: "Give it the size you design for; it scales with the canvas." },
            { title: "Describe the screens", text: "A title, a pause menu, the settings, a HUD. The layer does the rest." },
        ],
        startOr: "or",
        startAgents: "With an AI assistant? In your game's folder, <code>npx ozdenui-game agents</code> writes the rules of the package into its AGENTS.md (<code>npx ozdenui-game agents CLAUDE.md</code> for Claude Code).",
        startDocs: "Read the handbook",
        startDemo: "Play the demo",

        // FOOTER
        footerText: "OzdenUI Game v{version} · {license}.",
        footerMade: "Made with basic.js, like this page.",
        footerHelp: "Developed with the help of Claude Code (Anthropic).",

    },

    tr: {

        htmlLang: "tr",
        pageTitle: "OzdenUI Game – Web oyunları için gamepad'e hazır menüler, duraklatma ve HUD",
        pageDescription: "Her web oyununun canvas'ının üstünde bir katman: fare, dokunma, klavye ve gamepad ile çalışan başlık, duraklatma ve ayarlar ekranları, HUD ve konuşma kutuları. Tek betik, bağımlılık yok.",
        languageButton: "EN",
        languageHint: "English",
        nav: { demo: "Demo", features: "Özellikler", code: "Kod", engines: "Motorlar", start: "Başla" },
        navBasicJs: "basic.js",
        navHandbook: "El kitabı",
        navComponents: "basic.js bileşenleri",
        menu: "Menü",
        copy: "Kopyala",
        copied: "Kod kopyalandı.",
        copyFailed: "Kod kopyalanamadı.",

        // HERO
        heroEyebrow: "v{version} · her web oyunu için",
        heroTitle: "Oyuncularının gamepad ile kullanabileceği menüler",
        heroLead: "OzdenUI Game oyununun canvas'ının üstüne bir katman koyar: başlık, duraklatma ve ayarlar ekranları, HUD ve konuşma kutuları. Her ekranda fare, dokunma, klavye ve gamepad çalışır. Tek betik, bağımlılık yok, her motorla.",
        heroPrimary: "Demoyu oyna",
        heroSecondary: "Başla",
        heroFacts: ["Phaser · PixiJS · three.js · canvas", "gzip ile {size}", "Bağımlılık yok", "{license}"],

        // DEMO
        demoEyebrow: "Oyna",
        demoTitle: "Klavyenle, farenle ya da bir gamepad ile dene",
        demoLead: "Önce oyunun içine tıkla. Bir kumandayı istediğin an tak: menüler onu takip eder.",
        demoFrameTitle: "Yıldız Kuryesi, OzdenUI Game'in bir demosu",
        demoFullScreen: "Yeni sekmede aç",
        demoKeys: [
            { keys: "Oklar · WASD · çubuk", text: "hareket" },
            { keys: "Boşluk · A", text: "atılma" },
            { keys: "Esc · Start", text: "duraklat" },
            { keys: "Dokun · tıkla", text: "oraya uç" },
        ],
        demoNote: "Canvas'ın üstündeki her şey OzdenUI Game: başlık, HUD, görev konuşması, duraklatma, ayarlar ve oyun sonu ekranı. Oyunun kendisi düz bir canvas.",
        demoPhoneNote: "Telefonda demo küçük kalır: yeni sekmede açıp telefonu yan çevir.",

        // WHY
        whyEyebrow: "Sorun",
        whyTitle: "Menü, kimsenin vakti kalmayan kısımdır",
        whyLead: "Jam biter, teslim günü gelir, duraklatma menüsü hâlâ bir TODO'dur. Web oyunlarının çarptığı duvarlar bunlar; katman da her birine şunu yapar.",
        whyCards: [
            { icon: "keyboard", title: "Tuşlar oyuna sızar", text: "Menüdeki bir düğmede Boşluk'a bas, gemi de zıplar: arayüz ve oyun aynı tuşları duyar.", fix: "Bir ekran açıkken oyun hiçbir tuş almaz." },
            { icon: "gamepad", title: "Gamepad yoksa Steam Deck de yok", text: "Kumanda tıklayamaz. D-pad ile gezen bir odak olmadan web oyunu yalnızca fareyle oynanır.", fix: "Her ekran D-pad, çubuk, A ve B ile çalışır." },
            { icon: "pause", title: "Duraklatma yok, ayar yok", text: "Oyuncular hep aynı şeyi ister: duraklatma, ses ayarı, tam ekran.", fix: "Hazır duraklatma ve ayarlar ekranı; ayarlar kaydedilir." },
            { icon: "scale", title: "Ölçeklenen canvas tıklamayı bozar", text: "Canvas'ı pencereye sığdır, elle yazılmış arayüz düğmelerinden kayar.", fix: "Katman canvas'ı izler: boyutu, kenar boşlukları, tam ekranı." },
        ],
        whyFixLabel: "game-ui:",

        // FEATURES
        featuresEyebrow: "Neler var",
        featuresTitle: "Oyunun etrafındaki her şey, hazır",
        featuresLead: "Her oyunun ihtiyaç duyduğu ve kimsenin yeniden yazmak istemediği parçalar. Hepsi her girdiyle çalışır.",
        featureCards: [
            { icon: "layers", title: "Canvas'ın üstünde bir katman", text: "<code>GameUI.attach(canvas, { width, height })</code> canvas'ın dikdörtgenini izler ve tasarım boyutunu onun üstüne ölçekler. Boş bir yere tıklama yine oyuna gider." },
            { icon: "stack", title: "Üst üste ekranlar", text: "Başlık, duraklatma, ayarlar, oyun sonu, bir soru. En üstteki girdiyi alır, Escape ve B geri gider, odak kaldığı yere döner." },
            { icon: "gamepad", title: "Herkes için tek gezinme", text: "Fare, dokunma, klavye, gamepad. Oklar en yakın düğmeye gider, basılı tutulan yön tekrarlar, odak halkası yalnızca tuş ve kumandada görünür." },
            { icon: "pause", title: "Oyuna haber veren duraklatma", text: "Nedenleriyle <code>onPause</code> ve <code>onResume</code>: bir menü, gizlenen sekme. Döngün durur, ona hiçbir tuş ulaşmaz." },
            { icon: "menu", title: "Hazır ekranlar", text: "<code>ui.menu</code>, <code>ui.pauseMenu</code>, <code>ui.settings</code>, <code>ui.confirm</code>: birkaç satır ayardan bir ekran; basic.js öğrenmek gerekmez." },
            { icon: "hud", title: "Her karede verilen bir HUD", text: "Köşelerde çubuklar, sayaçlar, süre, bekleme halkası ve bildirimler. <code>set()</code>'i her karede çağır: bir parça sayfaya yalnızca gösterdiği şey değişince yazar." },
            { icon: "chat", title: "Konuşma kutuları", text: "Bir ad, kendini yazan bir metin ve fare, tuş ve kumanda için seçenekler. <code>await</code> ile bekle: seçimi döndürür." },
            { icon: "save", title: "Kaydedilen ayarlar", text: "Kaydırıcılar, anahtarlar ve seçiciler; bir sonraki ziyarete saklanır, sesin için bir <code>onChange</code> ile. Tarayıcıda varsa bir tam ekran satırı (iPhone'da yok); onu tarayıcı tutar, kaydedilmez." },
            { icon: "theme", title: "Koyu ve açık", text: "basic.js bileşenlerinin görünüşünde iki tema; kendi renklerin birkaç anahtarla." },
        ],

        // INPUT
        inputEyebrow: "Her girdi",
        inputTitle: "Gamepad bir klavye daha",
        inputLead: "Kumandanın düğmeleri tuşa dönüşür; katmanın klavyeyle çalışan her kontrolü kumandayla da çalışır: düğmeler, kaydırıcılar, anahtarlar, seçiciler.",
        inputRows: [
            { input: "D-pad · sol çubuk", action: "Odağı en yakın öğeye taşır; basılı tutulan yön tekrarlar." },
            { input: "A", action: "Öğeye basar (Enter)." },
            { input: "B", action: "Geri gider (Escape)." },
            { input: "Start", action: "Duraklatma ekranını açar ya da kapatır." },
            { input: "Fare · dokunma", action: "Her zamanki gibi tıklar. Boş bir yer oyuna gider." },
            { input: "Klavye", action: "Oklar, Tab, Enter, Escape. Bir ekran açıkken oyun hiçbirini almaz." },
        ],
        inputNote: "Tarayıcının standart eşlemesiyle verdiği her kumanda. Kumanda oyun sırasında takılıp çıkarılabilir: oyun sürerken sonuncusu çıkarsa oyun duraklar.",

        // CODE
        codeEyebrow: "Kod",
        codeTitle: "Birkaç satırda bir duraklatma menüsü",
        codeLead: "Katmanı canvas'a bağla, döngüne ne zaman duracağını söyle ve ekranları tarif et. Katman onları kurar.",
        codeTabs: { phaser: "Phaser", canvas: "Düz canvas", screens: "Ekranlar", hud: "HUD", dialogue: "Konuşma" },
        codePoints: [
            { title: "basic.js öğrenmek gerekmez", text: "Hazır ekranlar ve HUD düz ayarlar alır. Kendi ekranını istediğinde basic.js'in bütün nesneleri elinin altında." },
            { title: "Motorun döngüsü onda kalır", text: "Katman yalnızca <code>onPause</code> ve <code>onResume</code> der. Sahnelerine, sprite'larına, fiziğine dokunmaz." },
            { title: "Tek dosya", text: "basic.js, gereken bileşenler ve katman, gzip ile {size} tek bir betikte. Derleme yok, npm şart değil." },
        ],

        // SCREENS
        screensEyebrow: "Hazır ekranlar",
        screensTitle: "Demonun ekranları, kutudan çıktığı gibi",
        screensLead: "Bunlar yukarıdaki demonun gerçek ekranları, hazır parçalarla yapıldı: senin metinlerin, senin öğelerin, senin renklerin.",
        screenShots: [
            { name: "title", title: "Başlık", text: "<code>ui.menu</code>: bir başlık ve öğeleri." },
            { name: "briefing", title: "Konuşma", text: "<code>ui.dialogue</code>: konuşan, yazılan metin, seçenekler." },
            { name: "play", title: "HUD", text: "<code>ui.hud</code>: çubuk, süre, puan, bekleme halkası." },
            { name: "pause", title: "Duraklatma", text: "<code>ui.pauseMenu</code>: Esc, Start ya da Menü düğmesi." },
            { name: "settings", title: "Ayarlar", text: "<code>ui.settings</code>: bir kaydırıcı, bir anahtar, bir seçici (kaydedilir) ve tam ekran." },
            { name: "gameover", title: "Oyun sonu", text: "Yine <code>ui.menu</code>, turun puanıyla." },
        ],

        // ENGINES
        enginesEyebrow: "Her motor",
        enginesTitle: "Üstte durur; motorun yerinde kalır",
        enginesLead: "Katmanın tek ihtiyacı bir canvas. Motorunun nasıl durup devam ettiğini ona söyle.",
        engineCards: [
            { name: "Phaser", note: "Depoda eksiksiz bir örnek oyun.", pause: "scene.scene.pause()", resume: "scene.scene.resume()" },
            { name: "PixiJS", note: "Depoda bir örnek.", pause: "app.ticker.stop()", resume: "app.ticker.start()" },
            { name: "three.js", note: "Depoda bir örnek.", pause: "renderer.setAnimationLoop(null)", resume: "renderer.setAnimationLoop(draw)" },
            { name: "Düz canvas", note: "Bu sayfanın demosu.", pause: "isPaused = true", resume: "isPaused = false" },
        ],
        enginesPause: "duraklat",
        enginesResume: "devam",
        enginesShip: "Steam'e Electron, Tauri ya da NW.js ile mi çıkıyorsun? Katman sayfanın bir parçası, onunla birlikte gider.",

        // FIT
        fitEyebrow: "Nerede işe yarar",
        fitHeading: "Web oyunlarının menüleri için yapıldı",
        fitTitle: "İyi bir seçim, eğer…",
        fitGood: [
            "Bir web oyunu yapıyorsun ve menüyü, duraklatmayı, ayarları onuncu kez yazmak istemiyorsun.",
            "Oyunun bir kumandayla çalışmalı: televizyonda, Steam Deck'te, masaüstü sürümünde.",
            "Bir jam oyunu yapıyorsun ve etrafındaki her şey için tek bir akşamın var.",
        ],
        fitOtherTitle: "Başka yere bak, eğer…",
        fitOther: [
            "Arayüz 3B dünyanın içinde yaşamalı (duvardaki bir tabela): onu motorunla çiz.",
            "Arayüzün her pikseli canvas'ta çizilmeli (shader'da bir piksel yazı tipi).",
            "Tuşları ve düğmeleri değiştiren bir ekran gerekiyor: v0.1'de yok.",
        ],
        fitNote: "Katman canvas'ın üstünde HTML: her boyutta keskin yazı, ekran okuyucular menüleri okuyabilir.",

        // START
        startEyebrow: "Başla",
        startTitle: "Üç adım",
        startSteps: [
            { title: "Betiği ekle", text: "CDN'den tek bir dosya ya da npm'den paket." },
            { title: "Canvas'ına bağla", text: "Tasarladığın boyutu ver; canvas'la birlikte ölçeklenir." },
            { title: "Ekranları tarif et", text: "Bir başlık, bir duraklatma menüsü, ayarlar, bir HUD. Gerisini katman yapar." },
        ],
        startOr: "ya da",
        startAgents: "Bir yapay zekâ asistanıyla mı çalışıyorsun? Oyununun klasöründe <code>npx ozdenui-game agents</code> paketin kurallarını oradaki AGENTS.md'ye yazar (Claude Code için <code>npx ozdenui-game agents CLAUDE.md</code>).",
        startDocs: "El kitabını oku",
        startDemo: "Demoyu oyna",

        // FOOTER
        footerText: "OzdenUI Game v{version} · {license}.",
        footerMade: "Bu sayfa gibi, basic.js ile yapıldı.",
        footerHelp: "Claude Code'un (Anthropic) yardımıyla geliştirildi.",

    },

};

TEXTS.fill = function (text) {
    return String(text)
        .replace(/\{version\}/g, CONFIG.version)
        .replace(/\{size\}/g, CONFIG.bundleSize)
        .replace(/\{license\}/g, CONFIG.license);
};
