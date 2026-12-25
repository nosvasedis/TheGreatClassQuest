import * as state from '../state.js';
import { notify } from './herald.js';
import { isPower, powerIconHtml } from './powerIcons.mjs';
import { escapeHtml } from '../utils/html.mjs';
import { friendlyActionError, looksTechnical } from '../utils/friendlyErrors.js';

// The notifications themselves live in ui/herald.js; these are the short ways to call them.
export { notify };

const POWER_TITLES = { teamwork: 'Teamwork', creativity: 'Creativity', respect: 'Respect', focus: 'Focus' };

export function showToast(message, type = 'info', duration = 3000) {
    // Last safety net: a raw Firebase code never reaches a teacher, parent or secretary.
    if (type === 'error' && looksTechnical(message)) message = friendlyActionError(message);
    return notify({ message, type, duration });
}

/** Praise on cloth of gold. Without an icon of its own, Lumi herself brings it. */
export function showPraiseToast(message, icon = '', title = '') {
    return notify({ message, type: 'praise', icon, title, duration: 5000 });
}

/** A notification with an Undo button; a newer one with the same key replaces it. */
export function showUndoToast(message, onUndo, { key = 'undo', duration = 9000 } = {}) {
    return notify({
        message,
        type: 'undo',
        key,
        duration,
        action: { label: 'Undo', icon: 'fa-rotate-left', busyLabel: 'Undoing...', onClick: onUndo }
    });
}

export async function showWelcomeBackMessage(firstName, stars, avatar = '', studentId = '') {
    try {
        const { showWelcomeBack } = await import('../features/welcomeBack.js');
        showWelcomeBack(firstName, stars, { avatar, studentId });
    } catch (e) {
        console.warn('Welcome back card failed to load:', e);
        showToast(`Welcome back, ${firstName}! +${stars} bonus stars`, 'success');
    }
}

