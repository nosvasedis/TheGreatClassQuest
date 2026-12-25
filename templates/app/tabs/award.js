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
                        <span id="award-lesson-slot" class="aw-lesson-slot hidden"></span>
                        <button id="open-teacher-boon-btn" class="aw-tboon hidden" type="button"
                            title="Teacher Boon: gift 2 stars to one hero this month"
                            aria-label="Teacher Boon: gift 2 stars to one hero this month">
                            <span class="aw-tboon__sky" aria-hidden="true"><i class="aw-tboon__shoot"></i></span>
                            <span class="aw-tboon__stars" aria-hidden="true"><i class="aw-charm aw-charm--star aw-tboon__star aw-tboon__star--1"></i><i class="aw-charm aw-charm--star aw-tboon__star aw-tboon__star--2"></i></span>
                            <span class="aw-tboon__words" aria-hidden="true"><span class="aw-tboon__name">Teacher Boon</span><span class="aw-tboon__line">Two stars for one hero</span></span>
                        </button>
                        </div>
                    </header>

                    <div id="award-phone-dock" class="aw-dock-wrap hidden"></div>

                    <div id="award-stars-student-list" class="aw-sky-grid">
                    </div>
                </div>
            </div>
`;
