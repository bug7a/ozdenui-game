# 4. HUD

HUD turun durumunu oyunun üstünde gösterir: gövde, puan, süre, bir bekleme süresi. Parçaları sahnenin köşelerinde,
her resmin üstünde okunan yumuşak bir zeminin üstünde durur.

## Bütün parçalar bir arada

Bir gemi kendi kendine uçuyor. Gövdesi azalır, süre ve puan artar; Boşluk ile ileri atılır.

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>HUD</title>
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
const HULL_MAX = 100;
const HULL_LOSS = 6; // saniyede
const DASH_SECONDS = 3; // bir atılmanın dolması için gereken süre
const POINTS_PER_SECOND = 10;
const ship = { x: 640, time: 0, points: 0, hull: HULL_MAX, charge: 1 };

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "hud-demo" });
ui.pauseMenu(); // onun Menü düğmesi de HUD'un bir parçası: sağ üst

// *** PARÇALAR: bir kez yapılır
const hull = ui.hud.bar({ label: "GÖVDE", max: HULL_MAX }); // sol üst
const clock = ui.hud.timer({ format: "m:ss" }); // üst
const score = ui.hud.counter({ label: "Puan" }); // sağ üst, Menü düğmesinin altında
const dash = ui.hud.ring({ label: "ATILMA" }); // sol alt
ui.hud.text({ corner: "bottom", text: "Boşluk: atılma" });
ui.hud.button({
    corner: "bottom-right",
    text: "Onar",
    onClick: function () {
        ship.hull = HULL_MAX;
        ui.hud.notice("Gövde onarıldı", { tone: "good" });
    },
});

// Bir ekran açıkken bu dinleyici hiçbir tuş almaz: katman onu tutar
window.addEventListener("keydown", function (event) {
    if (event.code !== "Space" || event.repeat || ship.charge < 1) return;
    ship.charge = 0;
    ship.points += 50;
    ui.hud.notice("Atılma! +50");
});

const update = function (seconds) {
    ship.time += seconds;
    ship.points += POINTS_PER_SECOND * seconds;
    ship.hull = Math.max(ship.hull - HULL_LOSS * seconds, 0);
    ship.charge = Math.min(ship.charge + seconds / DASH_SECONDS, 1);
    ship.x = 640 + Math.sin(ship.time) * 440;
    if (ship.hull === 0) {
        ship.hull = HULL_MAX;
        ui.hud.notice("Gövde gitti: yeni bir gemi", { tone: "bad" });
    }
};

// Her karede: bir parça sayfaya yalnızca gösterdiği şey değişince yazar
const updateHud = function () {
    hull.set(ship.hull);
    clock.set(ship.time);
    score.set(Math.floor(ship.points));
    dash.set(ship.charge);
};

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = (ship.charge < 0.2) ? "#ffffff" : "#f1c74a"; // bir atılmanın hemen ardından beyaz
    context.beginPath();
    context.moveTo(ship.x, 330);
    context.lineTo(ship.x + 40, 410);
    context.lineTo(ship.x - 40, 410);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) update(seconds);
    updateHud();
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **`updateHud()`** her karede çalışır ve her parçayı ayarlar. Bir parça göstereceği şeyi gösterdiği şeyle
  karşılaştırır ve sayfaya yalnızca o değişince yazar: süre saniyede bir, çubuk dolgusu tam bir piksel kaydığında.
  Kodunun bir şeyin ne zaman değiştiğini bilmesine gerek yok.
- **`window.addEventListener("keydown", ...)`** oyunun kendi tuşudur. Duraklatma menüsü açıkken tuşları katman tutar,
  böylece menünün altında Boşluk'a basmak bir atılma yapmaz.
- **`ui.hud.notice(text, { tone })`** üstte 1,6 saniye boyunca kısa bir mesaj gösterir. Yeni bir bildirim ekrandakinin
  yerini alır.
- **`ui.hud.button({...})`** tıklama alan tek parçadır (bir de duraklatma menüsünün Menü düğmesi). Başka bir parçaya
  ya da boş bir yere yapılan tıklama oyuna gider.
- **`ui.hud.bar()`, `timer()`, `counter()`, `ring()`, `text()`** parçaları başta, bir kez yapar. Her biri `set()`'i
  olan bir nesne döndürür.

[examples/star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) örneğindeki gemi aynı
HUD'u eksiksiz bir oyunda kullanır.

## Köşeler

```text
top-left              top              top-right
left                                       right
bottom-left          bottom          bottom-right
```

- Her yapıcı bir `corner` alır; her birinin kendi varsayılanı vardır (aşağıda).
- Bir köşenin parçaları üst üste dizilir: üst köşelerde sonraki parça öncekinin altına, alt köşelerde üstüne gelir,
  aralarında 12 px. Yukarıdaki sayaç duraklatma menüsünün Menü düğmesinin altındadır.
- HUD sahnenin kenarlarından 24 tasarım px'i uzak durur (`GameUI.attach`'in `hudMargin` seçeneği) ve telefonda
  çentikten kaçar (10. bölüm).
- Varsayılan `fit: "expand"` ile köşeler, şekli ne olursa olsun canvas'ın köşeleridir.

## Parçalar

