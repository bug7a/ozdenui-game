# 6. Her girdi

Katmanın her ekranı fare, dokunma, klavye ve gamepad ile çalışır. Bunun için hiçbir şey yazmazsın. Oyunun kendi
girdisini olduğu gibi tutar. Bu bölüm katmanın neyi aldığını, oyununa neyin kaldığını ve gerisini nasıl
kullanacağını anlatır: girdiye uyan tuş ipuçları, tasarım px'inde bir tıklama, sesler.

## Her ele bir gemi

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Her girdi</title>
    <style>
        body { margin: 0; height: 100vh; display: grid; place-items: center; background: #05070c; }
        canvas { width: min(100vw, 100vh * 16 / 9); aspect-ratio: 16 / 9; touch-action: none; }
    </style>
</head>
<body>
    <canvas id="game" width="1280" height="720"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const ship = { x: 640, y: 360, speed: 420, target: null }; // speed: saniyede px
const keysDown = new Set();
const HINTS = {
    mouse: "Geminin gideceği yere tıkla. Escape duraklatır.",
    touch: "Geminin gideceği yere dokun.",
    keys: "Oklar ya da WASD gemiyi hareket ettirir. Escape duraklatır.",
    pad: "Sol çubuk gemiyi hareket ettirir. Start duraklatır.",
};

// Menüler için kısa bir bip (Web Audio). Tarayıcı ilk tıklamadan ya da ilk tuştan önce hiçbir ses çalmaz.
let audio = null;
const unlockAudio = function () {
    if (!audio) audio = new AudioContext();
};
window.addEventListener("pointerdown", unlockAudio, true);
window.addEventListener("keydown", unlockAudio, true);
const beep = function (frequency) {
    if (!audio) return;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.05, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.1);
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.1);
};

// KATMAN
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "input-chapter" });
ui.pauseMenu();
ui.settings({
    items: [{ type: "slider", key: "speed", text: "Gemi hızı", value: 6, min: 1, max: 10 }],
    onChange: function (key, value) { ship.speed = value * 70; },
});
const hint = ui.hud.text({ corner: "bottom", text: HINTS[ui.inputMode] });
ui.on("input", function (mode) { hint.set(HINTS[mode]); });
ui.on("focus", function () { beep(660); });
ui.on("press", function () { beep(990); });

// TUŞLAR: bir ekran açıkken oyun hiçbir keydown almaz (keyup'lar yine gelir)
window.addEventListener("keydown", function (event) { keysDown.add(event.code); });
window.addEventListener("keyup", function (event) { keysDown.delete(event.code); });
window.addEventListener("blur", function () { keysDown.clear(); });

// İŞARETÇİ: katmanın boş bir yerine basmak canvas'a ulaşır
canvas.addEventListener("pointerdown", function (event) {
    ship.target = ui.toDesign(event.clientX, event.clientY);
});

// KUMANDA: oyun oynanırken onu oyunun kendisi okur (Start katmanındır)
const readStick = function () {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    const pad = pads.find(function (found) { return found && found.mapping === "standard"; });
    if (!pad || ui.isTakingInput()) return { x: 0, y: 0 };
    const deadZone = 0.2;
    return {
        x: (Math.abs(pad.axes[0]) > deadZone) ? pad.axes[0] : 0,
        y: (Math.abs(pad.axes[1]) > deadZone) ? pad.axes[1] : 0,
    };
};

const isDown = function (...codes) {
    return codes.some(function (code) { return keysDown.has(code); });
};

const move = function (seconds) {
    const stick = readStick();
    let dx = stick.x;
    let dy = stick.y;
    if (isDown("ArrowLeft", "KeyA")) dx -= 1;
    if (isDown("ArrowRight", "KeyD")) dx += 1;
    if (isDown("ArrowUp", "KeyW")) dy -= 1;
    if (isDown("ArrowDown", "KeyS")) dy += 1;
    if (dx || dy) ship.target = null; // tuşlar ve çubuk bir tıklamaya baskın gelir
    if (ship.target) {
        const distance = Math.hypot(ship.target.x - ship.x, ship.target.y - ship.y);
        if (distance < 4) ship.target = null;
        else {
            dx = (ship.target.x - ship.x) / distance;
            dy = (ship.target.y - ship.y) / distance;
        }
    }
    ship.x = Math.min(Math.max(ship.x + dx * ship.speed * seconds, 20), 1260);
    ship.y = Math.min(Math.max(ship.y + dy * ship.speed * seconds, 20), 700);
};

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = "#22d3ee";
    context.beginPath();
    context.arc(ship.x, ship.y, 20, 0, Math.PI * 2);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) move(seconds);
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **Döngü** gemiyi yalnızca `ui.isPaused()` false iken hareket ettirir. Duraklatma menüsü ve ayarlar oyunu
  duraklatır.
