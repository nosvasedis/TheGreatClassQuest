// templates/app/tabs/students.js
// The student album: names on the left page, the open child on the right page.
// Drawn by ui/tabs/classes.js renderManageStudentsTab, styles in styles/student_roster.css.

export const studentsTabHTML = `
    <div id="manage-students-tab" class="app-tab hidden">
        <div class="sa-room">

            <!-- Students from last year who still need a class (only when there are some) -->
            <div id="returning-students-panel" class="hidden"></div>

            <section id="student-album" class="sa-album" data-view="list" aria-label="Student album">
                <div class="sa-left">
                    <header class="sa-head">
                        <button id="back-to-classes-btn" type="button" class="dk-btn dk-btn--quiet dk-btn--sm sa-back" aria-label="Back to My Classes">Classes</button>
                        <span id="manage-class-logo" class="sa-head__logo dk-seat" aria-hidden="true"></span>
                        <div class="sa-head__name">
                            <h2 class="sa-head__title" id="manage-class-name"></h2>
                            <p id="student-count-badge" class="sa-head__count"><span id="student-count-number">0</span> <span class="sa-many">students</span><span class="sa-one">student</span></p>
                        </div>
                    </header>
                    <input type="search" id="student-search" class="dk-field sa-search" placeholder="Find a student" aria-label="Find a student"
                        autocomplete="off" spellcheck="false">
                    <div id="roster-todo" class="roster-todo hidden" role="group" aria-label="Waiting for you"></div>
                    <div id="student-list" class="roster-register" aria-label="Student Roster"></div>
                </div>

                <div class="sa-right">
                    <div class="sa-bar">
                        <button id="student-list-back" type="button" class="dk-btn dk-btn--quiet dk-btn--sm sa-back sa-bar__names">All names</button>
                        <button id="class-greenhouse-roster-btn" type="button" class="dk-btn dk-btn--quiet dk-btn--sm"
                            title="Class Greenhouse: see how the whole class is growing, and who could use a hand"><span data-dk-icon="greenhouse"></span>Greenhouse</button>
                        <button id="class-portrait-btn" type="button" class="dk-btn dk-btn--quiet dk-btn--sm"
                            title="Class portrait: all your heroes and you on one picture"><span data-dk-icon="portrait"></span>Class portrait</button>
                        <button id="add-student-toggle-btn" type="button" class="dk-btn dk-btn--gold dk-btn--sm"
                            aria-controls="add-student-panel" aria-expanded="false">New student</button>
                    </div>
                    <div id="add-student-panel" class="sa-add hidden">
                        <form id="add-student-form" class="sa-add__form">
                            <input type="hidden" id="manage-class-id">
                            <label for="student-name" class="dk-label">Name and surname</label>
                            <div class="sa-add__row">
                                <input type="text" id="student-name" class="dk-field" placeholder="For example Maria Vale" autocomplete="off" required>
                                <button type="submit" class="dk-btn dk-btn--gold">Add student</button>
                            </div>
                        </form>
                    </div>
                    <div id="student-page" class="sa-page"></div>
                </div>
            </section>
        </div>
    </div>
`;
