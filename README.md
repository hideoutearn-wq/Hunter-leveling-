# Hunter System — Android APK Project (Fixed & Expanded)

Mobile-first offline fitness RPG built with React, Vite, IndexedDB, and Capacitor 7 for Android APK compilation.

## What Was Fixed From the Starter Zip
1. **GitHub Actions APK Build (`android-apk.yml`)**:
   - Upgraded `java-version` from `'17'` to `'21'` (required by Capacitor 7 / Android Gradle Plugin 8.7+).
   - Removed `cache: npm` (which failed when `package-lock.json` was not committed).
   - Added automatic `AndroidManifest.xml` permission injection (`CAMERA`, `READ_MEDIA_IMAGES`, `POST_NOTIFICATIONS`) after `npx cap add android`.
   - Added `chmod +x gradlew` and `--no-daemon` for reliable CI builds.
2. **Capacitor Config (`capacitor.config.ts`)**:
   - Removed deprecated `bundledWebRuntime: false` for Capacitor 7 compatibility.
   - Added Android dark background color (`#070c15`) and input capture settings.
3. **Full Offline Fitness RPG Features Added**:
   - **First-Time Onboarding** (profile, fitness level, 7 objectives, 5 equipment presets + custom equipment checklist, training days/duration, injuries/limitations, `[SYSTEM INITIALIZED]` sequence).
   - **Equipment-Based Exercise Database & Workout Engine** (Bodyweight, Dumbbells, Pull-Up Bar, Full Gym, Custom) with warm-ups, cooldowns, exercise replacement, and **"WHY THE SYSTEM SELECTED THIS TRAINING"** analysis.
   - **Real-Time Workout Execution Mode** (live `setInterval` session & rest timers, set-by-set rep/weight/RPE logging, pause/resume persistence across app restarts).
   - **Progressive Overload & Recovery Safety** (performance-based progression, pain/fatigue safety checks).
   - **9 Hunter Ranks (F–SSS)** with rank examination criteria, 5 earned attributes (`STR`, `END`, `AGI`, `VIT`, `DIS`), anti-abuse XP engine, Daily Quests, Weekly Boss Challenge with HP bar, and Achievements & equippable Titles.
   - **Deterministic AI Rival Hunters** (Kaito, Ryu, Akira, Ren, Zero) + **5 Equipment Worlds** (labeled clearly as offline simulated rivals).
   - **Private Body Transformation Tracker (IndexedDB)**: Strictly locked during onboarding, dashboard, and active workouts; unlocks **only** on the Post-Workout Completion screen with optional `TAKE PHOTO` / `SKIP` (no penalty for skipping), chronological timeline, side-by-side comparison, and individual/full deletion.
   - **Training History & Analytics**: Workout calendar, stats, per-exercise PRs, and real-data charts (7d / 30d / 90d / All).
   - **Settings & Backup**: Global units (`kg/lb`, `cm/ft-in`), profile/equipment/goal editing, JSON export/import, and confirmation-gated reset.

## How to Generate the Installable `.apk`
### Option A: GitHub Actions (No Android Studio Required, ~2–3 min)
1. Create a new GitHub repository (e.g., `hunter-system`).
2. Upload all files and folders from this zip (including `.github/workflows/android-apk.yml`) to the `main` branch.
3. Open **Actions → Build Hunter System APK → Run workflow** (or it runs automatically on push).
4. Download the `HunterSystem-debug-apk` artifact and extract `app-debug.apk` to install on your Android phone.

### Option B: Local Android Build (With Node.js 20, JDK 21, and Android SDK)
```bash
npm install
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
The APK will be at `android/app/build/outputs/apk/debug/app-debug.apk`.
