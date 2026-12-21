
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
        '#githubProfileLink, #footerGithub',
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

function createProjectCard(item, index, isArchive = false) {
    const title = escapeHTML(item.title || 'Project');

    const rawLink = item.link || '#contact';

    const resolvedLink =
        isArchive && rawLink.startsWith('#')
            ? `${SITE_ROOT}index.html${rawLink}`
            : rawLink;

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

    return `
        <article class="project-card ${isArchive ? 'archive-project-card' : 'reveal'}">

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


function initializeProjects() {
    const container = $('[data-project-list]');

    const projects = safeArray(portfolioData.projects?.items)
        .filter(item => item && item.enabled !== false);

    if (!container) return;

    const isArchive =
        document.body.dataset.archive === 'projects';

    const visibleProjects = isArchive
        ? projects
        : projects
            .filter(item => item.featured !== false)
            .slice(0, 3);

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


function initializeCertificates() {
    const featuredItems = safeArray(
        portfolioData.certificates?.featured
    );

    const additionalItems = safeArray(
        portfolioData.certificates?.additional
    );

    const featured = $('[data-featured-certificates]');

    if (featured) {
        featured.innerHTML = featuredItems
            .map(createCertificateCard)
            .join('');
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


/* Homepage internship cards */

function initializeInternship() {
    const items = normalizeItems(
        portfolioData.internship
    );

    const { featured } = getFeaturedAndArchive(items);

    const section = $('[data-internship-section]');
    const list = $('[data-internship-list]');

    if (section) {
        section.hidden = items.filter(
            item => item && item.enabled !== false
        ).length === 0;
    }

    if (list) {
        list.innerHTML = featured
            .map(createInternshipCard)
            .join('');
    }
}


/* Homepage achievement cards */

function initializeAchievement() {
    const items = normalizeItems(
        portfolioData.achievement
    );

    const { featured } = getFeaturedAndArchive(items);

    const section = $('[data-achievement-section]');
    const list = $('[data-achievement-list]');

    if (section) {
        section.hidden = items.filter(
            item => item && item.enabled !== false
        ).length === 0;
    }

    if (list) {
        list.innerHTML = featured
            .map(createAchievementCard)
            .join('');
    }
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
        '#githubProfileLink, #footerGithub',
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
