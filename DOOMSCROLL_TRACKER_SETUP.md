# Doomscroll Tracker (Instagram Reel Tracker)
### Android setup and verification

---

## 1. Personal tracking on Android

DOOMscroll tracks full-screen Instagram Reels on Android. **Today** shows the current count and a **Previous week** summary for the last completed Monday–Sunday week. Expand the summary for daily totals, then tap a date to view its hourly activity. **Hourly activity** on Today opens the current day. Hourly counts start with the build that introduced them. Older daily totals are preserved, and older undated counts appear as **Undated reels**.

Personal tracking works offline and stores daily and hourly counts on the device. It needs no DOOMscroll account, group code, or Supabase setup. The Groups tab optionally shares daily totals with people you invite. Hourly activity stays on the device.

The Android accessibility service uses window, view, and pager position metadata to recognize an active Reels viewer. It counts a visit after two seconds when it can confirm the page stayed visible. During that interval, Android window-change notifications can cancel the count. The service reads view trees only for Instagram and does not read captions, usernames, comments, or messages. Snapshots without enough position evidence are skipped. Instagram compatibility still needs validation on a physical device.

---

### Check the updated interface

- Install a new Android build to check the possum launcher icon and splash. Reloading JavaScript updates the in-app logo and screens.
- On first launch, try **Explore first**, then open **Set up tracking** on Today. Open Android Accessibility settings and return to check that the status reflects the current permission.
- Expand **Previous week**, select a date, then return to Today. Open **Groups** and **Settings**. Repeat with dark mode and larger device text, and confirm Android's reduced-motion setting skips the mascot transitions.

## 2. Prerequisites

1. **Node.js**: Use an LTS release supported by Expo SDK 58 (`node -v`).
2. **Java Development Kit**: JDK 17.
3. **Android Studio**:
   - Android SDK Platform 37 and Build-Tools 37.0.0.
   - Android NDK 27.1.12297006.
   - Android SDK Command-line Tools.
   - Environment variables configured: `ANDROID_HOME` pointing to your SDK location.
4. **Physical Android Device** (with Developer Options & USB Debugging enabled) or an Android Emulator.

---

## 3. Install the Expo App

From the repository root, install the locked dependencies and check the app.

```bash
cd app
npm ci
npm run lint
npm run typecheck
```

---

## 4. Local native tracker

Expo autolinks the checked-in module through its [Expo module config](app/modules/reel-tracker/expo-module.config.json) and [Android build file](app/modules/reel-tracker/android/build.gradle).

- [Accessibility service](app/modules/reel-tracker/android/src/main/java/expo/modules/reeltracker/ReelAccessibilityService.kt) and [service configuration](app/modules/reel-tracker/android/src/main/res/xml/accessibility_service_config.xml)
- [Android accessibility snapshot adapter](app/modules/reel-tracker/android/src/main/java/expo/modules/reeltracker/InstagramAccessibilitySnapshot.kt)
- [Instagram pager parser](app/modules/reel-tracker/android/src/main/java/expo/modules/reeltracker/InstagramReelParser.kt) and [dwell tracker](app/modules/reel-tracker/android/src/main/java/expo/modules/reeltracker/ReelDwellTracker.kt)
- [Local count storage](app/modules/reel-tracker/android/src/main/java/expo/modules/reeltracker/ReelCountStore.kt), [Expo module bridge](app/modules/reel-tracker/android/src/main/java/expo/modules/reeltracker/ReelTrackerModule.kt), and [TypeScript interface](app/modules/reel-tracker/index.ts)

---

## 5. Expo manifest registration

Expo prebuild registers the Android accessibility service and its XML metadata through the [accessibility config plugin](app/plugins/withAccessibilityService.js) in [app.json](app/app.json).

---

## 6. Enable private groups

Skip this section if you only want personal tracking.

