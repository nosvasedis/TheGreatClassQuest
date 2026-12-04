// Milestone star card preview, no Firestore writes.
// /training-milestone-preview.html?game=hoard|map|council|story&phase=ask|busy|done|waiting
import { showTrainingMilestone } from './ui/modals/trainingMilestone.js';

const params = new URLSearchParams(location.search);
const game = params.get('game') || 'hoard';
const phase = params.get('phase') || 'ask';
const outcomes = {
    done: { paid: 14, missed: 0 },
    waiting: { paid: 10, missed: 4, waitingNames: ['Eleni', 'Nikos', 'Maria', 'Giorgos'] }
};
const { root } = showTrainingMilestone({
    gameKey: game,
    className: 'Junior B · Owls',
    heroCount: 12,
    awayNames: params.has('noaway') ? [] : ['Morena', 'Alexandros'],
    award: () => new Promise((resolve) => {
        if (phase === 'busy') return;
        setTimeout(() => resolve(outcomes[phase] || outcomes.done), 400);
    })
});
if (phase !== 'ask') setTimeout(() => root.querySelector('[data-tgm="ok"]').click(), 1800);
