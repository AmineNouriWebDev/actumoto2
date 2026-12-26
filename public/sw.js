// Service Worker Actumoto.tn — PWA & Notifications Push Natives (VAPID)

const CACHE_NAME = "actumoto-pwa-v4";
const OFFLINE_FALLBACK_URL = "/offline.html";
const PRECACHE_URLS = [OFFLINE_FALLBACK_URL];

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchNavigationWithRetry(request) {
  try {
    return await fetch(request);
  } catch {
    // Sur certains smartphones (ex. réveil réseau/Wi-Fi après veille), la 1ère socket échoue :
    // on retente silencieusement avant d'afficher la page de repli.
    const delays = [350, 750, 1200];
    for (const ms of delays) {
      await waitMs(ms);
      try {
        return await fetch(request.url, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          redirect: "manual",
        });
      } catch {
        // Réessayer jusqu'à épuisement des délais
      }
    }
    throw new Error("Navigation network failed after retries");
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .catch(() => {})
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation réseau en priorité avec tentatives automatiques en cas de réveil réseau
  if (request.mode === "navigate") {
    if (url.pathname.startsWith("/api/")) return;

    event.respondWith(
      fetchNavigationWithRetry(request).catch(async () => {
        const cached = await caches.match(OFFLINE_FALLBACK_URL);
        return cached || Response.error();
      })
    );
  }
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data = {};
  try {
    data = event.data.json();
  } catch {
    data = {
      title: "actumoto.tn",
      body: event.data.text(),
    };
  }

  const title = data.title || "actumoto.tn — Nouveauté Moto";
  const baseOptions = {
    body: data.body || "Découvrez les dernières nouveautés et offres sur actumoto.tn",
    icon: data.icon || "/img/icon-192x192.png?v=3",
    badge: data.badge || "/img/favicon-32x32.png?v=2",
    tag: data.tag || "actumoto-promo",
    renotify: true,
    vibrate: [120, 60, 120],
    data: {
      url: data.url || "/",
    },
    actions: [
      {
        action: "open",
        title: "Voir maintenant",
      },
    ],
  };

  const options = data.image
    ? { ...baseOptions, image: data.image }
    : baseOptions;

  event.waitUntil(
    self.registration.showNotification(title, options).catch(() => {
      // Repli sans image/actions si le navigateur refuse l'image externe
      return self.registration.showNotification(title, {
        body: baseOptions.body,
        icon: "/img/icon-192x192.png?v=3",
        data: baseOptions.data,
      });
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