1. Create or open a DOOMscroll project in the [Supabase dashboard](https://supabase.com/dashboard).
2. Follow the [README’s Supabase authentication settings](README.md#set-up-private-groups). Personal counts and DOOM commentary are available without signing in. Group creation and joining require a username and password.
3. Apply the pending [migrations](supabase/migrations) in filename order using the SQL Editor or your linked Supabase CLI workflow. On an existing DOOMscroll project that already has Private Groups, apply the three `20261201` migrations only. The catalog table allows clients to read enabled remarks. Manage remarks in the dashboard using an admin account.
4. Copy [app/.env.example](app/.env.example) to `app/.env.local`. Set the project URL and publishable key from Supabase, then restart Expo to load those values. Use the publishable key because Expo bundles `EXPO_PUBLIC_` values with the app.

Open **Groups**, choose **Create group** or **Join with code**, and sign in or create a username account. Group members see the username for new memberships and daily Reel totals from Android for the displayed date. The leaderboard uses the phone's local calendar date. If you have an active anonymous session, creating a username account upgrades it in place. The app keeps personal history and the local commentary preference on the device.

---

## 7. Build and test the Android app

Use a clean Android build when upgrading a workspace that previously bundled DOOM's PNG animation atlas. Gradle can retain generated drawables from earlier builds. From `app/android`, run `./gradlew clean` (or `.\gradlew.bat clean` in PowerShell) before assembling the new APK.

From `app/`, generate the Android project, check autolinking, and build on a connected device. The tracker requires this native Android build because it includes the accessibility service.

```bash
npx expo prebuild --platform android
npx expo-modules-autolinking resolve --platform android
npm run android -- --device
```

On Windows, the [CMake config plugin](app/plugins/withWindowsCmakePaths.js) shortens generated C++ object paths to fit Ninja's path limit. If a Windows Android Emulator hits a Metro `ProtocolException` over `10.0.2.2`, forward Metro over USB with `adb reverse tcp:8081 tcp:8081` and set the Dev Menu debug server host to `localhost:8081`.

Run the native unit tests from the generated `app/android/` directory.

```bash
./gradlew :reel-tracker:testDebugUnitTest
```

On Windows PowerShell, use `.\gradlew.bat :reel-tracker:testDebugUnitTest`.

---

## 8. Enable personal tracking

1. Open DOOMscroll on Android and tap **Set up tracking** on the welcome screen or on **Today**. Read the explanation and tap **Open Android Settings**.
2. In Android Accessibility settings, open **DOOMscroll** under the installed services and enable it. The service needs the permission to tell when Instagram's full-screen Reels viewer is active and when its pager changes position.
3. Return to DOOMscroll and check for **Tracking is on**.
4. Open Instagram's full-screen Reels viewer. After watching a few Reels, return to DOOMscroll to check **Reels today** and **Hourly activity**.

## 9. Verify on a physical Android device

Record the phone model, Android version, and Instagram version with the test results. This checklist is pending a run on a physical Android device with Instagram installed.

1. Note the starting **Reels today** count. Open the full-screen Reels viewer and stay on a distinct page for at least two seconds. Once the service has sufficient position evidence, expect one increment without needing to swipe away.
2. Swipe past a page in under two seconds. Watch another page for at least two seconds, then stay on it while interacting with controls such as Like or playback. Expect one increment for the watched page and zero for the quick skip or control changes.
3. Let a Reel count, then open comments for at least two seconds. Close comments and stay on the same Reel for at least two more seconds. Repeat this a few times, then swipe to the next Reel and watch it for at least two seconds. Expect exactly two increments across the sequence, one per Reel.
4. On a fresh Reel, open comments or the share sheet before two seconds elapse. Wait with the sheet open, close it, and allow a fresh two-second wait. Expect zero increments while covered and one after the full wait. Repeat with a quick exit from Instagram and check that the original timer cannot count after returning. Instagram Home and profile Reels grids should add zero counts.
5. Turn the accessibility service off, return to DOOMscroll, and verify **Tracking is off**. Watch a Reel and check that the saved total stays the same.
6. Open DOOMscroll with the device offline and verify that the existing Today and history totals are available. On an upgrade from a build with a saved undated count, check that it appears separately as **Undated reels**.

---

## 10. Verify private groups

1. With both Android builds connected to the same test backend, create a group on the first device and join it with the invite code on the second.
2. Refresh each board. Confirm both names appear and the fewest Reels rank first. Members without a total for the displayed date appear as **Waiting for sync**.
3. Watch a distinct Reel for at least two seconds in Instagram's full-screen Reels viewer, then return to DOOMscroll. Refresh on the other device and verify the total increased once. Refresh again and verify the total stays the same.
4. Disconnect the tracking device from the network, track another Reel, and reconnect. Reopen DOOMscroll or tap **Refresh rankings** to send the updated daily total.
5. Leave the group from one device. Refresh the other device and verify that the departed member and their total are gone.

Run `npm run test:groups` inside `app/` for local date, name, invite, and ranking checks. To verify database permissions and sync rules, run [private_groups.sql](supabase/verification/private_groups.sql) against a disposable Postgres/Supabase database with the migrations applied. The SQL rolls back its test data.
