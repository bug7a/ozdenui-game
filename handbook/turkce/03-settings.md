# 3. Ayarlar

`ui.settings()` oyunun ayarlar ekranını yapar: bir sonraki ziyarete saklanan kaydırıcılar, anahtarlar ve seçiciler.
Duraklatma menüsünün "settings" öğesi onu açar.

## Bir ayarlar ekranı

Yine 1. bölümün karesi, üç ayarla: sesinin düzeyi, hızı ve bir iz. Escape'e, sonra Ayarlar'a bas.

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Ayarlar</title>
    <style>
        body { margin: 0; height: 100vh; display: grid; place-items: center; background: #05070c; }
        canvas { width: min(100vw, 100vh * 16 / 9); aspect-ratio: 16 / 9; }
    </style>
</head>
<body>
    <canvas id="game" width="1280" height="720"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const SPEEDS = { slow: 200, normal: 360, fast: 560 }; // saniyede px
const settings = { sound: 5, speed: "normal", trail: false }; // oyunun kullandığı değerler, onChange ayarlar
const square = { x: 100, y: 100, size: 80, directionX: 1, directionY: 0.75 };
let audio = null; // AudioContext, ilk basmada yapılır
let volume = null; // onun GainNode'u: oyunun her sesi ondan geçer

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "settings-demo" });
ui.pauseMenu(); // Devam et ve Ayarlar

// Bir ayarın değeri: şimdi anahtarı olan her satır için bir kez (kaydedilen ya da varsayılan), sonra her değişiklikten sonra
const applySetting = function (key, value) {
    settings[key] = value;
    if (key === "sound" && volume) volume.gain.value = value / 10;
};

const panel = ui.settings({
    items: [
        { type: "heading", text: "Ses" },
        { type: "slider", key: "sound", text: "Ses efektleri", value: 5, format: function (value) { return "%" + value * 10; } },
        { type: "heading", text: "Oyun" },
        { type: "choice", key: "speed", text: "Hız", value: "normal", options: [
            { value: "slow", text: "Yavaş" },
            { value: "normal", text: "Normal" },
            { value: "fast", text: "Hızlı" },
        ] },
        { type: "toggle", key: "trail", text: "İz", value: false },
        { type: "fullscreen" },
        { type: "button", text: "Ayarları sıfırla", confirm: true, onClick: function () { panel.reset(); } },
    ],
    onChange: applySetting,
});

// Basmayı beklemesinin nedeni: tarayıcı sesi yalnızca bir tıklama ya da tuş içinde başlatır (gamepad basması sayılmaz), yoksa uyarır
const unlockAudio = function () {
    if (audio) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    audio = new AudioContext();
    volume = audio.createGain();
    volume.gain.value = settings.sound / 10;
    volume.connect(audio.destination);
};
ui.on("press", unlockAudio); // katmanın bir düğmesine basma

const beep = function () {
    if (!audio) return;
    const tone = audio.createOscillator();
    const fade = audio.createGain();
    tone.frequency.value = 660;
    fade.gain.setValueAtTime(0.3, audio.currentTime);
    fade.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.08);
    tone.connect(fade).connect(volume);
    tone.start();
    tone.stop(audio.currentTime + 0.08);
};

const move = function (seconds) {
    const speed = SPEEDS[settings.speed];
    square.x += square.directionX * speed * seconds;
    square.y += square.directionY * speed * seconds;
    if (square.x < 0 || square.x > canvas.width - square.size) { square.directionX = -square.directionX; beep(); }
    if (square.y < 0 || square.y > canvas.height - square.size) { square.directionY = -square.directionY; beep(); }
    square.x = Math.min(Math.max(square.x, 0), canvas.width - square.size);
    square.y = Math.min(Math.max(square.y, 0), canvas.height - square.size);
};

