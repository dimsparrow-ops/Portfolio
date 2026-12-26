/**
 * Click events for Umami (its script tag is in Base.astro; page views, cases included, it counts by itself).
 * Sent through umami.track, not `data-umami-event`: that attribute takes over a link's click, and ours belong to the
 * router and to email.ts. Without the script (local, blocked, no website ID yet) every call does nothing.
 */
declare global {
  interface Window { umami?: { track: (name: string, data?: Record<string, string>) => unknown } }
}

export function track(name: string, data?: Record<string, string>) {
  try { void window.umami?.track(name, data); } catch {}
}

export function initTracking() {
  // capture: the page's own handlers may change the element (the "email me" key) or stop the event
  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('a[href], [data-view]');
      if (!el) return;
      // the view already on: the click only opens the switcher (views.ts, which also sends the arrows' steps)
      if (el.dataset.view) return el.classList.contains('is-active') ? undefined : track('view', { view: el.dataset.view });
      const a = el as HTMLAnchorElement;
      if (a.protocol === 'mailto:') track('email', { page: location.pathname });
      else if (a.protocol.startsWith('http') && a.origin !== location.origin) track('outbound', { url: a.href });
    },
    true,
  );
}
