# 2. Ekranlar

Ekran, arayüzün oyunun üstündeki bir sayfasıdır: bir başlık, bir duraklatma menüsü, bir oyun sonu, ayarlar. Her
ekranın bir adı vardır. Onu bir kez, başta yaparsın ve oyunun ihtiyacı olduğunda adıyla açarsın.

## Bir başlık, bir tur ve bir oyun sonu

Küçük bir oyun: 10 saniyede daireye olabildiğince çok vur. Bir başlık ekranı, bir duraklatma menüsü ve turun puanını
gösteren bir oyun sonu ekranı var.

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Tık Telaşı</title>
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
const RUN_SECONDS = 10;
const TARGET_RADIUS = 48;
const run = { timeLeft: 0, x: 640, y: 360 };

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "click-rush" });
const score = ui.hud.counter({ label: "Puan" }); // HUD: 4. bölüm
const clock = ui.hud.timer({ format: "s" });

const moveTarget = function () {
    run.x = TARGET_RADIUS + Math.random() * (canvas.width - 2 * TARGET_RADIUS);
    run.y = TARGET_RADIUS + Math.random() * (canvas.height - 2 * TARGET_RADIUS);
};

const startRun = function () {
    run.timeLeft = RUN_SECONDS;
    score.set(0);
    moveTarget();
};

// Bir turun sonu: en iyi puan kaydedilir, oyun sonu ekranı ikisini de verisi olarak alır
const endRun = function () {
    const best = Math.max(score.value, ui.storage.load("best", 0));
    ui.storage.save("best", best);
    ui.open("gameover", { score: score.value, best: best });
};

// *** EKRANLAR: bir kez yapılır, adlarıyla açılır

ui.menu("title", {
    title: "Tık Telaşı",
    text: "10 saniyede daireye olabildiğince çok vur.",
    root: true, // bir başlık: altındaki her ekranı kapatır, burada Escape bir şey yapmaz
    items: [{ text: "Oyna", main: true, onClick: startRun }],
});

ui.menu("gameover", {
    title: "Süre doldu",
    text: function (data) { return "Puan: " + data.score + "   En iyi: " + data.best; },
    root: true,
    items: [
        { text: "Yeniden oyna", main: true, onClick: startRun },
        { text: "Başlık ekranı", open: "title" },
    ],
});

ui.pauseMenu({
    items: ["resume", { text: "Turu bırak", danger: true, confirm: "Bu tur bitsin mi?", open: "title" }],
});

// *** OYUN

// Daireye bir tıklama puan getirir. Arayüze bir tıklama (bir menü, Menü düğmesi) buraya hiç gelmez.
canvas.addEventListener("pointerdown", function (event) {
    if (ui.isPaused()) return;
    const point = ui.toDesign(event.clientX, event.clientY); // tasarım px'i: canvas tasarım boyutunda
    if (Math.hypot(point.x - run.x, point.y - run.y) > TARGET_RADIUS) return;
    score.add();
    moveTarget();
});

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (run.timeLeft === 0) return; // tur yok: başlığın ve oyun sonunun altında daire yok
    context.fillStyle = "#f1c74a";
    context.beginPath();
    context.arc(run.x, run.y, TARGET_RADIUS, 0, Math.PI * 2);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused() && run.timeLeft > 0) {
        run.timeLeft = Math.max(run.timeLeft - seconds, 0);
        if (run.timeLeft === 0) endRun();
    }
    clock.set(run.timeLeft);
    draw();
    requestAnimationFrame(frame);
};

ui.open("title");
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **`ui.open("title")`** sayfa açılınca başlığı açar. O açıkken oyun duraklatılmıştır.
- **Döngü** süreyi yalnızca oyun duraklatılmamışken sayar. 0'da `endRun()` fonksiyonunu çağırır.
- **`ui.toDesign(clientX, clientY)`** pencerenin bir noktasını tasarım px'ine çevirir (6. bölüm). Canvas tasarım
  boyutunda olduğu için bunlar canvas'ın px'leridir de.
- **`ui.pauseMenu({ items: [...] })`**: "Turu bırak" önce sorar (`confirm`), sonra başlığı açar.
- **`endRun()` içindeki `ui.open("gameover", { score, best })`** oyun sonuna **verisini** verir. Onun `text`'i bu
  verinin bir fonksiyonudur ve her açılışta yeniden sorulur.
