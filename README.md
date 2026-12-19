<div align="center">
  <img src="assets/icon.png" width="112" alt="Hydro Quest app icon" />
  <h1>Hydro Quest</h1>
  <p><strong>Turn every sip into an adventure.</strong><br />
  A gamified pixel-art hydration tracker for iOS, Android, and the web.</p>
</div>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white" alt="Expo SDK 54" />
  <img src="https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=white" alt="React Native 0.81" />
  <img src="https://img.shields.io/badge/Platforms-iOS%20%7C%20Android%20%7C%20Web-35D6F4" alt="Platforms" />
  <img src="https://img.shields.io/badge/Tests-24%20passing-B6F05C" alt="24 tests passing" />
</p>

Hydro Quest is a local-first hydration tracker wrapped in a tiny pixel RPG. Log water, earn XP and coins, level up your hero, complete daily quests, unlock pixel buddies, and let the weather adjust your goal for the day.

## Screenshots

| Home | Quests | Stats |
| :---: | :---: | :---: |
| <img src="docs/screenshots/home.png" width="240" alt="Hydro Quest home screen" /> | <img src="docs/screenshots/quests.png" width="240" alt="Daily quests screen" /> | <img src="docs/screenshots/stats.png" width="240" alt="Hydration stats screen" /> |
| **Log sips and level up** | **Daily quests and badges** | **Charts and sip history** |

| Buddy shop | Setup | Onboarding |
| :---: | :---: | :---: |
| <img src="docs/screenshots/shop.png" width="240" alt="Pixel buddy shop" /> | <img src="docs/screenshots/setup.png" width="240" alt="Settings screen" /> | <img src="docs/screenshots/onboarding.png" width="240" alt="Onboarding screen" /> |
| **Unlock pixel companions** | **Goals, reminders, step sync** | **Two-step hero setup** |

## Features

- **Pixel RPG presentation** — custom pixel fonts, hard-edged panels, animated buddies, and sprites drawn with React Native views (no image sprites required).
- **Water logging** — quick-add cups, custom amounts, and undo the latest sip.
- **Progression** — XP per 10 ml, levels with rank titles, daily streaks, goal rewards, and 9 achievements.
- **Daily quests** — first sip, steady sipper, halfway hero, and full tank, with claimable XP and coin rewards.
- **Buddy shop** — unlock and equip four pixel companions.
- **Weather-aware goals** — scan local weather via Open-Meteo; heat and humidity automatically adjust today's water goal.
- **Real step tracking** — optional native pedometer sync on iOS/Android counts real phone steps; every 1,000 steps auto-adds +100 ml to today's goal (max +500 ml).
- **Heads-up reminders** — native local notifications pop up on the phone's lock screen and notification shade inside your awake window, with a test-notification button in Setup; web uses browser notifications while the tab is open.
- **Local-first persistence** — SQLite on iOS/Android, `localStorage` on web. No account, no backend.
- **Responsive web layout** — a centered phone shell on desktop and full-screen mobile layout.

## Tech Stack

| Area | Tools |
| --- | --- |
| Framework | Expo SDK 54, React Native 0.81, React 19, JavaScript |
| Storage | `expo-sqlite` (native), `localStorage` (web) |
| Device APIs | `expo-notifications`, `expo-location`, `expo-sensors` |
| Weather | [Open-Meteo](https://open-meteo.com/) |
| Fonts | Press Start 2P + VT323 via `@expo-google-fonts` |
| Tests | Node.js built-in test runner |

## Getting Started

### Prerequisites

- Node.js 20+ (`.nvmrc` pins Node 22)
- npm
- For native builds: Android Studio (Android) or Xcode on macOS (iOS)

### Run locally

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
npm run web
```

For a native development build:

```bash
npm run android
# or, on macOS
npm run ios
```

`expo run:*` generates the native projects automatically. The generated `/android` and `/ios` folders are intentionally gitignored — configuration lives in `app.json` and is applied by `expo prebuild`.

## Tests

The game engine is pure JavaScript and fully testable outside React Native.

```bash
npm test
```

This runs 24 tests covering scoring, levels, streaks, quests, achievements, automatic weather/activity goal bonuses, state normalization, and formatting.

## Project Structure

```text
.
├── App.js                  # App shell, navigation, handlers, modals, toasts
├── src/
│   ├── components/         # Shared pixel UI, header, nav, modals, toasts
│   ├── design/             # Theme tokens, pixel palettes, sprite grids
│   ├── domain/             # Pure game engine (state, reducers, selectors)
│   ├── hooks/              # Game state, day rollover, step tracking
│   ├── screens/            # Onboarding, Home, Quests, Stats, Shop, Settings
│   └── services/           # Storage, notifications, activity, weather
├── tests/                  # Domain engine tests
├── docs/                   # Architecture and build documentation
├── assets/                 # App icon, adaptive icon, splash, favicon
└── .github/workflows/      # CI: tests + web export
```

See [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md) for a detailed walkthrough of the architecture and data flow.

## Building an APK

See [docs/BUILDING_APK.md](docs/BUILDING_APK.md) for local Android builds, EAS builds, signing notes, and required SDK versions.

Quick version:

```bash
npx expo prebuild --platform android --clean
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

## Building for iOS

See [docs/BUILDING_IOS.md](docs/BUILDING_IOS.md). iOS `.ipa` builds require macOS/Xcode or an EAS cloud build.

## Permissions & Privacy

Hydro Quest stores all progress on your device. There is no account system, analytics, or backend.

- **Location** is requested only when you tap **Scan local weather**. Coordinates are used for the forecast request and are not stored; only the resulting weather values are saved.
- **Motion / activity** is optional and native-only. It is used solely to count real steps from the phone pedometer and automatically adjust today's water goal.
- **Notifications** are optional. Native reminders are scheduled locally as heads-up / lock-screen notifications; web reminders use the browser Notification API while the tab is open.

You can erase everything at any time from **Setup → Reset all progress**.

## Contributing

1. Fork the repository.
2. Create a branch: `git checkout -b feature/my-change`.
3. Run `npm test` and, if UI changed, verify on web and at least one native target.
4. Open a pull request with a short description and screenshots where relevant.

Please keep game rules in `src/domain/game.js` and add tests for behavior changes.
