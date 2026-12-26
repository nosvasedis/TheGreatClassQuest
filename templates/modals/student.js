// templates/modals/student.js
// Edit student, award note, note, move student

export const studentModalsHTML = `
    <div id="edit-student-modal"
        class="dk-veil fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4 hidden overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-student-title">

        <!-- One child on one page: portrait and name, special days, hero, and doors to everything else -->
        <div class="sp-passport dk-win pop-in">
            <header class="dk-win__head">
                <div class="dk-win__copy">
                    <h2 id="edit-student-title" class="dk-win__title">Student details</h2>
                    <p id="edit-student-header-subtitle" class="dk-win__sub">Name, special days and hero</p>
                </div>
                <button type="button" id="edit-student-top-close-btn" class="dk-win__close" aria-label="Close">&times;</button>
            </header>

            <div class="sp-spread dk-win__body">
                <input type="hidden" id="edit-student-id-input-full">
                <div class="sp-pages dk-rise">
                    <section id="edit-student-panel-profile" class="edit-student-tab-panel sp-section sp-section--id" aria-label="Who they are">
                        <div class="sp-photo">
                            <div id="edit-student-header-avatar" class="enlargeable-avatar sp-photo__img"
                                title="View portrait" role="button" tabindex="0" aria-label="View portrait"></div>
                            <button type="button" id="edit-student-open-avatar-btn" data-teacher-only
                                class="edit-student-forge-btn dk-btn dk-btn--quiet dk-btn--sm" aria-label="Open Avatar Forge">
                                <span id="edit-student-avatar-preview-box" class="edit-student-forge-btn__portrait" aria-hidden="true"></span>
                                <span>New portrait</span>
                            </button>
                            <p id="edit-student-avatar-status" class="sr-only">Using initials</p>
                        </div>
                        <div class="sp-id">
                            <div>
                                <label for="edit-student-name-input-full" class="dk-label">Name</label>
                                <input type="text" id="edit-student-name-input-full" class="dk-field" placeholder="Student's full name" autocomplete="off" required>
                            </div>
                            <div class="sp-line">
                                <span class="sp-line__what">Class</span>
                                <span class="sp-line__copy"><span id="edit-student-current-class-display" class="sp-line__value">--</span>
                                <span id="edit-student-current-league-display" class="sp-line__sub">--</span></span>
                            </div>
                            <div class="sp-line">
                                <span class="sp-line__what">Guild</span>
                                <span class="sp-line__copy"><span id="edit-student-current-guild-display" class="sp-line__value">Unassigned</span>
                                <span id="edit-student-current-guild-desc" class="sp-line__sub">No guild yet</span></span>
                                <button type="button" id="edit-student-quick-guild-btn" data-teacher-only class="dk-btn dk-btn--gold dk-btn--sm">Guild Quiz</button>
                            </div>
                        </div>
                        <dl class="sp-record" aria-label="Stars and gold">
                            <div><dt>Stars, all time</dt><dd id="edit-student-stat-total-stars">0</dd></div>
                            <div><dt>This month</dt><dd id="edit-student-stat-monthly-stars">0</dd></div>
                            <div><dt>Gold</dt><dd id="edit-student-stat-gold">0</dd></div>
                            <div><dt>Hero level</dt><dd id="edit-student-stat-hero-level">1</dd></div>
                        </dl>
                    </section>

                    <section id="edit-student-panel-dates" class="edit-student-tab-panel sp-section" aria-labelledby="sp-dates-heading">
                        <h3 id="sp-dates-heading" class="sp-heading"><span data-dk-icon="birthday"></span>Special days</h3>
                        <div class="sp-day" data-stamp="birthday">
                            <div class="sp-day__top">
                                <span class="dk-label">Birthday</span>
                                <span class="sp-day__date" data-stamp-date="birthday">Not set yet</span>
                                <button type="button" id="edit-student-clear-birthday-btn" class="sp-day__clear" aria-label="Clear the birthday">Clear</button>
                            </div>
                            <div class="sp-day__row">
                                <label class="sr-only" for="edit-student-birthday-day">Birthday, day</label>
                                <select id="edit-student-birthday-day" class="dk-field sp-day__day"></select>
                                <label class="sr-only" for="edit-student-birthday-month">Birthday, month</label>
                                <select id="edit-student-birthday-month" class="dk-field"></select>
                            </div>
                        </div>
                        <div class="sp-day" data-stamp="nameday">
                            <div class="sp-day__top">
                                <span class="dk-label">Name day</span>
                                <span class="sp-day__date" data-stamp-date="nameday">Not set yet</span>
                                <button type="button" id="edit-student-clear-nameday-btn" class="sp-day__clear" aria-label="Clear the name day">Clear</button>
                            </div>
                            <div class="sp-day__row">
                                <label class="sr-only" for="edit-student-nameday-day">Name day, day</label>
                                <select id="edit-student-nameday-day" class="dk-field sp-day__day"></select>
                                <label class="sr-only" for="edit-student-nameday-month">Name day, month</label>
                                <select id="edit-student-nameday-month" class="dk-field"></select>
                                <button type="button" id="lookup-nameday-btn" class="dk-btn dk-btn--quiet sp-lookup">Find it</button>
                            </div>
                        </div>
                        <p class="dk-help">On the day, the class sees a celebration and they get bonus stars.</p>
                    </section>

                    <section id="edit-student-panel-hero" class="edit-student-tab-panel sp-section" aria-labelledby="sp-hero-heading">
                        <h3 id="sp-hero-heading" class="sr-only">Hero</h3>
                        <div id="edit-student-hero-summary" class="sp-visa">
                            <span class="sp-visa__emblem" data-dk-icon="hero"></span>
                            <div class="sp-visa__body">
                                <p id="edit-student-hero-summary-name" class="sp-visa__name">No hero class yet</p>
                                <p id="edit-student-hero-summary-virtue" class="sp-visa__virtue"></p>
                                <p id="edit-student-hero-summary-perk" class="sp-visa__perk"></p>
                            </div>
                            <div class="sp-visa__actions" data-teacher-only>
                                <button type="button" id="edit-student-choose-hero-class-btn" class="dk-btn dk-btn--sm"><span id="edit-student-choose-hero-class-label">Choose Hero Class</span></button>
                                <button type="button" id="edit-student-open-skilltree-btn" class="dk-btn dk-btn--quiet dk-btn--sm">Skill tree</button>
                            </div>
                        </div>
                        <p id="hero-class-tier-note" class="sp-note"></p>
                    </section>

                    <section id="edit-student-panel-actions" class="edit-student-tab-panel sp-section sp-section--tools" aria-labelledby="sp-tools-heading">
                        <h3 id="sp-tools-heading" class="sp-heading"><span data-teacher-only>Open for this student</span><span data-office-only>Office desk</span></h3>
                        <div class="sp-tools" data-office-only>
                            <button type="button" id="edit-student-office-notes-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="chronicle"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Notes</span><span class="sp-tool__hint">Office notes</span></span>
                                <span id="edit-student-office-notes-count" class="sp-tool__count hidden">0</span>
                            </button>
                            <button type="button" id="edit-student-office-move-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="move"></span>
                                <span class="sp-tool__copy"><span id="edit-student-office-move-label" class="sp-tool__label">Move class</span><span class="sp-tool__hint">To another class</span></span>
                            </button>
                            <button type="button" id="edit-student-office-family-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="access"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Family login</span><span class="sp-tool__hint">See or create it</span></span>
                            </button>
                            <button type="button" id="edit-student-office-grades-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="grading"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Grades</span><span class="sp-tool__hint">Tests and marks</span></span>
                            </button>
                            <button type="button" id="edit-student-office-leave-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="waiting"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Leaves school</span><span class="sp-tool__hint">Record that they go</span></span>
                            </button>
                        </div>
                        <div class="sp-tools" data-teacher-only>
                            <button type="button" id="edit-student-hub-chronicle-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="chronicle"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Chronicle</span><span class="sp-tool__hint">Your private notes</span></span>
                            </button>
                            <button type="button" id="edit-student-hub-analytics-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="folio"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Folio</span><span class="sp-tool__hint">Scores and history</span></span>
                            </button>
                            <button type="button" id="edit-student-hub-certificate-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="certificate"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Certificate</span><span class="sp-tool__hint">Print or save praise</span></span>
                            </button>
                            <button type="button" id="edit-student-hub-avatar-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="portrait"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Portrait</span><span class="sp-tool__hint">Avatar Forge</span></span>
                            </button>
                            <button type="button" id="edit-student-hub-skilltree-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="skills"></span>
                                <span class="sp-tool__copy"><span class="sp-tool__label">Skill tree</span><span class="sp-tool__hint">Skills they learned</span></span>
                            </button>
                            <button type="button" id="edit-student-hub-move-btn" class="sp-tool">
                                <span class="sp-tool__icon" data-dk-icon="move"></span>
                                <span class="sp-tool__copy"><span id="edit-student-hub-move-label" class="sp-tool__label">Move class</span><span class="sp-tool__hint">Or the waiting list</span></span>
                            </button>
                        </div>
                    </section>
                </div>
            </div>

            <!-- Sticky Modal Footer -->
            <footer class="dk-win__foot">
                <p id="edit-student-dirty-note" class="sp-status" aria-live="polite">No changes yet</p>
                <button type="button" id="edit-student-cancel-btn" class="dk-btn dk-btn--text">Cancel</button>
                <button type="button" id="edit-student-confirm-btn" class="dk-btn dk-btn--gold sp-save">Save changes</button>
            </footer>
        </div>
    </div>

    <div id="award-note-modal"
        class="fixed inset-0 bg-black/50 z-[72] flex items-center justify-center p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="award-note-title">
        <div class="diary-sticky pop-in">
            <span class="diary-sticky__tape" aria-hidden="true"></span>
            <h2 id="award-note-title" class="diary-sticky__title">A note for this award</h2>
            <input type="hidden" id="award-note-log-id-input">
            <label for="award-note-textarea" class="sr-only">Your personal note for this award</label>
            <textarea id="award-note-textarea" rows="4" class="diary-sticky__text"
                placeholder="What did this hero do to earn it?"></textarea>
            <div class="diary-sticky__actions">
                <button id="award-note-cancel-btn" type="button" class="diary-sticky__btn diary-sticky__btn--ghost">Cancel</button>
                <button id="award-note-confirm-btn" type="button" class="diary-sticky__btn diary-sticky__btn--save"><svg class="diary-sticky__pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.200 13h1.600l-.300 9.500h-1z" fill="#d6dbe8"/><path d="M8 2.500h8l-1.200 6.200c2.300 1 3.700 2.700 3.700 5.300h-13c0-2.600 1.400-4.300 3.700-5.300z" fill="#fff3c4"/><path d="M12.500 2.500H16l-1.200 6.200c2.300 1 3.700 2.700 3.700 5.300h-5z" fill="#e8b84a"/></svg> Save note</button>
            </div>
        </div>
    </div>

    <div id="note-modal"
        class="fixed inset-0 bg-black/50 z-[72] flex items-center justify-center p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="note-modal-title">
        <div class="diary-sticky pop-in">
            <span class="diary-sticky__tape" aria-hidden="true"></span>
            <h2 id="note-modal-title" class="diary-sticky__title">A note for this page</h2>
            <p id="note-modal-page" class="diary-sticky__page"></p>
            <input type="hidden" id="note-log-id-input">
            <label for="note-textarea" class="sr-only">Your note for this day's page</label>
            <textarea id="note-textarea" rows="5" class="diary-sticky__text" maxlength="400"
                placeholder="A few words for the class to remember about this day…"></textarea>
            <p class="diary-sticky__hint">It appears on the page as a sticky note, signed with your name. Leave it empty to remove it.</p>
            <div class="diary-sticky__actions">
                <button id="note-cancel-btn" type="button" class="diary-sticky__btn diary-sticky__btn--ghost">Cancel</button>
                <button id="note-confirm-btn" type="button" class="diary-sticky__btn diary-sticky__btn--save"><svg class="diary-sticky__pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.200 13h1.600l-.300 9.500h-1z" fill="#d6dbe8"/><path d="M8 2.500h8l-1.200 6.200c2.300 1 3.700 2.700 3.700 5.300h-13c0-2.600 1.400-4.300 3.700-5.300z" fill="#fff3c4"/><path d="M12.500 2.500H16l-1.200 6.200c2.300 1 3.700 2.700 3.700 5.300h-5z" fill="#e8b84a"/></svg> Stick it on</button>
            </div>
        </div>
    </div>

    <!-- Move Student: "transfer orders". Rendered by ui/modals/moveStudent.js, styled in styles/move_student.css. -->
    <div id="move-student-modal"
        class="move-student-modal fixed inset-0 bg-black/50 z-[72] flex items-center justify-center p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="move-student-title">
        <div class="ms-card pop-in"></div>
    </div>
`;