- **`ui.menu("gameover", {...})`** ve **`ui.menu("title", {...})`** iki ekranı yapar. `root: true` onları yığının
  dibi yapar: birini açmak öbür bütün ekranları kapatır.
- **`{ text: "Oyna", onClick: startRun }`**: `onClick`'i olan bir öğe önce ekranını kapatır, sonra `onClick`'i
  çağırır. Başlık kapanır, oyunu duraklatan bir şey kalmaz, tur başlar: "Oyna" başka hiçbir şeye ihtiyaç duymaz.
- **`ui.storage.load("best", 0)`** ve **`ui.storage.save("best", best)`** en iyi puanı bir sonraki ziyarete saklar,
  oyunun `id`'si altında.

## ui.menu

`ui.menu(name, options)` bir menü yapar: bir başlık, bir satır metin ve bir sütun düğme. `ui` nesnesini döndürür.

| Seçenek | Varsayılan | Ne yapar |
|---|---|---|
| `title` | `""` | Başlık, ya da verinin bir fonksiyonu |
| `text` | `""` | Başlığın altında bir satır (turun puanı), ya da verinin bir fonksiyonu |
| `items` | `[]` | Düğmeler (aşağıda) |
| `width` | `340` | Düğmelerin tasarım px'i cinsinden genişliği; daha uzun bir metin sütunu genişletir, sahnenin en çok % 80'ine kadar |
| `align` | `"center"` | `"center"`, ya da `"left"`: sütun sol üçte birde (oyunun resminin üstünde bir başlık ekranı) |
| `root` | `false` | Bir başlık ya da oyun sonu için `true`: önce yığını kapatır; orada Escape ve B bir şey yapmaz |
| `back` | `true` | Escape ve B'nin ne yaptığı (aşağıda) |
| `cover` | temanınki | Oyunun üstündeki renk; `"transparent"`: oyun görünür, ama yine hiçbir tıklama almaz |
| `overlay` | `false` | `true`: altındaki ekran, örtüsünün altında görünür kalır |
| `pauses` | `true` | Açık kaldığı sürece oyunu duraklatır |
| `onOpen`, `onClose` | | Açılınca (`box`, `data`) ve kapanınca (`box`) çağrılır |

Bir metin her zaman düz metin olarak gösterilir, hiçbir zaman HTML olarak değil, ve hiçbir zaman kesilmez: uzun bir
metin alt satıra geçer.

## Öğeler

Bir öğe bir sözcük ya da bir nesnedir.

| Sözcük | Düğme |
|---|---|
| `"resume"` | Devam et: bu ekranı kapatır |
| `"back"` | Geri: bu ekranı kapatır |
| `"settings"` | Ayarlar: ayarlar ekranını açar (3. bölüm) |
| `"fullscreen"` | Tam ekranı açar ve kapatır; tarayıcının yapamadığı yerde gizlidir (bir iPhone) |

| Anahtar | Ne yapar |
|---|---|
| `text` | Metni, ya da verinin bir fonksiyonu |
| `onClick(data)` | Basılınca çalışır |
| `open` | Bunun üstünde, aynı veriyle açılacak bir ekranın adı |
| `stay` | `true`: ekran `onClick`'ten sonra açık kalır ve yeniden yapılır |
| `confirm` | Önce bir soru: bir metin, `ui.confirm`'ün seçenekleri ya da `true` ("Emin misin?"); öğe yalnızca evet'te çalışır |
| `disabled` | Basılamaz: `true`, ya da verinin bir fonksiyonu |
| `visible` | Görünür: `false` gizler; ya da verinin bir fonksiyonu |
| `main` | Ana eylemin görünüşü |
| `danger` | Tehlike rengi (Çık, Sil) |
| `focus` | Odak onda başlar (yoksa ilk öğede) |

Bir basma ne yapar:

- `open` olmadan `onClick`: ekran kapanır, sonra `onClick` çalışır. "Oyna", "Yeniden başla", "Çık" başka hiçbir şeye
  ihtiyaç duymaz.
- `open`: önce `onClick` çalışır (varsa), sonra `open`'ın adını verdiği ekran bunun üstünde açılır.
- `stay: true`: `onClick` çalışır, ekran açık kalır ve yeniden yapılır, böylece metinleri yeni değerleri gösterir.

