# Rustic Lab (Firebase version)

Website: GitHub Pages (Settings > Pages > Deploy from a branch > main / root).
Database, login and file storage: Firebase project `book-area-fbc5f`.

## One-time Firebase setup
1. Firebase console > **Authentication** > Sign-in method > enable **Email/Password**.
2. Authentication > Users > **Add user**: `rushkumar53@gmail.com` with your owner password.
3. **Firestore Database** > Create database (production mode). Rules tab: paste `firestore.rules`, Publish.
4. **Storage** > Get started (may ask for the Blaze plan; if you don't want that, use the link option for APKs instead). Rules tab: paste `storage.rules`, Publish.
5. Upload all files in this folder to the GitHub repo (replace old ones).

## Using admin mode
- Tap the **Rustic Lab logo 15 times** quickly, then sign in with Gmail + password.
- **Owner**: everything + 👑 Admins (add admin with Gmail and password, reset password email, remove admin).
- **Admin**: apps, categories, news, site info. Cannot manage admins.
- Changes save to Firebase and show for every visitor immediately.
- To remove an admin fully, also delete their user in Firebase console > Authentication (removing them from the list stops admin access already).

## Files
- `apps.js` default content (used until the first save in Firebase)
- `firebase.js` config and owner email (config is public; security is in the rules)
- `app.js` public site and login; `admin-tools.js` admin/owner panel
