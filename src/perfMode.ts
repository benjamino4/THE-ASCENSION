export type PerformanceMode = 'auto' | 'lite' | 'full';

export const PERF_MODE_STORAGE_KEY = 'ascended_perf_mode_v1';

interface NavigatorWithPerfHints {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  userAgent?: string;
}

/**
 * Heuristic low-end Android / 2GB RAM Telegram WebView detector.
 * Returns true when running on constrained hardware so heavy ambient loops
 * and extra GPU layers can be stripped automatically in 'auto' mode.
 */
export function detectLowEndDevice(
  nav: NavigatorWithPerfHints | undefined = typeof navigator !== 'undefined' ? (navigator as NavigatorWithPerfHints) : undefined,
): boolean {
  if (!nav) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) {
    return true;
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4) {
    return true;
  }
  const ua = typeof nav.userAgent === 'string' ? nav.userAgent : '';
  if (ua) {
    const androidMatch = ua.match(/Android\s+(\d+(?:\.\d+)?)/i);
    if (androidMatch && Number.parseFloat(androidMatch[1]) <= 9) {
      return true;
    }
    const chromeMatch = ua.match(/Chrome\/(\d+)/i);
    if (/Android/i.test(ua) && chromeMatch && Number.parseInt(chromeMatch[1], 10) <= 95) {
      return true;
    }
  }
  return false;
}

export function resolveIsLiteFx(
  mode: PerformanceMode | undefined = 'auto',
  nav?: NavigatorWithPerfHints,
): boolean {
  if (mode === 'lite') return true;
  if (mode === 'full') return false;
  return detectLowEndDevice(nav);
}

export function loadStoredPerformanceMode(): PerformanceMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const val = window.localStorage.getItem(PERF_MODE_STORAGE_KEY);
    if (val === 'lite' || val === 'full' || val === 'auto') return val;
  } catch {
    // Ignore storage access errors in private WebViews
  }
  return 'auto';
}

export function saveStoredPerformanceMode(mode: PerformanceMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PERF_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors
  }
}

export function applyPerfModeAttributes(mode: PerformanceMode | undefined = 'auto'): boolean {
  const isLite = resolveIsLiteFx(mode);
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.perfMode = isLite ? 'lite' : 'full';
    document.documentElement.dataset.perfSetting = mode ?? 'auto';
  }
  return isLite;
}

export function installTabVisibilityPause(): () => void {
  if (typeof document === 'undefined') return () => {};
  const sync = () => {
    document.documentElement.dataset.tabHidden = document.hidden ? 'true' : 'false';
  };
  sync();
  document.addEventListener('visibilitychange', sync);
  return () => {
    document.removeEventListener('visibilitychange', sync);
    delete document.documentElement.dataset.tabHidden;
  };
}
