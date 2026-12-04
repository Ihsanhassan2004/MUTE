// ─────────────────────────────────────────────────────────────────────────────
// MUTE — Meta Pixel Analytics Helper (PII-free, Consent & Deduplication Safe)
// Pixel ID: 996999413034567
// ─────────────────────────────────────────────────────────────────────────────

export const META_PIXEL_ID = '996999413034567';
const CONSENT_STORAGE_KEY = 'mute_tracking_consent';

function evaluateDefaultConsent() {
  if (typeof window === 'undefined') return false;
  try {
    const stored = window.localStorage?.getItem(CONSENT_STORAGE_KEY);
    if (stored === 'denied') return false;
    if (window.__MUTE_REQUIRE_CONSENT__ === true) {
      return stored === 'granted';
    }
    return true;
  } catch {
    return window.__MUTE_REQUIRE_CONSENT__ !== true;
  }
}

function getPageState() {
  if (typeof window === 'undefined') {
    return { initialized: false, consentGranted: false, lastTrackedRoute: null };
  }
  if (!window.__muteMetaPixelState) {
    window.__muteMetaPixelState = {
      initialized: false,
      consentGranted: evaluateDefaultConsent(),
      lastTrackedRoute: null,
    };
  } else if (typeof window.__muteMetaPixelState.consentGranted !== 'boolean') {
    window.__muteMetaPixelState.consentGranted = evaluateDefaultConsent();
  }
  return window.__muteMetaPixelState;
}

function getCurrentRouteKey() {
  if (typeof window === 'undefined') return '';
  return `${window.location.pathname}${window.location.search}`;
}

export function hasTrackingConsent() {
  return Boolean(getPageState().consentGranted);
}

/**
 * Ensures Meta Pixel is loaded and initialized at most once,
 * preventing duplicate pushState/anchor PageView firing.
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
      n.disablePushState = true;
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
  } else {
    window.fbq.disablePushState = true;
  }

  if (!state.initialized && typeof window.fbq === 'function') {
    state.initialized = true;
    try {
      if (!state.consentGranted) {
        window.fbq('consent', 'revoke');
      }
      window.fbq('init', META_PIXEL_ID);
      if (state.consentGranted) {
        state.lastTrackedRoute = getCurrentRouteKey();
        window.fbq('track', 'PageView');
      }
    } catch {
      // Never block app behavior if tracking is blocked
    }
  }
}

/**
 * Updates Meta consent state cleanly and fires PageView once consent is granted.
 * @param {boolean} granted
 */
export function setTrackingConsent(granted) {
  if (typeof window === 'undefined') return;
  const isGranted = Boolean(granted);
  const state = getPageState();
  state.consentGranted = isGranted;

  try {
    window.localStorage?.setItem(CONSENT_STORAGE_KEY, isGranted ? 'granted' : 'denied');
  } catch {
    // Ignore storage restriction errors
  }

  initMetaPixel();
  if (typeof window.fbq !== 'function') return;

  try {
    window.fbq('consent', isGranted ? 'grant' : 'revoke');
    if (isGranted) {
      trackPageView();
    }
  } catch {
    // Ignore tracking errors
  }
}

/**
 * Tracks a PageView only when consented and when the active route (pathname + search) changes,
 * preventing duplicate PageView events on #section anchor hashes or repeated calls.
 * @param {string} [routeKey]
 * @returns {boolean}
 */
export function trackPageView(routeKey = getCurrentRouteKey()) {
  if (typeof window === 'undefined') return false;
  initMetaPixel();

  const state = getPageState();
  if (!state.consentGranted || state.lastTrackedRoute === routeKey) {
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
  if (!hasTrackingConsent()) return;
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
  if (!hasTrackingConsent()) return;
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
