# Daily Routine

A daily routine checklist that keeps a history of every day.

- Add the tasks you want to do every day, or on chosen weekdays.
- Each day, tick (✓) a task when done or cross (✗) it when skipped.
- A task left unmarked counts as incomplete when the day ends.
- History shows a calendar of every day, streaks, and a 30-day completion rate for each task.
- Works offline. Installs as an app on Android, iPhone/iPad, Windows, macOS and Linux.
- With an account, the same routine syncs across all your devices.

Everything runs on free tiers: GitHub Pages for hosting, Firebase (Spark plan) for sign-in and the database.

## Install on your devices

Open the app's link, then:

| Device | How |
| --- | --- |
| Android | Chrome menu ⋮ → **Install app** (or **Add to Home screen**) |
| iPhone / iPad | Safari → Share → **Add to Home Screen** |
| Windows / macOS / Linux | Chrome or Edge → install icon at the right end of the address bar |

## Turn on sync (one-time Firebase setup)

Without this, the app still works but keeps data on each device separately.

1. Go to <https://console.firebase.google.com>, click **Create a project**, give it a name. Google Analytics is not needed.
2. **Build → Authentication → Get started**. Enable **Google** and **Email/Password**.
3. **Authentication → Settings → Authorized domains → Add domain**: `<your-github-username>.github.io`.
4. **Build → Firestore Database → Create database**. Pick a location near you and start in **production mode**.
5. In Firestore, open the **Rules** tab, paste the contents of [`firestore.rules`](firestore.rules), and click **Publish**.
6. **Project settings (gear icon) → General → Your apps → Web (`</>`)**. Register an app (no hosting needed). Copy `apiKey`, `authDomain`, `projectId` and `appId` from the config shown.
7. In this GitHub repo: **Settings → Secrets and variables → Actions → Variables**, add:
   - `VITE_FB_API_KEY`
   - `VITE_FB_AUTH_DOMAIN`
   - `VITE_FB_PROJECT_ID`
   - `VITE_FB_APP_ID`
8. **Actions → Deploy to GitHub Pages → Run workflow**. Sync is on after it finishes.

The Firebase web config is not secret. The rules in `firestore.rules` make sure each person can only read and write their own data.

## Develop

```bash
npm install
npm run dev      # local server
npm test         # logic tests
npm run build    # production build in dist/
```

For sync in local development, put the same four values in `.env.local`:

```
VITE_FB_API_KEY=...
VITE_FB_AUTH_DOMAIN=...
VITE_FB_PROJECT_ID=...
VITE_FB_APP_ID=...
```

Every push to `main` deploys to GitHub Pages through [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

## How data is stored

Firestore, per user, under `users/{uid}/data/`:

- `routine`: `{ tasks: [{ id, title, days, from, until }] }`. `days` are weekdays (0 = Sunday). A deleted task gets `until` set to the day it was deleted, so its past history stays.
- `m-YYYY-MM`: `{ d: { "07": { "<taskId>": "done" | "miss" } } }`, one document per month.

Without an account, the same shape is kept in the browser's localStorage. Settings → Backup downloads or restores it as a JSON file.
