# Doomscroll Tracker (Instagram Reel Tracker)
### Complete Expo + Android Accessibility Service Setup Guide ($0 Free Stack)

---

## 1. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Android Phone (APK)                    │
│                                                             │
│  ┌───────────────────────┐       ┌───────────────────────┐  │
│  │   React Native UI     │       │ Native Android Engine │  │
│  │   (Expo / TypeScript) │       │ (Kotlin Service)      │  │
│  │                       │       │                       │  │
│  │ • Leaderboard screen  │◄─────►│ • AccessibilityService│  │
│  │ • Group Code joiner   │Bridge │ • Dwell-time filter   │  │
│  │ • Supabase queries    │       │ • SharedPreferences  │  │
│  └───────────┬───────────┘       └───────────▲───────────┘  │
└──────────────┼───────────────────────────────┼──────────────┘
               │                               │
               ▼                               ▼
       [Supabase Cloud]              [Instagram App Activity]
      (PostgreSQL / API)             (Detects Reel Swipes)
```

- **Kotlin Native Layer**: Runs in the background via Android `AccessibilityService`. Listens for Instagram window/scroll events, filters out rapid skips (<2s), and saves today's count in `SharedPreferences`.
- **React Native Layer (Expo)**: Handles user onboarding, permission prompts, group code assignment, and renders the live leaderboard.
- **Backend (Supabase Free Tier)**: Serverless PostgreSQL table where each user syncs their daily count.

---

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

From the repository root, install the locked dependencies and check the starter app.

```bash
cd app
npm ci
npm run lint
npm run typecheck
```

---

## 4. Phase 2: Create the Local Native Module

Create the directory structure for your local Expo native module:

```bash
mkdir -p modules/reel-tracker/android/src/main/java/expo/modules/reeltracker
mkdir -p modules/reel-tracker/android/src/main/res/xml
```

### 4.1. Module Config: `modules/reel-tracker/expo-module.config.json`
```json
{
  "name": "reel-tracker",
  "platforms": ["android"],
  "android": {
    "modules": ["expo.modules.reeltracker.ReelTrackerModule"]
  }
}
```

### 4.2. Local Module Package Manifest: `modules/reel-tracker/package.json`
```json
{
  "name": "reel-tracker",
  "version": "1.0.0",
  "main": "index.ts"
}
```

### 4.3. TypeScript Export: `modules/reel-tracker/index.ts`
```typescript
import { requireNativeModule } from 'expo';

interface ReelTrackerModuleType {
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): void;
  getTodayReelCount(): number;
  resetTodayReelCount(): void;
}

export default requireNativeModule<ReelTrackerModuleType>('ReelTracker');
```

The module's [Android build file](app/modules/reel-tracker/android/build.gradle) applies the Android library and Expo module Gradle plugins. Expo uses this file to link the Kotlin module and its resources into the app.

### 4.4. Accessibility Service XML Config: `modules/reel-tracker/android/src/main/res/xml/accessibility_service_config.xml`
```xml
<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/accessibility_service_description"
    android:packageNames="com.instagram.android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged|typeViewScrolled"
    android:accessibilityFlags="flagDefault"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:canRetrieveWindowContent="true"
    android:notificationTimeout="100" />
```

### 4.5. Background Reel Service: `modules/reel-tracker/android/src/main/java/expo/modules/reeltracker/ReelAccessibilityService.kt`
```kotlin
package expo.modules.reeltracker

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

class ReelAccessibilityService : AccessibilityService() {

    private var currentReelSignature: String? = null
    private var reelEnterTimestamp: Long = 0
    private val MIN_WATCH_TIME_MS = 2000L // 2 seconds minimum to count as a genuine view

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        if (event.packageName != "com.instagram.android") return

        val rootNode = rootInActiveWindow ?: return

        if (isReelsViewer(rootNode)) {
            val newSignature = extractReelIdentifier(rootNode)

            if (newSignature != null && newSignature != currentReelSignature) {
                val now = System.currentTimeMillis()

                // Only increment if user dwelled on the previous reel for at least 2 seconds
                if (now - reelEnterTimestamp >= MIN_WATCH_TIME_MS && currentReelSignature != null) {
                    incrementReelCount()
                }

                currentReelSignature = newSignature
                reelEnterTimestamp = now
            }
        }
    }

    private fun isReelsViewer(root: AccessibilityNodeInfo): Boolean {
        // Robust heuristic: check for audio pills or reel action layout text
        return root.findAccessibilityNodeInfosByText("Reels").isNotEmpty() 
            || root.findAccessibilityNodeInfosByText("Audio").isNotEmpty()
    }

    private fun extractReelIdentifier(root: AccessibilityNodeInfo): String? {
        // Use visible author name / audio text to differentiate reels
        val textList = mutableListOf<String>()
        collectText(root, textList)
        return if (textList.isNotEmpty()) textList.joinToString("_").hashCode().toString() else null
    }

    private fun collectText(node: AccessibilityNodeInfo?, list: MutableList<String>) {
        if (node == null) return
        node.text?.let { list.add(it.toString()) }
        for (i in 0 until node.childCount) {
            collectText(node.getChild(i), list)
        }
    }

    private fun incrementReelCount() {
        val prefs = getSharedPreferences("doomscroll_prefs", Context.MODE_PRIVATE)
        val todayCount = prefs.getInt("today_count", 0) + 1
        prefs.edit().putInt("today_count", todayCount).apply()
    }

    override fun onInterrupt() {}
}
```

### 4.6. Expo Native Module Bridge: `modules/reel-tracker/android/src/main/java/expo/modules/reeltracker/ReelTrackerModule.kt`
```kotlin
package expo.modules.reeltracker

