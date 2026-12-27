/* Blue Heart – home project rail. Vanilla JavaScript, no framework.
   Config is read from ../data/project-scroll.json relative to this script. */
(() => {
  'use strict';
  if (window.__blueHeartProjectScroll) return;
  window.__blueHeartProjectScroll = true;
  const script = document.currentScript;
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
  const configUrl = new URL(
    script?.dataset.config || '../data/project-scroll.json',
    script?.src || document.baseURI
  );
  async function loadConfig() {
    try {
      const response = await fetch(configUrl, { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return normalize(await response.json());
    } catch (error) {
      console.warn('[Project Scroll] Using default settings. Serve the portfolio over HTTP to load JSON.', error);
      return normalize(defaults);
    }
  }
  const controllers = new Map();
  const selector = '#projects .home-project-grid';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cloneSelector = '[data-project-scroll-clone]';
  const originalCards = grid => Array.from(grid.children)
    .filter(card => card.matches('.project-card') && !card.matches(cloneSelector));
  const modulo = (value, cycle) => ((value % cycle) + cycle) % cycle;

  function mount(grid, config) {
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
      const paused = motionPaused || stoppedAtEdge || !showing || document.hidden ||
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
  function start(config) {
    if (!config.enabled || document.body.dataset.archive) return;
    function scan() {
      for (const [grid, controller] of controllers) {
        if (!grid.isConnected) {
          controller.dispose(); controllers.delete(grid);
        }
      }
      for (const grid of document.querySelectorAll(selector)) {
        // Never activate archive grids. The home selector is intentionally narrow.
        if (!grid.closest('.projects-archive-grid, .projects-archive-page') && !controllers.has(grid)) {
          controllers.set(grid, mount(grid, config));
        }
      }
    }
    scan();
    let scheduled = false;
    new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; scan(); });
    }).observe(document.body, { subtree: true, childList: true });
  }
  loadConfig().then(config => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => start(config), { once: true });
    else start(config);
  });
})();
