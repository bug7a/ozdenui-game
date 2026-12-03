# 9. Kendi ekranın

Hazır ekranlar olağan ihtiyaçları karşılar: bir menü, duraklatma, ayarlar, bir soru, bir konuşma. Geri kalanı için
(bir dükkân, bir bölüm seçimi, seçilecek bir gemi) kendi ekranını yaparsın. O da öbürleri gibi bir ekrandır: oyunu
duraklatır, tuşları ve kumandayı alır, Escape ya da B ile geri gider.

## Bir dükkân

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Bir dükkân</title>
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
const player = { coins: 150, levels: { engine: 0, shield: 0 } };
const OFFERS = [
    { key: "engine", name: "Motor", prices: [40, 80, 160] },
    { key: "shield", name: "Kalkan", prices: [60, 120] },
];
let shopLine = "";

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "shop-chapter" });
ui.pauseMenu();
const coins = ui.hud.counter({ label: "Altın", value: player.coins });
ui.hud.button({ corner: "bottom-right", text: "Dükkân", onClick: function () { ui.open("shop", { day: 1 }); } });

// Sonraki seviyenin fiyatı, en üst seviyede null
const priceOf = function (offer) {
    const level = player.levels[offer.key];
    return (level < offer.prices.length) ? offer.prices[level] : null;
};

const offerText = function (offer) {
    const price = priceOf(offer);
    if (price === null) return offer.name + ": en üst seviye";
    return offer.name + " " + (player.levels[offer.key] + 1) + ": " + price + " altın";
};

const buy = function (offer) {
    const price = priceOf(offer);
    if (price === null) return;
    if (player.coins < price) {
        shopLine = "Altının yetmiyor.";
    } else {
        player.coins -= price;
        player.levels[offer.key] += 1;
        shopLine = offer.name + " alındı.";
    }
    coins.set(player.coins);
    ui.refresh(); // yeni fiyatlarla dükkân yeniden; odak aynı düğmede kalır
};

// DÜKKÂN: build, nesnelerini her açılışta ve her ui.refresh()'te yapar
ui.screen("shop", function (box, data) {
    ui.title(data.day + ". günün dükkânı");
    ui.text(shopLine || player.coins + " altının var.");
    OFFERS.forEach(function (offer) {
        ui.button({ text: offerText(offer), width: 420, onClick: function () { buy(offer); } });
    });
    ui.button({ text: "Çık", main: true, width: 420, onClick: function () { ui.close("shop"); } });
}, {
    label: "Dükkân",
    onClose: function () { shopLine = ""; },
});
ui.open("shop", { day: 1 });

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = "#22d3ee";
    context.fillRect(560, 330, 160 + player.levels.engine * 40, 60); // gemi motoruyla birlikte büyür
    requestAnimationFrame(draw);
};
requestAnimationFrame(draw);
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **`ui.open("shop", { day: 1 })`** ekranı verisiyle açar. HUD'daki Dükkân düğmesi onu yeniden açar.
- **`ui.screen("shop", build, options)`** ekrana bir ad ve bir `build(box, data)` fonksiyonu verir. `build` her
  açılışta çalışır, bu yüzden dükkân her zaman o anki altını gösterir.
- **`ui.title()`, `ui.text()`, `ui.button()`** hazır ekranların parçalarıdır. `build`'in içinde ekrana girerler; alt
  alta, ortada, aralarında 16 px.
- **`buy()`'daki `ui.refresh()`** en üstteki ekranı yeniden yapar: yeni fiyatlar, yeni bir satır. Odak oyuncunun
  bastığı düğmede kalır.
- **`onClose`** ekran kapanınca çalışır (Çık, Escape, B): son alışverişin satırı unutulur.

## ui.screen

`ui.screen(name, build, options)` `ui`'yi döndürür. `build(box, data)`:

- `box` ekranın içerik kutusudur: bütün sahneyi kaplayan bir sütun, nesneleri ortada, aralarında 16 px
  (`GameUI.CONTENT_GAP`). `build` çalışırken her parça ve basic.js'in her nesnesi onun içine girer.