- **`readStick()`** kumandayı, her oyunun yaptığı gibi tarayıcının Gamepad API'siyle okur. Bir ekran açıkken
  `ui.isTakingInput()` true'dur: o sırada oyunun çubuğu hiçbir şey yapmaz (başlık gibi `pauses: false` olan bir ekran
  oyunu duraklatmaz, bu satır işte orada önemlidir).
- **`canvas.addEventListener("pointerdown", ...)`**: boş bir yere tıklama katmanın içinden geçip canvas'a ulaşır.
  Katmanın bir düğmesine tıklama hiçbir zaman geçmez. `ui.toDesign()` pencerenin bir noktasını tasarım px'ine çevirir:
  burada canvas'ın px'ine, çünkü canvas tasarım boyutundadır.
- **Tuşlar** `keydown` ile bir `Set`'e girer, `keyup` ile ondan çıkar. Bir ekran açıkken katman her keydown'ı tutar,
  ama keyup'ları geçirir: duraklatma açıldığında basılı olan bir tuş, duraklatmadan sonra basılı kalmaz.
- **`ui.on("focus", ...)` ve `ui.on("press", ...)`** odak hareket ettiğinde (bir ok, çubuk) ve bir düğmeye
  basıldığında bir bip çalar.
- **`ui.on("input", ...)`** oyuncu başka bir girdiye geçtiğinde alttaki ipucunu değiştirir. `ui.inputMode` en son
  kullanılan girdidir.

## Kim neyi alır

| Girdi | Oyun oynanırken | Bir ekran açıkken |
|---|---|---|
| Tuşlar | Her tuş oyuna gider. Yalnızca Escape, varsa (`ui.pauseMenu()`) duraklatma ekranını açar. | Katman her keydown'ı tutar. Keyup'lar oyuna gider. |
| Fare, dokunma | Katmanın boş yerleri işaretçiyi geçirir. Bir HUD düğmesine basmak katmanda kalır. | Ekranın örtüsü işaretçiyi tutar, `"transparent"` bir örtü de. |
| Gamepad | Oyun onu okur. Katman yalnızca Start'ı kullanır. | Katman odağı taşır ve basar. Oyun bir şey yapmamalı: `ui.isTakingInput()`'a bak. |

Tuşlar için iki ayrıntı:

- Katman bir ekranın tuşlarını, `window` ve `document`'in **bubble aşamasından** önce durdurur; bu,
  `addEventListener`'ın ve her motorun varsayılanıdır. `window` üzerinde `capture: true` olan bir dinleyici onları yine
  görebilir; böyle bir dinleyiciyi sesin kilidini açmak gibi işlere sakla.
- Arayüze bir basış (`pointerdown`, `mousedown`, `touchstart`, `click`, `dblclick`, `wheel`, `contextmenu`) katmanın
  kökünde durur; böylece dokununca zıplayan bir oyun "Tekrar dene"ye basınca zıplamaz. Hareketler ve bırakmalar
  devam eder: oyunun bir düğmenin üstünde biten bir sürüklemesi yine biter.

## Klavye

| Tuş | Bir ekranda |
|---|---|
| Oklar | Odağı o yöndeki en yakın öğeye taşır. Bir kaydırıcıda, anahtarda ya da seçicide sol ve sağ onun değerini değiştirir. |
| Enter, Boşluk | Odaktaki öğeye basar |
| Escape | Geri: ekran kapanır. `root: true` ya da `back: false` olan bir ekranda ve bir konuşmada hiçbir şey yapmaz. |
| Tab, Shift+Tab | Sonraki ya da önceki öğe, ekranın içinde döner |

