
importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyCtvcaOJrIrZPnPCgdi2L-PCna9aVwLLOc",
  authDomain: "bodima-232de.firebaseapp.com",
  projectId: "bodima-232de",
  storageBucket: "bodima-232de.firebasestorage.app",
  messagingSenderId: "650559371139",
  appId: "1:650559371139:web:ebbc8dbfa8ddd043a7a8b6"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "Bodima";

  self.registration.showNotification(title, {
    body: payload.notification?.body || "You have a new duty assignment.",
    icon: "/icons/icon-192.png"
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/"));
});
