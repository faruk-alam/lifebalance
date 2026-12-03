import { track } from '../utils/analytics';
import { withBase } from '../utils/paths';

/**
 * Registers the service worker in production builds only, and offers a reload when a new version is waiting.
 * The new worker never takes over silently mid-session, so an open calculator is never swapped out under the user.
 */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(withBase('/sw.js'), { scope: withBase('/'), updateViaCache: 'none' });
      const toast = document.getElementById('update-toast');
      const reload = document.getElementById('update-reload');

      const offerUpdate = (worker: ServiceWorker) => {
        if (!toast || !reload) return;
        toast.hidden = false;
        reload.addEventListener('click', () => worker.postMessage({ type: 'SKIP_WAITING' }), { once: true });
      };

      if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(installing);
        });
      });

      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });

      // Check for updates when the app returns to the foreground (useful for installed PWAs).
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => undefined);
      });
    } catch {
      /* Registration failure must never break the site. */
    }
  });
}

window.addEventListener('appinstalled', () => track('pwa_install'));
