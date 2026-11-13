# SmartBiz Mobile

Mobile app (iOS / Android) for the SmartBiz server, a Chatwoot 4.19.1 fork.
Based on [chatwoot/chatwoot-mobile-app](https://github.com/chatwoot/chatwoot-mobile-app)
v4.11.3 (MIT, see `LICENSE`), via the fork `kiattichaiy/chatwoot-mobile-app`.

## What differs from upstream

| Area | Change | Files |
| --- | --- | --- |
| Name / icons | App name "SmartBiz", icon, adaptive icon, splash and in-app logo drawn from the SmartBiz logo | `app.config.ts`, `assets/*.png`, `src/assets/images/logo.png`, `scripts/brand/make_icons.py` |
| Identifiers | Scheme `smartbizapp`, bundle id / package `com.smartbiz.mobile` (overridable by env) | `app.config.ts`, `src/constants/brand.ts` |
| Server | Default server from `EXPO_PUBLIC_SMARTBIZ_SERVER_URL`; nothing points to chatwoot.com | `src/constants/brand.ts`, `src/store/settings/settingsSlice.ts`, `src/screens/auth/ConfigURLScreen.tsx` |
| Language | Thai translation, Thai is the default language | `src/i18n/th.json`, `src/i18n/index.js`, `src/constants/index.ts` |
| Texts | "Chatwoot" → "SmartBiz" in every locale | `src/i18n/*.json` |
| Settings | "Read docs" only when `EXPO_PUBLIC_SMARTBIZ_HELP_URL` is set; "Chat with us" only when `EXPO_PUBLIC_CHATWOOT_WEBSITE_TOKEN` is set | `src/screens/settings/SettingsScreen.tsx` |
| SSO | Callback uses `APP_SCHEME` | `src/utils/ssoUtils.ts`, `src/navigation/index.tsx` |

### Look like the SmartBiz web dashboard

The values come from the web theme (`app/javascript/dashboard/assets/scss/_smartbiz-theme.scss`
and `custom/docs/specs/ui-redesign.md` §7.18-7.20 in the smartbiz repo).

| Element | Web rule | Mobile files |
| --- | --- | --- |
| Palette | Primary indigo `#465FFF` (pressed `#3641F5`), cool grey ink `#1D2939` / `#667085`, borders `#E4E7EC`, canvas `#F9FAFB`; dark = navy `#0C111D` / cards `#161D2C` | `src/theme/colors/smartbiz.ts` replaces the Radix `gray`, `slate`, `blue` scales (keys 50…950 = steps 2…12, so `blue-700` = primary) |
| Buttons | Solid primary, white secondary with a grey border, 10px radius | `components-next/button/{Button,IconButton,AuthButton}.tsx` |
| Fields | White, grey border | `screens/auth/{LoginScreen,ConfigURLScreen,ForgotPassword}.tsx` |
| Cards / lists | White card, 14px radius, hairline border, small shadow, on the grey canvas; uppercase muted section eyebrow | `list-components/{SettingsList,AttributeList}.tsx`, Settings and contact pages |
| Tables (contact attributes) | Muted label column, dark value column, primary links | `list-components/AttributeList.tsx` |
| Chat | Agent replies solid primary with white text, customer messages neutral; read ticks light cyan on the primary bubble; send button primary | `message-item/Message.tsx`, `message-components/*Bubble.tsx`, `DeliveryStatus.tsx`, `reply-box/buttons/*` |
| Filters / header actions | White chips with a grey border | `common/filters/FilterButton.tsx`, `chat-header/ChatHeader.tsx` |
| Navigation | Active tab in primary on a soft primary wash, cool grey hairlines | `navigation/tabs/BottomTabBar.tsx`, `svg-icons/tabs/*` |
| Icons | Default grey `#8690A3`, accents `#465FFF` | `svg-icons/**` |
| Launch screen | Square logo tile + "SmartBiz" word mark, 200 dp wide on white (inside the Android 12 circle crop) | `assets/splash-icon.png`, `app.config.ts` (expo-splash-screen) |
| Sign-in screens | Centred brand block (72 dp logo + word mark), 48 px fields, Thai-safe line heights | `screens/auth/components/BrandHeader.tsx`, `screens/auth/*` |
| App bar / tab bar (phones: iOS and Android look the same; iPad split view and the tablet side rail keep their own layout) | Rounded search bar with the screen actions and the user's avatar (opens Settings), left-aligned page titles; floating white tab capsule (icons, active tab on a soft primary pill, dot on Inbox when unread) next to a primary "new conversation" button; list rows without dividers, unread conversations bold | `components-next/app-bar/AppSearchBar.tsx`, `navigation/tabs/BottomTabBar.tsx`, `*Header*.tsx`, `ConversationItemDetail.tsx`, `InboxItem.tsx` |
| New conversation | Pick a contact (recent or search), the channel to send through (contactable inboxes), first message; same API as the web dialog | `screens/new-conversation/*` |
| Headers / tabs / avatars | 18 px semibold centred titles; Android tab labels under the icons; initials avatars on a soft colour picked from the name (Thai leading vowels skipped) | `*Header*.tsx`, `navigation/tabs/BottomTabBar.tsx`, `components-next/common/avatar/Avatar.tsx` |

Kept on purpose (the server relies on them): the `X-Chatwoot-*` request headers and
the client name `Chatwoot Mobile` in `src/services/APIService.ts`, the `@chatwoot/*`
npm packages, and internal identifiers such as `getChatwootVersion`.

## Configuration (`.env`)

Copy `.env.example` to `.env`. SmartBiz-specific variables:

- `EXPO_PUBLIC_SMARTBIZ_SERVER_URL`: server shown on the first screen and used for
  universal links (`https://chat.example.co.th`). Empty = users type the server.
- `EXPO_PUBLIC_SMARTBIZ_HELP_URL`: help centre link in Settings (hidden when empty).
- `EXPO_PUBLIC_ALLOW_HTTP`: `true` only for test builds. A server typed as `http://host:port`
  is then used over plain HTTP / WS and Android allows cleartext traffic. Store builds: `false`.
- `EXPO_PUBLIC_IOS_BUNDLE_ID`, `EXPO_PUBLIC_ANDROID_PACKAGE`: store identifiers,
  must be registered in your own Apple Developer / Google Play accounts.
- `EXPO_OWNER`, `EXPO_PUBLIC_PROJECT_ID`, `EXPO_PUBLIC_APP_SLUG`: your Expo (EAS) project.
- `EXPO_PUBLIC_IOS_GOOGLE_SERVICES_FILE`, `EXPO_PUBLIC_ANDROID_GOOGLE_SERVICES_FILE`:
  files of **your own** Firebase project (push notifications).

## Server settings needed

1. **Push notifications.** Upstream Chatwoot sends pushes through Chatwoot's relay,
   which only reaches the official Chatwoot app. For SmartBiz Mobile:
   - create a Firebase project, add the iOS and Android apps with the ids above
     (upload the APNs key for iOS);
   - in Super Admin → App Config set `FIREBASE_PROJECT_ID` and `FIREBASE_CREDENTIALS`
     (service account JSON);
   - set `ENABLE_PUSH_RELAY_SERVER=false` in the server `.env`.
2. **SSO / OAuth login.** Set `MOBILE_DEEP_LINK_BASE=smartbizapp` (server `.env`
   or installation config) so the server sends the login back to this app.
3. **Universal links (optional).** Serve `apple-app-site-association` /
   `assetlinks.json` for the bundle id on the server domain, so conversation links
   open in the app.

## Develop and build

```bash
pnpm install
pnpm test              # jest
npx tsc --noEmit
pnpm lint
npx expo run:android   # or run:ios (macOS), needs a development build
eas build --profile production --platform all
```

iOS without a Mac: EAS builds on Expo's cloud Macs. Profiles in `eas.json`:
`ios-simulator` (needs only an Expo account), `ios-device` (ad hoc, Apple Developer
account), `production` (App Store / TestFlight). iOS needs the Firebase
`GoogleService-Info.plist` of the iOS app (`EXPO_PUBLIC_IOS_GOOGLE_SERVICES_FILE`).
Test builds with `EXPO_PUBLIC_ALLOW_HTTP=true` also allow plain HTTP on iOS (ATS).

Regenerate the icons after a logo change (Pillow):

```bash
cd assets && python ../scripts/brand/make_icons.py . <bold font .ttf> ../src/assets/images/logo.png
```

## Following upstream

Remotes: `upstream` = chatwoot/chatwoot-mobile-app, `fork` = kiattichaiy/chatwoot-mobile-app.
Branch `develop` tracks upstream unchanged; `main` holds SmartBiz.

```bash
git fetch upstream
git checkout develop && git merge --ff-only upstream/develop
git checkout main && git merge develop
```

On conflicts keep the SmartBiz changes listed above. New strings in `en.json` must
be added to `th.json` (same keys; jest/i18n falls back to English meanwhile).