| Yapıcı | Köşe | Seçenekler | Döndürdüğü |
|---|---|---|---|
| `ui.hud.bar(o)` | `"top-left"` | `label`, `value` (= `max`), `max` (`100`), `width` (`240`), `color`, `lowColor`, `low` (`0.25`), `showValue` (`true`), `format(value, max)` | `{ set(value), setMax(max), value, max, box, remove() }` |
| `ui.hud.counter(o)` | `"top-right"` | `label`, `value` (`0`), `format(value)` | `{ set(value), add(amount), value, box, remove() }` |
| `ui.hud.timer(o)` | `"top"` | `label`, `value` (saniye, `0`), `format` (`"m:ss"`, `"mm:ss"`, `"s"` ya da bir fonksiyon) | `{ set(seconds), value, box, remove() }` |
| `ui.hud.ring(o)` | `"bottom-left"` | `label`, `value` (`0` ... `1`), `size` (`64`), `color`, `readyColor` | `{ set(value), value, box, remove() }` |
| `ui.hud.text(o)` | `"top-left"` | `text` | `{ set(text), box, remove() }` |
| `ui.hud.button(o)` | `"top-right"` | `text`, `onClick` | `{ box, remove() }` |
| `ui.hud.notice(text, o)` | `"top"` | `time` (`1600` ms), `tone` (`"info"`, `"good"`, `"bad"`) | hiçbir şey |

Her yapıcı `corner` da alır.

- **bar** (çubuk): `max` içinden bir değer. `low`'un altında (`max`'ın bir payı: 0.25 dörtte birdir) temanın `bad`
  rengi olan `lowColor`'ı alır. `showValue: false` yanındaki sayıyı gizler; `format` onu yazar
  (`function (value, max) { return Math.round(value) + " / " + max; }`). `setMax()` en büyük değeri değiştirir (bir
  yükseltme).
- **counter** (sayaç): yuvarlanmış bir sayı. `add()` bir, `add(10)` on ekler. `format` onu yazar: `"x" + value`.
- **timer** (süre): zamanı oyun sayar ve saniye olarak verir; süre parçası yalnızca onu yazar. `"m:ss"` `1:05`,
  `"mm:ss"` `01:05`, `"s"` `65` demektir. Bir fonksiyon onu istediğin gibi yazar. Yukarı saydığı gibi aşağı da sayar:
  kalan saniyeleri ver.
- **ring** (halka): bir şeyin ne kadar dolu olduğu, 0'dan 1'e: bir bekleme süresi, bir dolum. 1'de temanın `good`
  rengi olan `readyColor`'ı alır. % 1'lik adımlarla yeniden çizilir.
- **text** (metin): tek bir satır (HUD'da `\n` yeni satır değildir): kontrollerin bir ipucu, bölümün adı.
- **button** (düğme): fare ve dokunma için. Odağı hiçbir zaman tutmaz, böylece sonraki Boşluk ya da Enter ona değil
  oyuna gider.
- **notice** (bildirim): kendi kendine kaybolan kısa bir mesaj. Bir nesne değildir: sonraki için `ui.hud.notice()`'ı
  yeniden çağır.

HUD'un her metni düz metindir, hiçbir zaman HTML değil.

## Her karede set()

```js
// her karede
hull.set(ship.hull);
clock.set(level.seconds);
dash.set(1 - ship.cooldown / COOLDOWN);
```

HUD böyle kullanılır: döngünde her parça için bir `set()`. Hiçbir şeyi değiştirmeyen bir çağrının maliyeti neredeyse
sıfırdır, bu yüzden "değiştiyse" kodu yazmaya gerek yok. Parçaları bir kez yap; döngüde hiçbir zaman parça yapma.

## Gizlemek, kaldırmak, temizlemek

| Çağrı | Ne yapar |
|---|---|
| `ui.hud.visible = 0` | Bütün HUD'u gizler (`1` gösterir): bir başlık ekranı, bir ara sahne |
| `part.box.visible = 0` | Tek bir parçayı gizler (`box` onun zeminidir, bir basic.js Box'ı) |
| `part.remove()` | Tek bir parçayı HUD'dan kaldırır |
| `ui.hud.clear()` | Her parçayı ve bildirimi kaldırır; duraklatma menüsünün Menü düğmesi kalır |

Parçalarını yeniden yapan yeni bir tur önce `ui.hud.clear()`'ı çağırır. Phaser bir sahneyi (scene) yeniden
başlatınca `create()`'i yeniden çalıştırır: `clear()` olmadan ikinci bir GÖVDE çubuğu ilkinin altına dizilirdi. (Aynı köşede
hâlâ duran bir parçanın etiketiyle yapılan bir parça konsolda bir uyarıdır.)

```js
const startRun = function () {
    ui.hud.clear();
    hull = ui.hud.bar({ label: "GÖVDE" });
    score = ui.hud.counter({ label: "Puan" });
};
```

`ui.hud`, sahnenin üstünde, ekranların altında bir basic.js Box'ıdır: 9. bölüm onun üstüne kendi nesnelerini koyar.

## Sonraki

[5. bölüm: Konuşma kutuları](05-dialogue.md): portreli, sayfalı ve seçenekli bir konuşma.
