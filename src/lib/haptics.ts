/**
 * A short double buzz for a celebration, on phones that can (Android browsers;
 * iPhones ignore it). Browsers also ignore it until the person has tapped the
 * page at least once. Never throws.
 */
export function buzz() {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([24, 60, 24]);
  } catch {
    // Blocked by the browser or a permissions policy: no buzz, nothing else changes.
  }
}
