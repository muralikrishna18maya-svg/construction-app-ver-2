// Firebase Configuration (Compat Mode for file:// support)
// This script relies on firebase-app-compat.js, firebase-firestore-compat.js, firebase-auth-compat.js being loaded in HTML

const firebaseConfig = {
    apiKey: "AIzaSyAEXl8xjxjty_bgSJacwz3UzGcVdU2i2QM",
    authDomain: "construction-app-cf184.firebaseapp.com",
    projectId: "construction-app-cf184",
    storageBucket: "construction-app-cf184.firebasestorage.app",
    messagingSenderId: "795162701364",
    appId: "1:795162701364:web:1e5b71f364025d38416461",
    measurementId: "G-T3EWP4BZK3"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Expose services globally
window.db = firebase.firestore();
window.auth = firebase.auth();

console.log("Firebase Initialized (Compat Mode)");
