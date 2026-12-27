// Quiet Dragon preview: the real stage with a sample class, no microphone and no Firebase writes.
// /quiet-dragon-preview.html?view=setup|quiet|time|gifts|treat|class|first|asleep|stirring|peeking|awake|held|calibrating|ending|gift|woke|waking[&p=0.6][&lite=1][&shot=1]
import * as state from '../state.js';
import { openQuietDragon, quietDragonTestHooks as hooks } from '../ui/modals/quietDragon.js';

const params = new URLSearchParams(location.search);
const view = params.get('view') || 'setup';
if (params.has('shot')) document.body.classList.add('pv-shot');

const names = ['Maria Papadopoulou', 'Nikos Georgiou', 'Eleni Dimitriou', 'Kostas Ioannou', 'Sofia Nikolaou', 'Giorgos Pappas', 'Anna Vlachou', 'Dimitris Karras', 'Katerina Lazarou', 'Yannis Michail', 'Ioanna Christou', 'Petros Alexiou', 'Christina Raptis', 'Alexandros Doukas', 'Despina Kyriakou', 'Stavros Manos', 'Vasiliki Zervou', 'Panos Spyrou', 'Irini Koutsou', 'Thanos Rigas', 'Lena Petrou', 'Manos Sideris', 'Rena Galani'];
const cls = { id: 'c1', name: 'Junior B · Owls', logo: '🦉', questLevel: 'Junior B' };
state.setAllTeachersClasses([cls]);
state.setAllSchoolClasses([cls]);
state.setAllStudents(names.map((name, i) => ({ id: `s${i}`, name, classId: 'c1' })));
state.set('globalSelectedClassId', 'c1');

const links = ["setup", "quiet", "time", "gifts", "treat", "class", "first", 'calibrating', 'asleep', 'stirring', 'peeking', 'awake', 'held', 'ending', 'finale', 'countdown', 'gift', 'waking', 'woke'];
document.getElementById('pv-toolbar').innerHTML = links.map((v) => `<a href="?view=${v}${params.has('lite') ? '&lite=1' : ''}">${v}</a>`).join('');

// &gate=1: a stand-in header button (top right) opens and closes the stage through the moon gate.
if (params.has('gate')) {
    const btn = document.createElement('button');
    btn.id = 'quiet-dragon-btn';
    btn.type = 'button';
    btn.innerHTML = '<i class="fas fa-dragon"></i>';
    btn.style.cssText = 'position:fixed;top:14px;right:90px;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.15);color:#fff;z-index:10';
    document.body.append(btn);
    const open = () => openQuietDragon({ from: 'header', origin: btn, lite: params.has('lite'), journey: params.has('journey') });
    btn.addEventListener('click', open);
    window.__openDragon = open;
    if (!params.has('wait')) open();
} else {
    openQuietDragon({ from: 'wallpaper', lite: params.has('lite'), journey: params.has('journey'), gate: false });
}
const p = Number(params.get('p') ?? 0.55);
setTimeout(() => {
    const pages = { quiet: 'quiet', time: 'time', gifts: 'gift', treat: 'treat', class: 'class' };
    if (params.has('error')) hooks.error('The dragon needs the microphone to hear the room. Allow it in the browser (the icon in the address bar) and try again.');
    if (view === 'setup') hooks.page('board');
    else if (pages[view]) hooks.page(pages[view]);
    else if (view === 'first') hooks.first();
    else if (view === 'calibrating') hooks.showCalibrating();
    else if (view === 'ending') { hooks.showMood('asleep'); hooks.showProgress(p); hooks.showEnding(); }
    else if (view === 'gift') hooks.showGift({ hoard: { key: params.get('hoard') || 'gold', amount: Number(params.get('amount') || 2) }, treat: params.get('treat') ?? 'A game at the end of the lesson' }, Number(params.get('heroes') || 23), { fail: params.has('fail'), sound: params.has('sound') });
    else if (view === 'woke' || view === 'waking') hooks.showWoke(p, { card: view === 'woke' });
    else if (view === 'finale') hooks.showFinale(Number(params.get('left') || 7.4), { mood: params.get('mood') || 'asleep', held: params.has('held') });
    else if (view === 'countdown') hooks.runFinale(Number(params.get('from') || 10.5), Number(params.get('speed') || 1));
    else if (view === 'held') { hooks.showMood('asleep'); hooks.showProgress(p, 0); hooks.hold(true); }
    else if (view !== 'setup') {
        const ratio = { asleep: 0.25, stirring: 0.7, peeking: 1.05, awake: 1.4 }[view] ?? 0.3;
        hooks.showMood(view);
        hooks.showProgress(p, ratio);
        if (params.has('more')) hooks.more();
        if (params.has('toast')) hooks.toast(params.get('toast') || 'A new treasure for the hoard!');
    }
    if (['asleep', 'stirring', 'peeking', 'awake', 'held', 'finale', 'countdown'].includes(view)) hooks.awakeUi();
}, 300);
