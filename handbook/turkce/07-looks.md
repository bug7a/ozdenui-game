# 7. Görünüm

Katmanın iki teması var: koyu ve açık. Renklerinden herhangi birini, yazı tipini ve her hazır metni ("Devam et",
"Ayarlar", "Geri"...) değiştirebilirsin. Metinler İngilizce ve Türkçe gelir ve oyuncu oyun sırasında dili
değiştirebilir.

## İki dilde açık renkli bir oyun

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Görünüm</title>
    <style>
        body { margin: 0; height: 100vh; display: grid; place-items: center; background: #dfe5ee; }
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
const ball = { x: 640, y: 360, speedX: 300, speedY: 220, bounces: 0 }; // hızlar: saniyede px

// Oyunun metinleri. Katmanın kendi metinleri (Devam et, Ayarlar, Geri...) iki dilde de var.
const WORDS = {
    en: { title: "Moon Garden", play: "Play", language: "Language", bounces: "Bounces", hello: "Good luck!" },
    tr: { title: "Ay Bahçesi", play: "Oyna", language: "Dil", bounces: "Sekme", hello: "Bol şans!" },
};
const say = function (key) {
    return WORDS[ui.language][key];
};

const ui = GameUI.attach(canvas, {
    width: 1280,
    height: 720,
    theme: "light",
    colors: { accent: "#2563EB" }, // ana düğme ve odak halkası; üstündeki metnin rengi kontrasta göre seçilir
    font: "Georgia, 'Times New Roman', serif",
    id: "looks-chapter",
});

// Bir HUD parçası yapıldığı etiketi tutar: yeni dilde yeniden yapılır
let counter = null;
const makeHud = function () {
    if (counter) counter.remove();
    counter = ui.hud.counter({ label: say("bounces"), value: ball.bounces });
};

ui.menu("title", {
    title: function () { return say("title"); },
    items: [
        { text: function () { return say("play"); }, main: true, onClick: function () { ui.hud.notice(say("hello"), { tone: "good" }); } },
        "settings",
    ],
    root: true,
    pauses: false,
});
ui.pauseMenu();
ui.settings({
    items: [
        {
            type: "choice",
            key: "language",
            text: function () { return say("language"); },
            options: [{ value: "en", text: "English" }, { value: "tr", text: "Türkçe" }],
            value: ui.language, // ilk sefer: sayfanın dili (<html lang>)
        },
    ],
    onChange: function (key, value) {
        if (key !== "language" || value === ui.language) return;
        ui.setLanguage(value); // hazır metinler değişir, açık ekranlar yeniden yapılır
        makeHud();
    },
});
makeHud();
ui.open("title");

const move = function (seconds) {
    ball.x += ball.speedX * seconds;
    ball.y += ball.speedY * seconds;
    if (ball.x < 30 || ball.x > 1250) { ball.speedX = -ball.speedX; counter.add(); ball.bounces++; }
    if (ball.y < 30 || ball.y > 690) { ball.speedY = -ball.speedY; counter.add(); ball.bounces++; }
    ball.x = Math.min(Math.max(ball.x, 30), 1250);
    ball.y = Math.min(Math.max(ball.y, 30), 690);
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) move(seconds); // başlık duraklatmaz (pauses: false); duraklatma menüsü duraklatır
    context.fillStyle = "#e8edf5";
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = ui.theme.accent; // katmanın renkleri senin çizimin için de orada
    context.beginPath();
    context.arc(ball.x, ball.y, 30, 0, Math.PI * 2);
    context.fill();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **`ui.theme.accent`**, senin `colors`'ından sonra temanın bir rengidir. Topun rengi odak halkasının rengidir. Top
  başlığın arkasında hareket eder (`pauses: false`) ve duraklatma menüsünün altında durur.
- **Ayarların `onChange`'i** başta kaydedilmiş dille bir kez, sonra her değişiklikte çağrılır. O da
  `ui.setLanguage(value)` çağrısını yapar: hazır metinler değişir (İngilizcede "Settings", "Back") ve açık her ekran
  yeniden yapılır.
- **Fonksiyon olarak verilen metinler** (`title: function () { ... }`) bir ekran yapılırken yeniden sorulur. Böylece
  başlık ve Oyna düğmesi de dili takip eder.
- **`makeHud()`** sayacı yeniden yapar. HUD'un bir etiketi bir metindir, fonksiyon değil: yeni bir dil yeni bir parça
  ister (`remove()`, sonra yapıcı yeniden).
- **`GameUI.attach()`** görünümü seçer: `theme: "light"`, kendine ait bir renk ve bir yazı tipi.

## Koyu ve açık

`GameUI.attach()`'te `theme: "dark"` (varsayılan) ya da `theme: "light"`. Tema attach sırasında seçilir: oyun
sırasında değiştirilemez. Düğmeler OzdenUI'nin SmartButton'larıdır: koyu tema onların `ozdenDark` görünümünü, açık
tema `ozden` görünümünü alır (`GameUI.BUTTON_STYLES`).

## Renkler

`colors` temanın herhangi bir renk anahtarını değiştirir. `ui.theme` senin değişikliklerinden sonra her anahtarı
verir; `GameUI.THEMES.dark` ve `GameUI.THEMES.light` varsayılanları verir.

| Anahtar | Neyi boyar | Koyu | Açık |
|---|---|---|---|
| `text` | Ekranların metni | `#E8EEF5` | `#1A1F29` |
| `textSoft` | Başlığın altındaki satır, HUD'un bir etiketi | `rgba(232, 238, 245, 0.7)` | `rgba(26, 31, 41, 0.72)` |
| `panel` | Ayarların kartı, bir onay sorusu, konuşma kutusu | `rgba(14, 19, 30, 0.94)` | `rgba(255, 255, 255, 0.96)` |
| `panelEdge` | Bir panelin kenarı | `rgba(255, 255, 255, 0.12)` | `rgba(0, 0, 0, 0.12)` |
| `cover` | Oyunun üstündeki bir ekranın örtüsü | `rgba(5, 7, 12, 0.72)` | `rgba(238, 241, 246, 0.72)` |
| `hud` | Bir HUD parçasının altındaki yumuşak zemin | `rgba(8, 12, 20, 0.55)` | `rgba(255, 255, 255, 0.7)` |
| `accent` | Ana düğme, odak halkası, bir kaydırıcı, seçili bir öğe | `#F1C74A` | `#9A6400` |
| `accentText` | Accent üstündeki bir metin | `#17120A` | `#FFFFFF` |
| `good` | Dolu bir çubuk, iyi bir bildirim | `#7FE3B5` | `#1E7F52` |
| `bad` | Azalmış bir çubuk, kötü bir bildirim, bir `danger` düğmesi | `#E8796D` | `#B3261E` |
| `track` | Bir çubuğun ya da halkanın boş kısmı | `rgba(255, 255, 255, 0.14)` | `rgba(0, 0, 0, 0.12)` |
| `button` | Bir düğme | `#2E2E2C` | `#E3E3E3` |
| `buttonText` | Bir düğmenin metni | `rgba(255, 255, 255, 0.85)` | `rgba(0, 0, 0, 0.7)` |

- Her CSS rengi çalışır: `"#4FC3F7"`, `"rgb(79, 195, 247)"`, `"hsl(199 90% 64%)"`, `"tomato"`.
- `accentText` verilmemiş bir `accent`, üstünde hangisi daha iyi okunursa siyah ya da beyaz metin alır.
- İki tema da web'in kontrast kurallarını geçer: panelin üstündeki metin en az 4.5:1, panele karşı accent 3:1 (halka
  görünür). `text`, `panel` ya da `accent`'i değiştirince onları böyle tut.
