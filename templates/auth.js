// templates/auth.js — the sign-in screen: a storybook lying open on a wooden table. The left page
// holds a gilt-framed picture of the castle gate, the right page the form. The picture is still
// asleep (soft paper colours); signing in lets Lumi bring it to life (ui/authGate.js).
// The book's ribbon, tabs and buttons follow who is signing in:
// teacher = sapphire, parent = amber, secretary = amethyst, school activation = emerald.

import { charmHtml } from '../features/homeCharms.mjs';
import { authIcon } from '../ui/authIcons.mjs';
import { lumiSvg } from '../ui/lumiArt.mjs';
import { storyGateHtml, storyLandHtml, storySkyHtml } from '../ui/storyScene.js';

const corner = '<svg class="auth-book__corner" viewBox="0 0 40 40" focusable="false"><path d="M2 38V9Q2 2 9 2H38Q30 5 28 12Q19 10 15 15Q10 19 12 28Q5 30 2 38Z" fill="#d79a35"/><path d="M4 32V9.5Q4 4 9.5 4H32Q27 6 26 10Q17 8 12.5 12.5Q8 17 10 26Q6 27 4 32Z" fill="#ffe3a0"/><circle cx="11" cy="11" r="3.4" fill="#b8353f"/><circle cx="10" cy="10" r="1.2" fill="#ffc9c9"/></svg>';

