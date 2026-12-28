
/* =====================================================
   BLUE HEART PORTFOLIO
   Complete JavaScript
   JSON-Based Dynamic Content Management
===================================================== */


/* =====================================================
   1. GLOBAL CONFIGURATION
===================================================== */

let portfolioData = {};

const SITE_ROOT = document.body.dataset.archive ? '../' : './';

const sitePath = path => {
    const value = String(path || '');

    if (/^(https?:|mailto:|#|data:|blob:)/i.test(value)) {
        return value;
    }

    return SITE_ROOT + value.replace(/^\.\//, '');
};

const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
).matches;


/* =====================================================
   2. HELPER FUNCTIONS
===================================================== */

const $ = (selector, parent = document) =>
    parent.querySelector(selector);

const $$ = (selector, parent = document) =>
    [...parent.querySelectorAll(selector)];


function escapeHTML(value) {
    return String(value ?? '').replace(
        /[&<>"']/g,
        char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[char]
    );
}


function setText(selector, value) {
    const element = $(selector);

    if (element && value !== undefined && value !== null) {
        element.textContent = value;
    }
}


function setLink(selector, url) {
    if (!url) return;

    $$(selector).forEach(element => {
        element.href = url;
    });
}


function hideSection(selector, enabled) {
    const element = $(selector);

    if (element) {
        element.hidden = enabled === false;
    }
}


function safeArray(value) {
    return Array.isArray(value) ? value : [];
}


function resolveCertificatePath(file) {
    if (!file) return '#';

    const value = String(file).trim();

    // External URLs
    if (/^(https?:|mailto:|#|data:|blob:)/i.test(value)) {
        return value;
    }

    // Already has a complete asset path
    if (value.startsWith('asset/')) {
        return sitePath(value);
    }

    // Certificate base folder
    const base =
        portfolioData.paths?.certificates ||
        'asset/Certificates/';

    const cleanBase = base.replace(/^\/+|\/+$/g, '');
    const cleanFile = value.replace(/^\/+/, '');

    return sitePath(`${cleanBase}/${cleanFile}`);
}


/* =====================================================
   3. NAVBAR FUNCTIONALITY
===================================================== */

const menuToggle = $('#menuToggle');
const navMenu = $('#navMenu');


function setMenuOpen(isOpen) {
    if (!menuToggle || !navMenu) return;

    navMenu.classList.toggle('open', isOpen);

    menuToggle.setAttribute(
        'aria-expanded',
        String(isOpen)
    );

    menuToggle.textContent = isOpen ? '✕' : '☰';

    menuToggle.setAttribute(
        'aria-label',
        isOpen ? 'Close navigation' : 'Open navigation'
    );
}


menuToggle?.addEventListener('click', () => {
    setMenuOpen(!navMenu.classList.contains('open'));
});


$$('#navMenu a').forEach(link => {
    link.addEventListener('click', () => {
        setMenuOpen(false);
    });
});


document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        setMenuOpen(false);
    }
});


document.addEventListener('click', event => {
    if (
        navMenu?.classList.contains('open') &&
        !navMenu.contains(event.target) &&
        !menuToggle?.contains(event.target)
    ) {
        setMenuOpen(false);
    }
});


window.addEventListener('resize', () => {
    if (window.innerWidth > 900) {
        setMenuOpen(false);
    }
});


/* =====================================================
   4. SCROLL REVEAL ANIMATION
===================================================== */

// Reveal individual cards, not their enclosing panels, so each card can
// become sharp in sequence. Hero content remains immediately visible.
const revealSelector = [
    '.section-heading',
    '.about-intro',
    '.detail-row',
    '.skill-card',
    '.project-card',
    '.github-toolbar',
    '.repo-card',
    '.column-title',
    '.timeline-item',
    '.cert-card',
    '.contact-inner'
].join(', ');

const revealDuration = 720;
const revealStagger = 110;
const revealMaxDelay = 440;
const revealRegistered = new WeakSet();
const revealPending = new Set();
const revealRunning = new WeakMap();
let revealObserver = null;

function finishReveal(element) {
    const running = revealRunning.get(element);
    if (running) {
        window.clearTimeout(running.timer);
        element.removeEventListener('animationend', running.onComplete);
        element.removeEventListener('animationcancel', running.onComplete);
        revealRunning.delete(element);
    }
    if (revealPending.has(element)) {
        revealPending.delete(element);
        revealObserver?.unobserve(element);
    }

    element.classList.remove('scroll-reveal-pending', 'scroll-reveal-entering');
    element.style.removeProperty('--scroll-reveal-delay');
}

function playReveal(element, delay) {
    if (!revealPending.has(element)) return;
    revealPending.delete(element);
    revealObserver.unobserve(element);

    if (!element.isConnected) {
        finishReveal(element);
        return;
    }

    element.style.setProperty('--scroll-reveal-delay', delay + 'ms');
    element.classList.remove('scroll-reveal-pending');
    element.classList.add('scroll-reveal-entering');

    // Remove the entry animation after completion so existing hover effects,
    // transforms and filters are unaffected. The timeout is a safety fallback.
    const onComplete = event => {
        if (event.target === element && event.animationName === 'blueHeartBlurStagger') {
            finishReveal(element);
        }
    };
    element.addEventListener('animationend', onComplete);
    element.addEventListener('animationcancel', onComplete);

    const timer = window.setTimeout(
        () => finishReveal(element),
        revealDuration + delay + 160
    );
    revealRunning.set(element, { onComplete, timer });
}

function initializeReveal() {
    // Default markup is visible if scripting or IntersectionObserver fails.
    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealPending.forEach(element => finishReveal(element));
        $$('.scroll-reveal-entering').forEach(element => finishReveal(element));
        return;
    }

    if (!revealObserver) {
        revealObserver = new IntersectionObserver(entries => {
            const ready = entries
                .filter(entry => entry.isIntersecting && revealPending.has(entry.target))
                .map(entry => entry.target)
                .sort((a, b) => {
                    if (a === b) return 0;
                    return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
                });

            ready.forEach((element, index) => {
                playReveal(element, Math.min(index * revealStagger, revealMaxDelay));
            });
        }, {
            threshold: .015,
            rootMargin: '0px 0px -4% 0px'
        });

        // Keyboard users must never focus an invisible or delayed card.
        document.addEventListener('focusin', event => {
            const element = event.target.closest?.('.scroll-reveal-pending, .scroll-reveal-entering');
            if (element) finishReveal(element);
        });
    }

    // Dynamic JSON and GitHub rendering can replace nodes after initialization.
    // Unobserve removed nodes and register newly inserted cards only once.
    revealPending.forEach(element => {
        if (!element.isConnected) finishReveal(element);
    });

    $$(revealSelector).forEach(element => {
        // The project rail handles its own visible cards and visual copies.
        if (element.closest('.project-scroll-active, [data-project-scroll-clone], .certificate-scroll-active, [data-certificate-scroll-clone], .recognition-motion')) {
            finishReveal(element);
            return;
        }
        if (
            revealRegistered.has(element) ||
            element.closest('.hero, [hidden]') ||
            element.closest('.page-loader')
        ) return;

        revealRegistered.add(element);
        element.classList.add('scroll-reveal-pending');
        revealPending.add(element);
        revealObserver.observe(element);
    });
}


/* =====================================================
   5. ACTIVE NAVIGATION SECTION
===================================================== */

function initializeActiveNavigation() {
    if (!('IntersectionObserver' in window)) return;

    const sections = $$('main section[id]');
    const navLinks = $$('.nav-link');

    const sectionObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;

            navLinks.forEach(link => {
                link.classList.toggle(
                    'active',
                    link.getAttribute('href') ===
                    `#${entry.target.id}`
                );
            });
        });
    }, {
        rootMargin: '-35% 0px -55% 0px'
    });

    sections.forEach(section => {
        sectionObserver.observe(section);
    });
}


/* =====================================================
   6. TYPING ANIMATION
===================================================== */

function initializeTypingAnimation() {
    const typedRole = $('#typedRole');
    const roles = safeArray(portfolioData.roles);

    if (!typedRole || !roles.length) return;

    if (reduceMotion) {
        typedRole.textContent = roles[0];
        return;
    }

    let roleIndex = 0;
    let charIndex = 0;
    let deleting = false;

    function typeNext() {
        const role = String(roles[roleIndex]);

        charIndex += deleting ? -1 : 1;

        typedRole.textContent = role.slice(0, charIndex);

        let delay = deleting ? 48 : 90;

        if (!deleting && charIndex === role.length) {
            deleting = true;
            delay = 1300;
        } else if (deleting && charIndex === 0) {
            deleting = false;

            roleIndex = (roleIndex + 1) % roles.length;

            delay = 300;
        }

        window.setTimeout(typeNext, delay);
    }

    typeNext();
}


/* =====================================================
   7. SKILL PROGRESS ANIMATION
===================================================== */

let meterObserver = null;


function initializeSkillMeters() {
    const meters = $$('.meter-track span[data-level]');

    if (
        reduceMotion ||
        !('IntersectionObserver' in window)
    ) {
        meters.forEach(meter => {
            const level = Math.max(
                0,
                Math.min(100, Number(meter.dataset.level) || 0)
            );

            meter.style.width = `${level}%`;
        });

        return;
    }

    if (!meterObserver) {
        meterObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const level = Math.max(
                        0,
                        Math.min(100, Number(entry.target.dataset.level) || 0)
                    );

                    entry.target.style.width = `${level}%`;

                    meterObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.05,
            rootMargin: '0px 0px -5% 0px'
        });
    }

    meters.forEach(meter => {
        if (meter.dataset.animated !== 'true') {
            meterObserver.observe(meter);
            meter.dataset.animated = 'true';
        }
    });
}


/* =====================================================
   8. CURSOR GLOW EFFECT
===================================================== */

function initializeCursorGlow() {
    const cursorGlow = $('#cursorGlow');

    if (
        !cursorGlow ||
        !window.matchMedia('(pointer: fine)').matches ||
        reduceMotion
    ) {
        return;
    }

    window.addEventListener('pointermove', event => {
        cursorGlow.style.left = `${event.clientX}px`;
        cursorGlow.style.top = `${event.clientY}px`;

        cursorGlow.classList.add('active');
    }, {
        passive: true
    });
}


/* =====================================================
   9. BLUE HEART PAGE LOADER
===================================================== */

function initializePageLoader() {
    const loader = $('#pageLoader');
    const progressBar = $('#loaderProgress');
    const percentLabel = $('#loaderPercent');

    if (!loader) return;

    let progress = 0;
    let finished = false;

    function paintProgress(value) {
        progress = Math.min(
            100,
            Math.max(progress, value)
        );

        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }

        if (percentLabel) {
            percentLabel.textContent =
                `${Math.round(progress)}%`;
        }
    }

    const progressTimer = setInterval(() => {
        if (finished) return;

        const step =
            progress < 65 ? 7 :
                progress < 88 ? 2 : 0.5;

        paintProgress(progress + step);
    }, 110);

    function hideLoader() {
        if (finished) return;

        finished = true;

        clearInterval(progressTimer);

        paintProgress(100);

        setTimeout(() => {
            loader.classList.add('loaded');
        }, 280);
    }

    window.addEventListener('load', hideLoader, {
        once: true
    });

    setTimeout(hideLoader, 4500);
}


/* =====================================================
   10. PROFILE AND CONTACT DETAILS
===================================================== */

function initializePersonalDetails() {
    const d = portfolioData;

    setText('.name-line', d.profile?.name);

    setText(
        '.hero-description',
        d.home?.description
    );

    setText(
        '.availability-text',
        d.availability?.text
    );

    hideSection(
        '[data-availability]',
        d.availability?.enabled
    );

    const photo = $('.profile-photo');

    if (photo && d.profile?.profileImage) {
        photo.src = sitePath(d.profile.profileImage);
    }

    const email = d.contact?.email || '';

    if (email) {
        $$('a[href^="mailto:"]').forEach(element => {
            const currentHref = element.getAttribute('href') || '';

            const query = currentHref.includes('?')
                ? currentHref.substring(currentHref.indexOf('?'))
                : '';

            element.href = `mailto:${email}${query}`;
        });
    }
    setLink(
        '#linkedinLink, #footerLinkedin, a[aria-label="LinkedIn"]',
        d.contact?.linkedinUrl
    );

    setLink(
        '#githubProfileLink, #footerGithub, .hero-socials a[aria-label="GitHub"]',
        d.github?.profileUrl
    );

    const resume = $('a[download]');

    if (resume && d.resume?.file) {
        resume.href = sitePath(d.resume.file);

        if (d.resume.downloadName) {
            resume.download = d.resume.downloadName;
        }
    }

    setText(
        '[data-json="contact.description"]',
        d.contact?.description
    );

    setText(
        '[data-json="footer.copyright"]',
        d.footer?.copyright
    );
}


/* =====================================================
   RESUME DOWNLOAD — MINI POPUP
   The native anchor performs the actual download. This
   animation reflects the request, not byte-level progress.
===================================================== */

