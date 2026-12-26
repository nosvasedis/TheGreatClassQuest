# Living Heroes voice guide for Claude

Play [Meet the voices](meet-the-voices.mp3) for a 21-second comparison. Each speaker says their name, then performs Ghost and Dragon. These are fictional roles. The age labels describe the sound of the character.

| Start | Recipe ID | Picker label | What to listen for |
|---|---|---|---|
| 0 s | flint | Man · Deep | Lower, relaxed and measured. A steady team captain. Listen for the dry little joke on “Boo! It's me!” |
| 5 s | reed | Boy · Playful | Youthful male, brighter and more forward. Words spring up quickly. Try Rock Star or Scientist for the strongest contrast with Flint. |
| 10 s | sunny | Girl · Bright | Youthful female, high and clear with a bouncing rhythm. Try Fairy or Footballer. |
| 15 s | indigo | Woman · Warm | Fuller, lower female voice with rounded vowels and a confident finish. Try Lion or Princess. |

## What ships

Use the MP3s and English captions in `assets/heroes/sound/voice/`. All 46 presets can choose any voice, including animals, robots and fantasy heroes. Keep these four IDs stable for saved recipes. A hero with no voice chosen is silent. The old hero sounds (`cheer-<preset>.mp3` outside the voice folder) were wrong recordings and are gone. Do not bring them back from the offline art pack.

Each bank has 54 clips. The named introduction is `<voice>-preview`. The 46 cheers use `<voice>-cheer-<preset>` including `rock_star`. The seven shared cues are hello, quest, explore, show, star, team and together. The old offline art pack contains earlier recordings. Do not copy its voice files over this set.

Selecting a voice plays the name alone. Press the selected card again for the hero-specific line. This second press leaves undo history and Mirror spending untouched. The Greek portal translates the hints. Spoken lines and their captions stay in English.

Keep the name in the picker only. A student's own hero should never introduce itself as the voice actor in a ceremony. Load just the chosen clip after a gesture. Use the existing interruption handling in `features/heroArt/voice.js`. Avoid per-species pitch shifts and simultaneous spoken celebrations.

## Release checks

Run `node --test tests/living-hero-voices.test.mjs`. Compare the four voices on the same hero, rapidly switch speakers, check that a hero with no voice stays silent, and try a phone and classroom speaker. Keep comparison files out of the web asset folder. The original masters stay private.
