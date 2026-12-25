import { GRADES_PAGE_SIZE, renderGradesBoard } from './gradesBoard.js';
import { officeObject, pageHead } from './parts.js';

export { GRADES_PAGE_SIZE };

export function renderSecretaryGrades() {
    return `
        <div class="so-page">
            ${pageHead({
                object: 'scroll',
                title: 'Grades',
                line: "Scholar's Scroll scores and Quest Assignment, from every class.",
                actions: `<button type="button" class="so-btn so-btn--quiet so-btn--sm" data-secretary-tab-link="admin" data-secretary-admin-subtab="grading">${officeObject('pencil')}Change how grades work</button>`
            })}
            ${renderGradesBoard()}
        </div>
    `;
}