- `data`, `ui.open(name, data)`'nın verdiğidir.
- `build`'deki bir hata konsola yazılır ve o ekran kapanır. Oyun devam eder.

Seçenekler:

| Seçenek | Varsayılan | Ne |
|---|---|---|
| `label` | `""` | Ekran okuyucu için adı (hazır ekranlar başlıklarını kullanır) |
| `pauses` | `true` | Açıkken oyunu duraklatır |
| `back` | `true` | Escape ve B onu kapatır. `false`: hiçbir şey yapmazlar. Bir fonksiyon `(box, data)`: çağrılır ve `false` döndürmezse ekran kapanır. |
| `cover` | temanın `cover`'ı | Oyunun üstündeki rengi. `"transparent"`: örtü yok, ama tıklamaları yine tutar. |
| `overlay` | `false` | `true`: altındaki ekran, örtüsünün altında görünür kalır |
| `root` | `false` | Bir başlık ya da oyun sonu için `true`: önce bütün ekranları kapatır; orada Escape ve B hiçbir şey yapmaz |
| `onOpen` | | `(box, data)`, açıldıktan sonra |
| `onClose` | | `(box)`, kapanırken |

Ekranlar bir yığındır. `ui.open(name, data)` en üste bir ekran koyar; zaten açık olan bir ekranı açmak, onun
üstündekileri kapatır. `ui.close()` en üstteki ekranı, `ui.close(name)` o ekranı ve üstündekileri kapatır.
`ui.closeAll()` hepsini kapatır. `ui.top()` en üstteki ekranı verir (`{ name, box, data, options }`),
`ui.isOpen(name)` bir ekranın açık olup olmadığını söyler.

## Parçalar

O anki kutuda, hazır ekranların görünümünde yapılırlar. Her biri kendi nesnesini döndürür.

| Parça | Ne | Döndürdüğü |
|---|---|---|
| `ui.title(text, options)` | Bir başlık, 56 px, kalın | bir Label |
| `ui.text(text, options)` | Bir satır, 22 px, yumuşak renkte | bir Label |
| `ui.button({ text, onClick, width, main, danger })` | Temanın bir düğmesi (340 px genişliğinde) | bir SmartButton |
| `ui.slider({ text, value, min, max, step, format, onChange })` | Bir kaydırıcı satırı | `value` ve `setValue(v)` olan bir satır |
| `ui.toggle({ text, value, onChange })` | Açık / kapalı bir satır | `value` ve `setValue(v)` olan bir satır |
| `ui.choice({ text, options, value, onChange })` | `< Normal >` biçiminde bir satır | `value` ve `setValue(v)` olan bir satır |

- `ui.title()` ve `ui.text()`'in `options`'ı: `fontSize`, `textColor`, `bold`, `textAlign`, `width`, `left`, `top`,
  `css`, `visible`, `opacity`, `position`.
- Bir satırın `onChange(value)`'su oyuncu onu değiştirdiğinde çağrılır. `setValue(v)` onu senin kodundan,
  `onChange` olmadan değiştirir.
- `ui.button()` `onClick(button)`'ı çağırır ve `"press"` olayını gönderir (bir ses, 6. bölüm).
- Parçaları `build`'in içinde yap: dışında girecekleri bir ekran yoktur.

```js
const music = new Audio("music.mp3");
let subtitles = true;
let gameSpeed = "Normal";

ui.screen("options", function () {
    ui.title("Seçenekler");
    const volume = ui.slider({ text: "Ses", value: 7, onChange: function (value) { music.volume = value / 10; } });
    ui.toggle({ text: "Altyazılar", value: true, onChange: function (isOn) { subtitles = isOn; } });
    ui.choice({ text: "Hız", options: ["Yavaş", "Normal", "Hızlı"], value: "Normal", onChange: function (speed) { gameSpeed = speed; } });
    ui.button({ text: "Sonuna kadar", onClick: function () { volume.setValue(10); music.volume = 1; } });
    ui.button({ text: "Tamam", main: true, onClick: function () { ui.close(); } });
}, { label: "Seçenekler" });
```

