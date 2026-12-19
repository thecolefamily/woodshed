# The Woodshed

A practice app for Frank: Ear Gym, tuner and drone, groove metronome, and a practice log, with levels, streaks and achievements. It's free to run, works offline once it's installed, and is built for a phone.

## Part 1: Put it online (about 5 minutes)

Do this on a computer.

1. Sign in to GitHub as **thecolefamily** and create a new **public** repository named `woodshed`.
2. Unzip `woodshed.zip`. Click **uploading an existing file**, open the unzipped folder, select everything inside it and drag it onto the page. Drag the files and folders, not the outer folder, so that `index.html` sits at the top level next to the `js` and `icons` folders. Then click **Commit changes**.
3. Go to **Settings › Pages**. Set **Source** to **Deploy from a branch**, choose the **main** branch and the **/ (root)** folder, and click **Save**.
4. After a minute or two, the app is live at **https://thecolefamily.github.io/woodshed/**.

To install it on Frank's phone:
- **iPhone:** open the link in Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** open it in Chrome, tap **⋮**, then **Install app**.

From then on, progress is saved on the phone, with automatic backups.

## Part 2: Turn on login (optional, about 10 minutes, one time)

Login lets progress follow Frank to another phone or a laptop, and keeps a copy in the cloud. It uses Google's free Firebase plan, which doesn't ask for a payment method.

1. Go to https://console.firebase.google.com, click **Create a project**, and name it `woodshed`. You can turn Google Analytics off.
2. **Build › Authentication › Get started.** Turn on **Email/Password**. If you want the Google button too, turn on **Google** as well.
3. **Authentication › Settings › Authorized domains.** Click **Add domain** and enter `thecolefamily.github.io`.
4. **Build › Firestore Database › Create database.** Pick a location near you (for example `us-central`) and start in **production mode**.
5. Open the **Rules** tab, replace everything there with the following, and click **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /woodshed/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```
6. Click the **⚙ › Project settings**. Under **Your apps**, click the **</>** (web) button, give the app a nickname, and register it. Firebase then shows a `firebaseConfig = { apiKey: "...", ... }` block.
7. In the GitHub repository, open `firebase-config.txt`, click the ✏️ pencil, paste that whole block under the first line, and **Commit changes**.

Open the app, go to **Home › ⚙ Settings › Account**, and create an account with Frank's email. Anything already on the phone moves into the account.

## Keeping progress safe (rules for future updates)

- Saved progress lives in the browser's storage under `woodshed.save.v1`, and in Firestore at `woodshed/{uid}` once login is on. Updating the files on GitHub never touches either one.
- Never rename or remove a storage key, a save field, an achievement id, a unit or lesson id, or a spaced-repetition item id. Add new ones instead. `fill()` in `js/store.js` only adds fields that are missing.
- The app saves a backup before every version change and once a day, and keeps the last 12. They're under **Settings › Backups**, and restoring one backs up the current progress first.
- Syncing only merges. XP, counts and streak bests take the higher value, practice-log entries are combined, and lessons stay done.
- With each release, bump `APP_VERSION` in `js/store.js` and `VERSION` in `sw.js`.

## What's inside

| File | What it does |
|---|---|
| `index.html`, `style.css` | App shell and look |
| `js/store.js` | Saved progress, backups, merging |
| `js/sync.js` | Optional Firebase login and sync |
| `js/audio.js` | Synthesized piano, brass and organ sounds, drum kit, and drone (no audio files) |
| `js/theory.js`, `js/rhythm.js` | Intervals, chords, progressions, rhythm notation |
| `js/eargym.js` | Ear Gym units, lessons, spaced repetition, test-outs, custom drills |
| `js/tuner.js` | Microphone tuner, intonation graph, note tendencies, drone |
| `js/groove.js` | Groove metronome and time trainers |
| `js/log.js` | Practice timer and log |
| `js/visual.js` | Spectrum light show (added in 1.1.0) |
| `js/app.js` | Levels, streaks, achievements, home and settings |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and home-screen install |

## Good to know

- **iPhone sound:** the app asks iOS to play sound even when the ring/silent switch is on silent. If it's still quiet, flip the switch off silent.
- **Tuner:** it reads concert pitch, the way tuba parts are written. Settings can show B♭, E♭ or F names instead. The A4 reference goes from 430 to 450.
- **Not fully private:** free GitHub Pages needs a public repository, so anyone with the link could open the app. Progress stays on the phone or behind the login, and search engines are asked not to list the site.
