# 5. Konuşma kutuları

`ui.dialogue()` sahnenin altında bir kutu gösterir: konuşanın adı, bir portre ve kendini yazan bir metin, sayfa sayfa.
Sonunda oyuncu bir cevap seçer ve kodun onu `await` ile alır.

## Bir konuşma

İki konuşan, üç sayfa ve iki seçenek. Cevap bir bildirim olarak geri gelir.

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Konuşma</title>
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
let waveTime = 0;

// Portre bir resim adresidir: oyununun bir dosyası ("img/mira.png"). Burada küçük bir çizim, sayfa tek başına çalışsın diye.
const face = function (color) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
        + '<rect width="120" height="120" fill="#1e293b"/>'
        + '<circle cx="60" cy="50" r="24" fill="' + color + '"/>'
        + '<path d="M20 120 C20 88 40 78 60 78 C80 78 100 88 100 120 Z" fill="' + color + '"/>'
        + '</svg>';
    return "data:image/svg+xml," + encodeURIComponent(svg);
};
const MIRA = face("#7fe3b5");
const CAPTAIN = face("#f1c74a");

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "dialogue-demo" });

const talk = async function () {
    const answer = await ui.dialogue({
        name: "Mira",
        portrait: MIRA,
        text: [
            "Fırtına kuzeyden geliyor.",
            { name: "Kaptan", portrait: CAPTAIN, side: "right", text: "O hâlde hemen yola çıkıyoruz,\nrüzgâr dönmeden." },
            "Gövde hazır değil, Kaptan.",
        ],
        choices: [{ text: "Hemen yola çık", value: "sail" }, { text: "Sabahı bekle", value: "wait" }],
    });
    if (answer === "sail") ui.hud.notice("Fırtınanın içine yelken açıyorsun.", { tone: "bad" });
    if (answer === "wait") ui.hud.notice("Bekliyorsun. Şafakta deniz sakin.", { tone: "good" });
};

ui.hud.button({ corner: "bottom-right", text: "Yeniden konuş", onClick: talk });

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#1d4e89";
    context.beginPath();
    context.moveTo(0, canvas.height);
    for (let x = 0; x <= canvas.width; x += 20) {
        context.lineTo(x, 360 + Math.sin(x / 90 + waveTime * 2) * 24);
    }
    context.lineTo(canvas.width, canvas.height);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) waveTime += seconds; // konuşma açıkken deniz yerinde durur
    draw();
    requestAnimationFrame(frame);
};

talk();
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **`talk()`** sayfa açılınca konuşmayı açar. HUD'daki "Yeniden konuş" düğmesi onu yeniden açar.
- **`await ui.dialogue({...})`** oyuncu seçene kadar bekler. `answer` seçilen seçeneğin `value`'sudur: `"sail"` ya da
  `"wait"`.
- **`text: [...]`** üç sayfadır. Bir sayfa bir metindir, ya da başka bir konuşanı olan bir nesne: onun `name`'i,
  `portrait`'i ve portrenin `side`'ı. `\n` satırı böler.
- **`choices`** son sayfa tamamen göründüğünde çıkar. Odak ilkindedir; oklar, d-pad, fare ve dokunma seçer.
- **Bir basma** (A, Enter, Boşluk, herhangi bir yere tıklama) sayfa yazılırken sayfanın tamamını gösterir, yoksa
  sonraki sayfaya geçer.
- **`portrait`** bir `<img>`'nin `src`'si gibi bir resim adresidir: oyununda `"img/mira.png"`.

Konuşma açıkken oyun duraklatılmıştır (deniz yerinde durur) ve oyun hiçbir tuş ve tıklama almaz.

## Parametreler

| Parametre | Varsayılan | Ne yapar |
|---|---|---|
| `name` | `""` | Konuşan |
| `portrait` | `""` | Metnin yanında bir resim adresi |
| `text` | `""` | Bir metin, ya da bir sayfa dizisi |
| `choices` | `[]` | Metinler ya da `{ text, value }`; son sayfadan sonra gösterilir |
| `speed` | `45` | Saniyede harf; `0`: sayfanın tamamı bir anda |
| `side` | `"left"` | Portrenin tarafı: `"left"` ya da `"right"` |
| `pauses` | `true` | `false`: oyun konuşmanın altında devam eder (yine de hiçbir tuş almaz) |
| `onType(letter)` | | Her harf için çağrılır: bir ses |

Dizinin bir sayfası bir nesne olabilir: `{ name, portrait, side, text }`. Metin olan bir sayfa, parametrelerdeki
konuşana aittir: yukarıdaki üçüncü sayfa yine Mira'nındır. Kendi `name`'i olan bir sayfa yalnızca kendi `portrait`'ini
gösterir (vermiyorsa hiç göstermez); `side`'ı, kendisi vermedikçe parametrelerdekidir.

## Cevap

`ui.dialogue()` bir promise döndürür. Verdiği şey:

| Konuşma | Promise'in verdiği |
|---|---|
| `{ text, value }` olan bir seçenekle bitti | onun `value`'su |
| metin olan bir seçenekle bitti | metin |
| seçeneği yoktu ve oyuncu son sayfayı okudu | `undefined` |
| kod tarafından kapatıldı (`ui.closeAll()`, `ui.close("dialogue")`, başka bir `ui.dialogue()`) | `null` |

```js
const answer = await ui.dialogue({ name: "Muhafız", text: "Dur! Kim var orada?", choices: ["Bir dost", "Kimse"] });
if (answer === "Bir dost") openGate();

await ui.dialogue({ text: "Kapı açılıyor." }); // seçenek yok: oyuncu okuyana kadar bekler
```