export const authHTML = `
    <div id="auth-screen" class="fixed inset-0 z-50 auth-screen-sky transition-opacity duration-500 hidden" data-auth-role="teacher">
        <div class="auth-table" aria-hidden="true"><img data-story="table" alt="" draggable="false" decoding="async"></div>

        <div class="auth-stage">
            <div class="auth-content">
                <div class="auth-book" aria-hidden="true">${corner.repeat(4)}<span class="auth-book__ribbon"></span></div>

                <div class="auth-welcome">
                    <div class="auth-picture" aria-hidden="true">
                        <div class="auth-picture__view">${storySkyHtml()}${storyLandHtml()}${storyGateHtml()}</div>
                        <div class="auth-picture__paper"></div>
                        <div class="auth-picture__lumi">${lumiSvg('auth-lumi')}</div>
                    </div>
                    <div class="auth-gate__keystone" aria-hidden="true"><span data-auth-keystone-icon></span></div>
                    <h1 class="font-title auth-hero-title">The Great Class Quest</h1>
                    <p class="auth-welcome__kicker" data-auth-welcome-kicker>Welcome back, teacher</p>
                    <p class="auth-welcome__lede" data-auth-welcome-lede>Your classes, stars and adventures are waiting beyond the gate.</p>
                    <ul class="auth-welcome__list" data-auth-welcome-list></ul>
                </div>

                <div id="login-form-container" class="auth-card auth-gate">
                    <div id="auth-school-banner" class="auth-school-banner hidden" role="note">
                        <span class="auth-school-banner__tail auth-school-banner__tail--left" aria-hidden="true"></span>
                        <span class="auth-school-banner__cloth">
                            <span class="auth-school-banner__crest" aria-hidden="true"><span data-auth-school-mark></span></span>
                            <span class="auth-school-banner__text">
                                <span class="auth-school-banner__kicker" data-auth-school-kicker>Welcome to</span>
                                <span class="auth-school-banner__name" data-auth-school-name></span>
                            </span>
                        </span>
                        <span class="auth-school-banner__tail auth-school-banner__tail--right" aria-hidden="true"></span>
                    </div>

                    <div id="auth-availability-panel" class="auth-availability-panel hidden" role="status" aria-live="polite">
                        <p class="auth-availability-eyebrow"></p>
                        <div class="auth-availability-icon" aria-hidden="true"></div>
                        <h2 class="auth-availability-title font-title"></h2>
                        <p class="auth-availability-text"></p>
                        <button type="button" id="auth-availability-retry" class="auth-availability-retry hidden">Try again</button>
                    </div>

                    <div id="auth-interactive">
                        <div id="auth-role-switcher" class="auth-role-switcher" role="tablist" aria-label="Who is signing in?">
                            <button type="button" class="auth-role-btn auth-role-btn-active" data-auth-role="teacher" role="tab" aria-selected="true">
                                <span class="auth-role-btn__icon" aria-hidden="true">${charmHtml('book')}</span>
                                <span class="auth-role-btn__label">Teacher</span>
                            </button>
                            <button type="button" class="auth-role-btn" data-auth-role="parent" role="tab" aria-selected="false">
                                <span class="auth-role-btn__icon" aria-hidden="true">${charmHtml('cottage')}</span>
                                <span class="auth-role-btn__label">Parent</span>
                            </button>
                            <button type="button" class="auth-role-btn" data-auth-role="secretary" role="tab" aria-selected="false">
                                <span class="auth-role-btn__icon" aria-hidden="true">${charmHtml('scroll')}</span>
                                <span class="auth-role-btn__label">Secretary</span>
                            </button>
                        </div>

                        <div id="auth-arrival" class="auth-arrival hidden" role="note">
                            <span class="auth-arrival__wave" aria-hidden="true">${charmHtml('heart')}</span>
                            <span><strong>Hello, family!</strong> <span data-auth-arrival-text>Welcome to your child’s quest. Sign in below to follow it from home.</span></span>
                        </div>

                        <h2 id="auth-title" class="font-title auth-card-title">Teacher sign in</h2>
                        <p id="auth-subtitle" class="auth-subtitle">Sign in with your school email.</p>

                        <form id="login-form" novalidate>
                            <div class="auth-field" id="login-email-wrap">
                                <label for="login-email" id="login-email-label" class="auth-field-label">Email</label>
                                <div class="auth-field-input-wrap">
                                    ${authIcon('mail', 'auth-field-icon')}
                                    <input type="email" id="login-email" class="auth-field-input" placeholder="name@school.gr"
                                        autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="email" required>
                                </div>
                            </div>
                            <div class="hidden auth-field" id="login-username-wrap">
                                <label for="login-username" class="auth-field-label">Username</label>
                                <div class="auth-field-input-wrap">
                                    ${authIcon('user', 'auth-field-icon')}
                                    <input type="text" id="login-username" class="auth-field-input" placeholder="e.g. maria.p"
                                        autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
                                </div>
                                <p class="auth-field-hint hidden" id="login-username-hint" aria-live="polite"></p>
                            </div>
                            <div class="auth-field">
                                <div class="auth-field-label-row">
                                    <label for="login-password" class="auth-field-label">Password</label>
                                    <button type="button" class="auth-link auth-link--small" id="auth-forgot-btn">Forgot password?</button>
                                </div>
                                <div class="auth-field-input-wrap">
                                    ${authIcon('lock', 'auth-field-icon')}
                                    <input type="password" id="login-password" class="auth-field-input"
                                        autocomplete="new-password" autocapitalize="off" spellcheck="false" required>
                                    <button type="button" class="auth-peek" data-auth-peek="login-password" aria-label="Show password" aria-pressed="false">${authIcon('eye')}</button>
                                </div>
                                <p class="auth-field-hint auth-field-hint--caps hidden" data-auth-caps-for="login-password">${authIcon('caps')} Caps Lock is on</p>
                            </div>
                            <div id="auth-forgot-panel" class="auth-forgot hidden" aria-live="polite"></div>
                            <button type="submit" id="login-submit-btn" class="auth-submit-btn auth-submit-btn--login">
                                <span class="auth-submit-label">Sign in</span>
                            </button>
                        </form>

                        <form id="signup-form" class="hidden" novalidate>
                            <div class="auth-field">
                                <label for="signup-name" class="auth-field-label">Your name</label>
                                <div class="auth-field-input-wrap">
                                    ${authIcon('quill', 'auth-field-icon')}
                                    <input type="text" id="signup-name" class="auth-field-input" placeholder="As your students know you"
                                        autocomplete="off" required>
                                </div>
                            </div>
                            <div class="auth-field">
                                <label for="signup-email" class="auth-field-label">Email</label>
                                <div class="auth-field-input-wrap">
                                    ${authIcon('mail', 'auth-field-icon')}
                                    <input type="email" id="signup-email" class="auth-field-input" placeholder="name@school.gr"
                                        autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="email" required>
                                </div>
                            </div>
                            <div class="auth-field">
                                <label for="signup-password" class="auth-field-label">Password</label>
                                <div class="auth-field-input-wrap">
                                    ${authIcon('lock', 'auth-field-icon')}
                                    <input type="password" id="signup-password" class="auth-field-input" placeholder="At least 6 characters"
                                        autocomplete="new-password" autocapitalize="off" spellcheck="false" minlength="6" required>
                                    <button type="button" class="auth-peek" data-auth-peek="signup-password" aria-label="Show password" aria-pressed="false">${authIcon('eye')}</button>
                                </div>
                                <div class="auth-strength" data-auth-strength aria-hidden="true"><span></span><span></span><span></span></div>
                                <p class="auth-field-hint auth-field-hint--caps hidden" data-auth-caps-for="signup-password">${authIcon('caps')} Caps Lock is on</p>
                            </div>
                            <div class="auth-field hidden" id="signup-join-code-wrap">
                                <label for="signup-join-code" class="auth-field-label">Teacher code <span class="auth-field-label__aside">(from your school office)</span></label>
                                <div class="auth-field-input-wrap">
                                    ${authIcon('key', 'auth-field-icon')}
                                    <input type="text" id="signup-join-code" class="auth-field-input" placeholder="ABCDE-FGHJK"
                                        autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false">
                                </div>
                            </div>
                            <button type="submit" id="signup-submit-btn" class="auth-submit-btn auth-submit-btn--signup">
                                <span class="auth-submit-label">Create my account</span>
                            </button>
                        </form>

                        <div class="auth-family-lang-wrap">
                            <button type="button" id="auth-family-lang" class="auth-family-lang hidden" lang="en" aria-label="Read in English">
                                ${authIcon('globe')}<span data-auth-family-lang-label>English</span>
                            </button>
                        </div>
                        <div class="auth-other-door-wrap">
                            <button type="button" id="auth-other-door" class="auth-toggle-link auth-other-door">Not a parent? Teacher or office sign-in</button>
                        </div>

                        <div class="auth-switch">
                            <button id="toggle-auth-mode" type="button" class="auth-toggle-link">New teacher? Create an account</button>
                        </div>
                    </div>

                    <div id="auth-school-line" class="auth-school-line">
                        <button type="button" id="auth-school-change" class="auth-toggle-link auth-school-change">Another school? Enter its school code</button>
                        <form id="auth-school-form" class="auth-school-form hidden" novalidate>
                            <div class="auth-field">
                                <label for="auth-school-code" class="auth-field-label">School code</label>
                                <div class="auth-field-input-wrap">
                                    ${authIcon('school', 'auth-field-icon')}
                                    <input type="text" id="auth-school-code" class="auth-field-input" placeholder="e.g. alpha-patras"
                                        autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
                                </div>
                            </div>
                            <div class="auth-school-actions">
                                <button type="submit" class="auth-school-use">Use this school</button>
                                <button type="button" id="auth-school-cancel" class="auth-toggle-link">Cancel</button>
                            </div>
                        </form>
                    </div>

                    <form id="secretary-activation-form" class="hidden" novalidate>
                        <div class="auth-field">
                            <label for="activation-display-name" class="auth-field-label">Secretary / administrator name</label>
                            <div class="auth-field-input-wrap">
                                ${authIcon('badge', 'auth-field-icon')}
                                <input type="text" id="activation-display-name" class="auth-field-input" autocomplete="name" required>
                            </div>
                        </div>
                        <div class="auth-field">
                            <label for="activation-school-name" class="auth-field-label">School name <span class="auth-field-label__aside">(new schools only)</span></label>
                            <div class="auth-field-input-wrap">
                                ${authIcon('school', 'auth-field-icon')}
                                <input type="text" id="activation-school-name" class="auth-field-input" autocomplete="organization">
                            </div>
                        </div>
                        <div class="auth-field">
                            <label for="activation-username" class="auth-field-label">Administrator username</label>
                            <div class="auth-field-input-wrap">
                                ${authIcon('user', 'auth-field-icon')}
                                <input type="text" id="activation-username" class="auth-field-input" autocomplete="username" autocapitalize="off" spellcheck="false" required>
                            </div>
                        </div>
                        <div class="auth-field">
                            <label for="activation-password" class="auth-field-label">Password</label>
                            <div class="auth-field-input-wrap">
                                ${authIcon('lock', 'auth-field-icon')}
                                <input type="password" id="activation-password" class="auth-field-input" autocomplete="new-password" minlength="6" required>
                                <button type="button" class="auth-peek" data-auth-peek="activation-password" aria-label="Show password" aria-pressed="false">${authIcon('eye')}</button>
                            </div>
                        </div>
                        <button type="submit" id="secretary-activation-submit-btn" class="auth-submit-btn auth-submit-btn--activation">
                            <span>Activate Secretary / Admin</span>
                        </button>
                    </form>

                    <div id="auth-error" class="auth-error" role="alert" aria-live="assertive"></div>
                    <p class="auth-footnote" data-auth-footnote>Families: scan the school’s QR code to land straight on the Parent sign-in.</p>
                </div>
            </div>
        </div>
    </div>
`;
