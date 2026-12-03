# 1. İlk katman

Katman, oyununun canvas'ının üstüne serilmiş bir HTML tabakasıdır. Oyunun eskisi gibi kendi canvas'ına çizer;
menüler, duraklatma ekranı, HUD ve konuşma kutuları katmandadır.

## Kurulum

Üçünden birini seç:

- **Bir script etiketi** (en hızlısı): tek bir global tanımlar, `GameUI`. `@0.1`, 0.1'in en yeni sürümüdür.

  ```html
  <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
  ```

- **npm**, bundler kullanan bir oyun için (Vite, webpack, esbuild): `npm install ozdenui-game`, sonra

  ```js
  import GameUI from "ozdenui-game";
  ```

  Tipler de onunla gelir (`dist/game-ui.d.ts`): editörün her seçeneği bir satırlık açıklamasıyla gösterir.
- **Dosya**: paketin `dist/game-ui.min.js` dosyasını sayfanın yanına kopyala ve
  `<script src="game-ui.min.js"></script>` ile yükle. İnternetsiz çalışması gereken bir oyun (Electron ile Steam,
  itch.io'da indirilen bir sürüm) bu yolu seçer.

gzip ile yaklaşık 50 KB'tır ve başka hiçbir şeye ihtiyaç duymaz.

## İlk sayfa

Bir kare canvas'ta sekiyor. Katman ona bir duraklatma menüsü ve köşede bir sayı verir.

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Merhaba</title>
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
const square = { x: 100, y: 100, size: 80, speedX: 320, speedY: 240, color: "#22d3ee" }; // hızlar: saniyede px

// Canvas'ın üstündeki katman: 1280 x 720 arayüzün tasarım boyutu
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "hello" });
ui.pauseMenu(); // Escape, gamepad'de Start ya da köşedeki Menü düğmesi onu açar
const bounces = ui.hud.counter({ label: "Sekme" }); // sağ üst köşede bir sayı (4. bölüm)

// Oyuna ne zaman durduğu ve ne zaman devam ettiği söylenir (gerçek bir oyun müziğini burada durdurur)
ui.onPause(function () { square.color = "#64748b"; });
ui.onResume(function () { square.color = "#22d3ee"; });

const move = function (seconds) {
    square.x += square.speedX * seconds;
    square.y += square.speedY * seconds;
    if (square.x < 0 || square.x > canvas.width - square.size) { square.speedX = -square.speedX; bounces.add(); }
    if (square.y < 0 || square.y > canvas.height - square.size) { square.speedY = -square.speedY; bounces.add(); }
    square.x = Math.min(Math.max(square.x, 0), canvas.width - square.size);
    square.y = Math.min(Math.max(square.y, 0), canvas.height - square.size);
};

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = square.color;
    context.fillRect(square.x, square.y, square.size, square.size);
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05); // bir takılma kareyi dışarı fırlatmasın
    lastTime = now;
    if (!ui.isPaused()) move(seconds); // bir ekran açık: oyun yerinde durur, görüntü kalır
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Escape'e bas: menü açılır, kare durur ve griye döner. Yeniden Escape'e ya da Devam et'e bas.

Aşağıdan yukarı oku:

- **`requestAnimationFrame(frame)`** eskisi gibi oyun döngündür. Katman senin kodunu hiçbir zaman her karede
  çalıştırmaz; kendi işini yapar ve döngüyü sana bırakır.
- **`if (!ui.isPaused()) move(seconds)`** bir ekran açıkken oyunu durdurur. Döngü çizmeye devam eder, böylece oyunun
  görüntüsü menünün altında kalır.
- **`ui.onPause(fn)`** ve **`ui.onResume(fn)`**, oyunun durması gerektiğinde ve devam edebileceğinde çağrılır.
  Motorunun müziğini, fiziğini ve zamanlayıcılarını orada durdur.
- **`ui.hud.counter({ label: "Sekme" })`** HUD'un bir parçasıdır. `bounces.add()` ona bir ekler.
- **`ui.pauseMenu()`** duraklatma ekranını yapar. Escape, gamepad'in Start düğmesi ve sağ üst köşedeki bir Menü
  düğmesi (fare ve dokunma için) onu açar; Devam et, Escape ve Start kapatır.
- **`GameUI.attach(canvas, {...})`** katmanı canvas'ın üstüne koyar. Bütün öbür çağrıların nesnesi olan `ui`
  nesnesini döndürür.