const draw = function () {
    context.fillStyle = settings.trail ? "rgba(11, 16, 32, 0.15)" : "#0b1020"; // iz: eski kareler yavaşça solar
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#22d3ee";
    context.fillRect(square.x, square.y, square.size, square.size);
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

- **Döngü** her karede `settings.speed` ve `settings.trail` değerlerini okur. Ayarlar ekranına hiç sormaz: değerler
  ona `onChange` ile gelir.
- **`beep()`** tek bir `GainNode` olan `volume` üzerinden çalar. "Ses efektleri" kaydırıcısı onun gain değerini
  ayarlar: ses düzeyi ayarının hepsi bu.
- **`ui.on("press", unlockAudio)`** `AudioContext`'i katmanın bir düğmesine yapılan ilk basmada yapar. Ondan önce
  oyun sessizdir: tarayıcı sesi ancak bir tıklamadan ya da tuştan sonra başlatır.
- **`ui.settings({ items, onChange })`** adı `"settings"` olan ekranı yapar. Satırları aşağıda. Değerleri kendi
  kodundan okumak ve değiştirmek için bir nesne (`panel`) döndürür.
- **`onChange: applySetting`** **başta her kaydırıcı, anahtar ve seçici için bir kez** (kaydedilen değerle, bir şey
  kaydedilmemişse varsayılanla), sonra da **her değişiklikten sonra** çağrılır. Oyunun ayarlarını yüklemek için ayrı
  bir koda ihtiyacı yoktur.
- **`ui.pauseMenu()`** içinde Devam et ve Ayarlar öğeleri var. Ayarlar artık görünür, çünkü bir ayarlar ekranı var.

Kaydırıcıyı oynat, Hızlı'yı seç, sayfayı kapat ve yeniden aç: değerler hâlâ yerinde.

## Satırlar

Her satırın bir `type`'ı vardır. `key`'i olan satırların bir değeri vardır ve o anahtarla kaydedilir.

| Satır | Anahtarlar | Değeri |
|---|---|---|
| `{ type: "slider" }` | `key`, `text`, `value` (`5`), `min` (`0`), `max` (`10`), `step` (`1`), `format(value)` | Bir sayı |
| `{ type: "toggle" }` | `key`, `text`, `value` (`false`) | `true` ya da `false` (`1` ve `0` da kabul edilir) |
| `{ type: "choice" }` | `key`, `text`, `options`, `value` (ilk seçenek) | Seçilen seçeneğin `value`'su |
| `{ type: "fullscreen" }` | `text` (hazır metin: Tam ekran) | Kaydedilmez; tarayıcının yapamadığı yerde gizlidir; `onChange("fullscreen", isOn)` |
| `{ type: "button" }` | `text`, `onClick(data)`, `confirm` | Değeri yok; ekran açık kalır |
| `{ type: "heading" }` | `text` | Bir satır grubunun üstünde küçük bir başlık |

- `format` bir kaydırıcının değerini yazar: `function (value) { return "%" + value * 10; }`.
- Bir seçicinin `options`'ı metinlerdir (`["Kolay", "Zor"]`: metin değerin kendisidir) ya da `{ value, text }`. Onlara
  değer ver: o zaman kaydedilen değer metnin diliyle değişmez.
- Bir `text` bir fonksiyon olabilir; her açılışta sorulur.
- Sahneden uzun bir liste kayar ve odaktaki satır her zaman görünür kalır (tuşlar, gamepad, tekerlek ve sürükleme
  hepsi çalışır).
- Tuşlar ve gamepad: yukarı ve aşağı satırlar arasında gezer; sol ve sağ bir kaydırıcıyı, bir anahtarı ya da bir
  seçiciyi değiştirir.

## Seçenekler

| Seçenek | Varsayılan | Ne yapar |
|---|---|---|
| `items` | `[]` | Satırlar |
| `onChange(key, value)` | | Başta her kaydırıcı, anahtar ve seçici için bir kez, sonra her değişiklikten sonra |
| `title` | hazır metin (Ayarlar) | Ekranın başlığı |
| `save` | `true` | `false`: hiçbir şey kaydedilmez |
| `storageKey` | `"settings"` | Kaydedilen değerlerin anahtarı, oyunun `id`'si altında |
| `backButton` | `true` | Listenin sonunda bir Geri düğmesi |
| `name` | `"settings"` | Ekranın adı (`"settings"` öğesi bu addaki ekranı açar) |

Bir ekran olduğu için `back`, `cover`, `overlay`, `pauses`, `onOpen` ve `onClose` de çalışır (2. bölüm).

## Değerleri okumak ve değiştirmek

`ui.settings()` bir nesne döndürür:

| Çağrı | Ne yapar |
|---|---|
| `panel.get(key)` | Bir satırın değeri |
| `panel.set(key, value)` | Değeri ayarlar: kaydedilir ve `onChange` çağrılır; şimdiki değeri döndürür |
| `panel.values()` | Bütün değerlerin bir kopyası: `{ sound: 5, speed: "normal", trail: false }` |
| `panel.reset()` | Her satırı varsayılanına döndürür (değişen her biri için `onChange`) |
| `panel.name` | Ekranın adı |

```js
if (isFirstVisit) panel.set("speed", "slow");
console.log(panel.get("sound")); // 5
```

`set()` yalnızca satırın alabileceği bir değeri kabul eder. Bir kaydırıcının sayısı en yakın adımına gider; aralığın
dışındaki bir sayı ya da bir seçicinin seçeneklerinden biri olmayan bir değer konsolda bir uyarıdır ve değer olduğu
gibi kalır.

## Kaydedilen değerler

- Değerler `localStorage`'da `game-ui:<id>:settings` altında kaydedilir (`GameUI.attach`'in `id`'si).
- Türü yanlış ya da aralığının dışında kaydedilmiş bir değer (oyununun eski bir sürümünde başka satırlar vardı)
  satırın varsayılanını verir.
- `localStorage` hata fırlatırsa (gizli pencere), değerler o ziyaret boyunca tutulur.
- Tam ekran satırı hiçbir zaman kaydedilmez: her ziyarette ona tarayıcı karar verir.

## Ayarları başka bir ekrandan açmak

`"settings"` sözcüğü ayarlar ekranını herhangi bir menüden açar ve Geri o menüye döner:

```js
ui.menu("title", {
    title: "Uzay Kayaları",
    root: true,
    items: [{ text: "Oyna", main: true, onClick: startGame }, "settings"],
});
```

`{ text: "Seçenekler", open: "settings" }` aynısını kendi metninle yapar.

## Web Audio ile ses düzeyi

Her ses grubu için bir `GainNode`, her biri için bir kaydırıcı:

```js
const audio = new AudioContext(); // oyuncunun bir basmasında (yukarıdaki sayfa bunu unlockAudio içinde yapar)
const music = audio.createGain();
const effects = audio.createGain();
music.connect(audio.destination);
effects.connect(audio.destination);

const applySetting = function (key, value) {
    if (key === "music") music.gain.value = value / 10;
    if (key === "effects") effects.gain.value = value / 10;
};

ui.settings({
    items: [
        { type: "slider", key: "music", text: "Müzik", value: 6 },
        { type: "slider", key: "effects", text: "Ses efektleri", value: 8 },
    ],
    onChange: applySetting,
});
```

Her müzik kaynağını `music`, her efekti `effects` üzerinden çal (`source.connect(effects)`). Bir motorun kendi ses
düzeyi vardır: Phaser'da `game.sound.volume = value / 10`.

[examples/star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) demosunda bir
kaydırıcı, bir anahtar, bir seçici ve tam ekran satırı olan bir ayarlar ekranı var.

## Sonraki

[4. bölüm: HUD](04-hud.md): oyunun üstünde çubuklar, sayaçlar ve süreler.
