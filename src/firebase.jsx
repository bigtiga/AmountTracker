// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAHgzfQkMTi_vvpY_Ac1iwGLcD0G-9c4eI",
  authDomain: "amounttracker-75516.firebaseapp.com",
  projectId: "amounttracker-75516",
  storageBucket: "amounttracker-75516.firebasestorage.app",
  messagingSenderId: "591636572987",
  appId: "1:591636572987:web:c095d711c49402584fe51e",
  measurementId: "G-H3LX6GSMTB"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const analytics = getAnalytics(app);

export { db, analytics };