/** `say(message)` may show the praise in its own place (the hero's cloud) and return true; otherwise it is a notice. */
export function triggerDynamicPraise(studentName, starCount, reason, say = null) {
    const firstName = studentName.split(' ')[0];

    // 1. Get Gender from State (Cached from DB)
    const student = state.get('allStudents').find(s => s.name === studentName) || {};
    const g = student.gender === 'girl' ? 'girl' : 'boy';

    // --- PRE-DEFINED PERSONALIZED DATABASE ---
    const praiseDB = {
        // 1. TEAMWORK (Purple)
        teamwork: {
            1: {
                boy: ["Great helper, ${name}!", "Solid teammate!", "Good assist!"],
                girl: ["Great helper, ${name}!", "Solid teammate!", "Good assist!"]
            },
            2: {
                boy: ["You make the team stronger, ${name}!", "A true brother in arms!", "Excellent cooperation!"],
                girl: ["You make the team stronger, ${name}!", "A true sister in arms!", "Excellent cooperation!"]
            },
            3: {
                boy: ["THE KING OF COOPERATION! The guild salutes you!", "A Legendary Ally!", "The team's MVP!"],
                girl: ["THE QUEEN OF COOPERATION! The guild salutes you!", "A Legendary Ally!", "The team's MVP!"]
            }
        },
        // 2. CREATIVITY (Pink)
        creativity: {
            1: {
                boy: ["Cool idea, ${name}!", "Nice thinking!", "Creative spark!"],
                girl: ["Cool idea, ${name}!", "Nice thinking!", "Creative spark!"]
            },
            2: {
                boy: ["Brilliant imagination, sir!", "What a clever mind!", "Colorful thinking!"],
                girl: ["Brilliant imagination, miss!", "What a clever mind!", "Colorful thinking!"]
            },
            3: {
                boy: ["A VISIONARY GENIUS! Your mind is a galaxy!", "Master Inventor!", "Pure Magic!"],
                girl: ["A VISIONARY GENIUS! Your mind is a galaxy!", "Mistress of Invention!", "Pure Magic!"]
            }
        },
        // 3. RESPECT (Green)
        respect: {
            1: {
                boy: ["Very polite, ${name}.", "Respectful choice.", "Kind heart."],
                girl: ["Very polite, ${name}.", "Respectful choice.", "Kind heart."]
            },
            2: {
                boy: ["A true gentleman!", "You earn respect by giving it!", "Honorable behavior!"],
                girl: ["A true lady!", "You earn respect by giving it!", "Honorable behavior!"]
            },
            3: {
                boy: ["A PARAGON OF VIRTUE! A Knight of Honor!", "The heart of a Hero!", "Maximum Respect!"],
                girl: ["A PARAGON OF VIRTUE! A Knight of Honor!", "The heart of a Heroine!", "Maximum Respect!"]
            }
        },
        // 4. FOCUS (Yellow/Amber)
        focus: {
            1: {
                boy: ["Sharp eyes, ${name}!", "Good focus.", "On target."],
                girl: ["Sharp eyes, ${name}!", "Good focus.", "On target."]
            },
            2: {
                boy: ["Laser concentration!", "Nothing gets past him!", "Locked in!"],
                girl: ["Laser concentration!", "Nothing gets past her!", "Locked in!"]
            },
            3: {
                boy: ["UNBREAKABLE WILL! Nothing distracts him!", "The Eye of the Tiger!", "Hyper-Focus Achieved!"],
                girl: ["UNBREAKABLE WILL! Nothing distracts her!", "The Eye of the Tiger!", "Hyper-Focus Achieved!"]
            }
        },
        // 5. GENERIC / OTHER (Blue)
        default: {
            1: {
                boy: ["Well done, ${name}!", "Good job!", "Nice work!"],
                girl: ["Well done, ${name}!", "Good job!", "Nice work!"]
            },
            2: {
                boy: ["Awesome effort, ${name}!", "He's leveling up!", "Way to go!"],
                girl: ["Awesome effort, ${name}!", "She's leveling up!", "Way to go!"]
            },
            3: {
                boy: ["SPECTACULAR! He is on fire today!", "Quest Crushed!", "A Legend is born!"],
                girl: ["SPECTACULAR! She is on fire today!", "Quest Crushed!", "A Legend is born!"]
            }
        }
    };

    // Select category and star level
    const category = praiseDB[reason] || praiseDB['default'];
    const countKey = Math.min(starCount, 3);

    // Select gender-specific array
    const messages = category[countKey][g];

    // Pick random message
    const rawMessage = messages[Math.floor(Math.random() * messages.length)];
    const message = rawMessage.replace("${name}", firstName);

    if (say?.(message)) return;

    // The power's own drawing rides on the pearl; anything else is Lumi's own cheer.
    showPraiseToast(escapeHtml(message), powerIconHtml(reason), isPower(reason) ? POWER_TITLES[reason] : '');
}

export function createFloatingHearts(x, y) {
    const numHearts = 8 + Math.floor(Math.random() * 5); // 8 to 12 hearts

    for (let i = 0; i < numHearts; i++) {
        const heart = document.createElement('i');
        heart.className = 'fas fa-heart absolute text-rose-500 z-[100] pointer-events-none drop-shadow-md';

        const size = 16 + Math.random() * 24; // 16px to 40px
        heart.style.fontSize = `${size}px`;
        heart.style.left = `${x}px`;
        heart.style.top = `${y}px`;

        const tx = (Math.random() - 0.5) * 150; // -75px to 75px horizontal
        const ty = -100 - Math.random() * 150; // -100px to -250px vertical
        const rot = (Math.random() - 0.5) * 90; // Rotation
        const duration = 1 + Math.random() * 1.5; // 1s to 2.5s

        heart.style.setProperty('--tx', `${tx}px`);
        heart.style.setProperty('--ty', `${ty}px`);
        heart.style.setProperty('--rot', `${rot}deg`);

        heart.style.animation = `float-up-heart ${duration}s ease-out forwards`;

        document.body.appendChild(heart);

        heart.addEventListener('animationend', () => heart.remove());
    }
}
