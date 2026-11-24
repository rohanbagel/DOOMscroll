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

1. **Node.js**: LTS version installed (`node -v`).
2. **Java Development Kit**: JDK 17 (recommended for modern Android Gradle).
3. **Android Studio**:
   - Android SDK Platform (API 34 / 35).
   - Android SDK Build-Tools.
   - Android SDK Command-line Tools.
   - Environment variables configured: `ANDROID_HOME` pointing to your SDK location.
4. **Physical Android Device** (with Developer Options & USB Debugging enabled) or an Android Emulator.

---

## 3. Phase 1: Initialize Expo Project

Open your terminal and initialize an Expo project with tabs template:

```bash
# 1. Create the project
npx create-expo-app@latest doomscroll-tracker -t tabs
cd doomscroll-tracker

# 2. Install native core & database dependencies
npx expo install expo-modules-core @supabase/supabase-js @react-native-async-storage/async-storage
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
import { requireNativeModule } from 'expo-modules-core';

interface ReelTrackerModuleType {
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): void;
  getTodayReelCount(): number;
  resetTodayReelCount(): void;
}

export default requireNativeModule<ReelTrackerModuleType>('ReelTracker');
```

### 4.4. Accessibility Service XML Config: `modules/reel-tracker/android/src/main/res/xml/accessibility_service_config.xml`
```xml
<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/accessibility_service_description"
    android:packageNames="com.instagram.android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged|typeViewScrolled"
    android:accessibilityFlags="flagDefault|flagRetrieveWindowContent"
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

        Function("resetTodayReelCount") {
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
const { withAndroidManifest, withStringsXml } = require('@expo/config-plugins');

const withAccessibilityService = (config) => {
  // 1. Add description string
  config = withStringsXml(config, (xmlConfig) => {
    xmlConfig.modResults.resources.string = xmlConfig.modResults.resources.string || [];
    xmlConfig.modResults.resources.string.push({
      $: { name: 'accessibility_service_description' },
      _: 'Tracks Instagram Reels scroll count for Doomscroll Tracker.',
    });
    return xmlConfig;
  });

  // 2. Add service to AndroidManifest.xml
  return withAndroidManifest(config, (xmlConfig) => {
    const mainApplication = xmlConfig.modResults.manifest.application[0];
    mainApplication.service = mainApplication.service || [];

    mainApplication.service.push({
      $: {
        'android:name': 'expo.modules.reeltracker.ReelAccessibilityService',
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

1. Create a free project at [supabase.com](https://supabase.com).
2. Run this SQL in the Supabase SQL Editor:
```sql
create table public.leaderboard (
    id bigint generated by default as identity primary key,
    user_name text not null,
    group_code text not null,
    date date default current_date,
    reel_count int default 0,
    last_synced timestamp with time zone default now(),
    constraint unique_user_group_date unique(user_name, group_code, date)
);

-- Enable public read/write access (or add simple anon RLS policies)
alter table public.leaderboard enable row level security;
create policy "Allow anonymous access" on public.leaderboard for all using (true) with check (true);
```

3. Configure Supabase client in your app: `lib/supabase.ts`
```typescript
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'YOUR_SUPABASE_PROJECT_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

---

## 7. Phase 5: Building and Running

Because custom native code is included, you must build with Android build tools:

```bash
# 1. Prebuild Android native project
npx expo prebuild --platform android

# 2. Run on connected Android device or emulator
npx expo run:android

# 3. To produce a shareable release APK for your friends:
npx eas-cli build --platform android --profile preview --local
```

---

## 8. Onboarding Friends Checklist

1. Send the compiled `.apk` to your friends.
2. When they open the app:
   - Tap **"Enable Tracking"** $\rightarrow$ Takes them to Android Accessibility Settings.
   - Find **"Doomscroll Tracker"** in Installed Apps $\rightarrow$ Toggle **ON**.
   - (Recommended) Disable Battery Optimization for Doomscroll Tracker so Android doesn't kill it in the background.
3. Enter their nickname and the shared **Group Code** (e.g. `THE_BOYS`).
4. Watch the live leaderboard update as everyone scrolls!
