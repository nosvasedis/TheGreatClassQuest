(function () {
  const G = window.GCQ_GUIDE || { terms: [], ui: { en: {}, el: {} }, chapters: [], search: {}, kickers: {} };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function lang() {
    return document.documentElement.dataset.lang === 'el' ? 'el' : 'en';
  }

  function t(key) {
    const pack = G.ui[lang()] || G.ui.en || {};
    return pack[key] || (G.ui.en && G.ui.en[key]) || key;
  }

  function applyLang(next) {
    const code = next === 'el' ? 'el' : 'en';
    document.documentElement.lang = code === 'el' ? 'el' : 'en';
    document.documentElement.dataset.lang = code;
    try { localStorage.setItem('gcq-guidebook-lang', code); } catch (_) {}
    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (el.hasAttribute('data-i18n-placeholder')) el.setAttribute('placeholder', val);
      else if (el.hasAttribute('data-i18n-aria')) el.setAttribute('aria-label', val);
      else if (el.hasAttribute('data-i18n-html')) el.innerHTML = val;
      else el.textContent = val;
    });
    $$('[data-kicker]').forEach((el) => {
      const id = el.getAttribute('data-kicker');
      if (id === 'plans') {
        el.innerHTML = '<span class="plan-badge plan-badge--starter">Starter</span> <span class="plan-badge plan-badge--pro">Pro</span> <span class="plan-badge plan-badge--elite">Elite</span>';
        return;
      }
      const row = (G.kickers || {})[id];
      if (row) el.textContent = row[code] || row.en;
    });
    $$('[data-group]').forEach((el) => {
      const key = el.getAttribute('data-group');
      el.textContent = t(key);
    });
    $$('.chapter-lang').forEach((el) => {
      el.hidden = el.getAttribute('data-lang') !== code;
    });
    $$('.lang-btn').forEach((btn) => {
      btn.classList.toggle('is-on', btn.getAttribute('data-lang') === code);
    });
    const q = $('#search')?.value;
    if (q) runSearch(q);
  }

  function termById(id) {
    return (G.terms || []).find((x) => x.id === id);
  }

  function goldMark(text = 'Gold') {
    return `<span class="gold-amt"><i class="fas fa-coins" aria-hidden="true"></i> ${text}</span>`;
  }

  function starIco() {
    return '<span class="star-amt" aria-hidden="true"><i class="fas fa-star"></i></span>';
  }

  function starsOf(n) {
    const count = Math.max(1, Math.min(3, Number(n) || 1));
    return starIco().repeat(count);
  }

  function paintStars(text) {
    let t = String(text || '');
    t = t.replace(
      /\b1,\s*2,\s*or\s*3\s*stars\b/gi,
      `1 ${starIco()}, 2 ${starsOf(2)}, or 3 ${starsOf(3)}`
    );
    t = t.replace(
      /\b1,\s*2\s*ή\s*3\s*αστέρια\b/gi,
      `1 ${starIco()}, 2 ${starsOf(2)} ή 3 ${starsOf(3)}`
    );
    t = t.replace(
      /([+]?\d+(?:\.\d+)?)\s+(?:Team Quest\s+)?stars?\b/gi,
      (_, n) => `${n} ${starIco()}`
    );
    t = t.replace(
      /([+]?\d+(?:[.,]\d+)?)\s*αστ[εέ]ρι(?:α|ών)?/gi,
      (_, n) => `${n} ${starIco()}`
    );
    t = t.replace(/\b(\d+)-star\b/gi, (_, n) => `${n}${starIco()}`);
    t = t.replace(/\b(monthly|bonus|total)\s+stars\b/gi, (_, w) => `${w} ${starIco()}`);
    t = t.replace(/\bμηνιαί[αο]\s+αστέρια\b/gi, (m) => m.replace(/αστέρια/i, starIco()));
    return t;
  }

  function paintGold(text) {
    return paintStars(
      String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/\bGold\b/g, goldMark('Gold'))
    );
  }

  function termIcon(id) {
    return (G.termIcons && G.termIcons[id]) || '';
  }

  function termShot(file, alt) {
    const safe = String(alt || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
    return `<figure class="term-shot"><img src="media/ui/${file}" alt="${safe}" /></figure>`;
  }

  function widgetHtml(term) {
    const w = term.widget;
    if (w === 'gold') {
      return `<span class="aw-purse aw-purse--guide" title="Gold"><span class="aw-purse__coin" aria-hidden="true"><i class="fas fa-star"></i></span><span class="aw-purse__value">42</span></span>`;
    }
    if (w === 'hero-boon') {
      return `<div class="live-row live-row--award">
      <button type="button" class="boon-btn aw-boon aw-boon--ready" title="Hero's Boon: a classmate gifts +½ star"><span class="aw-boon__heart" aria-hidden="true"><i class="fas fa-heart"></i></span><span class="aw-boon__tag" aria-hidden="true">+½</span></button>
      <button type="button" class="boon-btn aw-boon aw-boon--resting" title="Not eligible for a Hero's Boon right now" aria-disabled="true"><span class="aw-boon__heart" aria-hidden="true"><i class="fas fa-heart"></i></span></button>
      </div>`;
    }
    if (w === 'teacher-boon') {
      return `<button type="button" class="teacher-boon-launch-btn" title="Teacher Boon">
        <span class="teacher-boon-launch-btn__glow"></span>
        <span class="teacher-boon-launch-btn__halo"></span>
        <span class="teacher-boon-launch-btn__body">
          <span class="teacher-boon-launch-btn__shimmer"></span>
          <span class="teacher-boon-launch-btn__seal">
            <span class="teacher-boon-launch-btn__orbit"><i>✦</i><i>✦</i></span>
            <span class="teacher-boon-launch-btn__seal-core"><i class="fas fa-gift teacher-boon-launch-btn__icon"></i></span>
          </span>
          <span class="teacher-boon-launch-btn__text">
            <span class="teacher-boon-launch-btn__kicker">Month's end gift</span>
            <span class="teacher-boon-launch-btn__label">Teacher Boon</span>
          </span>
          <span class="teacher-boon-launch-btn__gift">+2 <i class="fas fa-star"></i></span>
        </span>
      </button>`;
    }
    if (w === 'absence') {
      return `<div class="live-row live-row--award">
      <button type="button" class="aw-att aw-att--guide" title="Mark absent today"><i class="fas fa-user-slash" aria-hidden="true"></i><span class="aw-att__tip">Absent</span></button>
      <div class="aw-desk aw-desk--returning aw-desk--guide"><p class="aw-desk__title"><i class="fas fa-cloud-sun" aria-hidden="true"></i> Away last lesson</p>
        <button type="button" class="aw-desk__welcome" title="Welcome Back Bonus"><span class="aw-desk__sun" aria-hidden="true"></span><span class="aw-desk__welcome-text">Welcome back!</span><span class="aw-desk__welcome-gift">+<i class="fas fa-star"></i></span></button>
        <div class="aw-desk__row"><button type="button" class="aw-desk__btn aw-desk__btn--present"><i class="fas fa-user-check" aria-hidden="true"></i> Present</button><button type="button" class="aw-desk__btn aw-desk__btn--away"><i class="fas fa-bed" aria-hidden="true"></i> Away today</button></div>
      </div>
    </div>`;
    }
    if (w === 'virtues') {
      return `<div class="star-award-demo">
    <div class="aw-virtues aw-virtues--guide" role="group" aria-label="Virtues">
      <span class="aw-virtue aw-virtue--teamwork active"><span class="aw-virtue__gem" aria-hidden="true"><i class="fas fa-users"></i></span><span class="aw-virtue__label">Teamwork</span></span>
      <span class="aw-virtue aw-virtue--creativity"><span class="aw-virtue__gem" aria-hidden="true"><i class="fas fa-lightbulb"></i></span><span class="aw-virtue__label">Creativity</span></span>
      <span class="aw-virtue aw-virtue--respect"><span class="aw-virtue__gem" aria-hidden="true"><i class="fas fa-hands-helping"></i></span><span class="aw-virtue__label">Respect</span></span>
      <span class="aw-virtue aw-virtue--focus"><span class="aw-virtue__gem" aria-hidden="true"><i class="fas fa-brain"></i></span><span class="aw-virtue__label">Focus</span></span>
    </div>
    <div class="aw-stars aw-stars--guide" role="group" aria-label="How many stars">
      <button type="button" class="star-award-btn aw-star aw-star--1" aria-label="Award 1 star"><span class="aw-star__glow" aria-hidden="true"></span><span class="aw-star__face"><span class="aw-star__icons"><i class="fas fa-star"></i></span><span class="aw-star__name">Spark</span></span></button>
      <button type="button" class="star-award-btn aw-star aw-star--2" aria-label="Award 2 stars"><span class="aw-star__glow" aria-hidden="true"></span><span class="aw-star__face"><span class="aw-star__icons"><i class="fas fa-star"></i><i class="fas fa-star"></i></span><span class="aw-star__name">Shine</span></span></button>
      <button type="button" class="star-award-btn aw-star aw-star--3" aria-label="Award 3 stars"><span class="aw-star__glow" aria-hidden="true"></span><span class="aw-star__face"><span class="aw-star__icons"><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i></span><span class="aw-star__name">Supernova</span></span></button>
    </div>
      </div>${termShot('award-stars-tab.png', 'Award Stars tab: floating student clouds')}`;
    }
    if (w === 'ceremony') {
      return termShot('ceremony-intro.png', 'Ceremony of the Month intro splash');
    }
    if (w === 'classic-arena') {
      return termShot('ceremony-intro.png', 'Classic Arena intro: Team Quest → Hero’s Challenge');
    }
    if (w === 'growth-festival') {
      return termShot('ceremony-growth-intro.png', 'Growth Festival intro splash')
        + termShot('ceremony-growth-garden.png', 'Our League Garden')
        + termShot('ceremony-growth-bloom.png', 'Parade of Blooms card');
    }
    if (w === 'league-pathfinder') {
      return termShot('ceremony-growth-garden.png', 'League Pathfinder is the last class card in Our League Garden');
    }
    if (w === 'ceremony-hero') {
      return termShot('ceremony-hero.png', "Hero's Challenge rank card in the Ceremony of the Month");
    }
    if (w === 'attendance') {
      return termShot('attendance-chronicle.png', 'Attendance Chronicle month ledger');
    }
    if (w === 'trial-type') {
      return termShot('scroll-bulk.png', 'Log New Trial marking board: Dictation and Test tabs, stamps for grades');
    }
    if (w === 'market') {
      return termShot('market-legendaries.png', 'Mystic Market legendary artifacts');
    }
    if (w === 'seasonal') {
      return termShot('market-seasonal.png', 'Seasonal Treasures stall');
    }
    if (w === 'fortunes-wheel') {
      return termShot('fortunes-wheel.png', "Fortune's Wheel relic");
    }
    if (w === 'fortune-ledger') {
      return termShot('fortune-ledger.png', 'Fortune Ledger: this year’s Wheel history on Guild Hall');
    }
    if (w === 'guild-power') {
      return termShot('guild-power.png', 'The Crown Race: monthly Chapters that pay Crowns');
    }
    if (w === 'quiz-week') {
      return termShot('quiz-of-the-week.png', 'Quiz of the Week on the Home weather card')
        + termShot('quiz-play-question.png', 'Quiz of the Week in play: the spotlight picks a hero for each question, answered with A, B, C or D');
    }
    if (w === 'story-weavers') {
      return termShot('training-map.png', 'The Torn Map, the Teamwork game')
        + termShot('training-story.png', 'Story Weavers, the Creativity game')
        + termShot('training-council.png', 'The Round Table, the Respect game')
        + termShot('training-hoard.png', 'The Vanishing Hoard, the Focus game');
    }
    if (w === 'quest-event') {
      return termShot('calendar-planner-event.png', 'Day Planner · Quest Event');
    }
    if (w === 'special-quest') {
      return termShot('special-quest-runner.png', 'Special Quest runner: Vocabulary Vault in progress, with vault gems')
        + termShot('special-quest-projector.png', 'The same Special Quest on the classroom projector');
    }
    if (w === 'levels') {
      return `<div class="live-row live-row--levels">
        <span class="lvl l1">🌱 Wayfinders · Lv 1</span><span class="lvl l2">🔥 Torchbearers · Lv 2</span><span class="lvl l3">🛡️ Shieldbearers · Lv 3</span>
        <span class="lvl l4">⭐ Starseekers · Lv 4</span><span class="lvl l5">⚡ Stormriders · Lv 5</span><span class="lvl l6">🐉 Dragonhearts · Lv 6</span><span class="lvl l7">👑 Sovereigns · Lv 7+</span>
      </div>`;
    }
    if (w === 'houses') {
      return `<div class="live-row live-row--houses">
        <img src="media/dragonflame.webp" alt="" /><img src="media/grizzlymight.webp" alt="" />
        <img src="media/owlwisdom.webp" alt="" /><img src="media/phoenixrising.webp" alt="" />
      </div>`;
    }
    if (w === 'map') {
      return `<figure class="map-stage">
        <div class="map-stage__art">
          <img src="media/ui/quest-world.png" alt="The Team Quest map" />
        </div>
      </figure>${termShot('team-quest.png', 'Team Quest class rank cards')}`;
    }
    if (w === 'nav') {
      const color = term.nav || 'cyan';
      const icon = {
        cyan: 'fa-home',
        purple: 'fa-user-graduate',
        lime: 'fa-store',
        indigo: 'fa-feather-alt',
        pink: 'fa-scroll',
        amber: 'fa-route',
        guild: 'fa-shield-alt',
        rose: 'fa-star',
        teal: 'fa-book-open',
        blue: 'fa-calendar-alt'
      }[color] || 'fa-star';
      return `<a class="dock-mini nav-color-${color}" href="#${term.chapter}"><i class="fas ${icon}"></i>${term.names.en}</a>${
        term.id === 'heros-challenge'
          ? termShot('heros-challenge.png', "Hero's Challenge tab: monthly student ranks")
          : ''
      }`;
    }
    if (w === 'projector') {
      return termShot('projector.png', 'Projector Mode: classroom wallpaper with sky, clocks, lesson ring, class banner, bounty pill, and Sky Cards');
    }
    if (w === 'skill-tree') {
      return termShot('skill-tree.png', 'Guardian Skill Tree with a pending branch');
    }
    if (w === 'starfall') {
      return termShot('starfall.png', 'Starfall: confirm Scholar’s Bonus stars after a high trial');
    }
    if (w === 'chronicle') {
      return termShot('settings-chronicle.png', "Hero’s Chronicle: the hero’s bound book, History of Deeds and Write an entry");
    }
    if (w === 'roster') {
      return termShot('settings-roster.png', 'Manage Students roster: Hero path, Records and Manage tool groups');
    }
    if (w === 'artifacts') {
      return termShot('market-legendaries.png', 'Legendary Artifacts in Mystic Market');
    }
    if (w === 'familiars') {
      return termShot('market-eggs.png', 'Familiar eggs in Mystic Market');
    }
    if (w === 'hero-classes') {
      return `<div class="hero-class-row hero-class-row--mini">
        <article class="hero-class-chip" style="--hc:#16a34a"><span>🛡️</span><strong>Guardian</strong></article>
        <article class="hero-class-chip" style="--hc:#9333ea"><span>🔮</span><strong>Sage</strong></article>
        <article class="hero-class-chip" style="--hc:#2563eb"><span>⚔️</span><strong>Paladin</strong></article>
        <article class="hero-class-chip" style="--hc:#d97706"><span>⚙️</span><strong>Artificer</strong></article>
        <article class="hero-class-chip" style="--hc:#0d9488"><span>⚜️</span><strong>Vanguard</strong></article>
        <article class="hero-class-chip" style="--hc:#0891b2"><span>📜</span><strong>Scholar</strong></article>
        <article class="hero-class-chip" style="--hc:#7c3aed"><span>👟</span><strong>Nomad</strong></article>
        <article class="hero-class-chip" style="--hc:#e11d48"><span>💝</span><strong>Patron</strong></article>
      </div>${termShot('hero-class.png', 'Hero Class ceremony: preview a vocation, then Swear this Path')}`;
    }
    if (w === 'bounty') {
      return `<span class="quest-chip qc-bounty"><i class="fas fa-bullseye"></i> Star Hunt · 12 stars</span> <span class="quest-chip qc-bounty"><i class="fas fa-hourglass-half"></i> Race the Clock · 10:00</span>`;
    }
    if (w === 'guide') {
      return `<button type="button" class="hdr-btn hdr-btn--solid" title="Adventurer's Guide"><i class="fas fa-info"></i></button>${termShot('adventurers-guide.png', 'The Adventurer’s Guide: a field guide with chapter tabs, search and Take me there')}`;
    }
    if (w === 'family') {
      return `<div class="family-card"><span>👨‍👩‍👧</span><div><strong>Family Portal</strong><p>One login per child</p></div></div>`;
    }
    if (w === 'office') {
      return `<div class="office-mini">
        <p class="office-mini__kicker">Secretary</p>
        <strong class="office-mini__title">School Office</strong>
        <div class="office-mini__tabs">
          <span>Home</span><span>School</span><span>Grades</span><span>Messages</span><span class="is-on">Admin</span>
        </div>
        <p class="office-mini__note">Students &amp; Classes, former students, school year, holidays, grading defaults. Not a second classroom.</p>
      </div>`;
    }
    if (w === 'hero-day') {
      return termShot('hero-of-the-day.png', 'Hero of the Day celebration');
    }
    if (w === 'hall-of-heroes') {
      return termShot('hall-of-heroes.png', 'Hall of Heroes stained-glass windows');
    }
    if (w === 'hall-of-prodigies') {
      return termShot('hall-of-prodigies.png', 'Hall of Prodigies: completed months only');
    }
    return '';
  }

  let currentChapter = '';

  function openTerm(id, fromChapter) {
    const term = termById(id);
    const modal = $('#term-modal');
    if (!term || !modal) return;
    const L = lang();
    const title = term.names[L] || term.names.en;
    const titleEl = $('#term-modal-title');
    if (term.id === 'gold') titleEl.innerHTML = goldMark(title);
    else {
      const ico = termIcon(term.id);
      titleEl.innerHTML = ico
        ? `<i class="fas ${ico}" aria-hidden="true"></i> ${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}`
        : title;
    }
    $('#term-modal-def').innerHTML = paintGold(term.def[L] || term.def.en);
    const looks = $('#term-modal-looks');
    const html = widgetHtml(term);
    looks.hidden = !html;
    looks.querySelector('.term-widget').innerHTML = html;
    const more = $('#term-modal-more');
    more.href = '#' + term.chapter;
    const here = fromChapter || currentChapter;
    const sameChapter = !!term.chapter && term.chapter === here;
    more.hidden = sameChapter;
    more.setAttribute('aria-hidden', sameChapter ? 'true' : 'false');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    $('#term-modal-close')?.focus();
  }

  function closeTerm() {
    const modal = $('#term-modal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9α-ωάέήίόύώϊϋΐΰ\s]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokensOf(raw) {
    return norm(raw).split(' ').filter((t) => t.length >= 2);
  }

  function hayForChapter(id) {
    const ch = (G.chapters || []).find((c) => c.id === id);
    const extra = ((G.search || {})[id] || []).join(' ');
    const kick = (G.kickers || {})[id] || {};
    const termBits = (G.terms || [])
      .filter((term) => term.chapter === id)
      .map((term) => [term.names.en, term.names.el, (term.aliases || []).join(' ')].join(' '))
      .join(' ');
    return norm([id, ch?.titleEn, ch?.titleEl, kick.en, kick.el, extra, termBits, ch?.textEn, ch?.textEl].join(' '));
  }

  function hayForTerm(term) {
    return norm([
      term.names.en,
      term.names.el,
      (term.aliases || []).join(' '),
      term.def?.en,
      term.def?.el,
      term.confuse?.en,
      term.confuse?.el,
      term.chapter
    ].join(' '));
  }

  function scoreBlob(hay, q, tokens) {
    if (!tokens.length) return 0;
    let score = 0;
    if (hay.includes(q)) score += 80;
    if (tokens.every((tok) => hay.includes(tok))) score += 20;
    if (hay.includes(tokens.join(' '))) score += 40;
    return score;
  }

  function runSearch(raw) {
    const q = norm(raw);
    const tokens = tokensOf(raw);
    const panel = $('#search-panel');
    const links = $$('.nav-link');
    if (!tokens.length) {
      links.forEach((a) => a.classList.remove('hidden-nav', 'search-hit'));
      $$('.nav-group').forEach((g) => { g.hidden = false; });
      if (panel) { panel.hidden = true; panel.innerHTML = ''; }
      return;
    }
    const chapterHits = [];
    links.forEach((a) => {
      const id = a.dataset.chapter;
      const hay = hayForChapter(id);
      const score = scoreBlob(hay, q, tokens);
      const hit = score > 0;
      a.classList.toggle('hidden-nav', !hit);
      a.classList.toggle('search-hit', hit);
      if (hit) chapterHits.push({ id, label: a.textContent.trim(), href: a.getAttribute('href'), score });
    });
    chapterHits.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
    $$('.nav-group').forEach((g) => {
      const any = $$('.nav-link', g).some((a) => !a.classList.contains('hidden-nav'));
      g.hidden = !any;
    });
    const termHits = (G.terms || [])
      .map((term) => ({ term, score: scoreBlob(hayForTerm(term), q, tokens) }))
      .filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score);
    if (!panel) return;
    if (!chapterHits.length && !termHits.length) {
      panel.hidden = false;
      panel.innerHTML = `<p class="search-empty">${t('searchEmpty')}</p>`;
      return;
    }
    panel.hidden = false;
    panel.innerHTML = `
      ${termHits.length ? `<p class="search-kicker">${t('searchTerms')}</p><ul>${termHits.map((row) => `<li><button type="button" class="search-term" data-term="${row.term.id}">${row.term.names[lang()] || row.term.names.en}</button></li>`).join('')}</ul>` : ''}
      ${chapterHits.length ? `<p class="search-kicker">${t('searchChapters')}</p><ul>${chapterHits.map((h) => `<li><a href="${h.href}">${h.label}</a></li>`).join('')}</ul>` : ''}
    `;
  }

  function bindPlanExplorer() {
    $$('.plan-explorer').forEach((root) => {
      const panes = $$('[data-plan-pane]', root);
      const tabs = $$('[data-plan-tab]', root);
      const order = ['starter', 'pro', 'elite'];
      function show(id) {
        panes.forEach((p) => { p.hidden = p.getAttribute('data-plan-pane') !== id; });
        tabs.forEach((b) => b.classList.toggle('is-on', b.getAttribute('data-plan-tab') === id));
        root.dataset.plan = id;
      }
      tabs.forEach((b) => b.addEventListener('click', () => show(b.getAttribute('data-plan-tab'))));
      $('[data-plan-prev]', root)?.addEventListener('click', () => {
        const i = Math.max(0, order.indexOf(root.dataset.plan) - 1);
        show(order[i]);
      });
      $('[data-plan-next]', root)?.addEventListener('click', () => {
        const i = Math.min(order.length - 1, order.indexOf(root.dataset.plan) + 1);
        show(order[i]);
      });
      show(root.dataset.plan || 'starter');
    });
  }

  // ─── Your Year of Quest: start month, plan filter, "You are here", links into a section ───
  const YJ_SCHOOL_MONTHS = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
  const YJ_MONTHS = {
    en: ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    el: ['', 'Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος']
  };
  const YJ_NEXT_YEAR = { en: 'next school year', el: 'επόμενη χρονιά' };
  const YJ_KEY = 'gcq-guidebook-year';
  const YJ_TIERS = ['starter', 'pro', 'elite'];

  /** Same loose form as year-journey-view.mjs#headingKey (plan badges drop the brackets). */
  function headingKey(text) {
    return String(text || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function yjLoad() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(YJ_KEY) || '{}') || {}; } catch (_) {}
    const start = YJ_SCHOOL_MONTHS.includes(Number(saved.start)) ? Number(saved.start) : 9;
    const plan = ['all', ...YJ_TIERS].includes(saved.plan) ? saved.plan : 'all';
    return { start, plan };
  }

  function yjSave(state) {
    try { localStorage.setItem(YJ_KEY, JSON.stringify(state)); } catch (_) {}
  }

  /** Months since the class started, in school months (null in the summer). */
  function yjMonthsIn(start, now = new Date()) {
    const cur = YJ_SCHOOL_MONTHS.indexOf(now.getMonth() + 1);
    if (cur < 0) return null;
    return cur - YJ_SCHOOL_MONTHS.indexOf(start);
  }

  function yjMonthLabel(stage, at, start, code) {
    const names = YJ_MONTHS[code];
    if (at < 0) return names[start];
    const idx = YJ_SCHOOL_MONTHS.indexOf(start) + at;
    if (idx >= YJ_SCHOOL_MONTHS.length) return YJ_NEXT_YEAR[code];
    const m = YJ_SCHOOL_MONTHS[idx];
    return stage === 'finale' && m !== 6 ? `${names[m]} → ${names[6]}` : names[m];
  }

  function yjApply(state) {
    const now = new Date();
    const into = yjMonthsIn(state.start, now);
    const rank = state.plan === 'all' ? 3 : YJ_TIERS.indexOf(state.plan) + 1;
    $$('[data-yj]').forEach((root) => {
      const code = root.getAttribute('data-yj-lang') === 'el' ? 'el' : 'en';
      const select = $('[data-yj-start]', root);
      if (select) select.value = String(state.start);
      $$('[data-yj-plan]', root).forEach((btn) => {
        const on = btn.getAttribute('data-yj-plan') === state.plan;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
      });
      $$('[data-yj-stage]', root).forEach((li) => {
        const at = Number(li.getAttribute('data-yj-at'));
        const stage = li.getAttribute('data-yj-stage');
        const month = $('[data-yj-month]', li);
        if (month) month.textContent = yjMonthLabel(stage, at, state.start, code);
        li.classList.toggle('is-next-year', at >= 0 && YJ_SCHOOL_MONTHS.indexOf(state.start) + at >= YJ_SCHOOL_MONTHS.length);
        let here = false;
        if (into !== null) {
          if (into < 0) here = at < 0;
          else if (into >= 7) here = stage === 'finale';
          else if (at === into) here = at !== 0 || (stage === 'core') === (now.getDate() <= 14);
        }
        li.classList.toggle('is-here', here);
        const steps = $$('.yj-step', li);
        let open = 0;
        steps.forEach((step) => {
          const locked = YJ_TIERS.indexOf(step.getAttribute('data-yj-tier')) + 1 > rank;
          step.classList.toggle('is-locked', locked);
          if (!locked) open += 1;
        });
        li.classList.toggle('is-all-locked', steps.length > 0 && open === 0);
      });
    });
    $$('#year-journey [data-yj-cal]').forEach((col) => {
      col.classList.toggle('is-now', Number(col.getAttribute('data-yj-cal')) === now.getMonth() + 1);
    });
    $$('#year-journey .yj-moment, #year-journey .yj-cal__notes li, #year-journey .yj-trigger').forEach((el) => {
      el.classList.toggle('is-locked', YJ_TIERS.indexOf(el.getAttribute('data-yj-tier')) + 1 > rank);
    });
  }

  function bindYearJourney() {
    if (!$('[data-yj]')) return;
    const state = yjLoad();
    $$('[data-yj-start]').forEach((select) => select.addEventListener('change', () => {
      state.start = Number(select.value) || 9;
      yjSave(state);
      yjApply(state);
    }));
    $$('[data-yj-plan]').forEach((btn) => btn.addEventListener('click', () => {
      state.plan = btn.getAttribute('data-yj-plan') || 'all';
      yjSave(state);
      yjApply(state);
    }));
    yjApply(state);
  }

  /** A Year of Quest link: open the chapter at the named section, in the language being read. */
  function goToSection(btn) {
    const wrap = document.getElementById(btn.getAttribute('data-yj-chapter') || '');
    if (!wrap) return;
    const box = $(`.chapter-lang[data-lang="${lang()}"]`, wrap) || wrap;
    const want = btn.getAttribute('data-yj-head') || '';
    const target = want
      ? $$('.prose > h3, .prose > h4, .prose > h5', box).find((h) => headingKey(h.textContent) === want)
      : null;
    navigate(wrap.id);
    if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (target) {
      target.classList.remove('yj-flash');
      void target.offsetWidth;
      target.classList.add('yj-flash');
      setTimeout(() => target.classList.remove('yj-flash'), 2400);
    }
  }

  document.addEventListener('click', (e) => {
    const yjGo = e.target.closest('.yj-go[data-yj-chapter]');
    if (yjGo) {
      e.preventDefault();
      goToSection(yjGo);
      return;
    }
    const termBtn = e.target.closest('[data-term]');
    if (termBtn) {
      e.preventDefault();
      const wrap = termBtn.closest('.chapter-wrap');
      openTerm(termBtn.getAttribute('data-term'), wrap?.id || currentChapter);
      if (e.target.closest('#rail')) toggleRail(false);
      return;
    }
    const link = e.target.closest('a[href^="#"]');
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && pages.some(p => p.id === link.hash.slice(1))) {
      e.preventDefault();
      navigate(link.hash.slice(1));
    }
    if (e.target.closest('[data-term-close]') || e.target === $('#term-modal')) closeTerm();
    if (e.target.closest('#term-modal a')) closeTerm();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeTerm(); toggleRail(false); } });

  $('#search')?.addEventListener('input', (e) => runSearch(e.target.value));
  $('#search')?.addEventListener('focus', () => {
    if ($('#search').value.trim()) runSearch($('#search').value);
  });

  $$('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLang(btn.dataset.lang);
      showPage(false);
    });
  });

  const rail = $('#rail');
  const menu = $('#menu-btn');
  const pages = [$('#cover'), ...$$('.chapter-wrap')];
  const picker = $('.section-picker');
  const mobile = matchMedia('(max-width: 980px)');
  function toggleRail(open) {
    rail.classList.toggle('open', open);
    rail.inert = mobile.matches && !open;
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.setAttribute('aria-controls', 'rail');
  menu.addEventListener('click', () => toggleRail(!rail.classList.contains('open')));
  mobile.addEventListener('change', () => toggleRail(false));
  document.addEventListener('click', e => {
    if (!e.target.closest('#rail, #menu-btn')) toggleRail(false);
  });
  function navigate(id) {
    toggleRail(false);
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    showPage(true);
  }
  function showPage(reset) {
    const index = Math.max(0, pages.findIndex(page => page.id === location.hash.slice(1)));
    const page = pages[index];
    currentChapter = page.id;
    pages.forEach(p => p.toggleAttribute('data-closed', p !== page));
    $$('.page-tools, .page-turn').forEach(bar => { bar.hidden = !index; });
    $$('.nav-link, .rail-brand').forEach(link => {
      const active = link.hash === '#' + page.id;
      link.classList.toggle('active', active);
      if (active) {
        link.setAttribute('aria-current', 'page');
        const rect = link.getBoundingClientRect();
        if (rect.top < 10 || rect.bottom > innerHeight - 20) rail.scrollTop += rect.top - innerHeight / 2;
      } else link.removeAttribute('aria-current');
    });
    if (index) {
      $('.page-count').textContent = index + ' / ' + (pages.length - 1);
      const headings = $$('.chapter-lang:not([hidden]) .prose > :is(h3,h4)', page);
      picker.replaceChildren(new Option(t('onPage'), ''), ...headings.map((h,i) => new Option(h.textContent.trim(), i)));
      picker.disabled = !headings.length;
      picker.setAttribute('aria-label', t('onPage'));
      picker.onchange = () => {
        if (picker.value !== '') headings[Number(picker.value)].scrollIntoView({behavior: 'instant'});
        picker.selectedIndex = 0;
      };
      for (const [direction, offset] of [['prev', -1], ['next', 1]]) {
        const dest = pages[index + offset] || pages[0];
        const title = dest === pages[0] ? t('backCover') : $('.chapter-lang:not([hidden]) h2', dest).textContent;
        const label = (offset < 0 ? t('previousPage') : t('nextPage')) + ' · ' + title;
        $$('.page-' + direction).forEach(a => {
          a.href = '#' + dest.id;
          a.setAttribute('aria-label', label);
          a.title = label;
          if (a.closest('.page-turn')) {
            const arrow = document.createElement('i');
            arrow.className = 'fas fa-arrow-' + (offset < 0 ? 'left' : 'right');
            arrow.setAttribute('aria-hidden', 'true');
            const caption = document.createElement('span');
            const hint = document.createElement('small');
            hint.textContent = offset < 0 ? t('previousPage') : t('nextPage');
            const shortTitle = dest === pages[0] ? title : G.kickers[dest.id]?.[lang()] || title;
            caption.append(hint, shortTitle.replace(/^Tab · /, ''));
            a.replaceChildren(arrow, caption);
          }
        });
      }
    }
    if (reset) {
      page.tabIndex = -1;
      page.focus({preventScroll:true});
      window.scrollTo({top:0, behavior:'instant'});
    }
  }
  window.addEventListener('hashchange', () => showPage(true));
  toggleRail(false);
  bindPlanExplorer();
  bindYearJourney();
  let start = 'en';
  try { start = localStorage.getItem('gcq-guidebook-lang') || 'en'; } catch (_) {}
  applyLang(start);
  showPage(true);
})();
