// The addresses of the hero pictures and sounds (tools/hero-forge makes them). One small module, loaded with the first hero.
const list = import.meta.glob(['../../assets/heroes/*.webp', '../../assets/heroes/book.json', '../../assets/heroes/sound/*.mp3', '../../assets/heroes/sound/voice/*'], { eager: true, query: '?url&no-inline', import: 'default' });
const relics = import.meta.glob(['../../assets/relics/leg_*.webp', '!../../assets/relics/*-small.webp'], { eager: true, query: '?url&no-inline', import: 'default' });
const whole = (url) => (url ? new URL(url, document.baseURI).href : '');
export const heroFile = (name) => whole(name.startsWith('relic_') ? relics[`../../assets/relics/${name.slice(6)}.webp`] : list[`../../assets/heroes/${name}.webp`]);
export const heroBook = () => whole(list['../../assets/heroes/book.json']);
/** cheer-<preset>, or mirror. */
export const heroSound = (name) => whole(list[`../../assets/heroes/sound/${name}.mp3`]);
/** <voice>-hello, <voice>-cheer-<preset>…; words: what each of them says. */
export const heroVoice = (line) => whole(list[`../../assets/heroes/sound/voice/${line}.mp3`]);
export const heroWordsFile = () => whole(list['../../assets/heroes/sound/voice/words.json']);
