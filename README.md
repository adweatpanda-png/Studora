# Studora V3 — Supabase Authentication Edition

This build adds:
- Email/password sign-up and sign-in
- Google OAuth sign-in
- Email verification flow (when enabled in Supabase)
- Password reset email
- Guest mode
- Separate local browser data keys for each signed-in user

## 1. Create a Supabase project
1. Visit https://supabase.com and create a project.
2. Open **Project Settings → API** (or **Data API / API Keys**, depending on dashboard layout).
3. Copy the **Project URL** and the **anon/public** or **publishable** key.
4. Open `config.js` and replace the two placeholder values. Never use a `service_role` or secret key in frontend code.

## 2. Enable email/password sign-up
1. In Supabase, open **Authentication → Sign In / Providers**.
2. Enable **Email**.
3. Keep password sign-in enabled.
4. Under **Authentication → URL Configuration**, set your Site URL to your published website, for example:
   `https://adweatpanda-png.github.io/Studora/`
5. Add the same URL to **Redirect URLs**. Also add your local test URL if needed, such as `http://localhost:5500/**`.
6. For email confirmation, configure SMTP for reliable production delivery. Supabase's default email service is intended for limited testing and may have restrictions.

## 3. Enable Google sign-in
1. Open Google Cloud Console: https://console.cloud.google.com/
2. Create/select a project and configure the OAuth consent screen.
3. Create an **OAuth Client ID** with application type **Web application**.
4. In Supabase, open **Authentication → Sign In / Providers → Google** and enable Google.
5. Copy the Google Client ID and Client Secret from Google Cloud into the Supabase Google provider settings.
6. Supabase shows a **Callback URL** for Google. Add that exact URL to Google Cloud's **Authorized redirect URIs**. It usually looks like:
   `https://YOUR_PROJECT_ID.supabase.co/auth/v1/callback`
7. Save the Google provider settings. Add your website URL to Supabase's Redirect URLs as described above.
8. For OAuth consent-screen testing, add your Google account as a test user if the app is still in testing mode.

## 4. Publish on GitHub Pages
1. Back up your current repository.
2. Upload/replace the site files in the repository root: `index.html`, `style.css`, `app.js`, `config.js`, `manifest.json`, `sw.js`, and `icon.svg`.
3. Commit and push the changes.
4. Open the GitHub Pages URL over HTTPS and test both email and Google sign-in.

## 5. Important data behaviour
Authentication is handled by Supabase. In this version, study tasks, plans, and progress are still stored in this browser's localStorage, with a separate local key per signed-in user. They do **not** sync between devices or browsers yet. A database table with Row Level Security is needed for cloud sync.

## Troubleshooting
- **"Email not confirmed"**: open the verification email, check spam, then sign in.
- **Google redirect_uri_mismatch**: copy the exact Supabase callback URL into Google Cloud's Authorized redirect URIs.
- **Invalid API key / project**: check the Project URL and anon/publishable key in `config.js`.
- **Redirect not allowed**: add the exact GitHub Pages URL under Supabase Authentication → URL Configuration → Redirect URLs.
- **Nothing happens**: open browser Developer Tools → Console and check for blocked CDN requests or JavaScript errors.

## Security
- Never put Supabase `service_role` or secret keys in `config.js`.
- Use only the public anon/publishable key in the browser.
- Do not store passwords yourself; Supabase Auth manages credentials.
- Add a privacy policy and data deletion process before inviting real users.
