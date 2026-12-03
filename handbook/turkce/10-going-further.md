# 10. Daha ileri

## Telefon için bir oyun

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>Telefonda</title>
    <style>
        html, body { margin: 0; height: 100%; overflow: hidden; background: #0b1020; }
        canvas { display: block; width: 100vw; height: 100vh; height: 100dvh; touch-action: none; }
    </style>
</head>
<body>
    <canvas id="game"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const ball = { y: 0, speed: 0 }; // y: zeminin üstünde tasarım px'i
const GRAVITY = 2400; // saniyede saniyede tasarım px'i
const JUMP_SPEED = 1000;

// uiScale "auto" (varsayılan): küçük bir ekranda HUD ve ekranlar büyür, böylece parmakla basılabilir
const ui = GameUI.attach(canvas, { width: 1280, height: 720, uiScale: "auto", id: "phone-chapter" });
ui.pauseMenu();
const jumps = ui.hud.counter({ label: "Zıplama" });

const jump = function () {
    if (ball.y > 0) return;
    ball.speed = JUMP_SPEED;
    jumps.add();
};

// Zıpla düğmesi oyuncunun başparmağının olduğu yerde durur
let jumpButton = null;
const placeJumpButton = function (isLeftHanded) {
    if (jumpButton) jumpButton.remove();
    jumpButton = ui.hud.button({ corner: isLeftHanded ? "bottom-left" : "bottom-right", text: "Zıpla", onClick: jump });
};
ui.settings({
    items: [{ type: "toggle", key: "leftHanded", text: "Zıpla düğmesi solda", value: false }],
    onChange: function (key, value) {
        if (key === "leftHanded") placeJumpButton(value);
    },
});

canvas.addEventListener("pointerdown", jump); // oyunun herhangi bir yerine dokunmak da zıplatır
window.addEventListener("keydown", function (event) {
    if (event.code === "Space" && !event.repeat) jump();
});

const fitCanvas = function () {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
};
window.addEventListener("resize", fitCanvas);
fitCanvas();

const draw = function () {
    const pixels = canvas.width / ui.width; // bir tasarım px'indeki canvas px'i
    const ground = ui.height - 120;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(pixels, 0, 0, pixels, 0, 0);
    context.fillStyle = "#1e293b";
    context.fillRect(0, ground, ui.width, 120);
    context.fillStyle = "#22d3ee";
    context.beginPath();
    context.arc(ui.width / 2, ground - 40 - ball.y, 40, 0, Math.PI * 2);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) {
        ball.speed -= GRAVITY * seconds;
        ball.y = Math.max(0, ball.y + ball.speed * seconds);
        if (ball.y === 0) ball.speed = 0;
    }
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **Döngü ve `draw()`** 8. bölümdeki gibi tasarım px'iyle çalışır. Zemin, sahnenin altında, hep 120 tasarım px'i
  yüksekliğindedir.
- **Tuşlar, canvas ve Zıpla düğmesi** hepsi `jump()`'ı çağırır. Düğmeye dokunmak katmanda kalır: iki kez zıplamaz.
- **`placeJumpButton()`** ayar değişince düğmeyi öbür köşede yeniden yapar. `onChange` başta da bir kez çağrılır,
  böylece düğme orada yapılır.
- **`uiScale: "auto"`** varsayılandır; görünsün diye burada yazıldı.
- **`<meta name="viewport">`**'ta `viewport-fit=cover` var: sayfa telefonun bütün ekranını kaplar, çentiğin arkasını
  da; katman da parçalarını onun dışında tutar (aşağıda). Canvas'ta `touch-action: none` var: oyundaki bir sürükleme
  sayfayı kaydırmaz ve yakınlaştırmaz.

## Telefonlar ve uiScale

1280 x 720'lik bir oyun, 844 x 390 CSS px'lik bir telefonda yaklaşık 0.54 ölçekle gösterilir. 52 tasarım px'lik bir
düğme 28 px yüksekliğinde olurdu: bir parmak için çok küçük. `uiScale` parçaları büyütür:

| `uiScale` | Ne |
|---|---|
| `"auto"` (varsayılan) | Küçük bir sahnede HUD'un köşeleri ve ekranların içeriği büyür, böylece 52 tasarım px'lik bir düğme en az 40 CSS px olur. Katsayı `40 / (52 x scale)`, 1 ile 2.5 arasında; içerik sahneye sığmayacaksa daha küçük. Bir bilgisayarda 1'dir. |
| Bir sayı | Her zaman o katsayı (içerik sığmayacaksa yine küçültülür) |
| `1` | Tasarım boyutu: hiçbir şey büyümez |

Bir HUD köşesi kendi köşesinden, bir ekran ortasından, konuşma kutusu alttan büyür. Oyununun görüntüsü değişmez:
yalnızca katman. `ui.hud` içindeki kendi nesnelerin (9. bölüm) büyümez.

Telefon için dört alışkanlık:

- Her eyleme bir düğme ya da bir dokunma ver: telefonda Escape yok. Duraklatma menüsünün HUD'un bir köşesinde Menü
  düğmesi vardır (`button: "top-right"`, varsayılan).
- Geniş bir oyun için ekranı yan tut. Tarayıcı her telefonda ekranın dönüşünü kilitleyemez: başlıkta bir satır
  ("Telefonunu yan çevir") yardımcı olur.
- iPhone'da tam ekran yoktur (tarayıcı onu yalnızca bir videoya verir): `"fullscreen"` öğesi ve satırı orada
  kendilerini gizler.
- Sayfayı ağındaki bir telefonda dene (`http://<bilgisayarın>:8080/`). Gamepad API `https` ya da `localhost` ister,
  ama dokunma ve ekranlar `http`'de de çalışır.

## Güvenli alan

Bir telefonun bir çentiği, yuvarlak köşeleri ve altta bir çubuğu vardır. `<meta name="viewport">`'ta
`viewport-fit=cover` ile tarayıcı sayfaya güvenli alanı söyler, katman da HUD'u, konuşma kutusunu ve ekranları,
sahneyi kapladığı yerde onun dışında tutar. Canvas'ın yine kenarlara kadar gider.

`hudMargin` (varsayılan 24 tasarım px'i) HUD ile sahnenin kenarları arasındaki boşluktur. Güvenli alan buna eklenir.

`viewport-fit=cover` olmadan tarayıcı bütün sayfayı güvenli alanın içinde tutar: çentiğin altında hiçbir şey yoktur,
olması da gerekmez.

## Hız

Katman, bir oyun onun yüzünden hiç kare kaybetmesin diye yapıldı:

- **HUD yalnızca bir değişiklikte yazar.** `set()` göstereceği şeyi (yuvarlanmış sayı, biçimin metni, tasarım
  px'iyle çubuk, %1'lik adımlarla halka) gösterilenle karşılaştırır ve döner. Onu her karede çağır.
- **Ekranlar açılınca yapılır.** Kapalı bir ekranın hiçbir şeyi sayfada değildir. `build` her açılışta çalışır, bu
  yüzden onu nesne yapmakla sınırlı tut; verilerini önceden yükle.
- **Kendine ait tek bir kare.** Katman tek bir `requestAnimationFrame` çalıştırır: kumandaları okur ve canvas'ın
  yerini denetler (her 30 karede bir, `GameUI.RECT_CHECK_FRAMES`). Senin canvas'ına hiçbir zaman çizmez.

Bir Mac'te headless Chrome ile ölçüldü:

| | |
|---|---|
| paket, `game-ui.min.js` | 160 KB, gzip ile yaklaşık 50 KB |
| yüklenmesi | yaklaşık 25 ms |
| `GameUI.attach()` | yaklaşık 10 ms |
| değiştirecek bir şeyi olmayan bir HUD `set()`'i | 1 µs'nin çok altında |
| HUD'u değiştiren bir `set()` | 1 µs'nin altında (tarayıcı onu bir sonraki karesinde çizer) |
| duraklatma menüsünü, ayarları açmak | yaklaşık 1 - 2 ms (ilk seferde 10 ms) |

## Erişilebilirlik

- Her ekran yalnızca klavyeyle ve yalnızca bir kumandayla çalışır.
- Bir ekran, başlığıyla adlandırılan, `aria-modal` olan bir `role="dialog"`'dur; kendi ekranın `label`'ıyla
  adlandırılır.
- Odak yeni bir ekrana girer ve onu açan öğeye geri döner. Tab en üstteki ekranın içinde kalır.
- Bir seçici satırı, metni değeri olan bir `role="slider"`'dır. Bir anahtar satırı adıyla birlikte bir switch'tir.
- Bir bildirim bir `role="status"`'tur: bir ekran okuyucu onu söyler. HUD'un sayıları her değişiklikte okunmaz.
- Konuşma kutusu ekran okuyucuya sayfanın tamamını harf harf değil, bir kerede verir.
- Katmanın kökü kendi dilinin `lang`'ini taşır (7. bölüm).
- İki tema da kontrast kurallarını geçer (7. bölüm). Belirme geçişleri `prefers-reduced-motion` ile durur.
- Her metin düz metindir.

## Bir yapay zekâ asistanıyla

Paketin iki komutu, bir yapay zekâ asistanının (Claude Code, Codex, Cursor, Copilot...) oyununu yazmasına ve
denetlemesine yardım eder.

```
npx ozdenui-game agents
```

ozdenui-game'in bir asistan için kurallarını projendeki `AGENTS.md`'ye yazar: API, kurallar, kaçınılacak hatalar.
Zaten var olan bir dosya kendi her satırını korur: kurallar iki işaretin arasına girer ve sonraki çalıştırma yalnızca
o kısmı yeniden yazar. `npx ozdenui-game agents CLAUDE.md` `CLAUDE.md`'ye yazar (Claude Code onu okur). `--print` o
kısmı yazmak yerine ekrana basar. Paketi güncelledikten sonra onu yeniden çalıştır.

```
npx ozdenui-game look index.html shot.png --press Escape --click "Ayarlar"
```

Sayfayı headless bir Chrome'da (ya da Edge'de, Chromium'da) açar, basışları sırasıyla yapar, bir resim kaydeder ve
konsoldaki her hatayı ve uyarıyı geldiği satırla yazar. Sonra "the layer: found" ya da "not found" yazar. Sayfada bir
hata olduysa ya da katman yoksa çıkış kodu 1'dir. Böylece bir asistan yaptığını görebilir; sen de görebilirsin.

| Seçenek | Ne |
|---|---|
| `--size 1280x720` | Pencerenin boyutu |
| `--wait 1` | Yüklemeden sonraki saniyeler |
| `--press <key>` | Bir tuş: `Escape`, `Enter`, `Space`, `ArrowDown`, `Tab`, bir harf... İstediğin kadar, sırayla. |
| `--click "<text>"` | O metni gösterene tıklar (önce katman) |
| `--pad <button>` | Sahte bir gamepad'in bir basışı: `a`, `b`, `start`, `up`, `down`, `left`, `right` |
| `--theme light` | Adrese `?theme=light` ekler |
| `--mobile` | Bir telefon: 390 x 844, dokunma, cihaz ölçeği 3 |

`look`, Node 18 ya da daha yenisini ve bilgisayarda bir Chrome, Edge ya da Chromium ister (`CHROME_PATH` başka birini
gösterir). Başlarken duran bir Chrome (Docker ya da WSL'de sandbox'ı) bir kez daha `--no-sandbox` ile açılır ve bir
satır bunu söyler. Bir sayfa adresi de çalışır: `npx ozdenui-game look https://example.com/my-game/`.

## basic.js ile yapılmış bir oyun

Paket kendi basic.js'ini, içine kapalı olarak taşır: sayfan onu hiç görmez. basic.js ile yapılmış bir oyunun kendi
basic.js'i vardır ve `dist/game-ui-layer.js` onsuz katmandır. Önce basic.js'i (v26.11.10 ya da daha yenisi) ve
OzdenUI'nin üç bileşenini yükle:

```html
<link rel="stylesheet" href="basic/basic.css">
<script src="basic/basic.js"></script>
<script src="comp/smart-button.js"></script>
<script src="comp/slider.js"></script>
<script src="comp/toggle.js"></script>
<script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui-layer.js"></script>
```

Sonra katmanı, basic.js'in sayfa hazır olunca çağırdığı `start()`'ta bağla:

```js
const start = function () {
    const ui = GameUI.attach("#game", { width: 1280, height: 720, id: "my-basic-game" });
    ui.pauseMenu();
};
```

Orada `GameUI.bundled` `false`'tur ve `GameUI.kit` senin sayfanın nesnelerini verir. Gerisi aynıdır.

## v0.1'in sınırları

Bu sürümde olmayanlar:

- tuşları ve kumanda düğmelerini değiştiren bir ekran
- sürükle bırak ile bir envanter
- 3B bir dünyanın nesnelerini takip eden etiketler
- dokunmatik için sanal bir joystick
- bir piksel sanatı (pixel art) teması ve tuş ipuçlarında kumanda düğmelerinin resimleri ("A'ya bas"ı metin olarak yaz)
- temanın oyun sırasında değişmesi (attach sırasında seçilir)
- bir sayfada birden fazla katman (ikinci bir `GameUI.attach()` birincisini ayırır)

Hazır metinler İngilizce ve Türkçedir; başka bir dil birkaç satırdır (7. bölüm).

Katman Gamepad API'nin "standard" eşlemesini tarayıcının verdiği gibi okur. Testler sahte bir kumanda kullanır; v0.1
Windows 11'de Chrome'da bir Xbox Wireless Controller ile denendi, her gerçek kumandayla denenmedi. Tarayıcının "standard" eşlemeyle vermediği bir kumandanın düğmeleri başka bir
sıradadır: orada A, B ve Start başka düğmeler olabilir.

## Bir hatayı bulmak

Tarayıcının konsolunu aç (F12). Katman her hatayı oraya, sözlerle ve bir kez yazar. Mesajları İngilizcedir.

**Bir uyarı**, katmanın bilmediği bir ad ya da değerdir. Katman varsayılanla devam eder:

```
GameUI: ui.menu("title"): "titel" is not an option (title?)
GameUI: GameUI.attach(): "colours" is not an option (colors?)
GameUI: ui.menu("title"): the item "settings" is hidden: there is no settings screen (ui.settings() makes one)
GameUI: ui.hud.counter(): the corner "top-right" has a part "Score" already: call ui.hud.clear() before the HUD is made again (Ex: a new run of the game)
```

**Kodunu durduran bir hata**, katmanı bozacak bir değerdir: var olmayan bir ekran, anahtarı olmayan bir ayarlar
satırı, eksik bir hedef:

```
GameUI: ui.open(): there is no screen "shpo" (ui.screen() makes one)
GameUI.attach(): the target is undefined: pass the game object or a function that returns the canvas (game.canvas is undefined right after new Phaser.Game(); pass game)
```

**Senin fonksiyonundaki bir hata** (bir olay, bir `onClick`, `onChange`, `build`), yeri adıyla söyleyen bir
`console.error`'dur. Katman kendi adımını bitirir, bu yüzden `onPause`'taki bir hata oyunu hiçbir zaman yarı
duraklatılmış bırakmaz. `build`'deki bir hata o ekranı kapatır.

```
GameUI: the "pause" event: Cannot read properties of undefined (reading 'pause')
GameUI: ui.screen("shop"): build: offers is not defined
```

Birincisi, `ui.onPause(function () { this.scene.pause(); })` içindeki olağan `this` hatasıdır: sahneni bir
değişkende tut (8. bölüm).

Bakılacak üç yer daha:

- `ui.top()` en üstteki ekran ve verisidir; `ui.pauseReasons()` oyunun neden duraklatıldığını söyler (`"screen"`,
  `"hidden"` ya da `ui.pause(reason)` ile verdiğin kendi bir nedenin).
- `ui.isTakingInput()` katmanın şu anda tuşları tutup tutmadığını söyler.
- `npx ozdenui-game look` (yukarıda) aynı uyarıları ve hataları bir tarayıcı penceresi olmadan yazar.

[Örnekler](https://github.com/bug7a/ozdenui-game/tree/main/examples) kendi denetimlerini geçen eksiksiz oyunlardır:
kodun çalışmadığında onu onlarınkinin yanına koy.
