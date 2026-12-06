"use client";

export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function saveSubscriptionToServer(subscription: PushSubscription) {
  const json = subscription.toJSON();
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      endpoint: subscription.endpoint,
      keys: json.keys,
    }),
  });
  if (!res.ok) {
    throw new Error("Erreur d'enregistrement serveur");
  }
}

export async function syncExistingPushSubscription(vapidPublicKey: string): Promise<boolean> {
  if (!vapidPublicKey || !isPushSupported()) return false;
  try {
    const reg = await navigator.serviceWorker.register("/sw.js");
    if (Notification.permission !== "granted") return false;
    const readyReg = await navigator.serviceWorker.ready;
    let sub = await readyReg.pushManager.getSubscription();
    if (!sub) {
      sub = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }
    await saveSubscriptionToServer(sub);
    return true;
  } catch {
    return false;
  }
}

export async function requestAndSubscribePush(
  vapidPublicKey: string,
  existingReg?: ServiceWorkerRegistration | null
): Promise<{ status: "granted" | "default" | "denied" | "unsupported" | "error" }> {
  if (!isPushSupported() || !vapidPublicKey) {
    return { status: "unsupported" };
  }

  try {
    // Appel direct dans le geste utilisateur avant tout changement asynchrone
    const permission = await Notification.requestPermission();
    if (permission === "default") return { status: "default" };
    if (permission === "denied") return { status: "denied" };

    await (existingReg ? Promise.resolve(existingReg) : navigator.serviceWorker.register("/sw.js"));
    const readyReg = await navigator.serviceWorker.ready;

    let subscription = await readyReg.pushManager.getSubscription();
    if (!subscription) {
      subscription = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }

    await saveSubscriptionToServer(subscription);

    if (readyReg.showNotification) {
      readyReg
        .showNotification("actumoto.tn — Notifications activées !", {
          body: "Vous serez informé en avant-première des nouveaux modèles et baisses de prix.",
          icon: "/img/icon-192x192.png?v=2",
          badge: "/img/favicon-32x32.png?v=2",
          tag: "actumoto-welcome",
        })
        .catch(() => {});
    }

    window.dispatchEvent(new Event("actumoto-push-subscribed"));
    return { status: "granted" };
  } catch (err) {
    console.error("Push subscription failed:", err);
    return { status: "error" };
  }
}