Konuşma, adı `"dialogue"` olan bir ekrandır: açıkken `ui.isOpen("dialogue")` `true`'dur. İçinde Escape ve B bir şey
yapmaz: oyuncu konuşmayı sonuna kadar okur. Uzun bir sayfa kutunun içinde kayar.

## Hız ve her harfe bir ses

`speed` saniyedeki harf sayısıdır: `20` yavaş ve ağırbaşlı, `80` hızlı, `0` her sayfayı bir anda gösterir (ayarlarda
bunu isteyen bir oyuncu için). `onType` beliren her harf için çağrılır: orada kısa bir ses çal.

Tarayıcı sesi ancak bir tıklamadan ya da tuştan sonra başlatır, bu yüzden oyuncunun ilk basmasından önceki harfler
sessizdir. Aşağıdaki sayfa bir başlık ekranıyla açılır: "Dükkâna gir"e basmak sesin başlamasını sağlar.

## Dallanan bir konuşma

Birden çok yolu olan bir konuşma veridir: her düğümün kendi sayfaları ve seçenekleri vardır ve bir seçeneğin `value`'su
sonraki düğümün adıdır. Bir döngü, bir düğüm bulunmayana kadar `ui.dialogue()`'yu çağırır.

```html
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Deniz Feneri</title>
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
const KEEPER = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
    + '<rect width="120" height="120" fill="#1e293b"/><circle cx="60" cy="50" r="24" fill="#f4a261"/>'
    + '<path d="M20 120 C20 88 40 78 60 78 C80 78 100 88 100 120 Z" fill="#f4a261"/></svg>');

// Konuşma: her düğümün sayfaları ve seçenekleri var; bir seçeneğin değeri sonraki düğümdür ("end": hiçbiri)
const TALK = {
    start: {
        text: ["Eski deniz fenerine hoş geldin.", "Harita satarım. Harita ve hikâye."],
        choices: [
            { text: "Bir harita göster", value: "map" },
            { text: "Bir hikâye anlat", value: "story" },
            { text: "Hoşça kal", value: "end" },
        ],
    },
    map: {
        text: "Bu, resifi gösteriyor. Onu okuyan gemiler eve döner.",
        choices: [{ text: "Bunu alıyorum", value: "bought" }, { text: "Başka bir şey", value: "start" }],
    },
    story: {
        text: ["Bir zamanlar burada bir bekçi yaşardı.", "Her gece lambayı yakardı,\nve her gece bir gemi daha eve dönerdi."],
        choices: [{ text: "Başka bir şey", value: "start" }, { text: "Hoşça kal", value: "end" }],
    },
    bought: {
        text: "İyi bir seçim. Rüzgârın bol olsun.",
    },
};

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "lighthouse" });

// Basmayı beklemesinin nedeni: tarayıcı sesi yalnızca bir tıklama ya da tuş içinde başlatır (gamepad basması sayılmaz), yoksa uyarır
let audio = null;
const unlockAudio = function () {
    if (audio) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    audio = new AudioContext();
};
ui.on("press", unlockAudio);

// Her harf için kısa bir tık; boşluklar sessiz
const blip = function (letter) {
    if (!audio || letter === " ") return;
    const tone = audio.createOscillator();
    const fade = audio.createGain();
    tone.frequency.value = 500 + Math.random() * 100;
    fade.gain.setValueAtTime(0.05, audio.currentTime);
    fade.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.03);
    tone.connect(fade).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.03);
};

// Düğüm düğüm, bir değer hiçbir düğümün adı olmayana kadar: "end", undefined (seçenek yok) ya da null (kod kapattı)
const visitShop = async function () {
    let key = "start";
    while (TALK[key]) {
        const node = TALK[key];
        key = await ui.dialogue({ name: "Bekçi", portrait: KEEPER, text: node.text, choices: node.choices, speed: 30, onType: blip });
    }
    ui.open("title");
};

ui.menu("title", {
    title: "Deniz Feneri",
    root: true,
    items: [{ text: "Dükkâna gir", main: true, onClick: visitShop }],
});

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#f1c74a";
    context.fillRect(600, 220, 80, 300); // kule
    context.fillStyle = "#fff7c2";
    context.fillRect(590, 180, 100, 50); // lamba
};

ui.open("title");
draw();
    </script>
</body>
</html>
```

Aşağıdan yukarı oku:

- **`ui.open("title")`** başlığı gösterir. "Dükkâna gir" onu kapatır ve `visitShop()`'u çağırır; iki ekran arasında
  hiçbir oyun anı yoktur.
- **`visitShop()`** konuşmanın döngüsüdür. Son düğümün `node.choices`'ı `undefined`'dır: o sayfanın seçeneği yoktur,
  bu yüzden promise `undefined` verir ve döngü biter.
- **`speed: 30`** varsayılandan biraz daha yavaş yazar ve **`onType: blip`** her harf için bir tık sesi çıkarır.
- **`ui.on("press", unlockAudio)`** `AudioContext`'i katmandaki ilk basmada yapar, 3. bölümdeki gibi.
- **`TALK`** veri olarak konuşmadır. Yeni bir yol yeni bir düğümdür, yeni kod değil. "Başka bir şey" `start`'a geri
  döner.

Gerçek bir oyun böyle bir veriyi her karakter için bir JSON dosyasında, oyuncunun seçtiklerini de (bir bayrak, satın
alınmış bir harita) kendi durumunda tutar.

[examples/star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) örneğindeki görev
konuşması turdan önce seçenekli bir konuşmadır;
[examples/phaser](https://github.com/bug7a/ozdenui-game/tree/main/examples/phaser) bir Phaser oyununda portreli bir
konuşma gösterir.

## Sonraki

[6. bölüm: Her girdi](06-input.md): klavye, fare, dokunma ve gamepad.