Paketteki [examples/hello](https://github.com/bug7a/ozdenui-game/tree/main/examples/hello) bu sayfadır.

## GameUI.attach

```js
const ui = GameUI.attach(canvas, {
    width: 1280,       // tasarım boyutu: arayüzün her boyutu bu px'lerle verilir
    height: 720,
    id: "space-rocks", // kaydedilen verilerde oyunun adı
});
```

- **Hedef** canvas'tır. Herhangi bir HTML elementi, bir CSS seçicisi (`"#game"`), elementi döndüren bir fonksiyon ya
  da bir motorun nesnesi (bir Phaser oyunu, bir PixiJS uygulaması, bir three.js renderer'ı) de olabilir: 8. bölüm.
- **Tasarım boyutu.** Katmanın her boyutu tasarım px'idir: bir düğme 52 px, bir başlık 56 px yüksekliğindedir. Katman
  tasarım boyutunu, canvas ekranda ne büyüklükteyse ona göre ölçekler: küçük bir pencerede menü daha küçük, büyük bir
  ekranda daha büyüktür. HTML olduğu için yazısı her boyutta keskindir. Ona oyununu çizdiğin boyutu ver.
- **Şekil.** Tasarım boyutu canvas'ın içine sığar, **sahne** (`ui.stage`) de öbür yönde büyür: 16:10 bir canvas,
  1280 x 720 tasarım boyutuyla 1280 x 800'lük bir sahne verir. HUD canvas'ın köşelerinde kalır. `ui.width` ve
  `ui.height` sahnenin şimdiki boyutudur. (`fit: "contain"` bunun yerine tasarım boyutunun şeklini korur, yanlarda
  boş şeritlerle: 8. bölüm.)
- **`id`** kaydedilen verilerde oyuna ad verir: ayarlar ve `ui.storage` onun altında tutulur. Verilmezse katman
  sayfanın başlığını alır. Mutlaka ver: itch.io'da bütün oyunlar aynı adrestedir, her yüklemede yalnızca yol değişir.
- Bir sayfaya bir katman: ikinci bir `attach` ilkini kaldırır (bir uyarıyla). `ui.detach()` katmanı kaldırır.

| Seçenek | Varsayılan | Ne yapar |
|---|---|---|
| `width`, `height` | `1280`, `720` | Tasarım boyutu |
| `id` | sayfanın başlığı | Kaydedilen verilerde oyunun adı |
| `fit` | `"expand"` | `"expand"` ya da `"contain"` (8. bölüm) |
| `uiScale` | `"auto"` | Telefonda parçalar büyür (10. bölüm) |
| `theme`, `colors`, `font` | `"dark"` | Görünüm (7. bölüm) |
| `language`, `texts` | `"en"` (`<html lang="tr">` için `"tr"`) | Hazır metinler: Devam et, Ayarlar, Geri... (7. bölüm) |
| `pauseWhenHidden` | `true` | Gizlenen bir sekme oyunu duraklatır; oyuncu döndüğünde duraklatma ekranı açıktır |
| `gamepad`, `pauseWhenPadLost` | `true`, `true` | Gamepad (6. bölüm) |
| `zIndex`, `hudMargin`, `nonce` | `1000`, `24`, `""` | Katmanın z-index'i, HUD'un çevresindeki boşluk, bir Content-Security-Policy'nin nonce'u (8. bölüm) |

Yanlış yazılmış bir seçenek adı hiçbir zaman sessiz kalmaz: konsol
`GameUI: GameUI.attach(): "colour" is not an option (colors?)` yazar.

## Duraklatma

Oyun bir **neden** yüzünden duraklatılır ve aynı anda birden çok neden olabilir:

- `"screen"`: bir ekran açık (bir menü, ayarlar, bir konuşma).
- `"hidden"`: sekme gizli.
- senin nedenin: `ui.pause("loading")`, sonra `ui.resume("loading")`.

`onPause` ilk neden geldiğinde, `onResume` son neden gittiğinde çağrılır. Böylece sekme hâlâ bir bölüm yüklerken
kapanan bir menü oyunu erken başlatmaz.

```js
ui.pause("loading"); // oyun bekler; şimdi açılıp kapanan bir menü beklemeyi bitirmez
await loadLevel(2);
ui.resume("loading");
console.log(ui.isPaused(), ui.pauseReasons()); // false, []
```

| Çağrı | Ne yapar |
|---|---|
| `ui.onPause(fn)` | İlk neden geldiğinde `fn(reasons)`; onu kaldıran bir fonksiyon döndürür |
| `ui.onResume(fn)` | Son neden gittiğinde `fn()`; onu kaldıran bir fonksiyon döndürür |
| `ui.isPaused()` | Bir neden varken `true` |
| `ui.pauseReasons()` | Şimdiki nedenler (Ör: `["screen"]`) |
| `ui.pause(reason)`, `ui.resume(reason)` | Kendi nedenin (varsayılan `"game"`) |

Oyununu durdurmanın iki yolu var, kodunun sevdiğini seç: `onPause` ve `onResume` içinde ayarlanan bir bayrak, ya da
döngüde `ui.isPaused()`. Bir motor kullanıyorsan `onPause` içinde motorun sahnesini (scene) ya da ticker'ını duraklat
(8. bölüm).

Son ekran kapandığında oyun bir kare sonra devam eder, ve ancak onu kapatan tuş ya da düğme bırakıldıktan sonra (en
çok yarım saniye). Devam et'e basan A düğmesi oyuna hiçbir zaman bir zıplama olarak ulaşmaz.

## Duraklatma menüsü

`ui.pauseMenu()` iki düğmeli duraklatma ekranını yapar: Devam et ve Ayarlar. Ayarlar yalnızca oyunun bir ayarlar
ekranı varsa görünür (3. bölüm).

```js
ui.pauseMenu({
    items: ["resume", "settings", { text: "Çık", danger: true, confirm: "Tur bitsin mi?", open: "title" }],
    button: "top-left", // Menü düğmesi başka bir köşede; false: hiç yok
    when: function () { return !isCutScene; }, // bu false iken Escape ve Start bir şey yapmaz
});
```

| Seçenek | Varsayılan | Ne yapar |
|---|---|---|
| `items` | `["resume", "settings"]` | Düğmeler (2. bölüm) |
| `title` | hazır metin (Duraklatıldı) | Başlık; `text`: altında bir satır |
| `button` | `"top-right"` | HUD'daki Menü düğmesinin köşesi; `false`: hiç yok |
| `when` | | Bir fonksiyon: duraklatma ekranı yalnızca o `true` döndürdüğünde açılır |
| `name` | `"pause"` | Ekranın adı |
| `width`, `align` | `340`, `"center"` | Bir menüdeki gibi (2. bölüm) |

Bir menü olduğu için (2. bölüm) bir ekranın seçeneklerini de alır: `back`, `cover`, `overlay`, `pauses`, `onOpen`,
`onClose`.

Oyun oynanırken Escape duraklatma ekranını açar, ve yalnızca Escape: öbür her tuş oyuna gider. Duraklatma ekranı
ayrıca tarayıcı tam ekrandan ya da pointer lock'tan çıktığında, gizlenen sekme geri geldiğinde ve son gamepad
çıkarıldığında açılır.

## Nasıl çalışır

```text
sayfa
├── canvas'ın         oyun eskisi gibi buraya çizer
└── katman            canvas'ın üstünde bir HTML elementi (ui.layer)
    └── sahne         tasarım boyutu, canvas'a göre ölçeklenmiş (ui.stage)
        ├── HUD       köşelerdeki parçalar (ui.hud)
        └── ekranlar  menüler, ayarlar, konuşma: bir yığın, en üstteki girdiyi alır
```

- Katman `<body>`'nin bir çocuğudur, `position: fixed`, canvas'ın dikdörtgeninin üstünde. Pencerenin boyutu
  değiştiğinde, sayfa kaydığında ve tam ekranda canvas'ı izler.
- Katman HTML elementlerinden ([basic.js](https://bug7a.github.io/basic.js/) nesneleri) yapılır, canvas'ına
  çizilmez: yazı keskindir, bir ekran okuyucu onu okur ve motorun fazladan hiçbir şey çizmez.
- **Tıklamalar:** katmanın boş bir yerine yapılan tıklama canvas'ına gider; arayüzün bir parçasına yapılan tıklama
  arayüzde kalır. Bir ekran açıkken her tıklamayı o alır.
- **Tuşlar:** oyun oynanırken her tuşu oyun alır (bir duraklatma ekranı varsa Escape hariç). Bir ekran açıkken oyun
  hiçbir tuş almaz; bırakılan bir tuş yine de ona ulaşır, böylece menü açılırken basılı tutulan bir tuş oyununda
  basılı kalmaz.
- **Tek global:** betik yalnızca `GameUI`'ı tanımlar. Sayfanın hiçbir globalini ya da katmanının dışındaki bir stili
  değiştirmez ve senin bir `start()` ya da `loop()` fonksiyonunu hiçbir zaman çağırmaz.

## Sonraki

[2. bölüm: Ekranlar](02-screens.md): bir başlık, bir tur ve bir oyun sonu.
