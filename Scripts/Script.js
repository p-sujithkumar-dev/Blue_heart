/* =====================================================
   BLUE HEART PORTFOLIO
   Clean JavaScript Architecture
   JSON-Based Dynamic Content Management
===================================================== */


/* =====================================================
   1. GLOBAL CONFIGURATION
===================================================== */

let portfolioData = {};
const SITE_ROOT = document.body.dataset.archive ? '../' : './';
const sitePath = path => /^(https?:|mailto:|#|data:)/i.test(String(path || '')) ? String(path) : SITE_ROOT + String(path || '').replace(/^\.\//, '');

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

    setMenuOpen(
        !navMenu.classList.contains('open')
    );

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

let revealObserver = null;

function initializeReveal() {

    const revealItems = $$('.reveal');

    if (reduceMotion || !('IntersectionObserver' in window)) {

        revealItems.forEach(element => {
            element.classList.add('visible');
        });

        return;
    }

    revealItems.forEach(element => {

        if (element.closest('.hero')) {
            element.classList.add('visible');
        }

    });

    if (!revealObserver) {

        revealObserver = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add('visible');

                    revealObserver.unobserve(entry.target);

                }

            });

        }, {
            threshold: 0,
            rootMargin: '0px 0px 120px 0px'
        });

    }

    revealItems.forEach(element => {

        if (!element.classList.contains('visible')) {
            revealObserver.observe(element);
        }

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

            if (entry.isIntersecting) {

                navLinks.forEach(link => {

                    link.classList.toggle(
                        'active',
                        link.getAttribute('href') ===
                        `#${entry.target.id}`
                    );

                });

            }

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

    const roles = portfolioData.roles || [];

    if (!typedRole || !roles.length) return;

    if (reduceMotion) {

        typedRole.textContent = roles[0];

        return;
    }

    let roleIndex = 0;
    let charIndex = 0;
    let deleting = false;

    function typeNext() {

        const role = roles[roleIndex];

        charIndex += deleting ? -1 : 1;

        typedRole.textContent = role.slice(0, charIndex);

        let delay = deleting ? 48 : 90;

        if (!deleting && charIndex === role.length) {

            deleting = true;

            delay = 1300;

        } else if (deleting && charIndex === 0) {

            deleting = false;

            roleIndex = (
                roleIndex + 1
            ) % roles.length;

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

    if (reduceMotion || !('IntersectionObserver' in window)) {

        meters.forEach(meter => {

            meter.style.width =
                `${meter.dataset.level}%`;

        });

        return;
    }

    if (!meterObserver) {

        meterObserver = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.style.width =
                        `${entry.target.dataset.level}%`;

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
        !matchMedia('(pointer: fine)').matches ||
        reduceMotion
    ) return;

    window.addEventListener('pointermove', event => {

        cursorGlow.style.left =
            `${event.clientX}px`;

        cursorGlow.style.top =
            `${event.clientY}px`;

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
        '.availability',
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
        setLink(
            'a[href^="mailto:"]',
            `mailto:${email}`
        );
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

    const items = portfolioData.ticker?.items;

    if (!track || !Array.isArray(items)) return;

    if (items.length === 0) {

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

    const highlights = portfolioData.about?.highlights;

    if (!container || !Array.isArray(highlights)) return;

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

    if (meters && Array.isArray(skills.meters)) {

        meters.innerHTML = skills.meters.map(item => {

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

    if (groups && Array.isArray(skills.groups)) {

        groups.innerHTML = skills.groups.map((item, index) => `

            <article class="skill-card reveal visible">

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

                    ${(item.items || []).map(skill => `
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

function initializeProjects() {

    const container = $('[data-project-list]');

    const projects = portfolioData.projects?.items;

    if (!container || !Array.isArray(projects)) return;

    const isProjectsArchive = document.body.dataset.archive === 'projects';
    const visibleProjects = isProjectsArchive
        ? projects
        : projects.filter(item => item && item.featured !== false).slice(0, 3);

    // On the home page, use one column per featured project (up to three).
    // The archive page keeps its dedicated three-column layout.
    if (!isProjectsArchive) {
        const columnCount = Math.max(1, Math.min(3, visibleProjects.length));
        container.classList.add('home-project-grid');
        container.dataset.projectColumns = String(columnCount);
    }

    container.innerHTML = visibleProjects.map((item, index) => {

        const title = escapeHTML(item.title);

        // Internal section links on the archive page must return to the main page.
        const rawLink = item.link || '#contact';
        const resolvedLink = isProjectsArchive && rawLink.startsWith('#')
            ? `${SITE_ROOT}index.html${rawLink}`
            : rawLink;
        const link = escapeHTML(resolvedLink);

        return `

            <article class="project-card reveal visible">

                <div class="project-art">

                    ${item.image ? `<img class="project-cover-image" src="${escapeHTML(sitePath(item.image))}" alt="${title} project preview" loading="lazy" onerror="this.style.display='none'">` : ''}
                    ${!item.image ? `<div class="mock-window">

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

                    </div>` : ''}

                    <span class="art-label">
                        ${escapeHTML(item.artLabel || 'PROJECT')}
                    </span>

                </div>

                <div class="project-info">

                    <div class="project-status">

                        <span class="pulse"></span>

                        ${escapeHTML(item.status || 'PROJECT')}

                    </div>

                    <h3>${title}</h3>

                    <p>
                        ${escapeHTML(item.description)}
                    </p>

                    <div class="tags">

                        ${(item.technologies || []).map(tech => `
                            <span>${escapeHTML(tech)}</span>
                        `).join('')}

                    </div>

                    <div class="project-actions">

                        <a href="${link}"
                           class="text-link"
                           ${item.link && item.link.startsWith('http')
                ? 'target="_blank" rel="noopener noreferrer"'
                : ''
            }>

                            ${escapeHTML(item.linkText || 'View project')}

                            <span>↗</span>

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

    }).join('');

    setText(
        '[data-project-note]',
        portfolioData.projects?.note || ''
    );

    initializeReveal();

}


function renderProjectsArchive() {
    if (document.body.dataset.archive !== 'projects') return;
    const container = $('[data-project-list]');
    const projects = portfolioData.projects?.items;
    if (!container || !Array.isArray(projects)) return;
    // The archive intentionally includes all projects, including those featured on the home page.
    container.innerHTML = projects.map((item, index) => {
        const title = escapeHTML(item.title || 'Project');
        const link = escapeHTML(item.link || '#');
        const technologies = Array.isArray(item.technologies) ? item.technologies : [];
        return `
          <article class="project-card archive-project-card">
            <div class="project-art">
              ${item.image ? `<img class="project-cover-image" src="${escapeHTML(sitePath(item.image))}" alt="${title} project preview" loading="lazy" onerror="this.style.display='none'">` : `<div class="mock-window">
                <div class="mock-bar"><i></i><i></i><i></i><span>${escapeHTML(item.artLabel || title)}</span></div>
                <div class="mock-content">
                  <div class="mock-logo">${escapeHTML(title.slice(0, 1))}<span>${escapeHTML(title.slice(1, 2))}</span></div>
                  <div class="mock-lines"><b></b><b></b><b></b></div>
                  <div class="mock-qr"><span>▦</span></div><div class="mock-button"></div>
                </div>
              </div>`}
              <span class="art-label">${escapeHTML(item.artLabel || 'PROJECT')}</span>
            </div>
            <div class="project-info">
              <div class="project-status"><span class="pulse"></span>${escapeHTML(item.status || 'PROJECT')}</div>
              <h3>${title}</h3>
              <p>${escapeHTML(item.description || '')}</p>
              <div class="tags">${technologies.map(tech => `<span>${escapeHTML(tech)}</span>`).join('')}</div>
              <div class="project-actions">
                <a href="${link}" class="text-link" ${item.link && /^https?:/i.test(item.link) ? 'target="_blank" rel="noopener noreferrer"' : ''}>${escapeHTML(item.linkText || 'View project')} <span>↗</span></a>
                <span class="project-index">${escapeHTML(item.index || `PROJECT ${String(index + 1).padStart(2, '0')}`)}</span>
              </div>
            </div>
          </article>`;
    }).join('');
}


/* =====================================================
   15. EDUCATION SECTION
===================================================== */

function initializeEducation() {

    const container = $('[data-education-list]');

    const items = portfolioData.education?.items;

    if (!container || !Array.isArray(items)) return;

    container.innerHTML = items.map(item => `

        <article class="timeline-item">

            <span class="timeline-dot"></span>

            <small>
                ${escapeHTML(item.period)}
            </small>

            <h4>
                ${escapeHTML(item.degree)}
            </h4>

            <p>
                ${escapeHTML(item.institution)}
            </p>

        </article>

    `).join('');

}


/* =====================================================
   16. CERTIFICATES SECTION
===================================================== */

function initializeCertificates() {

    const certBase =
        portfolioData.paths?.certificates ||
        'asset/Certificates/';

    function createCertificate(item) {

        return `

            <a class="cert-card cert-link"

               href="${escapeHTML(sitePath(certBase))}${encodeURIComponent(item.file)}"

               target="_blank"

               rel="noopener noreferrer">

                ${item.image ? `<img class="cert-thumb" src="${escapeHTML(sitePath(item.image))}" alt="${escapeHTML(item.title)} certificate preview" loading="lazy">` : '<span class="cert-icon">✧</span>'}

                <div class="cert-card-content">

                    <h4>
                        ${escapeHTML(item.title)}
                    </h4>

                    <p>
                        ${escapeHTML(item.issuer || '')}
                    </p>

                    <small>
                        ${item.year
                ? escapeHTML(item.year) + ' · '
                : ''
            }

                        CLICK TO VIEW ↗

                    </small>

                </div>

            </a>

        `;

    }

    const featured = $('[data-featured-certificates]');

    if (featured && Array.isArray(portfolioData.certificates?.featured)) {

        featured.innerHTML =
            portfolioData.certificates.featured
                .map(createCertificate)
                .join('');

    }

    // The archive page intentionally includes featured certificates too,
    // so every certificate visible on the home page is also available there.
    const archive = $('[data-certificate-list]');

    if (archive) {
        const featuredItems = Array.isArray(portfolioData.certificates?.featured)
            ? portfolioData.certificates.featured
            : [];
        const additionalItems = Array.isArray(portfolioData.certificates?.additional)
            ? portfolioData.certificates.additional
            : [];

        archive.innerHTML = [...featuredItems, ...additionalItems]
            .map(createCertificate)
            .join('');
    }

}


/* =====================================================
   17. INTERNSHIPS + ACHIEVEMENTS (MULTIPLE ITEMS)
===================================================== */

function normalizeItems(sectionData) {
    if (Array.isArray(sectionData?.items)) return sectionData.items;
    // Backward compatibility with the previous single-object JSON format.
    if (sectionData && typeof sectionData === 'object' && sectionData.title) {
        return [{ ...sectionData, featured: true }];
    }
    return [];
}

function getFeaturedAndArchive(items) {
    const featured = items.filter(item => item && item.enabled !== false && item.featured !== false).slice(0, 3);
    const featuredSet = new Set(featured);
    const archive = items.filter(item => item && item.enabled !== false && !featuredSet.has(item));
    return { featured, archive };
}

function createInternshipCard(item) {
    const base = portfolioData.paths?.certificates || 'asset/Certificates/';
    const certificate = item.certificate || '';
    const href = /^(https?:|mailto:|#)/i.test(certificate)
        ? certificate
        : `${sitePath(base)}${encodeURIComponent(certificate)}`;
    const card = `
      <a class="cert-card experience-card cert-link" href="${escapeHTML(href || '#')}" target="_blank" rel="noopener noreferrer">
        ${item.image ? `<img class="experience-thumb" src="${escapeHTML(sitePath(item.image))}" alt="${escapeHTML(item.title || 'Internship')} preview" loading="lazy">` : '<span class="cert-icon">⌘</span>'}
        <br><div class="experience-card-content">
          <h4>${escapeHTML(item.title || 'Internship')}</h4>
          <p>${escapeHTML(item.company || '')}</p>
          <small>${escapeHTML(item.duration || '')}${certificate ? ' · CLICK TO VIEW ↗' : ''}</small>
          <p class="experience-description">${escapeHTML(item.description || '')}</p>
        </div>
      </a>`;
    return card;
}

function createAchievementCard(item) {
    const href = item.url || '#';
    return `
      <a class="cert-card experience-card cert-link" href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">
        ${item.image ? `<img class="experience-thumb" src="${escapeHTML(sitePath(item.image))}" alt="${escapeHTML(item.title || 'Achievement')} preview" loading="lazy">` : '<span class="cert-icon">✧</span>'}
        <div class="experience-card-content">
          <h4>${escapeHTML(item.title || 'Achievement')}</h4>
          <p>${escapeHTML(item.description || '')}</p>
          <small>${escapeHTML(item.publisher || '')}${item.year ? ' · ' + escapeHTML(item.year) : ''}${item.url ? ' · VIEW ↗' : ''}</small>
        </div>
      </a>`;
}

function renderExperienceArchive() {
    const type = document.body.dataset.archive;
    if (!type) return;
    const isInternship = type === 'internships';
    const data = isInternship ? portfolioData.internship : portfolioData.achievement;
    const items = normalizeItems(data).filter(item => item && item.enabled !== false);
    // Archive pages intentionally show EVERY enabled item, including the
    // three featured items already visible on the home page.
    const list = $('[data-experience-archive]');
    const empty = $('[data-archive-empty]');
    if (list) {
        list.innerHTML = items.length
            ? items.map(isInternship ? createInternshipCard : createAchievementCard).join('')
            : '<p class="section-subtitle">No items have been added yet.</p>';
    }
    if (empty) empty.hidden = items.length > 0;
}

function initializeInternship() {
    const items = normalizeItems(portfolioData.internship).filter(item => item && item.enabled !== false);
    const { featured } = getFeaturedAndArchive(items);
    const section = $('[data-internship-section]');
    const list = $('[data-internship-list]');
    if (section) section.hidden = items.length === 0;
    if (list) list.innerHTML = featured.map(createInternshipCard).join('');
}

function initializeAchievement() {
    const items = normalizeItems(portfolioData.achievement).filter(item => item && item.enabled !== false);
    const { featured } = getFeaturedAndArchive(items);
    const section = $('[data-achievement-section]');
    const list = $('[data-achievement-list]');
    if (section) section.hidden = items.length === 0;
    if (list) list.innerHTML = featured.map(createAchievementCard).join('');
}

/* =====================================================
   19. GITHUB REPOSITORIES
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

            <article class="repo-card reveal visible">

                <div class="repo-card-top">

                    <span class="repo-folder"><i class="fa-solid fa-database"></i></span>

                    <a href="${escapeHTML(repo.html_url)}"
                       target="_blank"
                       rel="noopener noreferrer"
                       aria-label="Open repository">

                        ↗

                    </a>

                </div>

                <h3>

                    <a href="${escapeHTML(repo.html_url)}"
                       target="_blank"
                       rel="noopener noreferrer">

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

                    <span>★ ${Number(repo.stargazers_count) || 0}</span>

                    <span>⑂ ${Number(repo.forks_count) || 0}</span>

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
   20. LOAD JSON DATA
===================================================== */

async function loadPortfolioData() {

    const sections = [
        'profile', 'home', 'availability', 'roles', 'resume', 'ticker',
        'about', 'skills', 'projects', 'github', 'education',
        'certificates', 'internship', 'achievement', 'contact', 'footer', 'paths'
    ];

    try {
        const results = await Promise.all(sections.map(async (section) => {
            const response = await fetch(sitePath(`data/${section}.json`), { cache: 'no-store' });
            if (!response.ok) {
                throw new Error(`Could not load data/${section}.json (${response.status})`);
            }
            return [section, await response.json()];
        }));

        portfolioData = Object.fromEntries(results);
        console.log('💙 Portfolio section-wise JSON files loaded successfully!');

        // Profile and personal details
        initializePersonalDetails();
        // Ticker
        initializeTicker();
        // About
        initializeAbout();
        // Skills
        initializeSkills();
        // Projects
        initializeProjects();
        renderProjectsArchive();
        // Education
        initializeEducation();
        // Certificates
        initializeCertificates();
        // Internship
        initializeInternship();
        // Publication / achievements
        initializeAchievement();
        renderExperienceArchive();
        // Typing animation
        initializeTypingAnimation();
        // GitHub
        await initializeGitHub();
        // Reveal animations for dynamic elements
        initializeReveal();

    } catch (error) {
        console.error('Portfolio JSON Error:', error);
        console.warn('Check the individual JSON files inside the data folder and run using Live Server or GitHub Pages.');
    }
}


/* =====================================================
   21. INITIALIZE ALL FUNCTIONS
===================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // Loader

    initializePageLoader();


    // Navbar

    setMenuOpen(false);


    // Cursor effect

    initializeCursorGlow();


    // Active navigation

    initializeActiveNavigation();


    // Load JSON content

    loadPortfolioData();

});


/* =====================================================
   END OF BLUE HEART PORTFOLIO SCRIPT
===================================================== */