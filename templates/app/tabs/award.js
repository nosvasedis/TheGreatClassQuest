// templates/app/tabs/award.js

export const awardTabHTML = `
            <div id="award-stars-tab" class="app-tab hidden">
                <div class="max-w-4xl mx-auto aw-stage-wide">
                    <!-- The star board: title, the class's constellation (ui/tabs/award.js) and the Teacher Boon. Styles: award_board.css -->
                    <header class="aw-board">
                        <span class="aw-board__crest" aria-hidden="true"><span class="aw-board__crest-rays"></span><span class="aw-board__crest-star"></span></span>
                        <div class="aw-board__title">
                            <h2 class="font-title aw-board__name">Award Stars</h2>
                            <p class="aw-board__motto">Effort · Courage · Kindness</p>
                        </div>
                        <div id="award-sky-summary" class="aw-sky-summary hidden"></div>
                        <div class="award-stars-toolbar">
                        <button id="open-teacher-boon-btn"
                            class="teacher-boon-launch-btn hidden"
                            type="button"
                            title="Teacher Boon: gift 2 stars to one hero this month"
                            aria-label="Teacher Boon: gift 2 stars to one hero this month">
                            <span class="teacher-boon-launch-btn__glow" aria-hidden="true"></span>
                            <span class="teacher-boon-launch-btn__halo" aria-hidden="true"></span>
                            <span class="teacher-boon-launch-btn__body" aria-hidden="true">
                                <span class="teacher-boon-launch-btn__shimmer"></span>
                                <span class="teacher-boon-launch-btn__seal">
                                    <span class="teacher-boon-launch-btn__orbit"><i>&#10022;</i><i>&#10022;</i></span>
                                    <span class="teacher-boon-launch-btn__seal-core">
                                        <i class="fas fa-gift teacher-boon-launch-btn__icon"></i>
                                    </span>
                                </span>
                                <span class="teacher-boon-launch-btn__text">
                                    <span class="teacher-boon-launch-btn__kicker">Month's end gift</span>
                                    <span class="teacher-boon-launch-btn__label">Teacher Boon</span>
                                </span>
                                <span class="teacher-boon-launch-btn__gift">+2 <i class="fas fa-star"></i></span>
                            </span>
                            <span class="teacher-boon-launch-btn__sparkle teacher-boon-launch-btn__sparkle--a" aria-hidden="true">&#10022;</span>
                            <span class="teacher-boon-launch-btn__sparkle teacher-boon-launch-btn__sparkle--b" aria-hidden="true">&#10023;</span>
                            <span class="teacher-boon-launch-btn__sparkle teacher-boon-launch-btn__sparkle--c" aria-hidden="true">&#10022;</span>
                            <span class="teacher-boon-launch-btn__sparkle teacher-boon-launch-btn__sparkle--d" aria-hidden="true">&#10023;</span>
                        </button>
                        </div>
                    </header>

                    <div id="award-lesson-note" class="aw-lesson-note hidden"></div>
                    <div id="award-phone-dock" class="aw-dock-wrap hidden"></div>

                    <div id="award-stars-student-list" class="aw-sky-grid">
                    </div>
                </div>
            </div>
`;
