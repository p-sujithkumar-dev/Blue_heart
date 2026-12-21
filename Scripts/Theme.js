/* Shared theme preference and decorative butterfly field. */
(() => {
  'use strict';

  const root = document.documentElement;
  const storageKey = 'blue-heart-theme';
  // Resolve relative to this script, not the current archive page URL.
  const scriptUrl = document.currentScript?.src;
  const butterflyConfigUrl = scriptUrl
    ? new URL('../data/butterflies.json', scriptUrl).href
    : null;
  const butterflyDefaults = Object.freeze({
    enabled: true,
    count: 12,
    mobileCount: 7,
    movementSpeed: 1,
    wingSpeed: 1,
    movementDistance: 1,
    size: Object.freeze({ min: 18, max: 28 }),
    opacity: .82,
    glowIntensity: 1,
    flight: Object.freeze({
      mode: 'pingPong',
      autoRotate: true,
      legDuration: 4.2,
      turnDuration: .38
    })
  });
  const isTheme = value => value === 'light' || value === 'dark';

  function readTheme() {
    try {
      const stored = localStorage.getItem(storageKey);
      if (isTheme(stored)) return stored;
    } catch (error) {
      // The light theme remains usable when storage is unavailable.
    }
    return 'light';
  }

  function applyTheme(theme, persist = false) {
    root.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === 'dark' ? '#020b15' : '#f5faff';

    const button = document.querySelector('.theme-toggle');
    if (button) {
      const nextTheme = theme === 'light' ? 'dark' : 'light';
      const label = `Switch to ${nextTheme} mode`;
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
      const icon = button.querySelector('.theme-icon');
      if (icon) icon.className = 'theme-icon fa-solid ' + (theme === 'light' ? 'fa-moon' : 'fa-sun');
    }

    if (persist) {
      try { localStorage.setItem(storageKey, theme); } catch (error) {}
    }
  }

  // Run in the head, before stylesheets paint.
  applyTheme(readTheme());

  // Accept only finite JSON numbers; bound all tunables to keep the page usable.
  function boundedNumber(value, fallback, min, max) {
    return typeof value === 'number' && Number.isFinite(value)
      ? Math.max(min, Math.min(max, value))
      : fallback;
  }

  // Built-in routes keep the background functional even if its JSON is missing.
  const defaultRoutes = [
    { butterfly: 1, startDelay: 0.0, reachPoints: [{ x: 5, y: 18 }, { x: 19, y: 12 }, { x: 27, y: 31 }, { x: 12, y: 48 }, { x: 6, y: 34 }] },
    { butterfly: 2, startDelay: 0.4, reachPoints: [{ x: 92, y: 14 }, { x: 77, y: 10 }, { x: 66, y: 29 }, { x: 88, y: 43 }, { x: 96, y: 32 }] },
    { butterfly: 3, startDelay: 0.8, reachPoints: [{ x: 76, y: 28 }, { x: 62, y: 43 }, { x: 79, y: 57 }, { x: 92, y: 40 }] },
    { butterfly: 4, startDelay: 1.2, reachPoints: [{ x: 15, y: 56 }, { x: 30, y: 44 }, { x: 39, y: 65 }, { x: 23, y: 81 }, { x: 7, y: 70 }] },
    { butterfly: 5, startDelay: 0.3, reachPoints: [{ x: 96, y: 55 }, { x: 83, y: 68 }, { x: 67, y: 49 }, { x: 80, y: 31 }, { x: 94, y: 43 }] },
    { butterfly: 6, startDelay: 1.0, reachPoints: [{ x: 7, y: 86 }, { x: 22, y: 70 }, { x: 39, y: 89 }, { x: 17, y: 96 }] },
    { butterfly: 7, startDelay: 0.6, reachPoints: [{ x: 83, y: 82 }, { x: 67, y: 92 }, { x: 54, y: 73 }, { x: 77, y: 59 }, { x: 94, y: 77 }] },
    { butterfly: 8, startDelay: 1.4, reachPoints: [{ x: 35, y: 90 }, { x: 49, y: 75 }, { x: 62, y: 91 }, { x: 42, y: 96 }] },
    { butterfly: 9, startDelay: 0.2, reachPoints: [{ x: 53, y: 17 }, { x: 39, y: 7 }, { x: 23, y: 24 }, { x: 47, y: 40 }, { x: 62, y: 23 }] },
    { butterfly: 10, startDelay: 0.9, reachPoints: [{ x: 69, y: 60 }, { x: 51, y: 48 }, { x: 46, y: 74 }, { x: 68, y: 85 }, { x: 84, y: 65 }] },
    { butterfly: 11, startDelay: 1.3, reachPoints: [{ x: 28, y: 39 }, { x: 43, y: 25 }, { x: 54, y: 46 }, { x: 36, y: 59 }] },
    { butterfly: 12, startDelay: 0.7, reachPoints: [{ x: 96, y: 95 }, { x: 82, y: 86 }, { x: 94, y: 65 }, { x: 71, y: 79 }] },
  ];

  const isMode = value => value === 'pingPong' || value === 'loop';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function normalizeReachPoints(raw) {
    if (!Array.isArray(raw)) return [];
    const points = [];
    raw.slice(0, 24).forEach(point => {
      const x = Array.isArray(point) ? point[0] : point?.x;
      const y = Array.isArray(point) ? point[1] : point?.y;
      if (typeof x !== 'number' || typeof y !== 'number' ||
          !Number.isFinite(x) || !Number.isFinite(y)) return;
      const next = { x: clamp(x, 0, 100), y: clamp(y, 0, 100) };
      const previous = points[points.length - 1];
      if (!previous || previous.x !== next.x || previous.y !== next.y) {
        points.push(next);
      }
    });
    return points;
  }

  function normalizeFlight(raw) {
    const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const defaults = butterflyDefaults.flight;
    const flight = {
      mode: isMode(value.mode) ? value.mode : defaults.mode,
      autoRotate: typeof value.autoRotate === 'boolean' ? value.autoRotate : defaults.autoRotate,
      legDuration: boundedNumber(value.legDuration, defaults.legDuration, .5, 45),
      turnDuration: boundedNumber(value.turnDuration, defaults.turnDuration, .1, 5),
      routes: new Map()
    };
    const routes = Array.isArray(value.routes) ? value.routes : defaultRoutes;
    routes.slice(0, 60).forEach((route, index) => {
      if (!route || typeof route !== 'object') return;
      const number = Math.round(boundedNumber(route.butterfly, index + 1, 1, 60));
      const reachPoints = normalizeReachPoints(route.reachPoints);
      if (!reachPoints.length || flight.routes.has(number)) return;
      flight.routes.set(number, {
        reachPoints,
        mode: isMode(route.mode) ? route.mode : flight.mode,
        legDuration: boundedNumber(route.legDuration, flight.legDuration, .5, 45),
        turnDuration: boundedNumber(route.turnDuration, flight.turnDuration, .1, 5),
        startDelay: boundedNumber(route.startDelay, 0, 0, 30)
      });
    });
    return flight;
  }

  function normalizeButterflyConfig(raw) {
    const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const defaults = butterflyDefaults;
    const count = Math.round(boundedNumber(value.count, defaults.count, 0, 60));
    const minSize = boundedNumber(value.size?.min, defaults.size.min, 10, 52);
    const maxSize = boundedNumber(value.size?.max, defaults.size.max, 10, 52);

    return {
      enabled: typeof value.enabled === 'boolean' ? value.enabled : defaults.enabled,
      count,
      mobileCount: Math.round(boundedNumber(value.mobileCount, Math.min(defaults.mobileCount, count), 0, 60)),
      movementSpeed: boundedNumber(value.movementSpeed, defaults.movementSpeed, 0, 5),
      wingSpeed: boundedNumber(value.wingSpeed, defaults.wingSpeed, 0, 5),
      movementDistance: boundedNumber(value.movementDistance, defaults.movementDistance, 0, 3),
      size: { min: Math.min(minSize, maxSize), max: Math.max(minSize, maxSize) },
      opacity: boundedNumber(value.opacity, defaults.opacity, 0, 1),
      glowIntensity: boundedNumber(value.glowIntensity, defaults.glowIntensity, 0, 2),
      flight: normalizeFlight(value.flight)
    };
  }

  async function loadButterflyConfig() {
    const url = butterflyConfigUrl || (document.body.dataset.archive ? '../' : './') + 'data/butterflies.json';
    // A missing or malformed JSON file does not stop the rest of the portfolio.
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error('Butterfly configuration unavailable');
      return normalizeButterflyConfig(await response.json());
    } catch (error) {
      console.warn('Using default butterfly settings:', error.message);
      return normalizeButterflyConfig(butterflyDefaults);
    }
  }

  // Repeatable default placements for butterflies that have no custom route.
  function variation(index, salt = 0) {
    const n = Math.sin((index + 1) * 127.1 + (salt + 1) * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function getRoute(index, config) {
    const custom = config.flight.routes.get(index + 1);
    if (custom) return custom;
    const fallback = defaultRoutes[index];
    if (fallback) {
      return {
        reachPoints: normalizeReachPoints(fallback.reachPoints),
        mode: config.flight.mode,
        legDuration: config.flight.legDuration,
        turnDuration: config.flight.turnDuration,
        startDelay: fallback.startDelay
      };
    }

    // Extra butterflies use multiple unique points rather than sharing a path.
    const x = 6 + variation(index, 1) * 88;
    const y = 10 + variation(index, 2) * 80;
    const stepX = x > 50 ? -1 : 1;
    const stepY = y > 50 ? -1 : 1;
    return {
      reachPoints: normalizeReachPoints([
        { x, y },
        { x: x + stepX * (12 + variation(index, 3) * 13), y: y + stepY * 13 },
        { x: x + stepX * 30, y: y + stepY * 28 },
        { x: x + stepX * 9, y: y + stepY * 37 }
      ]),
      mode: config.flight.mode,
      legDuration: config.flight.legDuration,
      turnDuration: config.flight.turnDuration,
      startDelay: variation(index, 9) * 2
    };
  }

  // Heading is in CSS degrees: up=0, right=90, down=180, left=270.
  // Use real viewport pixel coordinates so direction is correct on any screen.
  function heading(from, to) {
    return (Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI + 450) % 360;
  }

  function shortestTurn(from, to) {
    const difference = ((to - from + 540) % 360) - 180;
    // Choose a consistent, visible half-turn instead of an ambiguous flip.
    return difference === -180 ? 180 : difference;
  }

  function easeInOut(t) {
    return t * t * (3 - 2 * t);
  }

  function makeFlightTimeline(route, config, width, height) {
    const origin = route.reachPoints[0];
    const distance = config.movementDistance;
    const points = route.reachPoints.map(point => ({
      x: clamp(origin.x + (point.x - origin.x) * distance, 0, 100) * width / 100,
      y: clamp(origin.y + (point.y - origin.y) * distance, 0, 100) * height / 100
    })).filter((point, i, all) => i === 0 || point.x !== all[i - 1].x || point.y !== all[i - 1].y);

    // One reach point (or zero movementDistance) intentionally stays still.
    if (points.length < 2) return { start: points[0], firstHeading: 0, phases: [], duration: 0 };

    const order = points.map((_, i) => i);
    if (route.mode === 'pingPong') {
      for (let i = points.length - 2; i >= 0; i -= 1) order.push(i);
    } else {
      order.push(0);
    }

    const legs = [];
    for (let i = 0; i < order.length - 1; i += 1) {
      const from = points[order[i]];
      const to = points[order[i + 1]];
      if (from.x === to.x && from.y === to.y) continue;
      legs.push({ from, to, angle: heading(from, to) });
    }
    if (!legs.length) return { start: points[0], firstHeading: 0, phases: [], duration: 0 };

    const speed = config.movementSpeed || 1;
    const legTime = route.legDuration / speed;
    const turnTime = route.turnDuration / speed;
    const phases = [];
    let duration = 0;
    function addPhase(phase, length) {
      phases.push({ ...phase, start: duration, end: duration + length });
      duration += length;
    }
    function addTurn(previous, next) {
      const delta = shortestTurn(previous.angle, next.angle);
      if (Math.abs(delta) > .001) {
        addPhase({ type: 'turn', at: previous.to, angle: previous.angle, delta }, turnTime);
      }
    }

    // First travel to the next point, then turn at that point before departing.
    // The last phase turns at the starting point for a seamless next cycle.
    legs.forEach((leg, i) => {
      if (i > 0) addTurn(legs[i - 1], leg);
      addPhase({ type: 'move', ...leg }, legTime);
    });
    addTurn(legs[legs.length - 1], legs[0]);

    return { start: points[0], firstHeading: legs[0].angle, phases, duration };
  }

  function sampleFlight(timeline, elapsed, delay, autoRotate) {
    if (elapsed <= delay || timeline.duration === 0) {
      return { ...timeline.start, angle: autoRotate ? timeline.firstHeading : 0 };
    }
    const time = (elapsed - delay) % timeline.duration;
    const phase = timeline.phases.find(item => time < item.end) || timeline.phases[timeline.phases.length - 1];
    const fraction = clamp((time - phase.start) / (phase.end - phase.start), 0, 1);
    const t = easeInOut(fraction);
    if (phase.type === 'turn') {
      return {
        ...phase.at,
        angle: autoRotate ? phase.angle + phase.delta * t : 0
      };
    }
    return {
      x: phase.from.x + (phase.to.x - phase.from.x) * t,
      y: phase.from.y + (phase.to.y - phase.from.y) * t,
      angle: autoRotate ? phase.angle : 0
    };
  }

  // A single requestAnimationFrame loop moves every butterfly; wing flapping
  // remains a separate CSS animation. Rebuild pixel bearings on viewport resize.
  function startFlights(field, flights, config) {
    const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let frame = null;
    let elapsed = 0;
    let lastTime = null;
    let width = 0;

    function render(time) {
      const mobile = width <= 720;
      const visibleCount = mobile ? config.mobileCount : config.count;
      flights.forEach((flight, index) => {
        if (index >= visibleCount) return;
        const point = sampleFlight(flight.timeline, time, flight.route.startDelay, config.flight.autoRotate);
        flight.element.style.transform =
          `translate3d(${point.x.toFixed(2)}px, ${point.y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${point.angle.toFixed(2)}deg)`;
      });
    }

    function rebuild() {
      width = field.clientWidth || window.innerWidth || 1;
      const height = field.clientHeight || window.innerHeight || 1;
      flights.forEach(flight => {
        flight.timeline = makeFlightTimeline(flight.route, config, width, height);
      });
      render(elapsed);
    }

    function tick(timestamp) {
      if (lastTime !== null) {
        // Resuming a background tab must not teleport butterflies across the page.
        elapsed += Math.min(Math.max(0, timestamp - lastTime), 250) / 1000;
      }
      lastTime = timestamp;
      render(elapsed);
      frame = window.requestAnimationFrame(tick);
    }

    function syncMotion() {
      const visibleCount = width <= 720 ? config.mobileCount : config.count;
      const moving = config.movementSpeed > 0
        && !motionPreference?.matches
        && flights.some((flight, index) => index < visibleCount && flight.timeline.duration > 0)
        && typeof window.requestAnimationFrame === 'function';
      if (moving && frame === null) {
        lastTime = null;
        frame = window.requestAnimationFrame(tick);
      } else if (!moving && frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
        lastTime = null;
      }
      if (!moving) render(elapsed);
    }

    rebuild();
    syncMotion();
    window.addEventListener('resize', () => { rebuild(); syncMotion(); }, { passive: true });
    motionPreference?.addEventListener?.('change', syncMotion);
  }

  function addButterflies(config) {
    if (document.querySelector('.butterfly-field') || !config.enabled) return;
    const maximumCount = Math.max(config.count, config.mobileCount);
    if (maximumCount === 0) return;

    const field = document.createElement('div');
    field.className = 'butterfly-field';
    field.setAttribute('aria-hidden', 'true');
    field.style.setProperty('--butterfly-config-opacity', config.opacity);
    field.style.setProperty('--butterfly-glow-intensity', config.glowIntensity);
    field.style.setProperty('--wing-play-state', config.wingSpeed === 0 ? 'paused' : 'running');

    const fragment = document.createDocumentFragment();
    const flights = [];
    for (let index = 0; index < maximumCount; index += 1) {
      const route = getRoute(index, config);
      const size = config.size.min + variation(index, 7) * (config.size.max - config.size.min);
      const wingDuration = (.95 + variation(index, 8) * .5) / (config.wingSpeed || 1);
      const butterfly = document.createElement('span');
      butterfly.className = 'butterfly'
        + (index >= config.count ? ' butterfly-mobile-only' : '')
        + (index >= config.mobileCount ? ' butterfly-desktop-only' : '');
      butterfly.style.setProperty('--size', size.toFixed(2) + 'px');
      butterfly.style.setProperty('--wing-duration', wingDuration.toFixed(3) + 's');
      butterfly.style.setProperty('--wing-delay', (config.wingSpeed ? -wingDuration * variation(index, 10) : 0).toFixed(3) + 's');

      const left = document.createElement('span');
      left.className = 'butterfly-wing butterfly-wing-left';
      const right = document.createElement('span');
      right.className = 'butterfly-wing butterfly-wing-right';
      const body = document.createElement('span');
      body.className = 'butterfly-body';
      butterfly.append(left, right, body);
      fragment.append(butterfly);
      flights.push({ element: butterfly, route, timeline: null });
    }
    field.append(fragment);
    document.body.prepend(field);
    startFlights(field, flights, config);
  }

  function init() {
    applyTheme(isTheme(root.dataset.theme) ? root.dataset.theme : 'light');
    const button = document.querySelector('.theme-toggle');
    button?.addEventListener('click', () => {
      applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light', true);
    });
    loadButterflyConfig().then(addButterflies);
    window.addEventListener('storage', event => {
      if (event.key === storageKey) applyTheme(isTheme(event.newValue) ? event.newValue : 'light');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