- Renk anahtarı olmayan bir ad konsolda bir uyarıdır; kastedilmiş olabilecek anahtarı da söyler.
- Bir ekranın kendi örtüsü olabilir: ekranın seçeneklerinde `cover` (`"transparent"`: örtü yok).

```js
const ui = GameUI.attach(canvas, {
    colors: { accent: "#4FC3F7", cover: "rgba(2, 10, 30, 0.8)", hud: "rgba(0, 0, 0, 0.35)" },
});
```

## Kendi yazı tipin

`font`, `font-family`'deki gibi bir CSS yazı tipi ailesidir. Varsayılan, sistemin arayüz yazı tipidir. Bir web yazı
tipini, bir web sayfasının her yazı tipi gibi senin sayfan yüklemelidir: `<head>`'de bir Google Fonts `<link>`'i ya da
CSS'inde bir `@font-face`.

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap">
```

```js
const ui = GameUI.attach(canvas, { font: "'Press Start 2P', monospace" });
```

Yazı tipi yalnızca katmanı değiştirir. Oyununun sayfası ve canvas'ı kendi yazı tiplerini korur.

## Metinler ve dil

Katman kendine ait birkaç metin yazar. `language` onları seçer: `"en"` ya da `"tr"`. Verilmezse katman,
`<html lang>` `tr` ile başlıyorsa `"tr"`'yi, değilse `"en"`'i alır.

| Anahtar | İngilizce | Türkçe | Nerede |
|---|---|---|---|
| `resume` | Resume | Devam et | `"resume"` öğesi |
| `settings` | Settings | Ayarlar | `"settings"` öğesi, ayarların başlığı |
| `back` | Back | Geri | `"back"` öğesi, ayarların sonu |
| `paused` | Paused | Duraklatıldı | Duraklatma menüsünün başlığı |
| `yes`, `no` | Yes, No | Evet, Hayır | `ui.confirm()` |
| `ok` | OK | Tamam | `no: false` ile `ui.confirm()` |
| `on`, `off` | On, Off | Açık, Kapalı | Bir anahtar satırı |
| `fullscreen` | Full screen | Tam ekran | `"fullscreen"` öğesi ve satırı |
| `menu` | Menu | Menü | Duraklatma menüsünün HUD'daki Menü düğmesi |
| `sure` | Are you sure? | Emin misin? | Metni olmayan bir onay sorusu |
| `next` | Next | Devam | Konuşma kutusunun ipucu |
| `fullscreenRefused` | Full screen needs a click or a key | Tam ekran için tıkla ya da bir tuşa bas | Tarayıcı tam ekranı reddettiğinde çıkan bildirim |

`texts` bunlardan herhangi birini değiştirir. `ui.texts` hepsini şu anki halleriyle verir:

```js
const ui = GameUI.attach(canvas, { language: "tr", texts: { resume: "Sürdür", paused: "Bir nefes al" } });
console.log(ui.texts.resume); // "Sürdür"
```

`ui.setLanguage(language, texts)` dili oyun sırasında değiştirir. Açık ekranlar yeniden yapılır: yığın, her ekranın
verisi ve odaktaki öğe kalır. Kendi `texts`'ini onunla yeniden ver; onlar tek bir dile aittir:

```js
ui.setLanguage("tr", { resume: "Devam" });
```

Katmanın kökü kendi dilinin `lang`'ini taşır; böylece bir ekran okuyucu "Devam et"i İngilizce bir sayfada da Türkçe
olarak okur.

### Üçüncü bir dil

`GameUI.TEXTS` her dilin metinlerini tutar. `GameUI.attach()`'ten önce bir dil ekle; dışarıda bıraktığın bir anahtar
İngilizceden gelir:

```js
GameUI.TEXTS.de = {
    resume: "Weiter",
    settings: "Einstellungen",
    back: "Zurück",
    paused: "Pause",
    yes: "Ja",
    no: "Nein",
    on: "An",
    off: "Aus",
    fullscreen: "Vollbild",
    menu: "Menü",
    sure: "Bist du sicher?",
    next: "Weiter",
};
const ui = GameUI.attach(canvas, { language: "de" });
```

`GameUI.TEXTS`'te olmayan bir dil bir uyarıdır ve katman İngilizceyi alır.

## Oyuncunun metinleri

Katmana verdiğin her metin düz metin olarak gösterilir: bir başlık, bir öğe, bir bildirim, konuşmanın bir satırı.
Oyuncunun yazdığı bir ad hiçbir zaman HTML olarak okunmaz; `<b>` ekranda `<b>` olarak kalır. Bir `\n` bir ekranda ve
konuşmada satırı böler (HUD'da değil: onun parçaları tek satırdır).

## Daha az hareket

Bir ekran belirerek gelir (0.15 sn, `GameUI.FADE_SECONDS`), bir bildirim belirir ve kaybolur. Oyuncu sisteminden daha
az hareket istediyse (`prefers-reduced-motion`) bunlar olmaz. Oyunun kendi sarsıntıları ve parlamaları için aynı
soruyu sorabilir:

```js
const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const shakeStrength = isCalm ? 0 : 8;
```

Ayarlardaki bir "Ekran sarsıntısı" anahtarı da seçimi oyuncuya bırakır (3. bölüm).

## Sonraki

[8. bölüm: Motorlar](08-engines.md): Phaser, PixiJS, three.js ve düz bir canvas; tasarım boyutu; masaüstü sürümleri
ve itch.io.
