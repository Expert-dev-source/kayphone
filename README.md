# KayPhone OS

**KayPhone is a polished, iOS-inspired phone experience that runs in the browser.** It combines a realistic mobile shell with Kay ID accounts, live Supabase-backed apps, Kay Social, Kay Arcade, Kay AI, a custom app ecosystem, and responsive phone/laptop interaction.

> **Try it locally in under five minutes:** clone the repository, open `index.html`, and optionally connect Supabase for accounts and cloud features.

## Why KayPhone?

KayPhone is useful as a:

- Browser-based phone OS prototype
- Portfolio project for front-end, UX, and Supabase work
- Starting point for a personal mobile-web operating system
- Demonstration of touch, mouse, responsive layout, auth, storage, Realtime, and app architecture
- Community project that can grow through custom Kay apps and social features

## Highlights

- **Kay ID:** users create a unique `name.kay` identity and sign in with a password.
- **Live cloud apps:** Notes, Reminders, Calendar, Messages, Photos, Voice Memos, and Files use Supabase when configured.
- **Kay Social:** KayBook, KayTok, KayTube, and KayGram share live posts, likes, comments, follows, and public Kay profiles.
- **Kay Arcade:** Neon Snake, Stack Rush, and Memory Flip are playable and touch-friendly.
- **Kay AI:** local assistant commands, chat history, voice input when supported, and speech output.
- **Kay Store:** searchable app ecosystem with custom HTML apps running in sandboxed views.
- **KayWidget:** external widget loaded as an isolated first-class app.
- **Responsive interaction:** phone touch gestures, mouse/trackpad page swipes, scrolling, app views, Control Center, lock screen, and desktop pointer feedback.

## Quick start: local preview

### Requirements

- A modern browser
- Python 3, Node.js, or any static-file server
- Supabase is optional for the visual/local preview

### Run it

```bash
git clone YOUR_REPOSITORY_URL
cd kayphone/kayphone
python3 -m http.server 4173
```

Open <http://localhost:4173>.

If you do not have Python, open `index.html` directly, although a local server is recommended because some browser APIs work better over HTTP.

## Enable accounts and cloud features

KayPhone uses **one Supabase project owned by the deployment owner**. Users do not bring their own Supabase URL or key; they create Kay IDs inside your project.

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
3. If you already ran the base schema, run [`supabase/kay-social-migration.sql`](supabase/kay-social-migration.sql) for Kay Social.
4. Go to **Authentication → Providers → Email** and enable password sign-ins.
5. For the current no-domain setup, disable **Confirm email**.
6. Copy `js/config.example.js` to `js/config.js`:

   ```bash
   cp js/config.example.js js/config.js
   ```

7. Edit `js/config.js` with your Supabase **Project URL** and **anon public key**.
8. Refresh KayPhone and create a Kay ID such as `alex.kay`.

The anon key is intended to be present in browser code. **Never put a Supabase `service_role` key in this project.** Row Level Security is the protection boundary.

### What is shared and what is private?

Shared with authenticated KayPhone users:

- KayBook, KayTok, KayTube, and KayGram posts
- Likes, comments, follows, and public Kay IDs
- KayChat rooms and messages, according to the room design

Private to the owning Kay account:

- Password and recovery code
- Notes, Reminders, Calendar events
- Private files, photos, and voice memos
- Account settings and local device data

## Deploy to Vercel

KayPhone is a static site with no build step.

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project**.
3. Import the GitHub repository.
4. Set **Root Directory** to the folder containing `index.html`, `css/`, and `js/` (usually `kayphone`). Do not use the parent folder if it only contains the repository folder.
5. Leave the framework preset as **Other** or **Static HTML**.
6. Before testing the site, open the deployment URL followed by `/css/style.css`. It must show CSS text, not a 404 page. Also test `/js/data.js`.
7. Deploy.
8. In Vercel Project Settings → Environment Variables, set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, then redeploy. The build generates `dist/js/config.js`; never commit real credentials.

