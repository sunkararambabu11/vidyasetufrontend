# Tuitionly Angular frontend

Angular 19 frontend for the Vidya Setu backend. The screens follow the supplied Tuitionly designs and use the backend's `/api/v1` contracts.

The supplied logo is used as the browser icon. A light/dark theme toggle is available across public, authentication, and signed-in screens; the selected theme is stored locally. Auth and application signals are kept in state files under `src/app/service/`.

The public pages, authentication pages, profile editor, and workspace layout and pages are lazy-loaded when their routes are visited.

## Public assets

Put shared images in `public/images/` and shared icons in `public/icons/`; reference them from the application using `/images/...` and `/icons/...`. The original root-level brand files remain available for existing links, and `favicon.ico` stays at the root for browser compatibility.

## Run locally

1. Start the Spring Boot backend on `http://localhost:8080/` with its D1 and JWT environment configured. API calls go directly to `http://localhost:8080/api/v1`.
2. From this directory, install dependencies once with `npm install`.
3. Run `npm start` and open `http://localhost:4200`.

## Angular component templates

Keep each component's template in a sibling `.component.html` file and reference it with `templateUrl` in the component TypeScript file. Use this convention for new components; avoid inline `template` strings.

Because API calls go directly to port `8080`, configure the backend to allow cross-origin requests from the frontend origin (for local development, `http://localhost:4200`). Before hosting the frontend for other users, replace `localhost` with the publicly reachable backend host and allow the hosted frontend origin in the backend CORS configuration. A browser's `localhost` always refers to the visitor's own device.

The backend allows local development origins by default. For hosting, set `APP_CORS_ALLOWED_ORIGINS` to the frontend origin(s), separated by commas.

## Cloudflare Workers

`wrangler.jsonc` configures the Angular build output as static assets and enables SPA fallback. Build with `npm run build`, then deploy from this repository with `npx wrangler deploy` (authenticate with `npx wrangler login` first). For a Git-connected Workers build, use `npm run build` as the build command and deploy with `npx wrangler deploy`. The fallback serves `index.html` for client-side routes such as `/workspace` when a visitor refreshes the page.

After login, the HTTP interceptor attaches the saved access token as a `Bearer` authorization header on API requests.

If an API request returns `401`, the interceptor uses the saved refresh token, stores the returned session, and retries the original request once. Concurrent expired-token responses share one refresh request; if refresh fails, the session is cleared.

## Integrated flows

- Account registration, login, authenticated user profile, refresh token, and authenticated password change.
- Student and teacher profile create, get, update, and submission; catalog category and subcategory lookups power the profile wizard.
- Student and teacher dashboards with profile review status and announcement feed.
- Approved teacher directory, private teacher details, review feed, and student create/update review flows.
- Admin pending review, approved/rejected/draft profile lists, profile details/edit/review/permanent-delete.
- Admin announcement create/edit/permanent-delete and catalog category/subcategory create/edit/status changes.

The backend currently has no forgotten-password/email reset endpoint or profile document-upload endpoint, so the matching design affordances are intentionally not presented as working actions. Booking and session-management APIs are also outside the implemented backend scope.

The catalog read endpoints return active categories and subcategories only. After an item is deactivated, the current API has no admin listing route for discovering it again to reactivate it. Admin profile list responses also contain profile/user IDs rather than names; the workspace loads the full details after an item is selected.

## Validation

- `npm run build` compiles the Angular application.
- `npm test` runs the Angular unit-test target in headless Chrome.
