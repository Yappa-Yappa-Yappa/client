# Yappa Client

The Yappa social app is a React 19 single-page application (and PWA) powered by Vite, Tailwind CSS, and React Router. It talks to the Express API in `../server`.

The admin dashboard is a separate app in `../admin`.

## Requirements

- Node.js 18 or newer
- The Yappa server running locally or at a deployed API URL

## Setup

Install dependencies from this folder:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the values in `.env`:

```env
VITE_BACKEND_URL=http://localhost:6969
VITE_GOOGLE_CLIENT_ID=your-google-web-client-id.apps.googleusercontent.com
```

Only variables prefixed with `VITE_` are available to browser code. Never place private keys or client secrets in this file. Vite reads `.env` only at startup, so restart `npm run dev` after editing it. The file is git-ignored; if it goes missing (for example after switching branches), copy it from `.env.example` again.

## Development

Start the Vite development server:

```bash
npm run dev
```

Vite will print the local frontend URL, usually `http://localhost:5173`. The server's `FRONTEND_URL` must match that origin exactly, or the browser will block API calls with a CORS error.

## Production build

```bash
npm run build
npm run preview
```

The build output is generated in `dist/`. The app is deployed on Vercel, with a single-page-app rewrite in `vercel.json`.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the frontend for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

There is no automated test setup. Check changes with `npm run lint`, `npm run build`, and by using the app.

## Pages and routes

```mermaid
flowchart TD
  Start([Visit the site]) --> Guard{Signed in?}
  Guard -- no --> Guest["Guest pages<br/>/login /register<br/>/forgot-password /reset-password"]
  Guard -- yes --> Main["Main layout"]
  Main --> Feed["/home, /following<br/>feed"]
  Main --> Discover["/search /trend<br/>/suggestions /favorite"]
  Main --> Post["/post/:id<br/>/comment/:id"]
  Main --> Social["/chat /notification<br/>/friend/:username/followers|following"]
  Main --> Profile["/profile/:username<br/>posts, comments, reposts, media"]
  Main --> Settings["/setting<br/>/setting/account-info"]
  Start --> Legal["/en/terms /en/privacy<br/>/en/cookies /en/accessibility /en/about"]
```

`/history` is still a placeholder page. Unknown URLs show the not-found page.

## Source structure

```text
src/
├── api/         # Axios modules, one per domain, on top of axiosInstance.js
├── assets/      # Fonts, icons, and static images
├── components/  # Reusable UI and layout components (post card, image carousel, modals)
├── config/      # menuItems.js: the navigation menu entries
├── contexts/    # Shared application state: auth, notifications, theme
├── errors/      # Error and fallback views
├── hooks/       # Reusable React hooks
├── pages/       # Route-level screens
├── utils/       # Shared frontend helpers
├── App.jsx      # Application routes
└── main.jsx     # React entry point
```

## Navigation menu

The sidebar and the mobile account drawer both read one list, `src/config/menuItems.js`. To add a menu item, add one entry with a `label`, an `icon` (from `lucide-react`), and a `path` (a string, or a function that receives the signed-in user). Add `drawer: { order, label? }` to also list it in the mobile drawer. The route itself still has to exist in `App.jsx`.

```js
{ label: "Trending", icon: TrendingUp, path: "/trend", drawer: { order: 4 } }
```

Items whose path needs the user are skipped until someone is signed in.

## How sign-in works

```mermaid
sequenceDiagram
  participant App as Client
  participant API as Server
  App->>API: POST /auth/login
  API-->>App: accessToken (kept in memory) + refreshToken cookie
  App->>API: requests with Bearer accessToken
  API-->>App: 401 when the token expires
  App->>API: POST /auth/refresh (cookie)
  API-->>App: new accessToken, then the request is retried
```

`api/axiosInstance.js` attaches the in-memory token, and on a 401 performs one shared `/auth/refresh` and retries the request. `AuthProvider` also refreshes on page load and every few minutes while the app is open. If the refresh itself fails, the app signs the user out.

## Features worth knowing

- Post images (`ImageCarousel`): one image is never cropped, two sit side by side, and three or more form a horizontal scroll strip. Clicking an image on the post page or feed opens the full-size viewer (`ImageLightbox`).
- Deleting a post or comment asks for confirmation first (`ConfirmDeleteModal`).
- Posts can be reported from the feed and the post page (`ReportModal`). The API also accepts reports for comments and users, but the app does not offer those yet. Admins review reports in the admin dashboard.
- Real-time chat uses `socket.io-client`. A message shows one tick until it is seen, then two. It counts as seen only when the recipient has opened or clicked into the conversation and the tab is visible.
- Search suggests similar people or hashtags when nothing matches exactly.
- The app is installable as a PWA (`vite-plugin-pwa`). After a deploy, the old service worker can keep serving cached files until you reload twice or clear site data.
- Light, dark, and system themes (`ThemeContext`).

## Backend connection

The frontend uses `VITE_BACKEND_URL` for API requests and for the chat socket. Start the backend separately from the `server/` folder:

```bash
cd ../server
npm run dev
```

Make sure the backend CORS configuration (`FRONTEND_URL`) allows the frontend origin.

## Google login

`VITE_GOOGLE_CLIENT_ID` is a public Google OAuth client ID and may be used by the frontend. Google client secrets must remain in the backend environment only.