Kaydedilen değerler ve bir Geri düğmesi `ui.settings()` ile gelir (3. bölüm). Kendi ekranın kendiliğinden hiçbir şey
kaydetmez: `ui.storage.save(key, value)` ve `ui.storage.load(key, fallback)` ihtiyacın olanı saklar.

## basic.js nesneleri

Katman [basic.js](https://bug7a.github.io/basic.js-handbook/) nesneleriyle yapılmıştır. `GameUI.kit` onları,
parçaların çizemediği bir ekran için sana verir: kartlar, bir ızgara, bir resim, serbest bir yerleşim.

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Bir gemi seç</title>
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
const { Box, Label, HGroup, VGroup, endGroup } = GameUI.kit;
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const SHIPS = [
    { name: "Kırlangıç", line: "Hızlı, ince bir gövde", color: "#22d3ee" },
    { name: "Kale", line: "Yavaş, kalın bir gövde", color: "#f472b6" },
    { name: "Meteor", line: "Uzun bir atılma", color: "#fbbf24" },
];
let ship = SHIPS[0];

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "ships-chapter" });
ui.pauseMenu({ items: ["resume", { text: "Gemiyi değiştir", open: "ships" }] });

const choose = function (chosen) {
    ship = chosen;
    ui.closeAll(); // altındaki duraklatma menüsünü de: oyun devam eder
    ui.hud.notice(chosen.name + " hazır", { tone: "good" });
};

// Bir kart: bir resim, iki satır ve katmanın bir düğmesiyle basic.js'in bir sütunu
const makeCard = function (card) {
    const column = VGroup({ width: 300, height: 340, gap: 14, padding: 20, color: ui.theme.panel, round: 16,
        border: 1, borderColor: ui.theme.panelEdge, clipContent: 0 });
    Box({ width: 96, height: 96, round: 48, color: card.color });
    Label({ text: card.name, fontSize: 30, bold: 1, textColor: ui.theme.text });
    Label({ text: card.line, fontSize: 18, textColor: ui.theme.textSoft });
    ui.button({ text: "Seç", width: 200, main: (card === ship), onClick: function () { choose(card); } });
    endGroup();
    return column;
};

ui.screen("ships", function () {
    ui.title("Bir gemi seç");
    HGroup({ hug: 1, gap: 24, clipContent: 0 });
    SHIPS.forEach(makeCard);
    endGroup();
}, { label: "Bir gemi seç", back: false });
ui.open("ships");

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = ship.color;
    context.beginPath();
    context.moveTo(640, 300);
    context.lineTo(690, 420);
    context.lineTo(590, 420);
    context.fill();
    requestAnimationFrame(draw);
};
requestAnimationFrame(draw);
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **`ui.screen("ships", ...)`**: `back: false`, bu yüzden Escape ve B ondan çıkmaz: oyuncu seçmek zorundadır.
  Duraklatma menüsü onu `open: "ships"` ile yeniden açar.
- **`HGroup({ hug: 1, gap: 24 })` ... `endGroup()`** basic.js'in bir satırıdır. İkisinin arasında yapılan nesneler
  onun içine, yan yana girer. `hug: 1` onu kartları kadar büyük yapar.
- **`makeCard()`** bir `VGroup`, yani bir sütun yapar. `round`'u olan bir `Box` resimdir, iki `Label` metinlerdir ve
  `ui.button()` katmanın bir düğmesidir. Oklar, her ekranda olduğu gibi üç düğme arasında gezer.
- **`ui.theme.panel`**, **`ui.theme.text`**: temanın renkleri; böylece kart koyu ve açık temaya uyar.
- **`const { Box, Label, HGroup, VGroup, endGroup } = GameUI.kit;`** nesneleri kitten çıkarır.

Bir ekran için basic.js'in beş kuralı:

- Bir nesne değerlerini bir nesnede alır: `Label({ text: "Merhaba", fontSize: 18 })`. Bir grubun dışında bir yere
  ihtiyacı vardır: `Box(40, 40, 200, 120, { color: "red" })` (left, top, width, height, sonra değerler). Bir grupta
  boyutu yeter.
- `HGroup()` ve `VGroup()` `endGroup()` ile, `startBox()` `endBox()` ile biter. Her başlangıç kendi sonunu ister.
- Bir grup kutusu kadar büyüktür; `hug: 1` onu nesneleri kadar büyük yapar. Bir grup kenarından taşanı keser:
  `clipContent: 0` bir düğmenin odak halkasını onun içinde bütün tutar.
- Bir çağrının döndürdüğünü sakla: `const card = VGroup({ ... })`. basic.js'in `that`'i (son yapılan nesne) senin
  sayfanla paylaşılmaz.
- Bir `Label` `text`'ini HTML olarak okur. Oyuncunun bir metni `plainText`'e girer: `label.plainText = playerName`.

`GameUI.kit`'te şunlar var:

| Ad | Ne |
|---|---|
| `Box`, `startBox` / `endBox` | Bir kutu; başka nesneleri tutan tek nesne |
| `Label` | Bir metin |
| `HGroup`, `VGroup`, `endGroup` | Bir satır, bir sütun (flexbox) |
| `Button`, `Icon`, `Input` | basic.js'in düz nesneleri: bir düğme, bir resim, yazı yazılan bir alan |
| `createIn(box, fn)` | O kutuda nesneler yapar: `fn`, kutu taşıyıcı olarak çalışır |
| `Black(alpha)`, `White(alpha)`, `Alpha(color, alpha)` | Saydamlığı olan renkler |
| `basic` | basic.js'in `basic` nesnesi |
| `SmartButton`, `Slider`, `Toggle` | Kitin bileşenleri; `SmartButtonDefaults`, `SliderDefaults`, `ToggleDefaults` ile (param adları) |

Kumanda ve tuşlar odak alabilen şeylere ulaşır: katmanın düğmeleri, satırlar, bir `SmartButton`, bir `Slider`, bir
`Toggle`. Bir `Box` ya da bir `Label` odak alamaz: oyuncuya her eylem için bir düğme ver.

## HUD'da kendi nesnelerin

`ui.hud`, bütün sahneyi kaplayan, ekranların altındaki bir basic.js kutusudur. `createIn()` kendi nesnelerini tasarım
px'iyle onun içine koyar:

```js
const { Box, createIn } = GameUI.kit;
const minimap = createIn(ui.hud, function () {
    return Box(ui.width - 220, ui.height - 160, 196, 136, { color: ui.theme.hud, round: 10 });
});
ui.on("resize", function (width, height) {
    minimap.left = width - 220;
    minimap.top = height - 160;
});
```

Nesnelerin tıklamaları oyuna geçirir. Telefonda `uiScale` ile büyümezler (10. bölüm): yalnızca HUD yapıcılarının
parçaları büyür.

## GameUI.extend: kendi yapıcın

`GameUI.extend(fn)` her katmana bir şey ekler: `fn(ui, core)` her `GameUI.attach()`'te, katman hazır olduktan sonra
çalışır. Hazır ekranlar, HUD ve konuşma kutusu bu yolla yapılır. Onu `GameUI.attach()`'ten önce çağır.

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Kalpler</title>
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
// Kendine ait bir HUD parçası: ui.hud.hearts({ corner, max, value }) -> { set, value, box, remove }
GameUI.extend(function (ui, core) {
    ui.hud.hearts = function (options) {
        const given = core.check("ui.hud.hearts()", options || {}, ["corner", "max", "value"]);
        const max = given.max || 3;
        const part = ui.hud.text({ corner: given.corner || "top-left", text: "" });
        let value = 0;
        const set = function (hearts) {
            value = Math.max(0, Math.min(max, Math.round(hearts)));
            part.set("♥".repeat(value) + "♡".repeat(max - value));
        };
        set((given.value === undefined) ? max : given.value);
        return {
            set: set,
            get value() { return value; },
            box: part.box,
            remove: function () { part.remove(); },
        };
    };
});