Basılı tutulan bir tuş iki kez basmaz: tekrarlanan bir keydown hiçbir zaman bir basış değildir. Yalnızca oklar
tekrarlar. Bir ekran açıldıktan sonraki 200 ms boyunca basışları yok sayar (`GameUI.PRESS_GUARD_MS`): onu açan ve bir
an basılı kalan Enter, ilk öğesini seçmez.

Oyunda basılı tutulan bir tuş ya da yön, üstüne açılan bir ekranın odağını hiç kaydırmaz (gemiyi süren bir ok
duraklatma menüsünde aşağı akmaz); yeni bir basış kaydırır. Oklar, kayan bir listenin gizlediği öğeyi atlar; odaktaki
öğe kendi listesinin içinde görünür olana kadar kaydırılır (sayfanın kendisi hiç kaymaz).

## Gamepad

Bağlı her kumanda, tarayıcının "standard" eşlemesiyle çalışır.

| Düğme (standart eşleme) | Bir ekranda | Oyun oynanırken |
|---|---|---|
| D-pad, sol çubuk | Odağı taşır. Basılı tutulan bir yön 400 ms sonra, ardından her 120 ms'de bir tekrarlar. | Oyunundur |
| A (düğme 0) | Basar, Enter gibi | Oyunundur |
| B (düğme 1) | Geri, Escape gibi | Oyunundur |
| Start (düğme 9) | Duraklatma ekranını kapatır. `root` bir ekranda odaktaki öğeye basar. | Duraklatma ekranını açar |
| Diğer her düğme | Hiçbir şey | Oyunundur |

- Gamepad API güvenli bir sayfa ister: `https://` ya da `http://localhost`. Ağındaki başka bir bilgisayardan
  `http://` ile açılan bir sayfa kumanda alamaz.
- Tarayıcı bir kumandayı sayfaya ancak ilk basıştan sonra gösterir. Oyun sırasında takılan bir kumanda hemen çalışır.
- `ui.on("padconnect", fn)` ve `ui.on("paddisconnect", fn)` bir kumandanın ne zaman gelip gittiğini söyler
  (`fn(gamepad)`).
- Oyun oynanırken son kumanda çıkarılınca duraklatma ekranı açılır. `GameUI.attach()`'te `pauseWhenPadLost: false`
  bunu kapatır.
- `GameUI.attach()`'te `gamepad: false`: katman hiçbir zaman kumanda okumaz.
- Tarayıcı bir kumanda basışını oyuncunun bir tıklaması saymaz. Bu yüzden tam ekran bir kumandadan başlatılamaz:
  katman bir bildirim gösterir ("Tam ekran için tıkla ya da bir tuşa bas").

## Fare ve dokunma

Bir düğme farenin üstüne gelişini (hover) gösterir. Dokunmak tıklamaktır. Ekrandan uzun bir ayarlar listesi tekerlekle
ya da sürükleyerek kayar. Katmanın kökünde `touch-action: manipulation` vardır ve metin seçilmez: telefonda çift
dokunuşla yakınlaşma ve uzun basınca açılan menü olmaz. Canvas'ının kendi dokunması için yine kendi CSS'i gerekir
(yukarıdaki `touch-action: none`; böylece oyundaki bir sürükleme sayfayı kaydırmaz).

## Odak halkası

Odaktaki öğenin bir halkası vardır: 3 px, öğenin dışında, temanın `accent` renginde (7. bölüm). Halka yalnızca bir
tuştan ya da bir kumanda düğmesinden sonra görünür. Bir tıklama ya da dokunma onu gizler, sonraki ok onu geri getirir.
Tam olarak bir halka vardır, katmanınki.

Odak yeni bir ekranın ilk öğesinde ya da `focus: true` olan öğede başlar. Bir ekran kapanınca odak onu açan öğeye
döner. Son ekran kapanınca, ondan önce odağın kimde olduğuna (canvas, sayfa) döner; hiçbir zaman HUD'un bir düğmesine
dönmez.

## Girdiye uyan tuş ipuçları

`ui.inputMode` `"mouse"`, `"touch"`, `"keys"` ya da `"pad"`'dir: en son kullanılan girdi. Oyun oynanırken de kumandayı
takip eder. Başta dokunmatik bir ekranda `"touch"`, değilse `"mouse"`'tur. `"input"` olayı her değişikliği söyler:

```js
const PROMPTS = { mouse: "Başlamak için tıkla", touch: "Başlamak için dokun", keys: "Enter'a bas", pad: "A'ya bas" };
const prompt = ui.hud.text({ corner: "bottom", text: PROMPTS[ui.inputMode] });
ui.on("input", function (mode) { prompt.set(PROMPTS[mode]); });
```

Bir ekranın metni de onu takip edebilir. Verinin bir fonksiyonu her açılışta yeniden sorulur:

```js
ui.menu("help", {
    title: "Nasıl oynanır",
    text: function () { return (ui.inputMode === "pad") ? "Çubuk yürütür, A zıplatır." : "Oklar yürütür, Boşluk zıplatır."; },
    items: ["back"],
});
```

## Bir menü kapanırken basılı kalan tuş ya da düğme

Oyuncu "Devam et"in üstünde Enter'a ya da A'ya basar. Oyun bir sonraki karesinde o tuşu ya da düğmeyi hâlâ basılı
görürdü. Bu yüzden katman bekler: oyun, son ekranı kapatan tuş ya da düğme bırakıldıktan sonra devam eder (en çok
500 ms, `GameUI.RELEASE_WAIT_MS`).

İki alışkanlık bir oyunu duraklatmadan sonra temiz tutar:

```js
// Phaser (scene senin sahnen): duraklatılmış bir sahne hiçbir tuş okumaz, duraklatma sırasında bırakılan bir tuş onda basılı kalırdı
ui.onResume(function () {
    scene.scene.resume();
    scene.input.keyboard.resetKeys();
});
```

```js
// "A şimdi basılı ve önceden basılı değildi" diye davranan bir oyun: devam ederken A'yı basılı say
let wasPadA = false;
ui.onResume(function () { wasPadA = true; });

const readJump = function (pad) {
    const isPadA = pad.buttons[0].pressed;
    const isNewPress = isPadA && !wasPadA;
    wasPadA = isPadA;
    return isNewPress;
};
```

## Oyuncu nereye tıkladı

Katman tasarım px'iyle çalışır (8. bölüm). Oyunun da çoğu zaman öyle: her boyutta gösterilen 1280 x 720'lik bir
canvas. `ui.toDesign(clientX, clientY)` pencerenin bir noktasını tasarım px'ine çevirir; `ui.toScreen(x, y)` geri
çevirir:

```js
canvas.addEventListener("pointerdown", function (event) {
    const point = ui.toDesign(event.clientX, event.clientY);
    console.log("tasarım px:", point.x, point.y);
});
const corner = ui.toScreen(1280, 720); // tasarımın sağ alt köşesi, pencerenin px'inde
console.log(corner.x, corner.y);
```

`fit: "contain"` (letterbox) ile tasarımın dışındaki bir nokta 0'dan küçük ya da tasarım boyutundan büyük bir değer
verir.

## Menüler için sesler

Katman hiçbir ses çalmaz: sesleri sen seçersin. Bu olaylar bunun için yapıldı:

| Olay | Ne zaman | Şunun sesi |
|---|---|---|
| `"focus"` | Odak bir tuşla ya da kumandayla hareket etti (`fn(element)`) | bir tık |
| `"press"` | Bir öğeye basıldı (`fn(item, screen)`) | bir klik |
| `"open"` | Bir ekran açıldı (`fn(screen)`) | bir vuuş |
| `"back"` | Bir ekran Escape, B ya da bir Geri öğesiyle geri gitti (`fn(screen)`) | yumuşak bir klik |
| `"pause"`, `"resume"` | Oyun durur, oyun devam eder | müzik kısılır, açılır |

`ui.on()` dinleyiciyi kaldıran bir fonksiyon döndürür:

```js
const stopTicks = ui.on("focus", function () { tick.play(); });
stopTicks(); // artık tık yok
```

Tarayıcının sesinin kilidini, yukarıdaki program gibi, bir capture dinleyicisinde aç: katman kendi düğmelerine bir
basışı kökünde durdurur, bu yüzden bubble aşamasındaki bir dinleyici "Oyna"ya ilk tıklamayı hiç duymaz.

## Sonraki

[7. bölüm: Görünüm](07-looks.md): iki tema, kendi renklerin, bir yazı tipi, metinler ve dil.
