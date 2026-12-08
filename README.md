# DOOMscroll

<img src="app/assets/images/doom-logo.png" alt="DOOMscroll's possum logo" width="150">

DOOMscroll is an Android app that counts the full-screen Instagram Reels you watch. Check your count for today, inspect hourly and weekly breakdowns, or compare daily totals with friends in invite-only private groups. Personal tracking works offline and requires no account.

**Meet DOOM**, the possum who cheers you on (and roasts you) as you build better scrolling habits on Instagram.

DOOM comes with 372 sarcastic remarks tied to daily Reel milestones—starting from `0` and `1` through `2,000`, with a rotating pool at `2,100+`—while avoiding repeats and automatically pulling any new remarks when Supabase is configured. His comment card closes with **×** or fades after five seconds (respecting Android's recommended accessibility timeout), and you can toggle **DOOM’s commentary** off in **Settings**.

## What the app does

- **Count Reels automatically on Android.** With Accessibility tracking enabled, DOOMscroll watches window and pager metadata in Instagram (`com.instagram.android`) and counts a distinct Reel after it stays visible and unobstructed in the full-screen Reels viewer for at least **2 seconds**. Quick skips, modal overlays (comments or share sheets), switching apps, or locking the screen suspend or cancel the pending count.
- **Track today and midnight rollovers.** **Today** shows your live **Reels today** count for the current local calendar date, updates automatically when returning to the app or crossing midnight, and shows your current Accessibility tracking status.
- **Review last week & 14-day history.** Expand **Previous week** on **Today** for the total across the last completed Monday–Sunday week and a day-by-day breakdown. Older pre-hourly totals from earlier builds are preserved separately as **Undated reels**.
- **Inspect hourly activity.** Tap **Hourly activity** on **Today**—or tap any day in **Previous week**—to view a 24-hour bar chart, your **Most active** hour(s), and an expandable hour-by-hour count list.
- **Compare in Private Groups (optional).** Sign in or create a username-and-password account, then **Create group** or **Join with code** using a 16-character invite code. Your `@username` serves as your display name, today's Android total syncs automatically when DOOMscroll enters the foreground, and **Refresh rankings** updates the board. Fewest Reels rank first (`Waiting for sync` for members without a synced count for that day), and leaving a group removes your shared totals from it.
- **Customize appearance & settings.** Open **Settings** from **Today** to choose **System**, **Light**, or **Dark** (**After Hours**) mode, check or open **Android Accessibility settings**, toggle **DOOM’s commentary**, and review privacy details.
- **Watch DOOM walk between screens.** DOOM is rendered as lightweight inline SVG artwork (`phone`, `seated`, `chart`, and `invite` poses) with a 24-keyframe walk cycle that animates his legs, tail, and couch independently across screen transitions. The interface scales cleanly for compact screens and larger system font sizes, and skips mascot transitions automatically when reduced motion or a screen reader is enabled.

## App previews

These stills from the design review show the main flows in **Light** and **Dark (After Hours)** themes. Counts in the previews are examples.

<p>
  <img src="docs/images/light-welcome.png" alt="Light mode welcome screen with the possum mascot and tracking setup button" width="23%">
  <img src="docs/images/light-setup.png" alt="Light mode Android Accessibility setup screen" width="23%">
  <img src="docs/images/light-week.png" alt="Light mode Today screen with the previous week expanded into daily totals" width="23%">
  <img src="docs/images/light-hourly.png" alt="Light mode hourly activity chart and busiest hour" width="23%">
</p>
<p>
  <img src="docs/images/after-hours-today.png" alt="After Hours Today screen with the daily Reel count" width="23%">
  <img src="docs/images/after-hours-hourly.png" alt="After Hours hourly activity chart and per-hour counts" width="23%">
  <img src="docs/images/after-hours-settings.png" alt="After Hours Settings screen with tracking status and privacy details" width="23%">
</p>

## Install on Android

Build and install the app from source. The native Android build includes the Kotlin Accessibility service that powers Reel detection—Expo Go, iOS, and web cannot run that service.

> **Status note:** Native Android builds and unit tests are in place (`1.0.0-beta.7` / `versionCode 6`), while physical-device compatibility verification against live Instagram builds is still pending.

1. Install Node.js 22 LTS (22.13 or later), JDK 17, and Android Studio. In Android Studio's SDK Manager, install **Android SDK Platform 37**, **Build-Tools 37.0.0**, **NDK 27.1.12297006**, and the **Android SDK Command-line Tools**. Set `ANDROID_HOME` to the SDK directory.
2. Start an Android emulator or connect an Android phone with USB debugging enabled. Use a phone with Instagram installed to test live tracking.
3. Clone the repository, install dependencies, and deploy to your device:

   ```bash
   git clone https://github.com/rohanbagel/DOOMscroll.git
   cd DOOMscroll/app
   npm ci
   npm run android -- --device
   ```

4. If upgrading an older workspace that previously bundled the PNG motion atlas, run `./gradlew clean` (or `.\gradlew.bat clean` in PowerShell) inside `app/android` before rebuilding.

See the [Android setup and verification guide](DOOMSCROLL_TRACKER_SETUP.md) for prebuild commands, Windows Metro/CMake notes, lint/typecheck/unit test commands (`npm run lint`, `npm run typecheck`, `npm run test:groups`, and `:reel-tracker:testDebugUnitTest`), and manual verification checklists.

## Start tracking

1. Open DOOMscroll and tap **Set up tracking** on the welcome screen or on **Today** (or choose **Explore first** to browse before granting permission).
2. Tap **Open Android Settings**. Under installed Accessibility services, select **DOOMscroll** and enable it.
3. Return to DOOMscroll and confirm that **Tracking is on**. Tap **Continue** if prompted.
4. Open Instagram's full-screen Reels viewer and watch a Reel for at least two seconds. Return to **Today** to check your count, tap **Hourly activity** for today's chart, or expand **Previous week** to inspect prior days.

If a sideloaded copy shows **Restricted setting** on Android 13 or later, check that you trust the download. Open **Settings → Apps → DOOMscroll → More (⋮) → Allow restricted settings**. Then return to **Accessibility** and enable DOOMscroll. [Android's restricted settings guide](https://support.google.com/android/answer/12623953)

## Set up Private Groups

Supabase is optional for personal use. When configured, it stores username accounts, invite codes, group memberships, daily leaderboard totals, and DOOM's remote commentary catalog (while the app keeps a built-in 372-line copy for offline use).

1. Open your dedicated DOOMscroll project in the [Supabase dashboard](https://supabase.com/dashboard), or create one if you are starting fresh.
2. Under **Authentication → Sign In / Providers**, enable the **Email** provider and allow new users to sign up. Turn off **Confirm email** because DOOMscroll maps usernames to internal addresses (`@accounts.doomscroll.invalid`) that have no inbox. To let existing anonymous members upgrade in place, also turn off **Secure email change**. You can disable new anonymous sign-ins after deploying the updated app.
3. In **SQL Editor → New query**, paste and run each migration in [supabase/migrations](supabase/migrations) one file at a time, in filename order:

   1. [Initial leaderboard](supabase/migrations/20261125000000_create_leaderboard.sql)
   2. [Private Groups](supabase/migrations/20261129000000_create_private_groups.sql)
   3. [Create the DOOM comments table](supabase/migrations/20261201000000_create_doom_comments.sql) — enables row-level security and allows clients to read enabled remarks.
   4. [Seed DOOM’s remarks](supabase/migrations/20261201000001_seed_doom_comments.sql) — loads the 372 starter remarks.
   5. [Require username accounts for Groups](supabase/migrations/20261201000002_require_group_accounts.sql) — enforces account authentication for creating or joining groups.

   *(If Private Groups already works on your hosted project, you only need to run the three `20261201` migrations.)*

4. Copy [`app/.env.example`](app/.env.example) to `app/.env.local` and fill in your Supabase project URL and public publishable key. Expo bundles these `EXPO_PUBLIC_` values into the client, so never put database passwords or service-role keys in this file.

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
   ```

5. Restart Expo and reload your build so it picks up the environment variables. Open **Groups**, then choose **Create group** or **Join with code**. Sign in or create an account (3–24 letters, numbers, or underscores; 8+ character password) to continue. Use **Share invite** to send the code to friends and **Refresh rankings** to update the board.

Rankings use the phone's local calendar date. If you previously joined using an anonymous session, choose **Create account** while that session is active to keep your existing group memberships and shared totals. Store your password in a password manager—username accounts currently have no password reset.

## Privacy

- The Android Accessibility service inspects window, view, and pager-position metadata (`clips_viewer_view_pager`) for Instagram (`com.instagram.android`) only to recognize the full-screen Reels viewer. It does **not** read captions, usernames, comments, or messages.
- DOOMscroll stores daily history (14 days) and hourly counts locally. Current source builds exclude that history from Android cloud backup and device transfers. The published Beta 6 APK predates those exclusions.
- When you join a private group, members of that group see your `@username` and synced daily Reel totals. Leaving a group removes your shared totals from that group.

## Tech stack & license

DOOMscroll is built with Expo (SDK 58), React Native, TypeScript, React Native Reanimated & SVG, a custom Kotlin Android Accessibility module ([`app/modules/reel-tracker`](app/modules/reel-tracker)), and optional Supabase backend migrations. Licensed under the [MIT License](app/LICENSE).