Every push to the connected GitHub branch triggers a new Vercel deployment.

The repository includes `vercel.json` for the static project root. If the live page appears as unstyled text and the browser console reports `/css/style.css` or `/js/*.js` as 404, the Vercel **Root Directory** is wrong; set it to `kayphone`, redeploy, and purge the browser cache.

Vercel runs `node scripts/build.mjs` and serves `dist`. Both variables are required for cloud mode; legacy `SUPABASE_ANON_KEY` is accepted. Secret/service-role keys are rejected. With neither variable set, the build uses local mode. For local static development, copy `js/config.example.js` to the ignored `js/config.js`.

## Home screen map

| Home page | Apps |
|---|---|
| Page 1 | Phone, Messages, Safari, Music, KayBook, KayChat, KayTok, KayTube, KayGram, KayPay |
| Page 2 | Photos, Camera, Maps, Weather, Calendar, Clock, Notes, Reminders |
| Page 3 | Calculator, Voice Memos, Files, Settings, Kay Store, Health, Stocks, Kay Arcade, Kay AI, KayWidget |

Swipe horizontally or use the page dots to navigate.

## Feature truth

### Backed by Supabase or a real browser API

- Kay ID authentication and persistent sessions
- Messages and Realtime room updates
- Kay Social posts, likes, comments, follows, and public profiles
- Photos and Camera capture
- Voice Memo recording
- Notes, Reminders, and Calendar persistence
- Files storage and signed downloads
- Weather via Open-Meteo and browser/IP location fallback
- Maps via Leaflet and OpenStreetMap
- Kay Arcade gameplay
- Browser speech recognition/speech synthesis where supported

### Intentionally local or simulated

- Phone calls: the dialer and recent-call log work, but real calls require a telephony provider such as Twilio.
- KayPay: the UI is a prototype; real payments require a payment provider, server-side controls, fraud protection, and compliance work.
- Stocks: the screen is a prototype until a rate-limited server-side market-data source is selected.
- Some device controls: flashlight, hardware buttons, Face ID, and similar features are browser-safe simulations.

The project aims to be honest about what is functional instead of presenting scripted demo data as a real backend.

## Project structure

```text
kayphone/
├── index.html
├── README.md
├── CONTRIBUTING.md
├── css/style.css
├── supabase/
│   ├── schema.sql
│   └── kay-social-migration.sql
└── js/
    ├── config.js              local Supabase URL + anon key
    ├── config.example.js      safe configuration template
    ├── security.js             escaping helpers
    ├── supabase-client.js     auth, storage, Realtime, and social helpers
    ├── data.js                 app catalog and local state
    ├── home-screen.js          home pages and launcher
    ├── apps-core.js            Phone, Messages, Safari, Music, Photos
    ├── apps-media-utility.js   Camera, Maps, Weather, Calendar
    ├── apps-productivity.js    Notes, Reminders, Calculator, Files
    ├── store-social.js         Kay Store, Kay Arcade, Kay Social apps
    ├── app-view.js             generic app views and Kay AI
    └── settings.js              Settings and Kay ID controls
```

## Roadmap

Good next contributions include:

- Kay Social media upload and image/video previews
- Direct-message conversations separate from public rooms
- Server-side environment-variable injection for Vercel
- Automated browser tests in GitHub Actions
- More Kay Arcade games and saved leaderboards
- Accessible keyboard navigation audit
- Offline-first sync and installable PWA support
- Real payment and telephony integrations behind secure server APIs

## Stability pass — October 2026

The static deployment was audited by launching all 28 built-in app IDs in a phone-sized browser viewport. The pass restored missing module files that were returning 404s (`apps-media-utility.js`, `apps-productivity.js`, `gestures.js`, `status-bar.js`, `ui-extras.js`, and `focus-recording.js`), restored the Camera, Maps, Weather, Calendar, Clock, Notes, Reminders, Calculator, Voice Memos, and Files surfaces, and fixed a Clock timer cleanup error that could update a removed DOM node. JavaScript syntax checks and the full app launch audit now pass without page errors. Safari’s external Google navigation is the only expected external request in the audit.

