// Firebase connection. The config below is public (it is not a secret);
// security comes from the Firestore / Storage rules and Firebase Authentication.
const FB_CONFIG = {
  apiKey: "AIzaSyBM91JZs-0aCglY4NeHs9sCpn4qR045d6U",
  authDomain: "book-area-fbc5f.firebaseapp.com",
  databaseURL: "https://book-area-fbc5f-default-rtdb.firebaseio.com",
  projectId: "book-area-fbc5f",
  storageBucket: "book-area-fbc5f.firebasestorage.app",
  messagingSenderId: "1048688815681",
  appId: "1:1048688815681:web:b3d2c44fbcf1b8aafa60c0"
};

// The only owner account. Owner is recognised by this email in the security rules too.
const OWNER_EMAIL = "rushkumar53@gmail.com";

firebase.initializeApp(FB_CONFIG);
// Second instance: lets the owner create admin accounts without being signed out.
firebase.initializeApp(FB_CONFIG, "secondary");

const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();