function initializeResumeDownloadAnimation() {
    const trigger = $('.hero-actions a[download]') || $('a[download]');
    if (!trigger || trigger.dataset.resumeAnimationBound === 'true') return;
    trigger.dataset.resumeAnimationBound = 'true';

    const originalArrow = trigger.querySelector('span:last-child');
    if (originalArrow) {
        originalArrow.classList.add('resume-button-arrow');
        originalArrow.setAttribute('aria-hidden', 'true');
        originalArrow.innerHTML = '<i class="fa-solid fa-arrow-down" aria-hidden="true"></i>';
    }

    const popup = document.createElement('div');
    popup.className = 'resume-download-popup';
    popup.hidden = true;
    popup.innerHTML = `
        <div class="resume-download-card" role="region" aria-label="Resume download notification">
            <button type="button" class="resume-download-close" aria-label="Dismiss download notification">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
            <div class="resume-download-visual" aria-hidden="true">
                <div class="resume-download-document">
                    <i class="fa-solid fa-arrow-down resume-download-arrow"></i>
                </div>
            </div>
            <div class="resume-download-status" role="status" aria-live="polite" aria-atomic="true">
                <h3 class="resume-download-title">Requesting download...</h3>
                <p class="resume-download-file"></p>
                <p class="resume-download-message">Your browser will handle the PDF download.</p>
            </div>
            <div class="resume-download-track" aria-hidden="true">
                <span></span>
            </div>
        </div>
    `;
    document.body.append(popup);

    const close = $('.resume-download-close', popup);
    const icon = $('.resume-download-document i', popup);
    const title = $('.resume-download-title', popup);
    const file = $('.resume-download-file', popup);
    const message = $('.resume-download-message', popup);
    let feedbackTimer = 0;
    let dismissTimer = 0;

    function clearTimers() {
        window.clearTimeout(feedbackTimer);
        window.clearTimeout(dismissTimer);
    }

    function dismiss(restoreFocus = false) {
        clearTimers();
        popup.hidden = true;
        if (restoreFocus || popup.contains(document.activeElement)) {
            trigger.focus({ preventScroll: true });
        }
    }

    function showFeedback() {
        clearTimers();
        popup.hidden = true;
        popup.classList.remove('resume-download-requested');
        icon.className = 'fa-solid fa-arrow-down resume-download-arrow';
        title.textContent = 'Requesting download...';
        file.textContent = trigger.download || 'Resume.pdf';
        message.textContent = 'Your browser will handle the PDF download.';

        // Restart the entry animation for repeat clicks. The real browser
        // download happens immediately, with no preventDefault or fake delay.
        void popup.offsetWidth;
        popup.hidden = false;

        feedbackTimer = window.setTimeout(() => {
            popup.classList.add('resume-download-requested');
            icon.className = 'fa-solid fa-check resume-download-check';
            title.textContent = 'Download requested';
            message.textContent = 'Check your browser’s Downloads.';
        }, reduceMotion ? 250 : 1500);

        dismissTimer = window.setTimeout(() => dismiss(), 4200);
    }

    trigger.addEventListener('click', event => {
        if (event.defaultPrevented || event.button > 0 ||
            event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        showFeedback();
    });
    close.addEventListener('click', () => dismiss(true));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !popup.hidden) dismiss();
    });
}


/* =====================================================
   CONTACT EMAIL — FLYING ENVELOPE
   Open the native mailto composer after a short animation.
   A direct mailto link remains available as a fallback.
===================================================== */

const CONTACT_LAUNCH_DELAY_MS = 3000;
let activeContactDismiss = null;

function activateContactPopup(dismiss) {
    if (activeContactDismiss && activeContactDismiss !== dismiss) {
        activeContactDismiss();
    }
    activeContactDismiss = dismiss;
}

function clearContactPopup(dismiss) {
    if (activeContactDismiss === dismiss) activeContactDismiss = null;
}

function initializeContactEmailAnimation() {
    const trigger = $('.contact-actions a[href^="mailto:"]');
    if (!trigger || trigger.dataset.emailAnimationBound === 'true') return;
    trigger.dataset.emailAnimationBound = 'true';

    const popup = document.createElement('div');
    popup.className = 'contact-email-popup';
    popup.style.setProperty('--contact-launch-duration', CONTACT_LAUNCH_DELAY_MS + 'ms');
    popup.hidden = true;
    popup.innerHTML = `
        <div class="contact-email-card" role="region" aria-label="Email composer notification">
            <button type="button" class="contact-email-close" aria-label="Dismiss email notification">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
            <div class="contact-email-stage" aria-hidden="true">
                <div class="contact-email-trail"></div>
                <div class="contact-email-envelope">
                    <i class="fa-solid fa-envelope"></i>
                </div>
                <div class="contact-email-composer-icon">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i>
                </div>
            </div>
            <div role="status" aria-live="polite" aria-atomic="true">
                <h3 class="contact-email-title">Let's connect!</h3>
                <p class="contact-email-message">Opening your email composer...</p>
            </div>
            <div class="contact-launch-progress" aria-hidden="true"><span></span></div>
            <a class="contact-email-fallback" hidden>
                Open email app <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
            </a>
        </div>
    `;
    document.body.append(popup);

    const title = $('.contact-email-title', popup);
    const message = $('.contact-email-message', popup);
    const fallback = $('.contact-email-fallback', popup);
    const close = $('.contact-email-close', popup);
    let launchTimer = 0;
    let dismissTimer = 0;

    function clearTimers() {
        window.clearTimeout(launchTimer);
        window.clearTimeout(dismissTimer);
        launchTimer = 0;
        dismissTimer = 0;
    }

    function dismiss(restoreFocus = false) {
        clearTimers();
        clearContactPopup(dismiss);
        popup.hidden = true;
        if (restoreFocus || popup.contains(document.activeElement)) {
            trigger.focus({ preventScroll: true });
        }
    }

    function showLaunchFeedback() {
        popup.classList.add('contact-email-launched');
        title.textContent = 'Email composer';
        message.textContent = 'If your email app does not open, use the link below.';
        fallback.hidden = false;
        window.clearTimeout(dismissTimer);
        dismissTimer = window.setTimeout(() => dismiss(), 6500);
    }

    trigger.addEventListener('click', event => {
        if (event.defaultPrevented || event.button > 0 ||
            event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const href = trigger.getAttribute('href') || '';
        if (!/^mailto:/i.test(href)) return;

        activateContactPopup(dismiss);
        clearTimers();
        popup.hidden = true;
        popup.classList.remove('contact-email-launched');
        title.textContent = "Let's connect!";
        message.textContent = 'Opening your email composer...';
        fallback.href = href; // Preserve recipient, subject, body and other parameters.
        fallback.hidden = true;
        void popup.offsetWidth;
        popup.hidden = false;

        event.preventDefault();
        launchTimer = window.setTimeout(() => {
            launchTimer = 0;
            showLaunchFeedback();
            // A mailto request opens a composer; it does not send any message.
            try {
                window.location.href = href;
            } catch (error) {
                console.warn('Unable to open the email composer automatically.', error);
            }
        }, CONTACT_LAUNCH_DELAY_MS);
    });

    // This link is intentionally not intercepted: it is the original native
    // mailto action if the timed external-protocol launch is blocked.
    fallback.addEventListener('click', () => {
        // Give the anchor's default navigation a chance to run first.
        window.setTimeout(() => dismiss(), 0);
    });
    close.addEventListener('click', () => dismiss(true));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !popup.hidden) dismiss();
    });
}


/* =====================================================
   CONTACT LINKEDIN — NETWORK CONNECTION ANIMATION
===================================================== */

function initializeLinkedInAnimation() {
    const triggers = $$('#linkedinLink, .contact-actions a[href*="linkedin.com"], .hero-socials a[aria-label="LinkedIn"], .hero-socials a[href*="linkedin.com"]')
        .filter(link => link.dataset.linkedinAnimationBound !== 'true');
    if (!triggers.length) return;
    triggers.forEach(link => { link.dataset.linkedinAnimationBound = 'true'; });

    const popup = document.createElement('div');
    popup.className = 'linkedin-network-popup';
    popup.style.setProperty('--contact-launch-duration', CONTACT_LAUNCH_DELAY_MS + 'ms');
    popup.hidden = true;
    popup.innerHTML = `
        <div class="linkedin-network-card" role="region" aria-label="LinkedIn profile notification">
            <button type="button" class="linkedin-network-close" aria-label="Dismiss LinkedIn animation">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
            <div class="linkedin-network-visual" aria-hidden="true">
                <div class="linkedin-network-line linkedin-line-1"></div>
                <div class="linkedin-network-line linkedin-line-2"></div>
                <div class="linkedin-network-line linkedin-line-3"></div>
                <div class="linkedin-network-line linkedin-line-4"></div>
                <div class="linkedin-network-center"><i class="fa-brands fa-linkedin-in"></i></div>
                <div class="linkedin-network-node linkedin-node-1"><i class="fa-solid fa-user"></i></div>
                <div class="linkedin-network-node linkedin-node-2"><i class="fa-solid fa-user"></i></div>
                <div class="linkedin-network-node linkedin-node-3"><i class="fa-solid fa-user"></i></div>
                <div class="linkedin-network-node linkedin-node-4"><i class="fa-solid fa-user"></i></div>
            </div>
            <div role="status" aria-live="polite" aria-atomic="true">
                <h3 class="linkedin-network-title">Let's connect!</h3>
                <p class="linkedin-network-message">Opening LinkedIn profile...</p>
            </div>
            <div class="contact-launch-progress" aria-hidden="true"><span></span></div>
            <a class="linkedin-network-fallback" target="_blank" rel="noopener noreferrer" hidden>
                <i class="fa-brands fa-linkedin-in" aria-hidden="true"></i>
                Open LinkedIn
                <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
            </a>
        </div>
    `;
    document.body.append(popup);

    const title = $('.linkedin-network-title', popup);
    const message = $('.linkedin-network-message', popup);
    const fallback = $('.linkedin-network-fallback', popup);
    const close = $('.linkedin-network-close', popup);
    let activeTrigger = null;
    let launchTimer = 0;
    let dismissTimer = 0;

    function clearTimers() {
        window.clearTimeout(launchTimer);
        window.clearTimeout(dismissTimer);
        launchTimer = 0;
        dismissTimer = 0;
    }

    function dismiss(restoreFocus = false) {
        clearTimers();
        clearContactPopup(dismiss);
        popup.hidden = true;
        if ((restoreFocus || popup.contains(document.activeElement)) && activeTrigger?.isConnected !== false) {
            activeTrigger?.focus({ preventScroll: true });
        }
    }

    function showLaunchFeedback() {
        popup.classList.add('linkedin-network-launched');
        title.textContent = 'LinkedIn profile';
        message.textContent = 'If a new tab does not open, use the link below.';
        fallback.hidden = false;
        window.clearTimeout(dismissTimer);
        dismissTimer = window.setTimeout(() => dismiss(), 6500);
    }

    triggers.forEach(trigger => {
        trigger.addEventListener('click', event => {
            if (event.defaultPrevented || event.button > 0 ||
                event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const href = trigger.href || trigger.getAttribute('href') || '';
            if (!/^https?:\/\//i.test(href)) return;

            activateContactPopup(dismiss);
            clearTimers();
            activeTrigger = trigger;
            popup.hidden = true;
            popup.classList.remove('linkedin-network-launched');
            title.textContent = "Let's connect!";
            message.textContent = 'Opening LinkedIn profile...';
            fallback.href = href;
            fallback.hidden = true;
            void popup.offsetWidth;
            popup.hidden = false;

            event.preventDefault();
            launchTimer = window.setTimeout(() => {
                launchTimer = 0;
                showLaunchFeedback();
                // No opener access for the external profile. A delayed new tab may
                // be blocked by some browsers; the direct fallback remains clickable.
                try {
                    window.open(href, '_blank', 'noopener,noreferrer');
                } catch (error) {
                    console.warn('Unable to open LinkedIn automatically.', error);
                }
            }, CONTACT_LAUNCH_DELAY_MS);
        });
    });

    // Direct native link, without intercepting or delaying its navigation.
    fallback.addEventListener('click', () => {
        window.setTimeout(() => dismiss(), 0);
    });
    close.addEventListener('click', () => dismiss(true));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !popup.hidden) dismiss();
    });
}


/* =====================================================
   WHATSAPP CONTACT — CHAT TYPING ANIMATION
===================================================== */

