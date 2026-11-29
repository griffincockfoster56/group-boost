// Group Boost service worker: shows push notifications and opens the post on tap.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "Group Boost", body: event.data ? event.data.text() : "" };
  }
  const data = payload.data || {};
  event.waitUntil(
    self.registration.showNotification(payload.title || "Group Boost", {
      body: payload.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: data.postId || undefined,
      data,
    }),
  );
});

// A "just posted" tap goes straight to the post on X; a report tap opens the post in the app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const target = data.url || (data.groupId && data.postId ? `/group/${data.groupId}/post/${data.postId}` : "/");
  event.waitUntil(self.clients.openWindow(target));
});
