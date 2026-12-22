// Teacher onboarding setup screen (shown when a teacher still needs their first class).
// Behaviour: features/schoolSetup.js. Look: styles/setup_quest.css (su-*).

export const setupHTML = `
    <div id="setup-screen" class="su-screen fixed inset-0 z-40 hidden overflow-y-auto">
        <div class="su-sky" aria-hidden="true">
            <span class="su-sun"></span>
            <span class="su-cloud su-cloud--a"></span>
            <span class="su-cloud su-cloud--b"></span>
            <svg class="su-hills" viewBox="0 0 1440 260" preserveAspectRatio="none">
                <path fill="#a7e3b4" d="M0 130C200 60 380 90 560 130s360 50 560-10 240-50 320-30v170H0z"/>
                <path fill="#74cf8d" d="M0 175c180-50 330-40 520-5s380 45 560 0 260-40 360-15v105H0z"/>
                <path fill="#4db870" d="M0 215c240-35 420-20 700 0s520 5 740-15v60H0z"/>
            </svg>
        </div>

        <div class="su-wrap">
            <header class="su-head">
                <p class="su-head__kicker">Teacher Setup Quest</p>
                <h1 id="setup-title">Set up your teacher adventure</h1>
                <p id="setup-subtitle">Before entering the app, add your own classes and the students you teach.</p>
                <ol class="su-road">
                    <li class="su-stop su-stop--make"><span><i class="fas fa-pencil" aria-hidden="true"></i></span><b>Make a class</b></li>
                    <li class="su-stop su-stop--check"><span><i class="fas fa-list-check" aria-hidden="true"></i></span><b>Check your list</b></li>
                    <li class="su-stop su-stop--enter"><span><i class="fas fa-dragon" aria-hidden="true"></i></span><b>Enter the Quest</b></li>
                </ol>
            </header>

            <div class="su-desk">
                <section class="su-card su-form" aria-labelledby="setup-form-title">
                    <div class="su-card__head">
                        <h2 id="setup-form-title">Add your classes</h2>
                        <p>One class at a time. No students yet? Leave the box empty and add them later inside the app.</p>
                    </div>

                    <div class="su-row su-row--top">
                        <div class="su-emblem">
                            <div id="setup-class-logo-preview" class="su-emblem__face">📚</div>
                            <button type="button" id="setup-logo-picker-btn" class="su-btn su-btn--soft"><i class="fas fa-icons" aria-hidden="true"></i><span>Choose emblem</span></button>
                            <input type="hidden" id="setup-class-logo" value="📚">
                        </div>
                        <div class="su-fields">
                            <div>
                                <label for="setup-class-name">Class name</label>
                                <div class="su-row">
                                    <input type="text" id="setup-class-name" placeholder="e.g. Star Seekers">
                                    <button type="button" id="setup-generate-class-name-btn" class="su-btn su-btn--magic"><i class="fas fa-wand-magic-sparkles"></i><span>Suggest with AI</span></button>
                                </div>
                                <div id="setup-class-name-suggestions" class="su-ideas"></div>
                            </div>
                            <div>
                                <label for="setup-class-level">League</label>
                                <select id="setup-class-level"></select>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label for="setup-class-students">Students in this class</label>
                        <textarea id="setup-class-students" rows="7" placeholder="One student per line&#10;Maria Papadopoulou&#10;Nikos Georgiou&#10;Eleni Ioannou"></textarea>
                        <p class="su-hint">Write each full name on its own line. The first word is the name GCQ uses in greetings.</p>
                    </div>

                    <div class="su-row">
                        <button type="button" id="setup-add-class-btn" class="su-btn su-btn--main"><i class="fas fa-plus" aria-hidden="true"></i> Add This Class</button>
                        <button type="button" id="setup-clear-class-form-btn" class="su-btn su-btn--quiet">Clear Form</button>
                    </div>
                </section>

                <section class="su-card su-list" aria-labelledby="setup-list-title">
                    <div class="su-card__head su-list__head">
                        <div>
                            <h2 id="setup-list-title">Your classes</h2>
                            <p id="setup-class-limit-copy">GCQ will show the current school limits here.</p>
                        </div>
                        <div id="setup-draft-count" class="su-count" aria-label="Classes ready to save">0</div>
                    </div>
                    <dl class="su-facts">
                        <div><dt>Current plan</dt><dd id="setup-tier-summary">Starter</dd></div>
                        <div><dt>School class limit</dt><dd id="setup-class-limit-summary">6 classes</dd></div>
                        <div><dt>Already saved</dt><dd id="setup-existing-classes-summary">0</dd></div>
                        <div><dt>You can still add</dt><dd id="setup-remaining-classes-summary">6</dd></div>
                    </dl>
                    <div id="setup-draft-classes-list" class="su-drafts"></div>
                </section>
            </div>

            <section class="su-gate">
                <div>
                    <h2>One last step</h2>
                    <p id="setup-enter-copy">When you press this button, GCQ creates your classes, adds your students, and opens the app.</p>
                    <p id="setup-enter-hint" class="su-gate__hint hidden" role="alert">Add at least one class before entering the app.</p>
                </div>
                <button type="button" id="setup-enter-quest-btn" class="su-btn su-btn--gate"><i class="fas fa-dragon"></i><span>Save Everything & Enter the Quest</span></button>
            </section>

            <section class="su-invite">
                <div>
                    <h3>Invite other teachers later</h3>
                    <p>After you enter the app, share this sign-up link with colleagues from the same school. School-wide settings stay with the Secretary.</p>
                </div>
                <div class="su-row">
                    <input type="text" id="setup-invite-link" readonly aria-label="Sign-up link">
                    <button type="button" id="setup-copy-link-btn" class="su-btn su-btn--soft"><i class="fas fa-copy" aria-hidden="true"></i> Copy Link</button>
                </div>
            </section>
        </div>
    </div>
`;
