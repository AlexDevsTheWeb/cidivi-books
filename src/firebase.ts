import { getAI, getGenerativeModel } from "@firebase/ai";
import { initializeApp } from "firebase/app";

// Your web app's Firebase configuration
// TODO: Replace with your actual Firebase project configuration.
const firebaseConfig = {
  apiKey: "AIzaSyBQEikVhFYWaga7V6IQApkjisFTafu_XHA",
  authDomain: "books-match.firebaseapp.com",
  projectId: "books-match",
  storageBucket: "books-match.firebasestorage.app",
  messagingSenderId: "135510710783",
  appId: "1:135510710783:web:da8dc8a2c32382d3d12fca"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Get an AI instance
const ai = getAI(app);

// Initialize the Gemini 1.5 Flash model, which has a generous free plan.
const model = getGenerativeModel(ai, { model: "gemini-2.5-flash" });

export { model };
