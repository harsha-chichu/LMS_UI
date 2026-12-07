/**
 * Tab titles for moments worth seeing from another tab, such as a session being
 * scored. Next owns the title (route metadata), so these only ever override it
 * for a while and then put it back.
 */

/** Shows `text` as the tab title. Returns a function that restores the previous title, unless something else has changed it since. */
export function holdTitle(text: string): () => void {
  const previous = document.title;
  document.title = text;
  return () => {
    if (document.title === text) document.title = previous;
  };
}

/**
 * If the tab is in the background, shows `text` as its title until the person
 * comes back to it, then restores the page's own title. A navigation meanwhile
 * may set a new page title: that one is remembered (to restore later) and
 * `text` stays. `fallback` is restored if no page title arrives in between.
 * Does nothing while the tab is visible.
 */
export function announceWhileHidden(text: string, fallback = document.title) {
  if (!document.hidden) return;
  let real = fallback;
  document.title = text;

  const observer = new MutationObserver(() => {
    if (document.title === text) return;
    real = document.title;
    document.title = text;
  });
  observer.observe(document.head, { childList: true, subtree: true, characterData: true });

  const onVisible = () => {
    if (document.hidden) return;
    observer.disconnect();
    document.removeEventListener("visibilitychange", onVisible);
    if (document.title === text) document.title = real;
  };
  document.addEventListener("visibilitychange", onVisible);
}