## First-launch onboarding — October 2026

New users now see a three-step welcome flow after the KayPhone boot sequence. It introduces the phone, lets them choose a starting visual theme, saves a custom boot name and tagline, and explains the Kay ID account model. The completion flag is stored locally so returning users go straight to KayPhone; clearing local device data or using a new browser shows the onboarding again. The flow is local-only and does not pretend to create an account without Supabase configuration.

## Kay OS refresh — November 2026

This branch adds a differentiated visual system for the phone and desktop, a live home clock, status indicators, quick launch controls, command-style search, recent apps, and keyboard navigation. It also replaces the fabricated photo widget with an authenticated, signed-url preview or an explicit empty state; Focus mode suppresses KayPhone's own notifications only.

### Security and capability boundaries

- The browser cannot securely identify a person just because the Face Detection API sees a face. That path no longer unlocks the phone; the local passcode prompt remains. The passcode and browser storage are **not** a substitute for secure hardware authentication or Supabase Auth.
- Supabase service-role keys, database passwords and OAuth client secrets must never enter JavaScript served to users. The public/publishable anon key of a browser Supabase client is intrinsically visible and must be constrained with Row Level Security. Keep a private key server-side if a backend is introduced.
- Existing cloud features remain dependent on a configured Supabase project, a signed-in user and the correct tables/storage policies. No fake successful sync is shown.
- Wi-Fi, Bluetooth, airplane mode, native calls, and hardware controls cannot be operated through this browser interface. They must be labelled as simulations until replaced with actual supported integrations.

### Review checklist

Open the app at mobile and desktop widths. Test lock/unlock, on-screen app launching, search via button and Ctrl/Cmd+K, keyboard selection, Notes/Music shortcuts, Focus mode, wallpaper choices, and the home photo preview in signed-out and authenticated states. Verify no production credentials were committed before merging. Keep this branch unmerged until a full browser regression suite passes.

## Suggested GitHub topics

Add these from the repository page under **About → Settings → Topics**:

`javascript` `html` `css` `supabase` `vercel` `web-app` `mobile-web` `ios-ui` `browser-os` `progressive-web-app` `open-source` `kayphone`

## Contributing

Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request. Bug reports and focused feature proposals are welcome.

## Security

- Never commit a Supabase `service_role` key.
- Keep Row Level Security enabled for every user-data table.
- Escape user-generated content before inserting it into HTML.
- Treat third-party widgets and custom apps as untrusted content; keep them sandboxed.
- Report a security issue privately to the repository owner rather than opening a public issue with exploit details.

## License

No license has been selected yet. Until the repository owner adds a license file, default copyright rules apply and reuse is not automatically permitted.

## Kay OS 4 — Aurora and Kay Studio

Aurora includes a wide desktop workspace (switch back to the phone layout from Orbit), responsive mobile shell, three ambient accent themes, reduced-motion controls, pointer paging, and vector launcher icons.

Kay Studio supports importing individual source files or a folder, editing files, choosing an entry, previewing, and installing apps locally. Open Kay Store → Kay Studio or launch Studio directly.

| Format | Support |
|---|---|
| HTML | Self-contained HTML, inline CSS and JS |
| JavaScript / TypeScript | Browser-side modules and relative source imports |
| JSX / TSX | React 18 components or an explicit ReactDOM root |
| CSS / JSON | Relative imports from source modules |

