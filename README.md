# DOOMscroll

<img src="app/assets/images/doom-logo.png" alt="DOOMscroll's possum logo" width="150">

DOOMscroll is an Android app that counts the full-screen Instagram Reels you watch. See how much you scroll today, look back at last week, or compare daily counts with friends in an invite-only group. Personal tracking works offline and requires no account.

**Meet DOOM**, the possum who cheers you on as you build better scrolling habits on Instagram.

DOOM has 372 sarcastic remarks tied to daily Reel milestones, with new lines through 2,000 and a rotating pool beyond that. His comment card closes with **X** or fades after five seconds. You can turn off **DOOM’s commentary** in Settings.

## What you can do

- **See today's Reel count.** With tracking enabled, DOOMscroll registers a Reel when it can confirm that a distinct page in Instagram's full-screen Reels viewer has stayed visible for at least two seconds. Quick skips are excluded.
- **Review last week.** Expand **Previous week** on Today for the total from the last completed Monday through Sunday and a breakdown for all seven days. Tap a day to open its hourly activity.
- **Find your busiest hours.** Open **Hourly activity** from Today or the weekly breakdown to see a 24-hour chart, the busiest hour, and exact hourly counts where available. Older totals are preserved even if they predate hourly tracking.
- **Compare with friends.** Create a private group or join with an invite code, choose a display name, and share the invite. You can switch between your groups, refresh today's rankings, or leave a group. The fewest Reels rank first. A member whose count has yet to sync appears as **Waiting for sync**.
- **Manage tracking access.** The welcome screen lets you set up tracking or explore first. You can check the current permission in **Settings** and turn tracking off at any time in Android Accessibility settings.
- **Choose your appearance.** Open **Settings → Appearance** to pick **System**, **Light**, or **Dark**. Your choice stays on the device and applies across screens.
- **Watch DOOM carry his couch between screens.** His SVG walk cycle animates the legs, tail, and couch as separate parts. The interface supports larger system text and skips the mascot transition when reduced motion or a screen reader is enabled.

## App previews

These stills from the design review show the main flows in Light and After Hours. Counts in the previews are examples.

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

Build and install the app from source. The native Android build includes the Accessibility service that powers tracking. Expo Go, iOS, and web cannot run that service.

1. Install Node.js 22 LTS (22.13 or later), JDK 17, and Android Studio. In Android Studio's SDK Manager, install Android SDK Platform 37, Build-Tools 37.0.0, NDK 27.1.12297006, and the Android SDK Command-line Tools. Set `ANDROID_HOME` to the SDK directory.
2. Start an Android emulator or connect an Android phone with USB debugging enabled. Use a phone with Instagram installed to try live tracking.
3. Clone the repository, install dependencies, and select your device when prompted.

   ```bash
   git clone https://github.com/rohanbagel/DOOMscroll.git
   cd DOOMscroll/app
   npm ci
   npm run android -- --device
   ```

See the [Android setup and verification guide](DOOMSCROLL_TRACKER_SETUP.md) for native build details, Windows emulator troubleshooting, and test commands.

## Start tracking

1. Open DOOMscroll and tap **Set up tracking** from the welcome screen or **Today**.
2. Tap **Open Android Settings**. Under the installed Accessibility services, select **DOOMscroll** and enable it.
3. Return to DOOMscroll and confirm that **Tracking is on**. Tap **Continue** if prompted.
4. Open Instagram's full-screen Reels viewer and watch a Reel for at least two seconds. Return to **Today** to check your count. For a breakdown, open **Hourly activity** or select a date under **Previous week**.

## Set up Private Groups

Supabase is optional for personal use. It stores invite codes, group membership, and daily leaderboard totals. It also hosts DOOM’s comment catalog. The app includes a built-in copy for offline use and uses the Reel count locally to pick a line.

1. Open your dedicated DOOMscroll project in the [Supabase dashboard](https://supabase.com/dashboard), or create one if you are starting fresh.
2. Under **Authentication → Sign In / Providers**, enable the **Email** provider and allow new users to sign up. Turn off **Confirm email** because DOOMscroll translates usernames into internal addresses that have no inbox. To let existing anonymous members upgrade in place, also turn off **Secure email change**. You can disable new anonymous sign-ins after deploying the updated app.
3. In **SQL Editor → New query**, paste and run the complete contents of each pending migration, one file at a time. For a fresh project, run the [original leaderboard](supabase/migrations/20261125000000_create_leaderboard.sql) and [Private Groups](supabase/migrations/20261129000000_create_private_groups.sql) migrations first. If Private Groups already works on your hosted project, start with the three files below. Run each migration once, in this order:

   1. [Create the DOOM comments table](supabase/migrations/20261201000000_create_doom_comments.sql). This enables row-level security and allows the app to read enabled remarks.
   2. [Seed DOOM’s remarks](supabase/migrations/20261201000001_seed_doom_comments.sql). This loads the initial 372 lines.
   3. [Require username accounts for Groups](supabase/migrations/20261201000002_require_group_accounts.sql). This makes the database enforce the account requirement for creating or joining a group.

4. Copy [`app/.env.example`](app/.env.example) to `app/.env.local` and fill in the project's URL and public publishable key. Expo bundles these public values with the app, so keep database passwords and service-role keys out of this file.

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
   ```

5. Restart Expo and reload the local build so it picks up the new values. Open **Groups**, then choose **Create group** or **Join with code**. Sign in or create an account with a username and password to continue. Use **Share invite** to invite friends and **Refresh rankings** to update the board.

Rankings use the phone's local date. If you already joined using an anonymous session, choose **Create account** while that session is still active to keep your group memberships and shared totals. Store your password in a password manager. Username accounts currently have no password reset.

## Privacy

The Android Accessibility service uses Instagram's window, view, and page-position metadata to detect the full-screen Reels viewer. It does not read captions, usernames, comments, or messages. Your hours and personal history are stored on your device. When you join a private group, its members can see your display name and synced daily totals. Leaving a group removes your shared totals from that group.

DOOMscroll is built with Expo, React Native, TypeScript, and a Kotlin Android tracking module.
