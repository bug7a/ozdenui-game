# 8. Motorlar

Katman oyunundan tek bir şey ister: oyunun çizdiği element. Bu elementin sayfadaki dikdörtgenini izler ve motordan
başka hiçbir şey istemez. Bu bölüm dört olağan yolu, katmanın tasarım boyutunu ve bir oyunun sonra nereye gittiğini
gösterir: bir masaüstü sürümü ve itch.io.

## Her biçimde bir canvas

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Her biçim</title>
    <style>
        html, body { margin: 0; height: 100%; overflow: hidden; background: #0b1020; }
        canvas { display: block; width: 100vw; height: 100vh; }
    </style>
</head>
<body>
    <canvas id="game"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const DESIGN = { width: 1280, height: 720 };
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
let angle = 0;

// fit "expand" (varsayılan): 1280 x 720 pencereye sığar, öbür kenar büyür
const ui = GameUI.attach(canvas, { width: DESIGN.width, height: DESIGN.height, id: "engines-chapter" });
ui.pauseMenu();
ui.hud.counter({ corner: "top-left", label: "Puan", value: 120 });
ui.hud.bar({ corner: "bottom-right", label: "Yakıt", value: 70 });
const sizeText = ui.hud.text({ corner: "bottom-left", text: "" });

// Canvas cihaz px'inde (her ekranda keskin)
const fitCanvas = function () {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
};
window.addEventListener("resize", fitCanvas);
fitCanvas();

const showSize = function () {
    sizeText.set("Sahne: " + Math.round(ui.width) + " x " + Math.round(ui.height) + " tasarım px'i");
};
ui.on("resize", showSize);
showSize();

// Oyun da tasarım px'iyle çizer: bir tasarım px'i, canvas'ın canvas.width / ui.width px'idir
const draw = function () {
    const pixels = canvas.width / ui.width;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(pixels, 0, 0, pixels, 0, 0);
    // Sahnenin ortasında tasarım boyutu: pencere hangi biçimde olursa olsun görünen kısım
    context.strokeStyle = "rgba(255, 255, 255, 0.25)";
    context.lineWidth = 2;
    context.strokeRect((ui.width - DESIGN.width) / 2, (ui.height - DESIGN.height) / 2, DESIGN.width, DESIGN.height);
    context.fillStyle = "#22d3ee";
    context.beginPath();
    context.arc(ui.width / 2 + Math.cos(angle) * 200, ui.height / 2 + Math.sin(angle) * 200, 24, 0, Math.PI * 2);
    context.fill();
};

const frame = function () {
    if (!ui.isPaused()) angle += 0.02;
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Pencereyi genişlet, sonra yüksekliğini artır. HUD pencerenin köşelerinde kalır ve 1280 x 720'lik çerçeve ortada bütün olarak
kalır.

Aşağıdan yukarı oku:

- **`draw()`** katman gibi tasarım px'iyle çalışır: `canvas.width / ui.width`, bir tasarım px'indeki canvas px'i
  sayısıdır. Çerçeve tasarım boyutudur; çevresindeki sahne, daha geniş ya da daha uzun bir pencerenin eklediği
  kısımdır.
- **`ui.on("resize", showSize)`**: sahnenin tasarım px'indeki boyutu değişti. `ui.width` ve `ui.height` sahnenin şu
  anki boyutudur.
- **`fitCanvas()`** canvas'a ekranın gösterdiği kadar piksel verir. Katman bununla ilgilenmez: canvas'ın piksellerini
  değil, sayfadaki dikdörtgenini izler.
- **`GameUI.attach(canvas, { width: 1280, height: 720 })`**: tasarım boyutu. Arayüzün her boyutu bu px'lerledir.

## Hedef

`GameUI.attach(target, options)` oyununun elementini şu biçimlerden birinde alır:

| Hedef | Örnek | Ne zaman |
|---|---|---|
| Bir element | `GameUI.attach(canvas)` | Senin yaptığın bir canvas, oyunun bir `<div>`'i |
| Bir CSS seçicisi | `GameUI.attach("#game")` | Element HTML'de |
| Bir fonksiyon | `GameUI.attach(function () { return game.canvas; })` | Element sonra gelir |
| Bir motor nesnesi | `GameUI.attach(game)`, `GameUI.attach(app)`, `GameUI.attach(renderer)` | Bir Phaser oyunu, bir PixiJS uygulaması, bir three.js renderer'ı |

Bir seçici, bir fonksiyon ya da bir motor nesnesi, bir element verene kadar her karede yeniden sorulur. O zamana
kadar katman gizlidir, ama ekranları ve HUD'u şimdiden yapabilirsin. `undefined` ya da `null` hemen hata fırlatır:
olağan hata, `new Phaser.Game()`'in hemen ardından `GameUI.attach(game.canvas)` yazmaktır.

Katman, element hareket ettiğinde ya da boyutu değiştiğinde (pencere boyutu, kaydırma, tam ekran) onu takip eder.
Onu kodla taşıdıktan sonra `ui.place()` onu hemen yeniden ölçer.

| Motor | Hedef | `ui.onPause` | `ui.onResume` |
|---|---|---|---|
| Phaser 3, 4 | `game` | `scene.scene.pause()` | `scene.scene.resume()` ve `scene.input.keyboard.resetKeys()` |
| PixiJS 8 | `app` (`await app.init()`'ten önce ya da sonra) | `app.ticker.stop()` | `app.ticker.start()` |
| three.js | `renderer.domElement` ya da `renderer` | `renderer.setAnimationLoop(null)` | `renderer.setAnimationLoop(draw)` |
| Düz bir canvas | canvas | döngün `ui.isPaused()`'a sorar | |

## Phaser

```js
let play = null; // sahne, Phaser onu yaptığında

class PlayScene extends Phaser.Scene {
    create() {
        play = this;
        // ... senin oyunun
    }
}

const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: 1280,
    height: 720,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: PlayScene,
});

// game.canvas değil, oyun nesnesi: Phaser canvas'ını sayfa hazır olunca yapar
const ui = GameUI.attach(game, { width: 1280, height: 720, id: "my-phaser-game" });
ui.onPause(function () {
    if (play) play.scene.pause();
});
ui.onResume(function () {
    if (!play) return;
    play.scene.resume();
    play.input.keyboard.resetKeys(); // duraklatma sırasında bırakılan bir tuş basılı kalmamalı
});
ui.pauseMenu();
```

- **Canvas'ın zamanı.** Klasik bir `<script>`'te Phaser canvas'ını sayfa hazır olunca (`DOMContentLoaded`) yapar.
  `new Phaser.Game()`'in hemen ardından `game.canvas` hâlâ `undefined`'dır. `game`'i ver: katman canvas orada olana
  kadar her karede ona sorar.
- **`onPause`'ta `this` yok.** `ui.onPause(function () { this.scene.pause(); })` çalışmaz: `this` senin sahnen
  değildir. Sahneyi, yukarıdaki gibi bir değişkende tut.
- **Oyunu değil, sahneyi duraklat.** Duraklatılmış bir sahne update'ini, fiziğini, tween'lerini ve zamanlayıcılarını
  durdurur. Katman çalışmaya devam eder: kendi karesi vardır.
- **Boyut.** `Phaser.Scale.FIT` canvas'ı 1280 x 720 biçiminde tutar; `Phaser.Scale.RESIZE` ona pencereyi verir.
  Katman ikisini de takip eder (`fit: "expand"` ile).
- **Tam ekran.** `"fullscreen"` öğesi ve satırı sayfayı tam ekrana alır, katman da onunla gider. Phaser'ın
  `scale.startFullscreen()`'i kendi parent elementini tam ekrana alır; katman o elementin içine taşınır.
- **Kumanda.** Bir ekran açıkken sahnen duraklatılmıştır, bu yüzden hiçbir kumanda okumaz. Oyunu duraklatmayan bir
  ekran (`pauses: false` olan bir başlık), sahnenin kumanda kodundan önce `if (ui.isTakingInput()) return;` ister.

[Glowseed Garden](https://github.com/bug7a/ozdenui-game/tree/main/examples/phaser) örneği, katmanın her parçasıyla
eksiksiz bir Phaser 4 oyunudur: canlı bahçenin üstünde bir başlık, bir görev konuşması, bir HUD, bir dükkân,
kaydedilen ayarlar.

## PixiJS 8

```js
let speed = 5;
const app = new PIXI.Application();
await app.init({ resizeTo: window, background: 0x0b1020, resolution: window.devicePixelRatio, autoDensity: true });
document.body.appendChild(app.canvas);

const ui = GameUI.attach(app, { width: 1280, height: 720, id: "my-pixi-game" });
ui.onPause(function () { app.ticker.stop(); });
ui.onResume(function () { app.ticker.start(); });
ui.pauseMenu();
ui.settings({
    items: [{ type: "slider", key: "speed", text: "Hız", value: 5 }],
    onChange: function (key, value) {
        speed = value;
        if (ui.isPaused()) app.render(); // ticker duruyor: tek bir kare, değişikliği menünün altında gösterir
    },
});
```

- PixiJS 8'in canvas'ı ancak `await app.init()`'ten sonra olur. `GameUI.attach(app)` ondan önce de çalışır: katman
  bekler.
- `resizeTo: window` canvas'a pencereyi verir: `fit: "expand"` (varsayılan) HUD'u köşelerinde tutar.
- Durmuş bir ticker hiçbir şey çizmez. Duraklatma menüsünün altında değiştirilen bir ayar `app.render()`'dan sonra
  görünür.

Örnek: [pixi](https://github.com/bug7a/ozdenui-game/tree/main/examples/pixi), hareket eden şekiller; bir tıklama,
Boşluk ya da A daha fazlasını ekler.

## three.js

Bir modül betiğinde (`<script type="module">`, bir import map ya da bir bundler ile):

```js
import * as THREE from "three";

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);

// Tasarım boyutu; hiçbir zaman renderer.domElement.width değil (pencere çarpı devicePixelRatio)
const ui = GameUI.attach(renderer.domElement, { width: 1280, height: 720, id: "my-three-game" });
const timer = ui.hud.timer({ label: "Süre" });
let seconds = 0;
let lastTime = null;

const draw = function (time) {
    if (lastTime !== null) seconds += (time - lastTime) / 1000;
    lastTime = time;
    timer.set(seconds);
    renderer.render(scene, camera);
};
ui.onPause(function () { renderer.setAnimationLoop(null); });
ui.onResume(function () {
    lastTime = null; // duraklatmanın süresi oyunun süresi değildir
    renderer.setAnimationLoop(draw);
});
renderer.setAnimationLoop(draw);
ui.pauseMenu();
```

- `renderer.domElement`'in ekranın gösterdiği kadar pikseli vardır (Retina bir ekranda 1280 x 720'lik bir pencere
  için 2560 x 1440). Katman onun sayfadaki dikdörtgenini izler, bu yüzden tasarım boyutu 1280 x 720 kalır.
- `GameUI.attach(renderer)` da çalışır: katman onun `domElement`'ini alır.
- `renderer.setAnimationLoop(null)` döngüyü durdurur. Menünün altında son görüntü kalır.

Örnek: [three](https://github.com/bug7a/ozdenui-game/tree/main/examples/three), dönen bir düğüm ve HUD'da bir süre.

## Düz bir canvas

Döngün, bu bölümün başındaki programda olduğu gibi katmana sorar:

```js
const frame = function (now) {
    if (!ui.isPaused()) update(now);
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
```

Görüntü her karede çizilir, bu yüzden menünün altında değiştirilen bir ayar hemen görünür. Örnek:
[star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier), düz bir canvas üzerinde
eksiksiz bir oyun: bir başlık, bir görev konuşması, bir HUD, en iyi puanla bir oyun sonu.

## Tasarım boyutu ve letterbox

`width` ve `height` **tasarım boyutudur**: arayüzünü çizdiğin boyut. Bir düğmenin yüksekliği 52 tasarım px'i, bir
başlığınki 56'dır. Katman tasarım boyutunu elementin üstüne ölçekler. Bunlar canvas'ın pikselleri değildir ve onun
boyutu olmaları da gerekmez: senin düşündüğün boyuttur.

`fit`, elementin biçimi başka olduğunda ne olacağını söyler:

| | `fit: "expand"` (varsayılan) | `fit: "contain"` |
|---|---|---|
| Sahne | Elementin biçimi. Tasarım boyutu ona sığar, öbür kenar büyür. | Tasarım boyutunun biçimi, elementin ortasında |
| Daha geniş bir pencerede | Sahne 1280'den geniştir: HUD gerçek köşelere gider | Yanlarda şeritler (letterbox): sahne 1280 x 720 kalır |
| `ui.width`, `ui.height` | Değişir; `"resize"` olayı söyler | Hep tasarım boyutu |
| Tasarım boyutu | Her biçim olur | Ona canvas'ının biçimini ver |
| Kimin için | Pencereyi kaplayan bir oyun (Phaser RESIZE, PixiJS `resizeTo`, three.js) ve oyunların çoğu | Sabit biçimli bir oyun alanı; HUD şeritlerde değil, alanın üstünde |

`fit: "contain"` ile width ve height canvas'ın piksellerini değil, **biçimini** verir. 4:3 bir oyun:

```js
const ui = GameUI.attach(canvas, { width: 1024, height: 768, fit: "contain" });
```

Element bu biçimden %2'den fazla farklı olduğunda konsol bunu bir kez söyler (`GameUI.ASPECT_TOLERANCE`).

`ui.scale()`, bir tasarım px'inin şu anki CSS px'i cinsinden boyutudur. `ui.toDesign()` ve `ui.toScreen()` noktaları
pencere ile tasarım arasında çevirir (6. bölüm).

## Masaüstü: Electron, Tauri, NW.js

Steam ya da bir masaüstü mağazası için bir oyun, bir penceredeki bir web sayfasıdır. Katman orada web'deki gibi
çalışır. Bilinmesi gereken dört şey:

**Dosyayı oyunla birlikte gönder.** Bir masaüstü oyunu internetsiz başlamalıdır. Paketin `dist/game-ui.min.js`
dosyasını oyununun yanına koy ya da `node_modules`'tan yükle:

```
npm install ozdenui-game
```

```html
<script src="node_modules/ozdenui-game/dist/game-ui.min.js"></script>
```

Bir bundler ile (Vite, webpack, esbuild): `import GameUI from "ozdenui-game";`.

**Content-Security-Policy.** Electron quick start'ının sayfasında `default-src 'self'` vardır: başka bir adresten
(CDN) betik yok, satır içi `<script>` yok, satır içi `<style>` yok, `data:` resim yok. Katmanın bunların hiçbirine
ihtiyacı yok: CSS'i belgenin adopted style sheet'lerine gider. Kendi kodunu bir `.js` dosyasına koy. `nonce`
seçeneği yalnızca adopted style sheet'i olmayan eski bir motor içindir, politikan bir nonce veriyorsa.

**Tam ekran.** `"fullscreen"` öğesi ve satırı sayfanın Fullscreen API'sini kullanır; web görünümünün bunu
yapamadığı yerde kendilerini gizlerler (`ui.fullscreen.isAvailable()`). Bir masaüstü oyunu çoğu zaman bunun yerine
kabuğunun penceresini kullanır. Kendi anahtar satırın bunu yapar:

```js
ui.settings({
    items: [{ type: "toggle", key: "fullWindow", text: "Tam ekran", value: true }],
    onChange: function (key, value) {
        if (key === "fullWindow") window.shell.setFullScreen(value); // Electron ya da Tauri penceresine giden köprün
    },
});
```

Bir "Çık" öğesi pencereyi kapatır: Electron ve NW.js'te `window.close()`, Tauri'de onun pencere API'si.

**Gamepad.** Electron ve NW.js Chromium'dur: Gamepad API oradadır. Tauri sistemin web görünümünü kullanır (Windows'ta
WebView2, Mac'te ve Linux'ta WebKit): gönderdiğin her sistemde bir kumandayı dene.

Kaydedilen veriler (`ui.storage`, ayarlar) uygulamanın `localStorage`'ında yaşar. Bir `id` ver (aşağıda): bir
kurulumun klasörü değişebilir, `id` değişmez.

## itch.io

itch.io'da bir HTML oyunu, kökünde `index.html` olan bir zip'tir. `game-ui.min.js`'i de zip'e koy ya da CDN satırını
tut.

**`id` seçeneği.** itch.io'daki her HTML oyunu aynı origin'de çalışır ve adresi her yüklemede değişir. Katmanın
kaydettiği veriler oyunun `id`'si altındadır. O verilmezse `id` sayfanın başlığıdır: içinde sürüm numarası olan bir
başlık bir sonraki yüklemede ayarları kaybeder. Sabit bir ad ver:

```js
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "moon-garden" });
```

**Çerçeve.** itch.io oyunu başka bir origin'in `<iframe>`'inde gösterir. Chrome böyle bir çerçeveye kumanda verir.
Firefox ancak çerçevede `allow="gamepad"` varsa verir. Oyunu gömen kendi sayfanda bunu tam ekranla birlikte yaz:

```html
<iframe src="https://example.com/my-game/" width="1280" height="720" allow="gamepad; fullscreen"></iframe>
```

itch.io'da çerçeve onlarındır: bir jam bitmeden oyununu orada Firefox'ta dene.

**Tuşlar.** Çerçeve tuşları, oyuncu içine tıkladıktan sonra alır. Oyna düğmesi olan bir başlık ekranı bu tıklamayı
kendiliğinden ister.

**Tam ekran.** Tam ekrana izin vermeyen bir çerçevede "fullscreen" öğesi ve satırı olmaz: kendilerini gizlerler.
itch.io'nun gömme seçeneklerinin kendi tam ekran düğmesi vardır.

## Sonraki

[9. bölüm: Kendi ekranın](09-your-own-screen.md): `ui.screen`, parçalar, basic.js nesneleri, bir dükkân.
