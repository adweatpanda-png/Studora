# Studora Version 4 — Android-ready release

V4 packages the Studora web app as an Android project using Capacitor. It also includes a free/premium product plan specification. The current included app is a functional prototype; it does not include real billing, a verified AI provider, or a production Supabase sync implementation.

## Requirements
- Node.js LTS
- Android Studio
- Android SDK installed through Android Studio

## Create the Android project
1. Extract this folder to your computer.
2. Open a terminal in this folder.
3. Run: `npm install`
4. Run: `npx cap add android`
5. Run: `npx cap sync android`
6. Run: `npx cap open android`
7. In Android Studio, wait for Gradle sync, then use Run to test on an emulator or connected Android device.
8. For a release build, use Android Studio's Build > Generate Signed Bundle / APK and protect your signing key.

If `android` already exists, do not run `npx cap add android` again; run `npx cap sync android`.

## Hosting as a website
The same files can still be deployed to GitHub Pages. Keep `index.html`, `style.css`, `app.js`, `config.js`, `manifest.json`, `sw.js`, and `icon.svg` in the published root.

## V4 plan tiers (display/roadmap only)
FREE: dashboard, tasks, focus timer, basic timetable, revision list, basic insights.
PLUS: advanced analytics, cloud sync, AI assistant quota, multiple timetable templates.
A real subscription requires a payment provider, server-side purchase verification, account entitlements, cancellation/refund handling, and age/region-appropriate compliance. Do not collect card details in this static app.

## Before publishing
- Connect a real backend for login and cross-device sync.
- Add server-side AI endpoint and rate limits.
- Implement and test subscription billing with a supported provider.
- Add privacy policy, terms, support contact, and data deletion flow.
- Test on multiple Android screen sizes and with poor/no connectivity.