import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ReelTrackerModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("ReelTracker")

        Function("isAccessibilityEnabled") {
            val context = appContext.reactContext ?: return@Function false
            val enabled = Settings.Secure.getInt(
                context.contentResolver,
                Settings.Secure.ACCESSIBILITY_ENABLED, 0
            )
            return@Function enabled == 1
        }

        Function("openAccessibilitySettings") {
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            appContext.reactContext?.startActivity(intent)
        }

        Function("getTodayReelCount") {
            val context = appContext.reactContext ?: return@Function 0
            val prefs = context.getSharedPreferences("doomscroll_prefs", Context.MODE_PRIVATE)
            return@Function prefs.getInt("today_count", 0)
        }

        Function<Unit>("resetTodayReelCount") {
            val context = appContext.reactContext ?: return@Function
            val prefs = context.getSharedPreferences("doomscroll_prefs", Context.MODE_PRIVATE)
            prefs.edit().putInt("today_count", 0).apply()
        }
    }
}
```

---

## 5. Phase 3: Expo Config Plugin (Manifest Registration)

The service must be registered in `AndroidManifest.xml`. With Expo CNG (Continuous Native Generation), create a config plugin:

Create `plugins/withAccessibilityService.js`:
```javascript
const { withAndroidManifest } = require('@expo/config-plugins');

const serviceName = 'expo.modules.reeltracker.ReelAccessibilityService';

const withAccessibilityService = (config) => {
  return withAndroidManifest(config, (xmlConfig) => {
    const mainApplication = xmlConfig.modResults.manifest.application[0];
    mainApplication.service = (mainApplication.service ?? []).filter(
      (service) => service.$['android:name'] !== serviceName,
    );

    mainApplication.service.push({
      $: {
        'android:name': serviceName,
        'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
        'android:exported': 'true',
      },
      'intent-filter': [
        {
          action: [
            {
              $: {
                'android:name': 'android.accessibilityservice.AccessibilityService',
              },
            },
          ],
        },
      ],
      'meta-data': [
        {
          $: {
            'android:name': 'android.accessibilityservice',
            'android:resource': '@xml/accessibility_service_config',
          },
        },
      ],
    });

    return xmlConfig;
  });
};

module.exports = withAccessibilityService;
```

Reference the plugin in `app.json`:
```json
{
  "expo": {
    "name": "doomscroll-tracker",
    "slug": "doomscroll-tracker",
    "plugins": [
      "./plugins/withAccessibilityService"
    ]
  }
}
```

---

## 6. Phase 4: Free Supabase Database Setup

1. Create a free project in the [Supabase dashboard](https://supabase.com/dashboard).
2. Apply the [leaderboard migration](supabase/migrations/20261125000000_create_leaderboard.sql) in the project's SQL Editor. It creates the table and reserves access for the server role. App access policies belong with leaderboard authentication and group membership.
3. Copy [app/.env.example](app/.env.example) to `app/.env.local` and fill in the project URL and publishable key from the dashboard. Expo bundles `EXPO_PUBLIC_` values into the app, so use the publishable key here.

The [Supabase client](app/lib/supabase.ts) initializes when both values are set. Local Android setup can proceed before a hosted project is connected.

---

## 7. Phase 5: Building and Running

From `app/`, generate the Android project, check autolinking, and build on a connected device.

```bash
npx expo prebuild --platform android
npx expo-modules-autolinking resolve --platform android
npm run android -- --device
```

On Windows, the [CMake config plugin](app/plugins/withWindowsCmakePaths.js) shortens generated C++ object paths to fit Ninja's path limit. If a Windows Android Emulator hits a Metro `ProtocolException` over `10.0.2.2`, forward Metro over USB with `adb reverse tcp:8081 tcp:8081` and set the Dev Menu debug server host to `localhost:8081`.

---

## 8. Planned Onboarding

This checklist describes the intended flow once the tracking and leaderboard screens are built.

1. Send the compiled `.apk` to your friends.
2. When they open the app:
   - Tap **"Enable Tracking"** $\rightarrow$ Takes them to Android Accessibility Settings.
   - Find **"Doomscroll Tracker"** in Installed Apps $\rightarrow$ Toggle **ON**.
   - (Recommended) Disable Battery Optimization for Doomscroll Tracker so Android doesn't kill it in the background.
3. Enter their nickname and the shared **Group Code** (e.g. `THE_BOYS`).
4. Watch the live leaderboard update as everyone scrolls!