function initializeWhatsAppAnimation() {
    const triggers = $$('#whatsappLink, .contact-actions a[href*="wa.me"], .contact-actions a[href*="api.whatsapp.com"], .top-cta[href*="wa.me"], .top-cta[href*="api.whatsapp.com"]')
        .filter(link => link.dataset.whatsappAnimationBound !== 'true');
    if (!triggers.length) return;
    triggers.forEach(link => { link.dataset.whatsappAnimationBound = 'true'; });

    const popup = document.createElement('div');
    popup.className = 'whatsapp-chat-popup';
    popup.style.setProperty('--contact-launch-duration', CONTACT_LAUNCH_DELAY_MS + 'ms');
    popup.hidden = true;
    popup.innerHTML = `
        <div class="whatsapp-chat-card" role="region" aria-label="WhatsApp chat notification">
            <button type="button" class="whatsapp-chat-close" aria-label="Dismiss WhatsApp animation">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
            <div class="whatsapp-chat-preview" aria-hidden="true">
                <div class="whatsapp-chat-header">
                    <div class="whatsapp-chat-logo"><i class="fa-brands fa-whatsapp"></i></div>
                    <strong>WhatsApp</strong>
                </div>
                <div class="whatsapp-chat-bubbles">
                    <div class="whatsapp-chat-bubble">Let's connect!</div>
                    <div class="whatsapp-chat-typing"><span></span><span></span><span></span></div>
                </div>
            </div>
            <div role="status" aria-live="polite" aria-atomic="true">
                <h3 class="whatsapp-chat-title">Let's chat!</h3>
                <p class="whatsapp-chat-message">Opening WhatsApp...</p>
            </div>
            <div class="contact-launch-progress" aria-hidden="true"><span></span></div>
            <a class="whatsapp-chat-fallback" target="_blank" rel="noopener noreferrer" hidden>
                <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                Open WhatsApp
                <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
            </a>
        </div>
    `;
    document.body.append(popup);

    const title = $('.whatsapp-chat-title', popup);
    const message = $('.whatsapp-chat-message', popup);
    const fallback = $('.whatsapp-chat-fallback', popup);
    const close = $('.whatsapp-chat-close', popup);
    let activeTrigger = null;
    let launchTimer = 0;
    let dismissTimer = 0;

    function clearTimers() {
        window.clearTimeout(launchTimer);
        window.clearTimeout(dismissTimer);
        launchTimer = 0;
        dismissTimer = 0;
    }

    function dismiss(restoreFocus = false) {
        clearTimers();
        clearContactPopup(dismiss);
        popup.hidden = true;
        if ((restoreFocus || popup.contains(document.activeElement)) && activeTrigger?.isConnected !== false) {
            activeTrigger?.focus({ preventScroll: true });
        }
    }

    function showLaunchFeedback() {
        popup.classList.add('whatsapp-chat-launched');
        title.textContent = 'WhatsApp chat';
        message.textContent = 'If WhatsApp does not open, use the link below.';
        fallback.hidden = false;
        window.clearTimeout(dismissTimer);
        dismissTimer = window.setTimeout(() => dismiss(), 6500);
    }

    triggers.forEach(trigger => {
        trigger.addEventListener('click', event => {
            if (event.defaultPrevented || event.button > 0 ||
                event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const href = trigger.href || trigger.getAttribute('href') || '';
            if (!/^https?:\/\//i.test(href)) return;

            activateContactPopup(dismiss);
            clearTimers();
            activeTrigger = trigger;
            popup.hidden = true;
            popup.classList.remove('whatsapp-chat-launched');
            title.textContent = "Let's chat!";
            message.textContent = 'Opening WhatsApp...';
            // Preserve the complete existing URL, including the prefilled text.
            fallback.href = href;
            fallback.hidden = true;
            void popup.offsetWidth;
            popup.hidden = false;

            event.preventDefault();
            launchTimer = window.setTimeout(() => {
                launchTimer = 0;
                showLaunchFeedback();
                try {
                    window.open(href, '_blank', 'noopener,noreferrer');
                } catch (error) {
                    console.warn('Unable to open WhatsApp automatically.', error);
                }
            }, CONTACT_LAUNCH_DELAY_MS);
        });
    });

    // No messages are sent by the portfolio. WhatsApp handles the composer.
    // If the delayed new-tab launch is blocked, preserve a direct native link.
    fallback.addEventListener('click', () => {
        window.setTimeout(() => dismiss(), 0);
    });
    close.addEventListener('click', () => dismiss(true));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !popup.hidden) dismiss();
    });
}


/* =====================================================
   GITHUB PROFILE — TERMINAL CODE REVEAL
===================================================== */

function initializeGitHubProfileAnimation() {
    const triggers = $$('#githubProfileLink, .hero-socials a[aria-label="GitHub"], .hero-socials a[href*="github.com"]')
        .filter(link => link.dataset.githubAnimationBound !== 'true');
    if (!triggers.length) return;
    triggers.forEach(link => { link.dataset.githubAnimationBound = 'true'; });

    const popup = document.createElement('div');
    popup.className = 'github-terminal-popup';
    popup.style.setProperty('--contact-launch-duration', CONTACT_LAUNCH_DELAY_MS + 'ms');
    popup.hidden = true;
    popup.innerHTML = `
        <div class="github-terminal-card" role="region" aria-label="GitHub profile notification">
            <button type="button" class="github-terminal-close" aria-label="Dismiss GitHub animation">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
            <div class="github-terminal-window" aria-hidden="true">
                <div class="github-terminal-toolbar">
                    <div class="github-terminal-lights"><span></span><span></span><span></span></div>
                    <span class="github-terminal-brand"><i class="fa-brands fa-github"></i> GitHub</span>
                    <i class="fa-solid fa-terminal"></i>
                </div>
                <div class="github-terminal-body">
                    <div class="github-terminal-line github-terminal-line-1">
                        <span class="github-terminal-prompt">$</span> open github-profile
                    </div>
                    <div class="github-terminal-line github-terminal-line-2">
                        <span class="github-terminal-prompt">&gt;</span> Preparing external link
                    </div>
                    <div class="github-terminal-line github-terminal-line-3">
                        <span class="github-terminal-prompt">&gt;</span> Opening in new tab<span class="github-terminal-caret"></span>
                    </div>
                </div>
            </div>
            <div role="status" aria-live="polite" aria-atomic="true">
                <h3 class="github-terminal-title">Explore my code</h3>
                <p class="github-terminal-message">Opening GitHub profile...</p>
            </div>
            <div class="contact-launch-progress" aria-hidden="true"><span></span></div>
            <a class="github-terminal-fallback" target="_blank" rel="noopener noreferrer" hidden>
                <i class="fa-brands fa-github" aria-hidden="true"></i>
                Open GitHub
                <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
            </a>
        </div>
    `;
    document.body.append(popup);

    const title = $('.github-terminal-title', popup);
    const message = $('.github-terminal-message', popup);
    const fallback = $('.github-terminal-fallback', popup);
    const close = $('.github-terminal-close', popup);
    let activeTrigger = null;
    let launchTimer = 0;
    let dismissTimer = 0;

    function clearTimers() {
        window.clearTimeout(launchTimer);
        window.clearTimeout(dismissTimer);
        launchTimer = 0;
        dismissTimer = 0;
    }

    function dismiss(restoreFocus = false) {
        clearTimers();
        clearContactPopup(dismiss);
        popup.hidden = true;
        if ((restoreFocus || popup.contains(document.activeElement)) && activeTrigger?.isConnected !== false) {
            activeTrigger?.focus({ preventScroll: true });
        }
    }

    function showLaunchFeedback() {
        popup.classList.add('github-terminal-launched');
        title.textContent = 'GitHub profile';
        message.textContent = 'If a new tab does not open, use the link below.';
        fallback.hidden = false;
        window.clearTimeout(dismissTimer);
        dismissTimer = window.setTimeout(() => dismiss(), 6500);
    }

    triggers.forEach(trigger => {
        trigger.addEventListener('click', event => {
            if (event.defaultPrevented || event.button > 0 ||
                event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const href = trigger.href || trigger.getAttribute('href') || '';
            if (!/^https?:\/\//i.test(href)) return;

            activateContactPopup(dismiss);
            clearTimers();
            activeTrigger = trigger;
            popup.hidden = true;
            popup.classList.remove('github-terminal-launched');
            title.textContent = 'Explore my code';
            message.textContent = 'Opening GitHub profile...';
            fallback.href = href;
            fallback.hidden = true;
            void popup.offsetWidth;
            popup.hidden = false;

            event.preventDefault();
            launchTimer = window.setTimeout(() => {
                launchTimer = 0;
                showLaunchFeedback();
                try {
                    window.open(href, '_blank', 'noopener,noreferrer');
                } catch (error) {
                    console.warn('Unable to open GitHub automatically.', error);
                }
            }, CONTACT_LAUNCH_DELAY_MS);
        });
    });

    fallback.addEventListener('click', () => {
        window.setTimeout(() => dismiss(), 0);
    });
    close.addEventListener('click', () => dismiss(true));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !popup.hidden) dismiss();
    });
}


/* =====================================================
   11. TICKER CONTENT
===================================================== */

function initializeTicker() {
    const ticker = $('.ticker');

    if (!ticker) return;

    hideSection('.ticker', portfolioData.ticker?.enabled);

    const track = $('.ticker-track');
    const items = safeArray(portfolioData.ticker?.items);

    if (!track) return;

    if (!items.length) {
        ticker.hidden = true;
        return;
    }

    function createGroup(isDuplicate = false) {
        return `
            <div class="ticker-group"
                ${isDuplicate ? 'aria-hidden="true"' : ''}>

                ${items.map((item, index) => `
                    <span>
                        <i class="${escapeHTML(item.icon || '')}"
                           aria-hidden="true"></i>

                        ${escapeHTML(item.label)}
                    </span>

                    ${index < items.length - 1
                ? '<i class="ticker-separator" aria-hidden="true">✦</i>'
                : ''
            }
                `).join('')}

            </div>
        `;
    }

    track.innerHTML =
        createGroup() +
        createGroup(true);
}


/* =====================================================
   12. ABOUT HIGHLIGHTS
===================================================== */

function initializeAbout() {
    const container = $('[data-about-highlights]');
    const highlights = safeArray(portfolioData.about?.highlights);

    if (!container) return;

    container.innerHTML = highlights.map((item, index) => `
        <div class="detail-row">

            <span>
                ${String(index + 1).padStart(2, '0')}
            </span>

            <div>
                <strong>
                    ${escapeHTML(item.title)}
                </strong>

                <p>
                    ${escapeHTML(item.description)}
                </p>
            </div>

        </div>
    `).join('');
}


/* =====================================================
   13. SKILLS SECTION
===================================================== */

function initializeSkills() {
    const skills = portfolioData.skills || {};

    const meters = $('[data-skill-meters]');

    if (meters) {
        meters.innerHTML = safeArray(skills.meters).map(item => {
            const level = Math.max(
                0,
                Math.min(100, Number(item.level) || 0)
            );

            return `
                <div class="skill-meter">

                    <div>
                        <span>
                            ${escapeHTML(item.name)}
                        </span>

                        <b>${level}%</b>
                    </div>

                    <div class="meter-track">
                        <span data-level="${level}"></span>
                    </div>

                </div>
            `;
        }).join('');
    }

    const groups = $('[data-skill-groups]');

    if (groups) {
        groups.innerHTML = safeArray(skills.groups).map((item, index) => `
            <article class="skill-card reveal">

                <span class="skill-number">
                    ${String(index + 1).padStart(2, '0')}
                </span>

                <div class="skill-icon">
                    <i class="${escapeHTML(item.icon || 'fa-solid fa-code')}"
                       aria-hidden="true"></i>
                </div>

                <h3>
                    ${escapeHTML(item.title)}
                </h3>

                <p>
                    ${escapeHTML(item.description)}
                </p>

                <div class="tags">
                    ${safeArray(item.items).map(skill => `
                        <span>${escapeHTML(skill)}</span>
                    `).join('')}
                </div>

            </article>
        `).join('');
    }

    initializeSkillMeters();
}


/* =====================================================
   14. PROJECTS SECTION
===================================================== */

