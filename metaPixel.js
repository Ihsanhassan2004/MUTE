// ─────────────────────────────────────────────────────────────────────────────
// MUTE — Meta Pixel Analytics Helper (PII-free)
// Pixel ID: 996999413034567
// ─────────────────────────────────────────────────────────────────────────────

export const META_PIXEL_ID = '996999413034567';

function getPageState() {
  if (typeof window === 'undefined') {
    return { initialized: false, lastTrackedRoute: null };
  }
  if (!window.__muteMetaPixelState) {
    window.__muteMetaPixelState = {
      initialized: false,
      lastTrackedRoute: null,
    };
  }
  return window.__muteMetaPixelState;
}

function getCurrentRouteKey() {
  if (typeof window === 'undefined') return '';
  return `${window.location.pathname}${window.location.search}`;
}

/**
 * Ensures Meta Pixel is initialized at most once and PageView is not duplicated.
 */
export function initMetaPixel() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const state = getPageState();

  if (!window.fbq) {
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        if (n.callMethod) {
          n.callMethod.apply(n, arguments);
        } else {
          n.queue.push(arguments);
        }
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      if (s && s.parentNode) {
        s.parentNode.insertBefore(t, s);
      } else if (b.head) {
        b.head.appendChild(t);
      }
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  }

  if (!state.initialized && typeof window.fbq === 'function') {
    state.initialized = true;
    state.lastTrackedRoute = getCurrentRouteKey();
    try {
      window.fbq('init', META_PIXEL_ID);
      window.fbq('track', 'PageView');
    } catch {
      // Never block app behavior if tracking is blocked
    }
  } else if (state.initialized && state.lastTrackedRoute === null) {
    state.lastTrackedRoute = getCurrentRouteKey();
  }
}

/**
 * Tracks a PageView only when the active route (pathname + search) changes,
 * preventing duplicate PageView events on anchor hashes or repeated calls.
 * @param {string} [routeKey]
 * @returns {boolean}
 */
export function trackPageView(routeKey = getCurrentRouteKey()) {
  if (typeof window === 'undefined') return false;
  initMetaPixel();

  const state = getPageState();
  if (state.lastTrackedRoute === routeKey) {
    return false;
  }

  state.lastTrackedRoute = routeKey;
  if (typeof window.fbq === 'function') {
    try {
      window.fbq('track', 'PageView');
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Fires standard Meta Pixel Lead event after a confirmed waitlist save.
 * Never passes PII (email, phone, name, etc.).
 */
export function trackWaitlistLead() {
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    try {
      window.fbq('track', 'Lead', {
        content_name: 'Batch 001 Waitlist',
      });
    } catch {
      // Ignore tracking errors
    }
  }
}

/**
 * Fires custom FocusGameCompleted event once per completed game session.
 * Captures only numeric score (no PII).
 * @param {number} userScore
 */
export function trackFocusGameCompleted(userScore) {
  const safeScore = Number.isFinite(userScore) ? userScore : 0;
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    try {
      window.fbq('trackCustom', 'FocusGameCompleted', {
        score: safeScore,
      });
    } catch {
      // Ignore tracking errors
    }
  }
}
