# Glowseed Garden: Phaser 4 with OzdenUI Game

A small, complete game made with [Phaser 4](https://phaser.io) (the garden, the physics) and OzdenUI Game (every
screen over it). Night falls on a glass garden: catch the glowing seeds with your bot and bring them to the planter in
the middle. A full basket is worth much more (seeds x seeds points), but beetles love glowseeds: the more you carry, the
harder they follow you, and a touch costs battery and spills the basket. A pulse pushes them away. Three nights of a
minute, a shop between them.

## Run it

Serve the folder of the package and open `examples/phaser/` (the Gamepad API needs `https` or `localhost`):

```
node test/server.js 8080
```

then <http://127.0.0.1:8080/examples/phaser/>. `?theme=light` gives the light theme, `?lang=tr` the Turkish texts.

| | Keys | Mouse / touch | Gamepad |
|---|---|---|---|
| Move | Arrows or WASD | Hold the button (or a finger) where the bot should go | Left stick or D-pad |
| Pulse | Space or Shift | The **Pulse!** button of the HUD | A (or X) |
| Pause | Escape | The **Menu** button of the HUD | Start |

## What it shows

| Part of the layer | In the game |
|---|---|
| `GameUI.attach(game, ...)` | The Phaser game object as the target: Phaser makes its canvas when the page is ready, and the layer waits for it |
| `ui.menu("title", { root, pauses: false, align: "left" })` | The title over the living garden: Play, Settings, Full screen, the best score |
| `ui.dialogue()` | The briefing of Professor Fern (an SVG portrait in a data address), its last page fits the input in use, two choices |
| `ui.hud.bar / counter / timer / ring / text / button / notice` | Battery, Score, Coins, the time of the night, the Pulse charge, the basket, the Pulse! button, the notices |
| `ui.pauseMenu()` | Resume, Settings, Start again and Quit to title (both ask first); `scene.scene.pause()` / `resume()` on `onPause` / `onResume` |
| `ui.settings()` | Music and Effects volumes (Web Audio made in code, no sound file), the beetles (a choice), screen shake (a toggle), full screen, "Forget the best score" (a button with a confirm); saved |
| `ui.screen("shop", ...)` with `ui.title`, `ui.text`, `ui.button` | The shop between the nights: four upgrades, the coins in the line and in the HUD counter |
| `ui.menu("gameover", { root })` | The score and the best score (`ui.storage`) |

The game reads the gamepad itself while it plays (`navigator.getGamepads()`); Start is the layer's. Every picture is
drawn by Phaser's Graphics (`generateTexture`), so the game loads no picture and no sound file.

Files: `index.html`, `game.js`. Phaser 4.2.1 (MIT) is loaded from `../../vendor/`. The play check of this game is
`test/examples/phaser.js` (`node test/run.js examples`).
