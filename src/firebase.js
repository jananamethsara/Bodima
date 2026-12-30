
import { initializeApp } from "firebase/app";

import { getAuth } from "firebase/auth";

import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";

import {
  getMessaging,
  getToken,
  isSupported,
  onMessage
} from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyCtvcaOJrIrZPnPCgdi2L-PCna9aVwLLOc",
  authDomain: "bodima-232de.firebaseapp.com",
  projectId: "bodima-232de",
  storageBucket: "bodima-232de.firebasestorage.app",
  messagingSenderId: "650559371139",
  appId: "1:650559371139:web:ebbc8dbfa8ddd043a7a8b6"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

// Firebase Messaging
export async function enableNotificationsForUser(user) {
  if (!user) {
    throw new Error("Please login first.");
  }

  if (!("Notification" in window)) {
    throw new Error("This browser does not support notifications.");
  }

  if (!(await isSupported())) {
    throw new Error(
      "Firebase Messaging is not supported in this browser."
    );
  }

  let permission = Notification.permission;

  if (permission !== "granted") {
    permission = await Notification.requestPermission();
  }

  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  // Register Firebase Messaging Service Worker separately
  const registration = await navigator.serviceWorker.register(
    "/fcm/firebase-messaging-sw.js",
    {
      scope: "/fcm/"
    }
  );

  await registration.update();

  const activeRegistration = registration;

  if (!activeRegistration.active) {
    throw new Error(
      "Firebase Service Worker is not active yet. Please refresh and try again."
    );
  }

  const messaging = getMessaging(app);

  const token = await getToken(messaging, {
    vapidKey:
      "BJ9UXRnj5r9dNsQXmKNCbr7MYo7FEvsJlJUU2IwZo4tAM3OVV4mi_xWS6EJzMI6yJuMYhbLmGcyntT2SKbZIcTs",
    serviceWorkerRegistration: activeRegistration
  });

  if (!token) {
    throw new Error("Could not get notification token.");
  }

  const profileQuery = query(
    collection(db, "users"),
    where("authUid", "==", user.uid)
  );

  const profileSnapshot = await getDocs(profileQuery);

  if (profileSnapshot.empty) {
    throw new Error(
      "Your account is not linked to a Bodima member profile."
    );
  }

  if (profileSnapshot.size !== 1) {
    throw new Error(
      "Multiple member profiles found for this account."
    );
  }

  const profile = profileSnapshot.docs[0];

  await setDoc(
    doc(db, "users", profile.id, "fcmTokens", user.uid),
    {
      token,
      updatedAt: serverTimestamp()
    }
  );

  return token;
}

// Foreground notification listener
export async function listenForNotifications(callback) {
  if (!(await isSupported())) {
    return null;
  }

  const messaging = getMessaging(app);

  return onMessage(messaging, callback);
}
