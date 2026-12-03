# ozdenui-game — El Kitabı

Web oyununun canvas'ının üstünde menüler, bir duraklatma ekranı, ayarlar, bir HUD ve konuşma kutuları. Tek betik,
bağımlılık yok. Phaser, PixiJS, three.js ya da düz bir canvas ile çalışır ve her ekran fare, dokunma, klavye ve
gamepad ile kullanılır. Bu kitap onu, JavaScript ile oyun yapan ama basic.js'i hiç kullanmamış kişiler için adım adım
anlatır.

*English: [ozdenui-game — The Handbook](../README.md)*

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Oyunum</title>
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
const ui = GameUI.attach(canvas, { id: "my-game" });
ui.pauseMenu(); // Escape, gamepad'de Start ya da Menü düğmesi onu açar

let x = 0;
const frame = function () {
    if (!ui.isPaused()) x = (x + 4) % canvas.width; // bir ekran açıkken oyun yerinde durur
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#22d3ee";
    context.fillRect(x, 320, 80, 80);
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

## Bölümler

| | Bölüm | Öğreneceklerin |
|---|---|---|
| 1 | [İlk katman](01-first-layer.md) | kurulum, `GameUI.attach()`, `onPause` ve `onResume`, duraklatma menüsü, katman nasıl çalışır |
| 2 | [Ekranlar](02-screens.md) | `ui.menu()`, öğeler, bir başlık, veriyle bir tur ve bir oyun sonu, yığın, Escape ve B, `ui.confirm()` |
| 3 | [Ayarlar](03-settings.md) | satırlar, başta ve her değişiklikten sonra `onChange`, kaydedilen değerler, Web Audio ile ses düzeyi |
| 4 | [HUD](04-hud.md) | köşeler, çubuk, sayaç, süre, halka, metin, düğme, bildirim; her karede `set()` |
| 5 | [Konuşma kutuları](05-dialogue.md) | konuşan ve portresi, sayfalar, `await` ile seçenekler, hız, her harfe bir ses, dallanan bir konuşma |
| 6 | [Her girdi](06-input.md) | klavye, fare, dokunma, gamepad, odak halkası, tuş ipuçları için `ui.inputMode`, `ui.toDesign()`, arayüz sesleri |
| 7 | [Görünüm](07-looks.md) | koyu ve açık, renk anahtarları, kendi yazı tipin, metinler ve dil, azaltılmış hareket |
| 8 | [Motorlar](08-engines.md) | Phaser, PixiJS, three.js, düz canvas; tasarım boyutu ve letterbox; Electron, Tauri, NW.js; itch.io |
| 9 | [Kendi ekranın](09-your-own-screen.md) | `ui.screen()`, parçalar, `GameUI.kit`, bir dükkân ekranı, `GameUI.extend()` |
| 10 | [Daha ileri](10-going-further.md) | telefonlar, güvenli alan, hız, erişilebilirlik, bir yapay zekâ asistanı, `game-ui-layer.js`, v0.1'in sınırları, bir hatayı bulmak |

1 ve 2'yi sırayla oku: bütün fikir onlarda. Sonra ihtiyacın olan bölümlere geç.

## Nasıl okunur

- `<!DOCTYPE html>` ile başlayan her program eksiksiz bir sayfadır: `.html` dosyası olarak kaydet ve tarayıcıda aç.
  Betiği jsDelivr CDN'inden yüklediği için ilk seferde internet ister. Paketin testleri bunların hepsini çalıştırır,
  bu yüzden doğru kalırlar.
- Kısa bir kod parçası (bir çağrı, birkaç satır) böyle bir sayfanın bir parçasıdır.
- Paketin örnekleri daha uzun oyunlardır:
  [hello](https://github.com/bug7a/ozdenui-game/tree/main/examples/hello) (1. bölümün ilk sayfası),
  [star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) (düz canvas üzerinde eksiksiz bir oyun),
  [phaser](https://github.com/bug7a/ozdenui-game/tree/main/examples/phaser),
  [pixi](https://github.com/bug7a/ozdenui-game/tree/main/examples/pixi) ve
  [three](https://github.com/bug7a/ozdenui-game/tree/main/examples/three). Bölümler onları yeri geldikçe anar.
- `kod` biçimindeki bir ad, JavaScript'teki bir addır: `ui.menu`, `onClick`. Katman, küçük bir arayüz nesneleri
  kütüphanesi olan [basic.js](https://bug7a.github.io/basic.js/) ile yapılır; hazır ekranlar için onu öğrenmen hiç
  gerekmez, 9. bölüm onu kendi ekranında nasıl kullanacağını gösterir.
- Paketin adları (seçenekler, metotlar, olaylar) ve konsola yazdığı mesajlar İngilizcedir. Örneklerde açıklamalar ve
  oyunun gösterdiği metinler Türkçedir; sayfalar `<html lang="tr">` olduğu için katmanın hazır metinleri de (Devam et,
  Ayarlar, Geri...) Türkçedir.

## Bir dakikada

- `const ui = GameUI.attach(canvas)` katmanı canvas'ın üstüne koyar. Arayüzün her boyutu tasarım px'idir (varsayılan
  1280 x 720) ve ekrandaki canvas'a göre ölçeklenir.
- Bir ekranın adı vardır. Onu bir kez yap (`ui.menu("title", {...})`), gerektiğinde aç (`ui.open("title")`).
- Bir ekran açıkken oyun duraklatılır: `ui.onPause` ve `ui.onResume` haber verir, `ui.isPaused()` cevap verir ve oyun
  hiçbir tuş almaz.
- Escape ve gamepad'in Start düğmesi duraklatma menüsünü açar (`ui.pauseMenu()`); Escape ve B geri gider.
- Bir HUD parçası bir kez yapılır ve her karede güncellenir: yalnızca gösterdiği şey değişince sayfaya yazar.
- `await ui.dialogue({...})` oyuncunun seçimini verir.
- Fare, dokunma, klavye ve gamepad her ekranda çalışır; senin bir şey yazmana gerek yok.
