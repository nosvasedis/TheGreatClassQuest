# Quiet Dragon art

Every picture on the Quiet Dragon's stage is sculpted here as a distance field, lit, and saved as a
light WebP layer. The app only moves the finished pictures.

    node tools/quiet-dragon-art/render.mjs              all pictures (about a minute, needs a graphics card)
    node tools/quiet-dragon-art/render.mjs sleep-head   only the ones named
    node tools/quiet-dragon-art/render.mjs --draft …    quicker and rougher, over the same files

- `dragonShader.mjs`: dragon, hoard and treasures. `poses.mjs`: how it lies, wakes and thanks the class,
  the three lights, and where the treasures sit. `caveShader.mjs`: cavern, front rocks, tunnel arches.
- `gpu.mjs`: draws a shader in headless Chromium, in tiles, and crops the result.
- `render.mjs`: the list of pictures. Writes `assets/quiet-dragon/*.webp` and `ui/quietDragonLayers.mjs`
  (where each picture sits, and the joints it turns about).

A new picture also needs a line in `ui/quietDragonPictures.js`; `tests/quiet-dragon-scene.test.mjs` checks this.
After changing the hoard's shape (`pileH`), a pose or a treasure's place, paint everything again so the layers still fit.
Look at the result with `quiet-dragon-preview.html` (`npm run dev`).