The runtime transpiles TypeScript syntax but does not perform TypeScript type checking. It supports React, ReactDOM and relative JS/JSX/TS/TSX/CSS/JSON imports; automatic npm installation, arbitrary remote package dependencies, Vite/Next.js build pipelines, backend processes and external API access are not supported. Select a source entry such as `src/main.tsx` or `App.tsx` rather than a Vite HTML bootstrap file. Source imports are limited to 80 files and 2 MB. ZIP archives up to 8 MB can be imported and exported; compressed archives require browser support for raw DEFLATE decompression. Export uses uncompressed ZIP for compatibility. Drafts are automatically saved locally. React/Babel dependencies are version-pinned and fetched from jsDelivr when a source app runs.

All custom apps, including previously uploaded HTML, now run in an opaque-origin sandbox without same-origin access, device permissions or the old fake Firebase adapter. Older HTML apps that rely on remote scripts, persistent storage or APIs may need changes. Installed apps remain local in IndexedDB, and the runtime does not grant access to Kay ID credentials.

The Aurora smoke workflow uses seven browser/viewport scenarios and exercises a ZIP-imported React/TSX project, vendored dependency, state changes, installation and launch, plus a Chromium offline shell check. Verify the actual run result before release.

### Local dependencies and offline shell

For browser-compatible packages that you have already downloaded, place their source under `vendor/` and add `kay.dependencies.json` at the project root, e.g. `{"my-math":"vendor/math.ts"}`. Imports such as `import { add } from 'my-math'` then resolve locally. This is not a complete npm package manager; packages that require Node APIs, build plugins or missing transitive dependencies cannot run as-is.

The installable shell uses a versioned service worker cache containing only public static UI files, not configuration, accounts, cloud responses, or user records. Once cached, local shell features can reopen offline. React/TypeScript runtime CDN dependencies, cloud apps and maps still require connectivity. Bump the service worker cache version on shell releases. An offline badge indicates network status. The device passcode remains a local UI lock rather than hardware-grade security.

### Real apps and private data

Signed-in Notes, Reminders and Calendar now use their existing Supabase tables, with create/edit/delete and task completion. Guest data stays local and is not automatically copied into a Kay account. Files supports authenticated upload, download and deletion from the private files bucket (20 MB maximum per file). The UI reports failed saves rather than silently falling back to local storage.

For an existing KayPhone database, apply [kay-private-data-hardening.sql](supabase/kay-private-data-hardening.sql) after the base schema and social migration. The script adds restrictive ownership and private storage policies, and limits shared room reads to signed-in, non-anonymous accounts. **Shared rooms are not private messages or end-to-end encrypted.** Verify with two distinct test accounts and an unauthenticated client before releasing. Never apply this script to a database belonging to a different product.

The dialer opens the device's telephone handler; it does not independently make calls. Stocks is a saved symbol watchlist with external quotes, not a live market feed. KayPay does not hold funds or process payments.

### App completion pass: WidgetFlow, KayChat, media and AI

WidgetFlow is a first-party website launcher at https://widgetflow.co/ (not the old widget embed). It opens on its own origin in a separate browser context; KayPhone does not receive WidgetFlow credentials. KayChat now uses a separate direct-message table; Messages remains shared rooms. Direct messages are access-controlled, not end-to-end encrypted. KayGram requires a photo, KayTok/KayTube require MP4 or WebM video. Published media is shared with signed-in members, not private to the author. Existing text-only posts are retained. The media bucket has a 20 MB limit; videos are played as uploaded, not transcoded. Moderation, spam controls, reporting and group chat are not complete, so keep this at test-account scope until those are addressed.

After the base schema and existing private-data hardening script, apply these SQL Editor scripts in this order to **the KayPhone project only**:

1. `supabase/kay-direct-chat.sql`
2. `supabase/kay-social-media.sql`
3. `supabase/kay-ai-quota.sql` (only required for cloud AI).

Verify access with two test accounts and an unauthenticated client before deployment. No SQL was applied to a hosted database during this pass.