Oyuncu alışveriş yaparken açık kalan bir dükkân:

```js
let coins = 120;

ui.menu("shop", {
    title: "Dükkân",
    text: function () { return "Altın: " + coins; },
    items: [
        {
            text: "Kalkan (50 altın)",
            stay: true,
            disabled: function () { return coins < 50; },
            onClick: function () { coins -= 50; },
        },
        "back",
    ],
});

ui.open("shop");
```

Bir menünün fonksiyonları her açılışta, `stay: true` olan bir basmadan sonra, `ui.refresh()`'ten sonra ve üstündeki
bir ekran kapandığında yeniden sorulur.

## Yığın

Ekranlar birbirinin üstünde açılır. En üstteki girdiyi alır; altındakiler bekler.

```js
ui.open("pause");    // yığın: pause
ui.open("settings"); // pause, settings ("settings" öğesi bunu yapar)
ui.back();           // pause: Escape ya da B gibi
ui.close("pause");   // boş: o ekran ve üstündeki her ekran
```

| Çağrı | Ne yapar |
|---|---|
| `ui.open(name, data)` | Bir ekranı verisiyle açar; yığında zaten olan bir ekran en üste geçer. Ekranı döndürür. |
| `ui.close(name)` | O ekranı ve üstündekileri kapatır; ad verilmezse en üsttekini |
| `ui.back()` | En üstteki ekran, Escape'teki gibi geri gider; gittiyse `true` |
| `ui.closeAll()` | Her ekranı kapatır |
| `ui.top()` | En üstteki ekran (`{ name, box, data, options }`), ya da `null` |
| `ui.isOpen(name)` | O ekran açıksa `true`; ad verilmezse herhangi biri |

- Odak yeni bir ekranın ilk öğesine gider. Ekran kapanınca odak onu açan öğeye geri döner.
- En üsttekinin altındaki ekran gizlenir; en üsttekinde `overlay: true` varsa örtünün altında görünür kalır.
- Bir `root` ekran açılınca her ekranı kapatır, arada bir devam olmadan: oyun, oyun sonu ile başlık arasında tek bir
  kare bile çalışmaz.
- Açıldıktan sonraki kısa bir an (200 ms) ekran basmaları yok sayar: onu açmak için basılı tutulan düğme ilk öğesine
  basmaz.

## Escape ve B

Klavyede Escape ve gamepad'de B geri gider: en üstteki ekranı kapatır.

| `back` | Escape ve B |
|---|---|
| `true` (varsayılan) | Ekranı kapatır |
| `false` | Bir şey yapmaz: oyuncu bir öğe seçmek zorundadır |
| bir fonksiyon | `box` ve `data` ile çağrılır; `false` döndürmezse ekran kapanır |

Bir `root` ekranda bir şey yapmazlar ve duraklatma ekranı onun üstünde hiç açılmaz. Oyun oynanırken Escape ve Start
duraklatma ekranını açar.

## ui.confirm

`ui.confirm()` en üstteki ekranın üstünde bir soru sorar. Bir promise döndürür: evet için `true`; hayır, Escape ya da
B için `false`.

```js
const isSold = await ui.confirm({ title: "Gemi satılsın mı?", text: "300 altın alırsın.", yes: "Sat", no: "Kalsın", danger: true });
if (isSold) coins += 300;

await ui.confirm({ text: "Oyun kaydedildi.", no: false }); // tek bir Tamam düğmesi: bir mesaj
```

| Seçenek | Varsayılan | Ne yapar |
|---|---|---|
| `title` | `""` | Başlık |
| `text` | hazır metin (Emin misin?) | Soru |
| `yes` | hazır metin (Evet) | Evet'in metni |
| `no` | hazır metin (Hayır) | Hayır'ın metni; `false`: tek bir Tamam düğmesi |
| `danger` | `false` | Evet tehlike renginde, odak hayır'da başlar |

`ui.confirm("Tur bitsin mi?")` kısa biçimidir. Bir öğedeki `confirm` anahtarı, öğe çalışmadan önce aynısını yapar.
Soru da bir ekrandır (adı `"game-ui-confirm"`): o açıkken oyun duraklatılmış kalır.

## Sonraki

[3. bölüm: Ayarlar](03-settings.md): kaydedilen kaydırıcılar, anahtarlar ve seçiciler.