function createProjectCard(item, index, isArchive = false, fullDetails = false) {
    const title = escapeHTML(item.title || 'Project');

    const rawLink = item.link || '#contact';

    const resolvedLink =
        isArchive && rawLink.startsWith('#')
            ? `${SITE_ROOT}index.html${rawLink}`
            : sitePath(rawLink);

    const link = escapeHTML(resolvedLink);

    const technologies = safeArray(item.technologies);

    const projectArt = item.image
        ? `
            <img
                class="project-cover-image"
                src="${escapeHTML(sitePath(item.image))}"
                alt="${title} project preview"
                loading="lazy"
                onerror="this.style.display='none'"
            >
        `
        : `
            <div class="mock-window">

                <div class="mock-bar">
                    <i></i>
                    <i></i>
                    <i></i>

                    <span>
                        ${escapeHTML(item.artLabel || item.title)}
                    </span>
                </div>

                <div class="mock-content">

                    <div class="mock-logo">
                        ${escapeHTML((item.title || 'P').slice(0, 1))}

                        <span>
                            ${escapeHTML((item.title || '').slice(1, 2))}
                        </span>
                    </div>

                    <div class="mock-lines">
                        <b></b>
                        <b></b>
                        <b></b>
                    </div>

                    <div class="mock-qr">
                        <span>▦</span>
                    </div>

                    <div class="mock-button"></div>

                </div>

            </div>
        `;

    // Only the homepage display is compact. The archive and modal keep
    // all original details, technologies and project links.
    if (!isArchive && !fullDetails) {
        const preview = escapeHTML(item.shortDescription || item.description || '');
        return `
            <article class="project-card project-card-compact reveal">
                <div class="project-art">${projectArt}</div>
                <div class="project-info">
                    <h3>${title}</h3>
                    ${preview ? `<p class="project-preview-text">${preview}</p>` : ''}
                    <div class="project-actions">
                        <button type="button" class="project-more-button"
                            data-project-details="${index}"
                            aria-haspopup="dialog"
                            aria-label="Show more about ${title}">
                            Show More <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    return `
        <article class="project-card ${fullDetails ? 'project-modal-card' : 'archive-project-card'}">

            <div class="project-art">

                ${projectArt}

                <span class="art-label">
                    ${escapeHTML(item.artLabel || 'PROJECT')}
                </span>

            </div>

            <div class="project-info">

                <div class="project-status">
                    <span class="pulse" aria-hidden="true"></span>
                    ${escapeHTML(item.status || 'PROJECT')}
                </div>

                <h3>${title}</h3>

                <p>
                    ${escapeHTML(item.description || '')}
                </p>

                <div class="tags">
                    ${technologies.map(tech => `
                        <span>${escapeHTML(tech)}</span>
                    `).join('')}
                </div>

                <div class="project-actions">

                    <a
                        href="${link}"
                        class="text-link"
                        ${/^https?:/i.test(rawLink)
            ? 'target="_blank" rel="noopener noreferrer"'
            : ''
        }
                    >
                        ${escapeHTML(item.linkText || 'View project')}
                        <span aria-hidden="true"><i class="fa-solid fa-arrow-up-right-from-square"></i></span>
                    </a>

                    <span class="project-index">
                        ${escapeHTML(
            item.index ||
            `PROJECT ${String(index + 1).padStart(2, '0')}`
        )}
                    </span>

                </div>

            </div>

        </article>
    `;
}


/* =====================================================
   PROJECT DETAIL POPUP
   Uses the same project JSON; no separate page or new JSON.
===================================================== */

let activeHomeProjectRail = null;
let activeProjectDetails = [];
let projectDetailsDialog = null;
let projectDetailsReturnFocus = null;
let projectDetailsPointerOpened = false;
const projectDetailsBound = new WeakSet();

function ensureProjectDetailsDialog() {
    if (projectDetailsDialog) return projectDetailsDialog;

    const dialog = document.createElement('dialog');
    dialog.className = 'project-detail-dialog';
    dialog.setAttribute('aria-labelledby', 'project-detail-title');
    dialog.setAttribute('aria-modal', 'true');
    dialog.innerHTML = `
        <div class="project-dialog-header">
            <span class="project-dialog-label">Project details</span>
            <button type="button" class="project-dialog-close"
                aria-label="Close project details" autofocus>
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                <span class="project-dialog-close-label">Close</span>
            </button>
        </div>
        <div class="project-dialog-content" data-project-detail-body></div>
    `;

    document.body.append(dialog);
    projectDetailsDialog = dialog;
    let pointerStartedOnBackdrop = false;
    const close = () => {
        if (dialog.open) dialog.close();
    };
    dialog.querySelector('.project-dialog-close').addEventListener('click', close);
    dialog.addEventListener('pointerdown', event => {
        const rect = dialog.getBoundingClientRect();
        pointerStartedOnBackdrop = event.target === dialog &&
            (event.clientX < rect.left || event.clientX > rect.right ||
             event.clientY < rect.top || event.clientY > rect.bottom);
    });
    dialog.addEventListener('click', event => {
        const rect = dialog.getBoundingClientRect();
        const outside = event.target === dialog &&
            (event.clientX < rect.left || event.clientX > rect.right ||
             event.clientY < rect.top || event.clientY > rect.bottom);
        if (outside && pointerStartedOnBackdrop) close();
        pointerStartedOnBackdrop = false;
    });
    // Native modal dialogs implement Escape, focus trapping and background inertness.
    dialog.addEventListener('close', () => {
        document.documentElement.classList.remove('project-detail-open');
        const target = projectDetailsReturnFocus;
        projectDetailsReturnFocus = null;
        if (target?.isConnected) target.focus({ preventScroll: true });
        activeHomeProjectRail?.setDialogOpen(false, projectDetailsPointerOpened);
        projectDetailsPointerOpened = false;
    });
    return dialog;
}

function showProjectDetails(index, trigger, pointerOpened = false) {
    if (!Number.isInteger(index) || index < 0 || index >= activeProjectDetails.length) return;
    const item = activeProjectDetails[index];
    const dialog = ensureProjectDetailsDialog();
    if (dialog.open) return;
    const body = dialog.querySelector('[data-project-detail-body]');
    body.innerHTML = createProjectCard(item, index, false, true);
    const heading = body.querySelector('h3');
    if (heading) heading.id = 'project-detail-title';
    // Keep return focus on a real, non-cloned trigger for keyboard navigation.
    const grid = trigger.closest('.home-project-grid');
    const original = grid?.querySelector(
        `:scope > .project-card:not([data-project-scroll-clone]) [data-project-details="${index}"]`
    );
    projectDetailsReturnFocus = original || trigger;
    projectDetailsPointerOpened = pointerOpened;
    activeHomeProjectRail?.setDialogOpen(true);
    document.documentElement.classList.add('project-detail-open');
    try {
        dialog.showModal();
        dialog.scrollTop = 0;
    } catch (error) {
        document.documentElement.classList.remove('project-detail-open');
        activeHomeProjectRail?.setDialogOpen(false, pointerOpened);
        // Do not leave the project inaccessible on an older unsupported browser.
        const link = body.querySelector('.project-actions a');
        if (link?.href) window.location.href = link.href;
        else console.warn('Unable to open project details.', error);
    }
}

function bindProjectDetails(container) {
    if (projectDetailsBound.has(container)) return;
    projectDetailsBound.add(container);
    // Event delegation also works for the rail's repeated visual copies.
    container.addEventListener('click', event => {
        const trigger = event.target.closest?.('[data-project-details]');
        if (!trigger || !container.contains(trigger)) return;
        event.preventDefault();
        showProjectDetails(Number(trigger.dataset.projectDetails), trigger, event.detail > 0);
    });
}

function initializeProjects() {
    const container = $('[data-project-list]');

    const projects = safeArray(portfolioData.projects?.items)
        .filter(item => item && item.enabled !== false);

    if (!container) return;

    const isArchive =
        document.body.dataset.archive === 'projects';

    // There is no separate View All Projects navigation now.
    // Keep every enabled project on the home page, in JSON order.
    const visibleProjects = projects;
    if (!isArchive) {
        activeProjectDetails = visibleProjects;
        bindProjectDetails(container);
    }
    const scrollConfig = recognitionMotion.normalize(portfolioData.projectScroll, 'project');
    activeHomeProjectRail?.dispose();
    activeHomeProjectRail = null;

    if (!isArchive) {
        const columnCount = Math.max(
            1,
            Math.min(3, visibleProjects.length)
        );

        container.classList.add('home-project-grid');
        container.dataset.projectColumns = String(columnCount);
    }

    container.innerHTML = visibleProjects
        .map((item, index) => createProjectCard(item, index, isArchive))
        .join('');

    setText(
        '[data-project-note]',
        portfolioData.projects?.note || ''
    );

    // Start after the original project cards have been rendered.
    // Archives are deliberately excluded.
    if (!document.body.dataset.archive && scrollConfig.enabled && visibleProjects.length > 1) {
        activeHomeProjectRail = scrollConfig.animation === 'horizontal'
            ? homeProjectScroll.mount(container, scrollConfig)
            : recognitionMotion.mount(container, scrollConfig, 'project', true);
    }

    initializeReveal();
}


function renderProjectsArchive() {
    if (document.body.dataset.archive !== 'projects') return;

    const container = $('[data-project-list]');

    if (!container) return;

    const projects = safeArray(portfolioData.projects?.items)
        .filter(item => item && item.enabled !== false);

    container.innerHTML = projects
        .map((item, index) => createProjectCard(item, index, true))
        .join('');
}


/* =====================================================
   15. EDUCATION SECTION
===================================================== */

function initializeEducation() {
    const container = $('[data-education-list]');
    const items = safeArray(portfolioData.education?.items);

    if (!container) return;

    container.innerHTML = items.map(item => `
        <article class="timeline-item">

            <span class="timeline-dot"></span>

            <small>
                ${escapeHTML(item.period || '')}
            </small>

            <h4>
                ${escapeHTML(item.degree || '')}
            </h4>

            <p>
                ${escapeHTML(item.institution || '')}
            </p>

        </article>
    `).join('');
}


/* =====================================================
   16. CERTIFICATES SECTION
===================================================== */

function createCertificateCard(item) {
    const image = item.image
        ? `
            <img
                class="cert-thumb"
                src="${escapeHTML(sitePath(item.image))}"
                alt="${escapeHTML(item.title || 'Certificate')} preview"
                loading="lazy"
            >
        `
        : '<span class="cert-icon" aria-hidden="true"><i class="fa-solid fa-certificate"></i></span>';

    return `
        <a
            class="cert-card cert-link"
            href="${escapeHTML(resolveCertificatePath(item.file))}"
            target="_blank"
            rel="noopener noreferrer"
        >

            ${image}

            <div class="cert-card-content">

                <h4>
                    ${escapeHTML(item.title || 'Certificate')}
                </h4>

                <p>
                    ${escapeHTML(item.issuer || '')}
                </p>

                <small>
                    ${item.year ? escapeHTML(item.year) + ' · ' : ''}
                    CLICK TO VIEW <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                </small>

            </div>

        </a>
    `;
}


let activeCertificateRail = null;

function initializeCertificates() {
    const featuredItems = safeArray(
        portfolioData.certificates?.featured
    ).filter(item => item && item.enabled !== false);

    const additionalItems = safeArray(
        portfolioData.certificates?.additional
    ).filter(item => item && item.enabled !== false);

    const featured = $('[data-featured-certificates]');
    const config = recognitionMotion.normalize(portfolioData.certificateScroll, 'certificate');

    activeCertificateRail?.dispose();
    activeCertificateRail = null;

    if (featured) {
        // When the vertical rail is enabled, it can include both certificate groups.
        // Disabling scrolling restores the original featured-only home list.
        const homeItems = config.enabled && config.includeAdditional
            ? [...featuredItems, ...additionalItems]
            : featuredItems;
        featured.innerHTML = homeItems.map(createCertificateCard).join('');

        if (!document.body.dataset.archive && config.enabled && homeItems.length) {
            activeCertificateRail = config.animation === 'vertical'
                ? (homeItems.length > 1 ? certificateScroll.mount(featured, config) : null)
                : recognitionMotion.mount(featured, config, 'certificate', homeItems.length > 1);
        }
    }

    const archive = $('[data-certificate-list]');

    if (archive) {
        archive.innerHTML = [
            ...featuredItems,
            ...additionalItems
        ].map(createCertificateCard).join('');
    }
}


/* =====================================================
   17. INTERNSHIPS + ACHIEVEMENTS
===================================================== */

function normalizeItems(sectionData) {
    if (Array.isArray(sectionData?.items)) {
        return sectionData.items;
    }

    // Supports the previous single-object JSON format.
    if (
        sectionData &&
        typeof sectionData === 'object' &&
        sectionData.title
    ) {
        return [{
            ...sectionData,
            featured: true
        }];
    }

    return [];
}


function getFeaturedAndArchive(items) {
    const enabledItems = items.filter(item =>
        item && item.enabled !== false
    );

    const featured = enabledItems
        .filter(item => item.featured !== false)
        .slice(0, 3);

    return {
        featured,
        archive: enabledItems
    };
}


/* Shared image / icon layout for both card types */

function createExperienceMedia(item, type) {
    const title = item.title || type;

    if (item.image) {
        return `
            <div class="experience-media">

                <img
                    class="experience-thumb"
                    src="${escapeHTML(sitePath(item.image))}"
                    alt="${escapeHTML(title)} preview"
                    loading="lazy"
                    onerror="this.style.display='none'"
                >

            </div>
        `;
    }

    const icon = type === 'Internship' ? 'fa-briefcase' : 'fa-trophy';

    return `
        <div class="experience-media">
            <span class="cert-icon" aria-hidden="true"><i class="fa-solid ${icon}"></i></span>
        </div>
    `;
}


/* Internship card */

function createInternshipCard(item) {
    const certificate = item.certificate || '';

    const href = certificate
        ? resolveCertificatePath(certificate)
        : '#';

    return `
        <a
            class="cert-card experience-card cert-link"
            href="${escapeHTML(href)}"
            ${certificate ? 'target="_blank" rel="noopener noreferrer"' : ''}
        >

            ${createExperienceMedia(item, 'Internship')}

            <div class="experience-card-content">

                <h4>
                    ${escapeHTML(item.title || 'Internship')}
                </h4>

                <p>
                    ${escapeHTML(item.company || '')}
                </p>

                <small>
                    ${escapeHTML(item.duration || '')}
                    ${certificate ? ' · CLICK TO VIEW <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>' : ''}
                </small>

                <p class="experience-description">
                    ${escapeHTML(item.description || '')}
                </p>

            </div>

        </a>
    `;
}


/* Achievement card */

function createAchievementCard(item) {
    const href = item.url || '#';

    return `
        <a
            class="cert-card experience-card cert-link"
            href="${escapeHTML(href)}"
            ${item.url ? 'target="_blank" rel="noopener noreferrer"' : ''}
        >

            ${createExperienceMedia(item, 'Achievement')}

            <div class="experience-card-content">

                <h4>
                    ${escapeHTML(item.title || 'Achievement')}
                </h4>

                <p>
                    ${escapeHTML(item.description || '')}
                </p>

                <small>
                    ${escapeHTML(item.publisher || '')}
                    ${item.year ? ' · ' + escapeHTML(item.year) : ''}
                    ${item.url ? ' · VIEW <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>' : ''}
                </small>

            </div>

        </a>
    `;
}


/* Experience archive pages */

function renderExperienceArchive() {
    const type = document.body.dataset.archive;

    if (
        type !== 'internships' &&
        type !== 'achievements'
    ) {
        return;
    }

    const isInternship = type === 'internships';

    const data = isInternship
        ? portfolioData.internship
        : portfolioData.achievement;

    const items = normalizeItems(data).filter(item =>
        item && item.enabled !== false
    );

    const list = $('[data-experience-archive]');
    const empty = $('[data-archive-empty]');

    if (list) {
        list.innerHTML = items.length
            ? items.map(
                isInternship
                    ? createInternshipCard
                    : createAchievementCard
            ).join('')
            : `
                <p class="section-subtitle">
                    No items have been added yet.
                </p>
            `;
    }

    if (empty) {
        empty.hidden = items.length > 0;
    }
}


/* Homepage experience cards: auto-scroll only when more than 3 enabled entries. */
const activeExperienceRails = new Map();

function initializeExperienceSection(type, settings, createCard) {
    const items = normalizeItems(portfolioData[type]);
    const { featured, archive } = getFeaturedAndArchive(items);
    const section = $(`[data-${type}-section]`);
    const list = $(`[data-${type}-list]`);
    const config = recognitionMotion.normalize(settings, type);

    activeExperienceRails.get(type)?.dispose();
    activeExperienceRails.delete(type);

    if (section) section.hidden = archive.length === 0;
    if (!list) return;

    const enabled = !document.body.dataset.archive && config.enabled;
    const threshold = config.animation === 'swap' ? config.minItemsForAutoPlay : 4;
    const shouldScroll = enabled && archive.length >= threshold;
    // With scrolling enabled, include all enabled records, even non-featured ones.
    // When disabled, retain the original featured-only home view.
    const homeItems = enabled ? archive : featured;

    list.innerHTML = homeItems.map(createCard).join('');

    if (shouldScroll || (enabled && archive.length && ['timeline', 'journey', 'swap'].includes(config.animation))) {
        const controller = config.animation === 'vertical'
            ? certificateScroll.mount(list, config, type)
            : recognitionMotion.mount(list, config, type, shouldScroll);
        if (controller) activeExperienceRails.set(type, controller);
    }
}

function initializeInternship() {
    initializeExperienceSection('internship', portfolioData.internshipScroll, createInternshipCard);
}

function initializeAchievement() {
    initializeExperienceSection('achievement', portfolioData.achievementScroll, createAchievementCard);
}


/* =====================================================
   18. GITHUB REPOSITORIES
===================================================== */

async function initializeGitHub() {
    const data = portfolioData.github || {};

    const grid = $('#repoGrid');
    const status = $('#githubStatus');

    if (!grid || !status) return;

    if (data.enabled === false) {
        grid.innerHTML = '';
        status.textContent = '';
        return;
    }

    const username = (data.username || '').trim();

    if (!username) {
        status.textContent = 'GitHub username not configured.';
        return;
    }

    const profileURL =
        data.profileUrl ||
        `https://github.com/${encodeURIComponent(username)}`;

    setLink(
        '#githubProfileLink, #footerGithub, .hero-socials a[aria-label="GitHub"]',
        profileURL
    );

    status.textContent =
        `Fetching public repositories for @${username}…`;

    try {
        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=6`
        );

        if (!response.ok) {
            throw new Error('GitHub API request failed.');
        }

        const repos = (await response.json())
            .filter(repo => !repo.fork)
            .slice(0, 6);

        status.textContent = repos.length
            ? `Latest public projects from @${username}`
            : `No public repositories found for @${username}.`;

        if (!repos.length) {
            grid.innerHTML = '';
            return;
        }

        grid.innerHTML = repos.map(repo => `
            <article class="repo-card reveal">

                <div class="repo-card-top">

                    <span class="repo-folder">
                        <i class="fa-solid fa-database"></i>
                    </span>

                    <a
                        href="${escapeHTML(repo.html_url)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open repository"
                    >
                        <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                    </a>

                </div>

                <h3>
                    <a
                        href="${escapeHTML(repo.html_url)}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        ${escapeHTML(repo.name)}
                    </a>
                </h3>

                <p>
                    ${escapeHTML(
            repo.description ||
            'A public project from my GitHub profile.'
        )}
                </p>

                <div class="repo-meta">

                    <span>
                        ${repo.language
                ? `<i class="repo-language-dot"></i>${escapeHTML(repo.language)}`
                : 'SOURCE CODE'
            }
                    </span>

                    <span>
                        ★ ${Number(repo.stargazers_count) || 0}
                    </span>

                    <span>
                        ⑂ ${Number(repo.forks_count) || 0}
                    </span>

                </div>

            </article>
        `).join('');

        initializeReveal();

    } catch (error) {
        console.error('GitHub Error:', error);

        status.textContent =
            'Could not load repositories. Check your username or internet connection.';
    }
}


/* =====================================================
   HOME PROJECT AUTO-SCROLL (JSON CONTROLLED)
   Existing Script.js — no additional JavaScript file.
===================================================== */

const homeProjectScroll = (() => {
  'use strict';
  // Mark the built-in controller so the obsolete standalone patch
  // will not create another rail if it is loaded afterwards.
  window.__blueHeartProjectScroll = true;
  const defaults = {
    enabled: true, autoPlay: true, direction: 'right-to-left', speed: 40,
    gap: 18, loop: true, pauseOnHover: true, resumeDelay: 1800,
    showControls: true, cardsPerView: { desktop: 3, tablet: 2, mobile: 1.1 }
  };
  const clamp = (number, lower, upper) => Math.min(upper, Math.max(lower, number));
  const number = (value, fallback, min, max) =>
    typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;
  const bool = (value, fallback) => typeof value === 'boolean' ? value : fallback;
  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const sizes = raw.cardsPerView && typeof raw.cardsPerView === 'object' ? raw.cardsPerView : {};
    return {
      enabled: bool(raw.enabled, defaults.enabled),
      autoPlay: bool(raw.autoPlay, defaults.autoPlay),
      direction: raw.direction === 'left-to-right' ? 'left-to-right' : 'right-to-left',
      speed: number(raw.speed, defaults.speed, 1, 240),
      gap: number(raw.gap, defaults.gap, 0, 48),
      loop: bool(raw.loop, defaults.loop),
      pauseOnHover: bool(raw.pauseOnHover, defaults.pauseOnHover),
      resumeDelay: number(raw.resumeDelay, defaults.resumeDelay, 0, 15000),
      showControls: bool(raw.showControls, defaults.showControls),
      cardsPerView: {
        desktop: number(sizes.desktop, 3, 1, 6),
        tablet: number(sizes.tablet, 2, 1, 4),
        mobile: number(sizes.mobile, 1.1, 1, 2)
      }
    };
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cloneSelector = '[data-project-scroll-clone]';
  const originalCards = grid => Array.from(grid.children)
    .filter(card => card.matches('.project-card') && !card.matches(cloneSelector));
  const modulo = (value, cycle) => ((value % cycle) + cycle) % cycle;

  function mount(grid, config) {
    let motionPaused = !config.autoPlay || reduced.matches;
    let dialogOpen = false;
    let hover = false, focus = false, pointerHeld = false, showing = true;
    let resumeAt = 0, lastTime = 0, carry = 0, cycle = 0;
    let frame = 0, rebuildId = 0, initialized = false, available = false, stoppedAtEdge = false;
    let disposed = false;
    const listeners = [];
    const listen = (el, event, handler, options) => {
      el.addEventListener(event, handler, options);
      listeners.push(() => el.removeEventListener(event, handler, options));
    };
    const wrap = document.createElement('div');
    wrap.className = 'project-scroll-controls';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Project carousel controls');
    wrap.hidden = !config.showControls;
    function control(label, text, arrow = false) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'project-scroll-control';
      button.setAttribute('aria-label', label);
      if (arrow) {
        const span = document.createElement('span');
        span.className = 'ps-arrow'; span.setAttribute('aria-hidden', 'true');
        span.textContent = text; button.append(span);
      } else button.textContent = text;
      return button;
    }
    const previous = control('Previous project', '←', true);
    const toggle = control('Pause automatic project scrolling', 'Pause');
    const next = control('Next project', '→', true);
    wrap.append(previous, toggle, next);
    grid.before(wrap);
    grid.classList.add('project-scroll-active');
    grid.setAttribute('data-project-scroll-home', '');
    const addedTabIndex = !grid.hasAttribute('tabindex');
    if (addedTabIndex) grid.tabIndex = 0;
    const addedAria = !grid.hasAttribute('aria-label');
    if (addedAria) grid.setAttribute('aria-label', 'Projects, horizontally scrollable');

    function updateControls() {
      toggle.textContent = motionPaused || stoppedAtEdge ? 'Play' : 'Pause';
      toggle.setAttribute('aria-label', motionPaused || stoppedAtEdge
        ? 'Play automatic project scrolling' : 'Pause automatic project scrolling');
      toggle.disabled = !available;
      previous.disabled = !available;
      next.disabled = !available;
      wrap.hidden = !config.showControls || !available;
    }
    function makeClone(original) {
      const clone = original.cloneNode(true);
      clone.setAttribute('data-project-scroll-clone', '');
      clone.setAttribute('aria-hidden', 'true');
      clone.classList.remove('reveal', 'scroll-reveal-pending', 'scroll-reveal-entering');
      clone.style.removeProperty('--scroll-reveal-delay');
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      // Repeated visuals do not create duplicate keyboard tab stops.
      const interactive = 'a, button, input, select, textarea, [tabindex], [contenteditable]';
      if (clone.matches(interactive)) clone.tabIndex = -1;
      clone.querySelectorAll(interactive).forEach(el => { el.tabIndex = -1; });
      return clone;
    }
    const maxScroll = () => Math.max(0, grid.scrollWidth - grid.clientWidth);
    function rebuild() {
      rebuildId = 0;
      if (disposed || !grid.isConnected) return;
      const cards = originalCards(grid);
      cards.forEach(card => finishReveal(card));
      const width = grid.clientWidth;
      if (!width) return;
      const oldCycle = cycle;
      const oldPosition = grid.scrollLeft;
      grid.querySelectorAll(':scope > ' + cloneSelector).forEach(clone => clone.remove());
      const requested = window.innerWidth <= 600 ? config.cardsPerView.mobile
        : window.innerWidth <= 980 ? config.cardsPerView.tablet : config.cardsPerView.desktop;
      const perView = Math.max(1, Math.min(requested, cards.length || 1));
      const cardWidth = Math.max(1, (width - config.gap * (perView - 1)) / perView);
      grid.style.setProperty('--project-scroll-card-width', cardWidth + 'px');
      grid.style.setProperty('--project-scroll-gap', config.gap + 'px');
      cycle = 0;
      if (config.loop && cards.length > 1) {
        const fragment = document.createDocumentFragment();
        cards.forEach(card => fragment.append(makeClone(card)));
        grid.append(fragment);
        const copy = grid.querySelector(':scope > ' + cloneSelector);
        if (copy) cycle = copy.getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
      }
      available = cards.length > 1 && maxScroll() > 1;
      stoppedAtEdge = false;
      if (!initialized) {
        grid.scrollLeft = config.direction === 'left-to-right' ? (cycle || maxScroll()) : 0;
        initialized = cards.length > 0;
      } else if (oldCycle && cycle) {
        grid.scrollLeft = Math.min(maxScroll(), modulo(oldPosition, oldCycle) / oldCycle * cycle);
      } else {
        grid.scrollLeft = Math.min(oldPosition, maxScroll());
      }
      carry = 0;
      updateControls();
    }
    function scheduleRebuild() {
      if (!rebuildId) rebuildId = requestAnimationFrame(rebuild);
    }
    // The main portfolio may load or filter project cards asynchronously.
    const changes = new MutationObserver(records => {
      if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
        node.nodeType === 1 && !node.matches(cloneSelector)))) scheduleRebuild();
    });
    changes.observe(grid, { childList: true });
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleRebuild) : null;
    if (resize) resize.observe(grid);
    listen(window, 'resize', scheduleRebuild);
    const visibility = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      showing = entries[0]?.isIntersecting ?? true;
      lastTime = 0;
    }, { threshold: 0 }) : null;
    visibility?.observe(grid);

    function hold() { resumeAt = performance.now() + config.resumeDelay; }
    function step(sign) {
      if (!available) return;
      hold();
      let position = grid.scrollLeft;
      const first = originalCards(grid)[0];
      const distance = (first?.getBoundingClientRect().width || 280) + config.gap;
      if (cycle) {
        if (sign > 0 && position + distance > maxScroll()) position = modulo(position, cycle);
        if (sign < 0 && position - distance < 0) position = Math.min(maxScroll(), position + cycle);
        grid.scrollLeft = position;
      }
      grid.scrollBy({ left: sign * distance, behavior: 'auto' });
    }
    listen(previous, 'click', () => step(-1));
    listen(next, 'click', () => step(1));
    listen(toggle, 'click', () => {
      if (!available) return;
      if (stoppedAtEdge) {
        grid.scrollLeft = config.direction === 'left-to-right' ? maxScroll() : 0;
        stoppedAtEdge = false;
        motionPaused = false;
      } else motionPaused = !motionPaused;
      lastTime = 0; carry = 0; resumeAt = 0; updateControls();
    });
    listen(grid, 'pointerenter', event => {
      if (config.pauseOnHover && event.pointerType === 'mouse') hover = true;
    });
    listen(grid, 'pointerleave', event => {
      if (event.pointerType === 'mouse') { hover = false; hold(); }
    });
    listen(grid, 'pointerdown', () => { pointerHeld = true; });
    const release = () => { if (pointerHeld) { pointerHeld = false; hold(); } };
    listen(window, 'pointerup', release);
    listen(window, 'pointercancel', release);
    listen(window, 'blur', () => { hover = false; release(); });
    listen(grid, 'wheel', event => {
      if (event.deltaX || event.shiftKey) hold();
    }, { passive: true });
    listen(grid, 'focusin', () => { focus = true; });
    listen(grid, 'focusout', event => {
      if (!grid.contains(event.relatedTarget)) { focus = false; hold(); }
    });
    // Avoid putting mouse focus inside an aria-hidden repeated tile.
    listen(grid, 'mousedown', event => {
      if (event.target.closest(cloneSelector)) event.preventDefault();
    });
    listen(grid, 'keydown', event => {
      if (event.target !== grid) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); step(event.key === 'ArrowRight' ? 1 : -1);
      }
    });
    const reduceChanged = event => {
      if (event.matches) { motionPaused = true; updateControls(); }
    };
    if (reduced.addEventListener) listen(reduced, 'change', reduceChanged);

    function run(now) {
      if (disposed) return;
      const elapsed = lastTime ? Math.min(50, Math.max(0, now - lastTime)) : 0;
      lastTime = now;
      const paused = motionPaused || dialogOpen || stoppedAtEdge || !showing || document.hidden ||
        hover || focus || pointerHeld || now < resumeAt || !available;
      if (!paused && elapsed) {
        const direction = config.direction === 'left-to-right' ? -1 : 1;
        carry += config.speed * elapsed / 1000;
        const pixels = Math.floor(carry);
        if (pixels > 0) {
          carry -= pixels;
          const position = grid.scrollLeft + direction * pixels;
          const max = maxScroll();
          if (cycle) {
            // Integer carry avoids subpixel rounding stalls at low speeds.
            const boundary = Math.min(cycle, max);
            const wrapped = boundary > 0 && (position >= boundary || position < 0)
              ? modulo(position, boundary) : position;
            grid.scrollLeft = Math.min(max, wrapped);
          } else {
            grid.scrollLeft = clamp(position, 0, max);
            if ((direction > 0 && position >= max) || (direction < 0 && position <= 0)) {
              stoppedAtEdge = true; updateControls();
            }
          }
        }
      } else carry = 0;
      frame = requestAnimationFrame(run);
    }
    rebuild();
    frame = requestAnimationFrame(run);
    return {
      setDialogOpen(isOpen, pointerOpened = false) {
        dialogOpen = Boolean(isOpen);
        lastTime = 0;
        carry = 0;
        if (!dialogOpen) {
          hold();
          // Pointer-opened dialogs should not leave the rail permanently
          // paused merely because focus returned to the clicked card.
          if (pointerOpened) focus = false;
        }
      },
      dispose() {
        disposed = true;
        cancelAnimationFrame(frame); cancelAnimationFrame(rebuildId);
        changes.disconnect(); resize?.disconnect(); visibility?.disconnect();
        listeners.forEach(remove => remove());
        grid.querySelectorAll(':scope > ' + cloneSelector).forEach(clone => clone.remove());
        grid.classList.remove('project-scroll-active');
        grid.removeAttribute('data-project-scroll-home');
        grid.style.removeProperty('--project-scroll-card-width');
        grid.style.removeProperty('--project-scroll-gap');
        if (addedTabIndex) grid.removeAttribute('tabindex');
        if (addedAria) grid.removeAttribute('aria-label');
        wrap.remove();
      }
    };
  }
  return { normalize, mount };
})();


/* =====================================================
   CERTIFICATE AUTO-SCROLL — VERTICAL RAIL
===================================================== */
const certificateScroll = (() => {
  'use strict';
  const defaults = {
    enabled: true, autoPlay: true, direction: 'bottom-to-top', speed: 28,
    gap: 10, loop: true, pauseOnHover: true, resumeDelay: 1800,
    showControls: true, includeAdditional: true, visibleCards: { desktop: 3, mobile: 2.5 }
  };
  const clamp = (number, lower, upper) => Math.min(upper, Math.max(lower, number));
  const number = (value, fallback, min, max) =>
    typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback;
  const bool = (value, fallback) => typeof value === 'boolean' ? value : fallback;
  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const sizes = raw.visibleCards && typeof raw.visibleCards === 'object' ? raw.visibleCards : {};
    return {
      enabled: bool(raw.enabled, defaults.enabled),
      autoPlay: bool(raw.autoPlay, defaults.autoPlay),
      direction: raw.direction === 'top-to-bottom' ? 'top-to-bottom' : 'bottom-to-top',
      speed: number(raw.speed, defaults.speed, 1, 240),
      gap: number(raw.gap, defaults.gap, 0, 48),
      loop: bool(raw.loop, defaults.loop),
      pauseOnHover: bool(raw.pauseOnHover, defaults.pauseOnHover),
      resumeDelay: number(raw.resumeDelay, defaults.resumeDelay, 0, 15000),
      showControls: bool(raw.showControls, defaults.showControls),
      includeAdditional: bool(raw.includeAdditional, defaults.includeAdditional),
      visibleCards: {
        desktop: number(sizes.desktop, 3, 1, 6),
        mobile: number(sizes.mobile, 2.5, 1, 4)
      }
    };
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cloneSelector = '[data-certificate-scroll-clone]';
  const originalCards = grid => Array.from(grid.children)
    .filter(card => card.matches('.cert-card') && !card.matches(cloneSelector));
  const modulo = (value, cycle) => ((value % cycle) + cycle) % cycle;

  function mount(grid, config, name = 'certificate') {
    const label = name.charAt(0).toUpperCase() + name.slice(1);
    let motionPaused = !config.autoPlay || reduced.matches;
    let hover = false, focus = false, pointerHeld = false, showing = true;
    let resumeAt = 0, lastTime = 0, carry = 0, cycle = 0;
    let frame = 0, rebuildId = 0, initialized = false, available = false, stoppedAtEdge = false;
    let disposed = false;
    const listeners = [];
    const listen = (el, event, handler, options) => {
      el.addEventListener(event, handler, options);
      listeners.push(() => el.removeEventListener(event, handler, options));
    };
    const wrap = document.createElement('div');
    wrap.className = 'project-scroll-controls certificate-scroll-controls';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', `${label} carousel controls`);
    wrap.hidden = !config.showControls;
    function control(label, text, arrow = false) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'project-scroll-control';
      button.setAttribute('aria-label', label);
      if (arrow) {
        const span = document.createElement('span');
        span.className = 'ps-arrow'; span.setAttribute('aria-hidden', 'true');
        span.textContent = text; button.append(span);
      } else button.textContent = text;
      return button;
    }
    const previous = control(`Previous ${name}`, '↑', true);
    const toggle = control(`Pause automatic ${name} scrolling`, 'Pause');
    const next = control(`Next ${name}`, '↓', true);
    wrap.append(previous, toggle, next);
    grid.before(wrap);
    grid.classList.add('certificate-scroll-active');
    grid.setAttribute('data-certificate-scroll-home', '');
    const addedTabIndex = !grid.hasAttribute('tabindex');
    if (addedTabIndex) grid.tabIndex = 0;
    const addedAria = !grid.hasAttribute('aria-label');
    if (addedAria) grid.setAttribute('aria-label', `${label}s, vertically scrollable`);

    function updateControls() {
      toggle.textContent = motionPaused || stoppedAtEdge ? 'Play' : 'Pause';
      toggle.setAttribute('aria-label', motionPaused || stoppedAtEdge
        ? `Play automatic ${name} scrolling` : `Pause automatic ${name} scrolling`);
      toggle.disabled = !available;
      previous.disabled = !available;
      next.disabled = !available;
      wrap.hidden = !config.showControls || !available;
    }
    function makeClone(original) {
      const clone = original.cloneNode(true);
      clone.setAttribute('data-certificate-scroll-clone', '');
      clone.setAttribute('aria-hidden', 'true');
      clone.classList.remove('reveal', 'scroll-reveal-pending', 'scroll-reveal-entering');
      clone.style.removeProperty('--scroll-reveal-delay');
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      // Repeated visuals do not create duplicate keyboard tab stops.
      const interactive = 'a, button, input, select, textarea, [tabindex], [contenteditable]';
      if (clone.matches(interactive)) clone.tabIndex = -1;
      clone.querySelectorAll(interactive).forEach(el => { el.tabIndex = -1; });
      return clone;
    }
    const maxScroll = () => Math.max(0, grid.scrollHeight - grid.clientHeight);
    function rebuild() {
      rebuildId = 0;
      if (disposed || !grid.isConnected || !grid.clientWidth) return;
      const cards = originalCards(grid);
      if (!cards.length) return;
      cards.forEach(card => { finishReveal(card); resize?.observe(card); });
      const oldCycle = cycle;
      const oldPosition = grid.scrollTop;
      grid.querySelectorAll(':scope > ' + cloneSelector).forEach(clone => clone.remove());
      grid.style.setProperty('--certificate-scroll-gap', config.gap + 'px');
      const requested = window.innerWidth <= 720 ? config.visibleCards.mobile : config.visibleCards.desktop;
      const perView = Math.max(1, Math.min(requested, cards.length));
      const count = Math.floor(perView);
      const fraction = perView - count;
      const heights = cards.map(card => card.getBoundingClientRect().height);
      if (!heights[0]) return;
      let visibleHeight = heights.slice(0, count).reduce((sum, height) => sum + height, 0)
        + config.gap * Math.max(0, count - 1);
      if (fraction > 0 && count < heights.length) {
        visibleHeight += config.gap + heights[count] * fraction;
      }
      grid.style.setProperty('--certificate-scroll-height', Math.ceil(visibleHeight) + 'px');
      cycle = 0;
      if (config.loop && cards.length > 1) {
        const fragment = document.createDocumentFragment();
        cards.forEach(card => fragment.append(makeClone(card)));
        grid.append(fragment);
        const copy = grid.querySelector(':scope > ' + cloneSelector);
        if (copy) cycle = copy.getBoundingClientRect().top - cards[0].getBoundingClientRect().top;
      }
      available = cards.length > 1 && maxScroll() > 1;
      stoppedAtEdge = false;
      if (!initialized) {
        grid.scrollTop = config.direction === 'top-to-bottom' ? (cycle || maxScroll()) : 0;
        initialized = true;
      } else if (oldCycle && cycle) {
        grid.scrollTop = Math.min(maxScroll(), modulo(oldPosition, oldCycle) / oldCycle * cycle);
      } else {
        grid.scrollTop = Math.min(oldPosition, maxScroll());
      }
      carry = 0;
      updateControls();
    }
    function scheduleRebuild() {
      if (!rebuildId) rebuildId = requestAnimationFrame(rebuild);
    }
    // The main portfolio may load or filter project cards asynchronously.
    const changes = new MutationObserver(records => {
      if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
        node.nodeType === 1 && !node.matches(cloneSelector)))) scheduleRebuild();
    });
    changes.observe(grid, { childList: true });
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleRebuild) : null;
    if (resize) resize.observe(grid);
    listen(window, 'resize', scheduleRebuild);
    const visibility = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      showing = entries[0]?.isIntersecting ?? true;
      lastTime = 0;
    }, { threshold: 0 }) : null;
    visibility?.observe(grid);

    function hold() { resumeAt = performance.now() + config.resumeDelay; }
    function step(sign) {
      if (!available) return;
      hold();
      let position = grid.scrollTop;
      const first = originalCards(grid)[0];
      const distance = (first?.getBoundingClientRect().height || 120) + config.gap;
      if (cycle) {
        if (sign > 0 && position + distance > maxScroll()) position = modulo(position, cycle);
        if (sign < 0 && position - distance < 0) position = Math.min(maxScroll(), position + cycle);
        grid.scrollTop = position;
      }
      grid.scrollBy({ top: sign * distance, behavior: 'auto' });
    }
    listen(previous, 'click', () => step(-1));
    listen(next, 'click', () => step(1));
    listen(toggle, 'click', () => {
      if (!available) return;
      if (stoppedAtEdge) {
        grid.scrollTop = config.direction === 'top-to-bottom' ? maxScroll() : 0;
        stoppedAtEdge = false;
        motionPaused = false;
      } else motionPaused = !motionPaused;
      lastTime = 0; carry = 0; resumeAt = 0; updateControls();
    });
    listen(grid, 'pointerenter', event => {
      if (config.pauseOnHover && event.pointerType === 'mouse') hover = true;
    });
    listen(grid, 'pointerleave', event => {
      if (event.pointerType === 'mouse') { hover = false; hold(); }
    });
    listen(grid, 'pointerdown', () => { pointerHeld = true; });
    const release = () => { if (pointerHeld) { pointerHeld = false; hold(); } };
    listen(window, 'pointerup', release);
    listen(window, 'pointercancel', release);
    listen(window, 'blur', () => { hover = false; release(); });
    listen(grid, 'wheel', event => {
      if (event.deltaY || event.deltaX) hold();
    }, { passive: true });
    listen(grid, 'focusin', () => { focus = true; });
    listen(grid, 'focusout', event => {
      if (!grid.contains(event.relatedTarget)) { focus = false; hold(); }
    });
    // Avoid putting mouse focus inside an aria-hidden repeated tile.
    listen(grid, 'mousedown', event => {
      if (event.target.closest(cloneSelector)) event.preventDefault();
    });
    listen(grid, 'keydown', event => {
      if (event.target !== grid) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault(); step(event.key === 'ArrowDown' ? 1 : -1);
      }
    });
    const reduceChanged = event => {
      if (event.matches) { motionPaused = true; updateControls(); }
    };
    if (reduced.addEventListener) listen(reduced, 'change', reduceChanged);

    function run(now) {
      if (disposed) return;
      const elapsed = lastTime ? Math.min(50, Math.max(0, now - lastTime)) : 0;
      lastTime = now;
      const paused = motionPaused || stoppedAtEdge || !showing || document.hidden ||
        document.documentElement.classList.contains('project-detail-open') ||
        hover || focus || pointerHeld || now < resumeAt || !available;
      if (!paused && elapsed) {
        const direction = config.direction === 'top-to-bottom' ? -1 : 1;
        carry += config.speed * elapsed / 1000;
        const pixels = Math.floor(carry);
        if (pixels > 0) {
          carry -= pixels;
          const position = grid.scrollTop + direction * pixels;
          const max = maxScroll();
          if (cycle) {
            // Integer carry avoids subpixel rounding stalls at low speeds.
            const boundary = Math.min(cycle, max);
            const wrapped = boundary > 0 && (position >= boundary || position < 0)
              ? modulo(position, boundary) : position;
            grid.scrollTop = Math.min(max, wrapped);
          } else {
            grid.scrollTop = clamp(position, 0, max);
            if ((direction > 0 && position >= max) || (direction < 0 && position <= 0)) {
              stoppedAtEdge = true; updateControls();
            }
          }
        }
      } else carry = 0;
      frame = requestAnimationFrame(run);
    }
    rebuild();
    frame = requestAnimationFrame(run);
    return {
      dispose() {
        disposed = true;
        cancelAnimationFrame(frame); cancelAnimationFrame(rebuildId);
        changes.disconnect(); resize?.disconnect(); visibility?.disconnect();
        listeners.forEach(remove => remove());
        grid.querySelectorAll(':scope > ' + cloneSelector).forEach(clone => clone.remove());
        grid.classList.remove('certificate-scroll-active');
        grid.removeAttribute('data-certificate-scroll-home');
        grid.style.removeProperty('--certificate-scroll-height');
        grid.style.removeProperty('--certificate-scroll-gap');
        if (addedTabIndex) grid.removeAttribute('tabindex');
        if (addedAria) grid.removeAttribute('aria-label');
        wrap.remove();
      }
    };
  }
  return { normalize, mount };
})();

/* =====================================================
   RECOGNITION MOTION — SPOTLIGHT, STACK, TIMELINE
   Shared JSON configuration: data/scroll-ani.json
===================================================== */
const recognitionMotion = (() => {
    const kinds = { project: 'coverflow', certificate: 'wipe', achievement: 'stacked', internship: 'swap' };
    const types = new Set(['spotlight', 'stacked', 'timeline', 'vertical', 'coverflow', 'journey', 'swap', 'wipe']);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const numeric = (v, fallback, lo, hi) =>
        typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : fallback;

    function normalize(raw, name) {
        raw = raw && typeof raw === 'object' ? raw : {};
        const isProject = name === 'project';
        const allowed = isProject
            ? ['coverflow', 'horizontal'].includes(raw.animation)
            : types.has(raw.animation);
        return {
            ...(isProject ? homeProjectScroll.normalize(raw) : certificateScroll.normalize(raw)),
            animation: allowed ? raw.animation : kinds[name] || 'spotlight',
            interval: numeric(raw.interval, 4000, 1500, 30000),
            duration: numeric(raw.duration, 650, 150, 1200),
            timelineCards: Math.round(numeric(raw.timelineCards, 3, 1, 3)),
            minItemsForAutoPlay: Math.round(numeric(raw.minItemsForAutoPlay, 2, 2, 100))
        };
    }

    function mount(grid, config, name, canRotate = true) {
        const cards = Array.from(grid.children).filter(card => card.matches(name === 'project' ? '.project-card' : '.cert-card'));
        if (!cards.length) return null;

        const mode = config.animation;
        const label = name.charAt(0).toUpperCase() + name.slice(1);
        const count = cards.length;
        const perView = mode === 'timeline' ? (canRotate ? Math.min(config.timelineCards, count) : count) : 1;
        // A short internship journey remains manually navigable; its autoplay
        // respects the existing more-than-three-records rule.
        const rotating = (canRotate || ['journey', 'swap'].includes(mode)) && count > perView;
        const autoCycle = canRotate && count > perView;
        // Keep the established animation modes; only their controls move inside the rail.
        const inlineControls = rotating && ['coverflow', 'swap', 'wipe', 'stacked'].includes(mode);
        const end = config.loop ? count - 1 : Math.max(0, count - perView);
        let index = 0;
        let userPaused = !autoCycle || !config.autoPlay || reduced.matches;
        let hover = false, focused = false, visible = true, disposed = false;
        let pointerHeld = false, timer = 0, dialogOpen = false;
        const listeners = [];
        const animations = new Map();
        const states = cards.map(card => ({
            card,
            aria: card.getAttribute('aria-hidden'),
            tabindex: card.getAttribute('tabindex'),
            inert: card.inert
        }));
        const addedTab = !grid.hasAttribute('tabindex');
        const addedLabel = !grid.hasAttribute('aria-label');
        const listen = (el, event, fn, options) => {
            el.addEventListener(event, fn, options);
            listeners.push(() => el.removeEventListener(event, fn, options));
        };

        grid.classList.add('recognition-motion', 'recognition-' + mode);
        grid.style.setProperty('--recognition-duration', config.duration + 'ms');
        if (rotating) {
            if (addedTab) grid.tabIndex = 0;
            if (addedLabel) grid.setAttribute('aria-label', label + ' carousel');
        }
        cards.forEach(card => finishReveal(card));

        const controls = document.createElement('div');
        controls.className = 'project-scroll-controls recognition-controls';
        controls.setAttribute('role', 'group');
        controls.setAttribute('aria-label', label + ' animation controls');
        const button = (label, icon) => {
            const el = document.createElement('button');
            el.type = 'button';
            el.className = 'project-scroll-control';
            el.setAttribute('aria-label', label);
            if (icon) {
                const i = document.createElement('i');
                i.className = 'fa-solid ' + icon;
                i.setAttribute('aria-hidden', 'true');
                el.append(i);
            }
            return el;
        };
        const prev = button('Previous ' + name, 'fa-chevron-left');
        const play = button('Pause automatic ' + name + ' animation');
        const next = button('Next ' + name, 'fa-chevron-right');
        const position = document.createElement('span');
        position.className = 'recognition-position';
        const inlineStatus = document.createElement('span');
        inlineStatus.className = 'recognition-inline-status';
        inlineStatus.setAttribute('role', 'status');
        const inlineStatusDot = document.createElement('span');
        inlineStatusDot.className = 'recognition-inline-dot';
        inlineStatusDot.setAttribute('aria-hidden', 'true');
        const inlineStatusText = document.createElement('span');
        inlineStatus.append(inlineStatusDot, inlineStatusText);
        if (inlineControls) {
            controls.classList.add('recognition-controls-inline');
            grid.classList.add('recognition-has-inline-controls');
            prev.classList.add('recognition-prev');
            next.classList.add('recognition-next');
            controls.append(inlineStatus, prev, next, position);
            grid.append(controls);
        } else {
            controls.append(prev, play, next, position);
            if (rotating) grid.before(controls);
        }
        play.hidden = inlineControls || !autoCycle;

        // Milestone navigation is generated from the internship records, including
        // the role title, and does not require a separate HTML or JSON file.
        const journeyNav = mode === 'journey' ? document.createElement('div') : null;
        const journeyNodes = [];
        let journeyRoute = null;
        if (journeyNav) {
            journeyNav.className = 'recognition-journey-nav';
            journeyNav.setAttribute('role', 'group');
            journeyNav.setAttribute('aria-label', label + ' career milestones');
            journeyRoute = document.createElement('div');
            journeyRoute.className = 'recognition-journey-route';
            journeyRoute.style.setProperty('--journey-count', String(count));
            for (let i = 0; i < count; i++) {
                const title = cards[i].querySelector('h4, h3')?.textContent?.trim() || label;
                const node = button('Milestone ' + (i + 1) + ': ' + title);
                node.className = 'recognition-milestone';
                node.textContent = String(i + 1);
                node.title = title;
                listen(node, 'click', () => {
                    if (index !== i) {
                        index = i;
                        if (!config.loop && index >= end) userPaused = true;
                        paint(true);
                    }
                    schedule(Math.max(config.interval, config.resumeDelay));
                });
                journeyNodes.push(node);
                journeyRoute.append(node);
            }
            journeyNav.append(journeyRoute);
            grid.before(journeyNav);
        }

        function syncJourney() {
            if (!journeyRoute) return;
            journeyRoute.style.setProperty('--journey-scale', String(count > 1 ? index / (count - 1) : 0));
            journeyNodes.forEach((node, i) => {
                node.classList.toggle('milestone-complete', i <= index);
                if (i === index) node.setAttribute('aria-current', 'step');
                else node.removeAttribute('aria-current');
            });
            // Keep a distant active milestone visible without scrolling the page.
            const current = journeyNodes[index];
            if (current && journeyNav.clientWidth && current.getBoundingClientRect) {
                const item = current.getBoundingClientRect();
                const rail = journeyNav.getBoundingClientRect();
                if (item.left < rail.left) journeyNav.scrollLeft += item.left - rail.left - 4;
                else if (item.right > rail.right) journeyNav.scrollLeft += item.right - rail.right + 4;
            }
        }

        function syncControls() {
            play.textContent = userPaused ? 'Play' : 'Pause';
            if (inlineControls) {
                grid.classList.toggle('recognition-user-paused', userPaused);
                const statusText = !autoCycle ? 'Manual' : userPaused ? 'Paused' : 'Playing';
                if (inlineStatusText.textContent !== statusText) inlineStatusText.textContent = statusText;
            }
            play.setAttribute('aria-label', (userPaused ? 'Play' : 'Pause') + ' automatic ' + name + ' animation');
            prev.disabled = !config.loop && index === 0;
            next.disabled = !config.loop && index >= end;
            const last = Math.min(index + perView, count);
            position.textContent = mode === 'timeline' && perView > 1
                ? (index + 1) + ' / ' + count
                : (last) + ' / ' + count;
            // A manual control must remain available when autoplay is disabled.
            controls.hidden = !rotating || (!config.showControls && autoCycle && config.autoPlay && !reduced.matches);
            syncJourney();
        }

        function restoreAttr(card, key, value) {
            if (value === null) card.removeAttribute(key);
            else card.setAttribute(key, value);
        }
        function setCardVisible(card, show, state) {
            card.dataset.motionHidden = String(!show);
            if (show) {
                restoreAttr(card, 'aria-hidden', state.aria);
                restoreAttr(card, 'tabindex', state.tabindex);
                card.inert = state.inert;
            } else {
                card.setAttribute('aria-hidden', 'true');
                card.tabIndex = -1;
                card.inert = true;
            }
        }

        function playFrames(target, frames, options = {}, onFinish) {
            if (reduced.matches || !target?.animate) return false;
            const animation = target.animate(frames, {
                duration: config.duration,
                easing: 'cubic-bezier(.2,.7,.2,1)',
                fill: 'backwards',
                ...options
            });
            animations.set(target, animation);
            animation.onfinish = () => {
                if (animations.get(target) === animation) {
                    animations.delete(target);
                    onFinish?.();
                }
            };
            return true;
        }

        function clearAnimations() {
            animations.forEach(animation => animation.cancel());
            animations.clear();
            cards.forEach(card => delete card.dataset.motionOutgoing);
        }

        function animate(card, rank, step = 1) {
            if (mode === 'coverflow' || reduced.matches) return;
            if (mode === 'wipe') {
                const media = card.querySelector('.cert-thumb, .cert-icon');
                const content = card.querySelector('.cert-card-content');
                const wipeFrames = [
                    { clipPath: 'inset(0 100% 0 0)', opacity: 0.35 },
                    { clipPath: 'inset(0 0 0 0)', opacity: 1 }
                ];
                if (!playFrames(media, wipeFrames)) playFrames(card, wipeFrames);
                playFrames(content, [{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }], {
                    duration: Math.max(150, config.duration * .55),
                    delay: config.duration * .4
                });
                return;
            }
            const frames = mode === 'spotlight'
                ? [{ opacity: 0, transform: 'rotateY(-75deg) scale(.9)' }, { opacity: 1, transform: 'rotateY(0) scale(1)' }]
                : mode === 'stacked'
                ? [{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }]
                : mode === 'swap'
                ? [{ opacity: 0, transform: 'translateX(' + (step * 105) + '%) scale(.95)' }, { opacity: 1, transform: 'translateX(0) scale(1)' }]
                : [{ opacity: 0, transform: mode === 'journey' ? 'translateX(30px) scale(.98)' : 'translateX(14px)' }, { opacity: 1, transform: 'translateX(0) scale(1)' }];
            playFrames(card, frames, {delay: mode === 'timeline' ? Math.min(rank * 90, 180) : 0});
        }

        function paint(animateEntry = false, previousIndex = null, step = 1) {
            clearAnimations();
            const ordered = config.loop
                ? Array.from({length: count}, (_, rank) => cards[(index + rank) % count])
                : [...cards.slice(index), ...cards.slice(0, index)];
            if (mode === 'timeline') ordered.forEach(card => grid.append(card));
            for (const state of states) {
                const rank = ordered.indexOf(state.card);
                const show = rank < perView;
                state.card.classList.toggle('recognition-current', rank === 0);
                setCardVisible(state.card, show, state);
                if (mode === 'coverflow') {
                    const cardIndex = cards.indexOf(state.card);
                    const previous = index > 0 ? index - 1 : config.loop ? count - 1 : -1;
                    const nextIndex = index < count - 1 ? index + 1 : config.loop ? 0 : -1;
                    state.card.dataset.flowPosition = cardIndex === index ? 'center'
                        : cardIndex === nextIndex ? 'right'
                        : cardIndex === previous ? 'left' : 'off';
                }
                if (show && animateEntry) animate(state.card, rank, step);
            }
            // Keep the departing visual on-screen long enough for its exit
            // animation, but inert and aria-hidden immediately after selection.
            if (mode === 'swap' && animateEntry && previousIndex !== null && previousIndex !== index && !reduced.matches) {
                const outgoing = cards[previousIndex];
                outgoing.dataset.motionOutgoing = 'true';
                const played = playFrames(outgoing, [
                    { opacity: 1, transform: 'translateX(0) scale(1)' },
                    { opacity: 0, transform: 'translateX(' + (-step * 105) + '%) scale(.95)' }
                ], {}, () => { delete outgoing.dataset.motionOutgoing; });
                if (!played) delete outgoing.dataset.motionOutgoing;
            }
            syncControls();
        }

        function paused() {
            return disposed || !autoCycle || dialogOpen || userPaused || hover ||
                (focused && (!inlineControls || document.activeElement !== grid)) ||
                pointerHeld || !visible || document.hidden ||
                document.documentElement.classList.contains('project-detail-open');
        }

        function schedule(delay = config.interval) {
            window.clearTimeout(timer);
            if (disposed || !autoCycle) return;
            timer = window.setTimeout(() => {
                if (paused()) { schedule(250); return; }
                if (!config.loop && index >= end) {
                    userPaused = true;
                    syncControls();
                    return;
                }
                advance(1);
                schedule();
            }, delay);
        }
        function advance(step) {
            const target = config.loop
                ? ((index + step) % count + count) % count
                : clamp(index + step, 0, end);
            if (target !== index) {
                const previousIndex = index;
                index = target;
                if (!config.loop && index >= end) userPaused = true;
                paint(true, previousIndex, step < 0 ? -1 : 1);
            }
        }
        function manual(step) {
            advance(step);
            schedule(Math.max(config.interval, config.resumeDelay));
        }

        function togglePlayback() {
            if (!autoCycle) return;
            if (userPaused && !config.loop && index >= end) {
                const previousIndex = index;
                index = 0;
                userPaused = false;
                paint(true, previousIndex, 1);
            } else {
                userPaused = !userPaused;
            }
            syncControls();
            schedule();
        }

        if (rotating) {
            listen(prev, 'click', () => manual(-1));
            listen(next, 'click', () => manual(1));
            listen(play, 'click', togglePlayback);
            if (inlineControls && autoCycle) {
                listen(grid, 'click', event => {
                    if (event.defaultPrevented || event.button !== 0 ||
                        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                    if (event.target.closest('.recognition-controls-inline, button, input, select, textarea, [data-project-details]')) return;
                    const card = event.target.closest('.recognition-current');
                    if (!card || !grid.contains(card)) return;
                    // Certificate and experience cards are existing anchors. Keep the
                    // explicit VIEW/CLICK TO VIEW text and keyboard activation functional.
                    if (card.matches('a[href]')) {
                        const realLink = card.getAttribute('href') && card.getAttribute('href') !== '#';
                        if (realLink && (event.detail === 0 || event.target.closest('small'))) return;
                    } else if (event.target.closest('a[href]')) return;
                    event.preventDefault();
                    togglePlayback();
                });
            }
            listen(grid, 'pointerenter', event => {
                // Hover reveals the arrows; explicit card clicks control playback.
                // Other animation modes retain their original JSON hover behavior.
                if (!inlineControls && config.pauseOnHover && event.pointerType === 'mouse') hover = true;
            });
            listen(grid, 'pointerleave', event => {
                if (event.pointerType === 'mouse') {
                    hover = false;
                    if (!inlineControls) schedule(Math.max(config.interval, config.resumeDelay));
                }
            });
            if (journeyNav) {
                listen(journeyNav, 'pointerenter', event => {
                    if (config.pauseOnHover && event.pointerType === 'mouse') hover = true;
                });
                listen(journeyNav, 'pointerleave', event => {
                    if (event.pointerType === 'mouse') {
                        hover = false;
                        schedule(Math.max(config.interval, config.resumeDelay));
                    }
                });
                listen(journeyNav, 'focusin', () => { focused = true; });
                listen(journeyNav, 'focusout', event => {
                    if (!journeyNav.contains(event.relatedTarget)) {
                        focused = false;
                        schedule(Math.max(config.interval, config.resumeDelay));
                    }
                });
            }
            // Touch swipe: use the same navigation path as the arrow buttons.
            let swipe = null;
            let suppressSwipeClickUntil = 0;
            listen(grid, 'touchstart', event => {
                swipe = event.touches.length === 1 ? {
                    id: event.touches[0].identifier,
                    x: event.touches[0].clientX,
                    y: event.touches[0].clientY
                } : null;
                if (swipe) suppressSwipeClickUntil = 0;
            }, { passive: true });
            listen(grid, 'touchend', event => {
                if (!swipe) return;
                const start = swipe;
                swipe = null;
                const touch = Array.from(event.changedTouches).find(t => t.identifier === start.id);
                if (!touch || event.touches.length) return;
                const dx = touch.clientX - start.x;
                const dy = touch.clientY - start.y;
                if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
                suppressSwipeClickUntil = performance.now() + 500;
                if (event.cancelable) event.preventDefault();
                manual(dx < 0 ? 1 : -1);
            }, { passive: false });
            listen(grid, 'touchcancel', () => { swipe = null; }, { passive: true });
            listen(grid, 'click', event => {
                if (event.detail !== 0 && performance.now() < suppressSwipeClickUntil) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                }
            }, true);
            listen(grid, 'pointerdown', () => { pointerHeld = true; });
            const release = () => {
                if (!pointerHeld) return;
                pointerHeld = false;
                schedule(Math.max(config.interval, config.resumeDelay));
            };
            listen(window, 'pointerup', release);
            listen(window, 'pointercancel', release);
            listen(window, 'blur', () => { hover = false; release(); });
            listen(grid, 'focusin', event => {
                focused = !inlineControls || event.target.matches(':focus-visible');
            });
            listen(grid, 'focusout', event => {
                if (!grid.contains(event.relatedTarget)) {
                    focused = false;
                    schedule(Math.max(config.interval, config.resumeDelay));
                }
            });
            listen(grid, 'keydown', event => {
                if (event.target !== grid) return;
                if (inlineControls && autoCycle && (event.key === ' ' || event.key === 'Enter')) {
                    event.preventDefault();
                    togglePlayback();
                    return;
                }
                if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
                event.preventDefault();
                manual(['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1);
            });
            listen(document, 'visibilitychange', () => schedule());
            if (reduced.addEventListener) listen(reduced, 'change', event => {
                if (event.matches) {
                    userPaused = true;
                    clearAnimations();
                }
                syncControls();
                schedule();
            });
        }

        const observer = autoCycle && typeof IntersectionObserver === 'function'
            ? new IntersectionObserver(entries => {
                visible = entries[0]?.isIntersecting ?? true;
                schedule();
            }, { threshold: 0.1 })
            : null;
        observer?.observe(grid);
        paint(mode === 'timeline' || mode === 'wipe');
        schedule();

        return {
            setDialogOpen(isOpen, pointerOpened = false) {
                dialogOpen = Boolean(isOpen);
                if (!dialogOpen) {
                    if (pointerOpened) focused = false;
                    schedule(Math.max(config.interval, config.resumeDelay));
                }
            },
            dispose() {
                disposed = true;
                window.clearTimeout(timer);
                observer?.disconnect();
                listeners.forEach(remove => remove());
                clearAnimations();
                cards.forEach(card => grid.append(card));
                for (const state of states) {
                    const card = state.card;
                    delete card.dataset.motionHidden;
                    delete card.dataset.flowPosition;
                    card.classList.remove('recognition-current');
                    card.inert = state.inert;
                    restoreAttr(card, 'aria-hidden', state.aria);
                    restoreAttr(card, 'tabindex', state.tabindex);
                }
                grid.classList.remove('recognition-motion', 'recognition-' + mode, 'recognition-has-inline-controls', 'recognition-user-paused');
                grid.style.removeProperty('--recognition-duration');
                if (addedTab) grid.removeAttribute('tabindex');
                if (addedLabel) grid.removeAttribute('aria-label');
                controls.remove();
                journeyNav?.remove();
            }
        };
    }
    return { normalize, mount };
})();

/* One config file for project and recognition animations. */
function normalizeScrollSettings(raw = {}, archive = false) {
    const select = (key) => ({
        ...(raw?.[key] || {}),
        ...(archive ? { enabled: false } : {})
    });
    return {
        projects: recognitionMotion.normalize(select('projects'), 'project'),
        certificates: recognitionMotion.normalize(select('certificates'), 'certificate'),
        internship: recognitionMotion.normalize(select('internship'), 'internship'),
        achievement: recognitionMotion.normalize(select('achievement'), 'achievement')
    };
}

async function loadScrollAnimationConfig() {
    if (document.body.dataset.archive) return normalizeScrollSettings({}, true);
    try {
        const response = await fetch(sitePath('data/scroll-ani.json'), { cache: 'no-store' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return normalizeScrollSettings(await response.json());
    } catch (error) {
        console.warn('[Scroll Animation] Using default settings.', error);
        return normalizeScrollSettings();
    }
}


/* =====================================================
   19. LOAD JSON DATA
===================================================== */

async function loadPortfolioData() {
    const sections = [
        'profile',
        'home',
        'availability',
        'roles',
        'resume',
        'ticker',
        'about',
        'skills',
        'projects',
        'github',
        'education',
        'certificates',
        'internship',
        'achievement',
        'contact',
        'footer',
        'paths'
    ];

    try {
        const scrollConfigPromise = loadScrollAnimationConfig();
        const results = await Promise.all(
            sections.map(async section => {
                const response = await fetch(
                    sitePath(`data/${section}.json`),
                    { cache: 'no-store' }
                );

                if (!response.ok) {
                    throw new Error(
                        `Could not load data/${section}.json (${response.status})`
                    );
                }

                return [
                    section,
                    await response.json()
                ];
            })
        );

        portfolioData = Object.fromEntries(results);
        const scrollSettings = await scrollConfigPromise;
        portfolioData.projectScroll = scrollSettings.projects;
        portfolioData.certificateScroll = scrollSettings.certificates;
        portfolioData.internshipScroll = scrollSettings.internship;
        portfolioData.achievementScroll = scrollSettings.achievement;

        console.log(
            '💙 Portfolio section-wise JSON files loaded successfully!'
        );


        // 1. Profile and personal details
        initializePersonalDetails();


        // 2. Ticker
        initializeTicker();


        // 3. About
        initializeAbout();


        // 4. Skills
        initializeSkills();


        // 5. Projects
        initializeProjects();
        renderProjectsArchive();


        // 6. Education
        initializeEducation();


        // 7. Certificates
        initializeCertificates();


        // 8. Internships
        initializeInternship();


        // 9. Achievements
        initializeAchievement();


        // 10. Experience archive
        renderExperienceArchive();


        // 11. Typing animation
        initializeTypingAnimation();


        // 12. Reveal local cards without waiting for GitHub's network response.
        initializeReveal();


        // 13. GitHub repositories register newly loaded cards independently.
        await initializeGitHub();


    } catch (error) {
        console.error('Portfolio JSON Error:', error);

        console.warn(
            'Check the individual JSON files inside the data folder and run using Live Server or GitHub Pages.'
        );
    }
}


/* =====================================================
   20. INITIALIZE ALL FUNCTIONS
===================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // Page loader
    initializePageLoader();


    // Navbar
    setMenuOpen(false);


    // Resume download popup (native download remains unmodified)
    initializeResumeDownloadAnimation();
    initializeContactEmailAnimation();
    initializeLinkedInAnimation();
    initializeWhatsAppAnimation();
    initializeGitHubProfileAnimation();

    // Cursor effect
    initializeCursorGlow();


    // Active navigation
    initializeActiveNavigation();


    // Register the initial static content, including fallback cards.
    initializeReveal();


    // Load JSON content
    loadPortfolioData();

});


/* =====================================================
   END OF BLUE HEART PORTFOLIO SCRIPT
===================================================== */

/* =====================================================
   LIQUID GLASS POINTER REFLECTION
   Delegate to portfolio content cards, including JSON-rendered cards.
   Never write a transform, animation or carousel state.
===================================================== */
(() => {
    const cardSelector = [
        '.cert-card',
        '.experience-card',
        '.skill-card',
        '.project-card:not(.project-modal-card)',
        '.repo-card',
        '.detail-row',
        '.skill-meter-grid',
        '.profile-details',
        '.float-card',
        '.topbar',
        '.topbar nav.open',
        '.resume-download-card',
        '.contact-email-card',
        '.linkedin-network-card',
        '.whatsapp-chat-card',
        '.github-terminal-card',
        '.project-detail-dialog[open]',
        'button:not(.recognition-prev):not(.recognition-next)',
        'a.button',
        '.nav-link',
        '.top-cta',
        '.hero-socials a',
        '.archive-back',
        '.contact-email-fallback',
        '.linkedin-network-fallback',
        '.whatsapp-chat-fallback',
        '.github-terminal-fallback',
        '.text-link:not(#githubProfileLink)',
        '.back-top'
    ].join(', ');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeCard = null;
    let frame = 0;
    let mouseX = 0;
    let mouseY = 0;

    function clearReflection() {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        if (activeCard) {
            activeCard.style.removeProperty('--glass-x');
            activeCard.style.removeProperty('--glass-y');
        }
        activeCard = null;
    }

    function paintReflection() {
        frame = 0;
        const card = activeCard;
        if (!card || !card.isConnected || card.dataset.motionHidden === 'true') {
            clearReflection();
            return;
        }
        const rect = card.getBoundingClientRect();
        // Stay accurate if the existing carousel moves/replaces the current card.
        if (mouseX < rect.left || mouseX > rect.right ||
            mouseY < rect.top || mouseY > rect.bottom) {
            clearReflection();
            return;
        }
        card.style.setProperty('--glass-x', (mouseX - rect.left) + 'px');
        card.style.setProperty('--glass-y', (mouseY - rect.top) + 'px');
    }

    document.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse' || reduced.matches) return;
        const card = event.target.closest?.(cardSelector);
        if (!card || card.dataset.motionHidden === 'true') {
            if (activeCard) clearReflection();
            return;
        }
        if (card !== activeCard) {
            clearReflection();
            activeCard = card;
        }
        mouseX = event.clientX;
        mouseY = event.clientY;
        if (!frame) frame = window.requestAnimationFrame(paintReflection);
    }, { passive: true });

    document.addEventListener('pointerout', event => {
        if (activeCard && activeCard.contains(event.target) &&
            !activeCard.contains(event.relatedTarget)) clearReflection();
    }, { passive: true });

    window.addEventListener('blur', clearReflection);
    window.addEventListener('scroll', clearReflection, { passive: true });
    reduced.addEventListener?.('change', event => {
        if (event.matches) clearReflection();
    });
})();
