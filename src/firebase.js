
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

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