Cloud AI is disabled by default. To enable it after the quota migration is verified, set **server-only** `AI_GATEWAY_API_KEY` (use a dedicated key with a hard spend limit) and `KAY_AI_ENABLED=true` in Vercel. The server uses GPT-4.1 mini, verifies the Kay ID session before consuming one of 10 UTC daily account slots, then sends only the explicitly submitted prompt. Failed provider calls still consume a slot. No user files or account records are passed to the model; no model output can execute device actions. Set a provider budget and review abuse controls before public activation. API key must never be included in the static client. Browser-only tests cannot prove database permissions or live provider connectivity.

Clock includes world time, timer and stopwatch while the page is open. Voice recordings are downloadable or explicitly saved to private Files. Health supports temporary manual check-ins, not medical device integration. KayPay is intentionally disabled: no payment provider or wallet custody service is configured. Kay Studio still does not support arbitrary npm installs or server-side apps.

### Kay account security and browser

Production builds require SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (legacy anon key also accepted). The key is no longer shipped in static config: the same-origin API uses it on the server. RLS is still the authorization boundary. The account wall is required for configured deployments; only explicit local development mode can run without an account. Kay ID sign-in additionally requires a server-only SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) and the kay-handle-login-limit.sql migration. Email sign-in remains available without that extra key. Do not expose privileged credentials. Proxy uploads are limited to 4 MB; chat updates use polling. Kay Browser records only launches from its address bar, and opens external sites in the actual browser. Private launch mode is not incognito. Bookmarks are local.

### Password-only signup and reliability release

For a development or early beta with no email sending, open the KayPhone Supabase Dashboard → Authentication → Sign In / Providers → Email, leave email/password enabled and turn **Confirm email** off. Supabase then returns a session immediately on signup. No custom domain or SMTP is needed for signup or password sign-in. An email remains a private login identifier, but ownership is not verified. Do not treat such accounts as proof of email ownership. Password recovery uses a one-time recovery code shown at signup (hash only stored, regenerate in Settings); no email, domain or SMTP is involved. Run supabase/kay-recovery-codes.sql in the KayPhone Supabase SQL editor to enable it, and losing both password and code means the account cannot be recovered. Kay ID login and recovery codes require the existing server-only secret-key configuration. No database SQL change is needed for the confirmation setting.

The public shell now caches its generated non-secret configuration. Configured production still requires an authenticated session and cannot open account-protected apps when verification fails. Camera and location requests require an explicit action, and Kay permissions can disable camera, microphone and location features. App activity records only approximate foreground time on this device. Settings no longer presents simulated native hardware controls. These changes do not implement native hardware isolation, full multitasking or verified live payment/AI integrations.

### Session-level workspace services

Clock countdowns can finish after navigating away from Clock while the browser remains active; suspended or closed browsers do not guarantee alarms. KayChat polls recipient-owned message metadata every 30 seconds while the page is visible, online, unlocked and signed in. The first successful poll establishes a baseline; subsequent notifications are local, not durable unread receipts or push delivery. Notification history, badges, and unsaved cloud productivity drafts are session-scoped and discarded on reload or account change. Draft recovery preserves the form and search state, not arbitrary background apps or offline cloud writes. Focus suppresses in-app banners, not the notification center. The current release fixes the launcher's flex viewport sizing and adds tests for these behaviors.

### Kay Music and private file management

Kay Music stores imported audio in account-scoped IndexedDB on the current browser, with a 25 MB per-track and 100 MB/100-track application limit. Playback can continue during in-app navigation but is not guaranteed in a suspended or closed browser. Signing out stops audio; explicit device erasure deletes the music library. Local audio is not encrypted separately or synchronized. File management supports batches of up to 20 files (4 MB each), name search, sorting, size/date metadata, and bounded lists of up to 1,000 objects. Preview supports raster images and source/text files as inert text (128 KB preview limit), not executable HTML or SVG. No new SQL or paid services are required. Browser regression tests use fixture audio and mocked private storage; live storage and full cross-browser verification remain required.