const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "hearts-chapter" });
ui.pauseMenu();
const lives = ui.hud.hearts({ max: 5, value: 3 });

// Canvas'a bir tıklama bir kalbe mal olur; sıfırda kalpler geri gelir
canvas.addEventListener("pointerdown", function () {
    lives.set(lives.value - 1);
    if (lives.value === 0) {
        ui.hud.notice("Kalp kalmadı", { tone: "bad" });
        lives.set(5);
    }
});

context.fillStyle = "#0b1020";
context.fillRect(0, 0, 1280, 720);
    </script>
</body>
</html>
```

- **`core.check(where, given, known)`** seçenek olmayan bir ad için uyarır: `ui.hud.hearts({ maks: 5 })` konsola bir
  kez `GameUI: ui.hud.hearts(): "maks" is not an option (max?)` yazar.
- **Yapıcı, katmanın yapıcılarını kullanır** (`ui.hud.text()`): parçası köşede, temanın zemini üstünde durur ve
  telefonda öbürleri gibi büyür.
- **HUD parçalarının biçiminde bir nesne döndürür**: `set`, `value`, `box`, `remove`.

Bütün bir ekran da bir yapıcı olabilir:

```js
GameUI.extend(function (ui, core) {
    ui.credits = function (lines) {
        ui.screen("credits", function () {
            ui.title("Emeği geçenler");
            lines.forEach(function (line) { ui.text(line); });
            ui.button({ text: core.texts.back, onClick: function () { ui.close("credits"); } });
        }, { label: "Emeği geçenler" });
        return ui;
    };
});
```

`core` bir eklentinin alet çantasıdır:

| Ad | Ne |
|---|---|
| `core.options`, `core.theme`, `core.texts` | `attach()`'in seçenekleri, renkler, hazır metinler |
| `core.check(where, given, known)` | Bilinmeyen her ad için bir kez uyarır; `given`'ı döndürür |
| `core.warn(where, message)`, `core.fail(where, message)` | Bir kez bir uyarı; bir `Error` (`"GameUI: where: message"`) |
| `core.call(where, fn, ...args)` | Oyunun bir fonksiyonunu `try` / `catch` içinde çağırır (bir hata bir `console.error`'dur) |
| `core.value(value, data)` | Bir fonksiyonsa `value(data)`, değilse `value` |
| `core.emit(name, ...args)` | Bir olayın dinleyicilerini çağırır |
| `core.storage`, `core.fullscreen` | `ui.storage`, `ui.fullscreen` ile aynı |
| `core.focus(target)`, `core.focusFirst(box)` | Bir tuşun ya da kumandanın verdiği gibi odak ve halka |
| `core.setPauseScreen(name, when)` | Oyun oynanırken Escape'in ve Start'ın açtığı ekran |
| `core.safeArea`, `core.onPlace(fn)` | Telefonun güvenli alanı, tasarım px'iyle; sahnenin her yeni yerleşiminden sonra bir çağrı |
| `core.after(ms, fn)`, `core.every(ms, fn)`, `core.onDetach(fn)` | `ui.detach()`'in bitirdiği zamanlayıcılar ve bir temizlik |
| `core.make(Component, Defaults, params)` | Her param adını denetledikten sonra kitin bir bileşenini yapar |
| `core.buttonParams(options)` | Temanın görünümünde bir SmartButton'ın parametreleri |
| `core.reducedMotion()`, `core.uiFactor()` | Daha az hareket istendi mi; parçaların şu anki büyütme katsayısı (`uiScale`) |

## Sonraki

[10. bölüm: Daha ileri](10-going-further.md): telefonlar, hız, erişilebilirlik, bir yapay zekâ asistanı, v0.1'in
sınırları, bir hatayı bulmak.
