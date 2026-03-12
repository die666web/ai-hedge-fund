// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDl_fmsUmJX79L14_hDoxTtffyw3WDBTOY",
  authDomain: "ai-agent-trading-7a667.firebaseapp.com",
  projectId: "ai-agent-trading-7a667",
  storageBucket: "ai-agent-trading-7a667.firebasestorage.app",
  messagingSenderId: "829008874489",
  appId: "1:829008874489:web:c95e8ffe1b4fa882fa8b28",
  measurementId: "G-5WMRDLKD94"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);