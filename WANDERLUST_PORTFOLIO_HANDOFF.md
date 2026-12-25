# WanderLust — Portfolio and Technical Handoff

**Source review date:** 2026-12-25  
**Purpose:** Evidence-based project handoff for portfolio presentation and continued development. Source implementation, user-reported local tests, and Render deployment status are kept separate below.

## 1. Project identity

WanderLust is a server-rendered accommodation listing application. Visitors can browse and search stays, filter them by category, and view listing details. Signed-in users can publish and manage listings, upload listing images, and write reviews with ratings. Listing detail pages include a Mapbox map based on stored coordinates.

The intended users are travelers looking for stays and signed-in users who want to publish a stay or review one. The project is useful as an end-to-end learning application because it connects server-rendered pages, MongoDB persistence, authentication and resource-level authorization, file uploads, search/filter queries, validation, geocoding, and map display.

It is an educational marketplace-style project. It does not implement reservations, availability, payments, or a complete booking workflow. Text in the map popup about information being provided “after booking” is placeholder copy, not a booking feature.

## 2. Implementation, testing, and deployment status

These labels mean different things:

- **Implemented:** Present in the current source code.
- **Tested locally:** Manually exercised locally, as reported by the project owner. This is not an automated test result.
- **Deployed:** Confirmed working on the current live Render deployment. No latest-deployment verification is available in this handoff.

| Feature | Implemented | Tested locally | Deployed |
|---|---|---|---|
| Listing browse and detail pages | Yes | Not included in the latest test list | Unverified |
| Search by title, location, and description | Yes; also searches country | Yes, owner-reported | Unverified |
| Empty and no-result search behavior | Yes | Yes, owner-reported | Unverified |
| Category filtering and combined search/category filtering | Yes | Yes, owner-reported | Unverified |
| Listing creation with required image | Yes | Yes, owner-reported | Unverified |
| Edit without replacement image / edit with replacement image | Yes | Both manually tested, owner-reported | Unverified |
| Review creation and deletion | Yes | Yes, owner-reported | Unverified |
| Listing ownership / review authorship authorization | Yes | Yes, owner-reported | Unverified |
| Geocoding, coordinate update after location edit, invalid-location rejection | Yes | Yes, owner-reported | Unverified |
| Map and marker display | Yes in source | Marker display not included in the latest test list | Unverified |
| Malformed and valid-format nonexistent listing/review IDs return 404 | Yes in current working tree | Yes, owner-reported | Unverified |
| Signup, login, logout, sessions, flash messages | Yes in source | No current successful test evidence recorded here | Unverified |
| Cloudinary upload service | Yes in source | Listing creation with image was manually tested, owner-reported | Unverified |

There is **no automated test suite**. `package.json` has only a placeholder `test` script that prints “Error: no test specified” and exits unsuccessfully. No automated checks should be inferred from the manual test list above.

MongoDB connectivity has varied in the supplied terminal output: one run connected after switching to an Atlas standard connection string, while a later run reported `MongooseServerSelectionError` / `ReplicaSetNoPrimary`. Treat the connection as not currently confirmed stable. This does not establish a live Render problem.

## 3. Actual technology stack

Versions below distinguish manifest requirements from the installed dependency tree observed in this workspace. CDN versions are specified by the page URLs, not installed through npm.

| Technology | Version/evidence | Actual use |
|---|---|---|
| Node.js | `package.json` engine: `24.21.0` | CommonJS JavaScript runtime |
| Express | installed `5.3.0`; manifest `^5.3.0` | HTTP server, middleware, routers |
| EJS / ejs-mate | installed `7.0.2` / `4.0.0` | Server-rendered templates, layouts, includes |
| Bootstrap | CDN `5.3.8` | Layout, forms, responsive grid, buttons, alerts |
| Font Awesome | CDN URL `7.3.1` | Icons |
| MongoDB Atlas | External service, URI from `ATLASDB_URL` | Application data and Mongo-backed sessions |
| Mongoose | installed `9.13.4`; manifest `^9.11.2` | MongoDB connection, schemas, models, queries |
| Passport / passport-local | installed `0.7.0` / `1.0.0` | Session-based local authentication |
| passport-local-mongoose | installed `9.2.1` | User model helpers, password hashing and salt handling |
| express-session / connect-mongo | installed `1.19.0` / `6.0.0` | Express sessions and MongoDB session store |
| connect-flash | installed `0.1.1` | One-time messages stored through the session |
| Multer | installed `2.5.0` | Multipart form upload handling |
| Cloudinary SDK / storage adapter | installed `2.11.0` / `1.0.3` | Remote image uploads via Multer |
| Mapbox SDK / Mapbox GL JS | installed `@mapbox/mapbox-sdk 0.16.2`; browser CDN `3.37.0` | Forward geocoding and browser map/marker |
| Joi | installed `18.3.2`; manifest `^18.3.0` | Listing and review request validation |
| method-override | installed `3.0.0` | Form `_method` query support for PUT/DELETE |
| dotenv | installed `18.0.10` | Loads local `.env` outside production |
| cookie-parser | installed `1.4.7` | Installed but not used by application source |

`package-lock.json` is present. Use it for repeatable dependency installation. No React, frontend API framework, or separate Category model is used.

## 4. Project structure

```text
app.js                         Express setup, sessions, Passport, routers, errors
cloudConfig.js                 Active Cloudinary/Multer storage configuration
controllers/
  listings.js                  Listing queries, CRUD, geocoding, renders/redirects
  reviews.js                   Review create/delete operations
  users.js                     Signup, login, logout handlers
middleware.js                  Authentication, authorization, ID and Joi checks
Models/
  listing.js                   Listing schema/model and review cleanup hook
  reviews.js                   Review schema/model
  user.js                      User schema and passport-local-mongoose plugin
routes/
  listing.js                   Listing routes and middleware order
  review.js                    Nested review routes (`mergeParams`)
  user.js                      Signup/login/logout routes
schema.js                      Listing categories and Joi request schemas
utils/
  ExpressError.js              Application error type
  wrapAsync.js                 Forwards rejected async handlers to Express
  cloudinary.js                Duplicate/unused Cloudinary configuration
init/
  data.js                      Sample listings
  index.js                     Local seed script; currently mismatches schema
public/
  css/style.css                Main page/listing styles
  css/rating.css               Star rating input/result styles
  js/map.js                    Map and marker creation
  js/script.js                 Browser-side Bootstrap form validation
views/
  layouts/boilerplate.ejs      Shared page layout
  includes/                    Navbar, flash, footer partials
  listings/                    Index, new, edit, show templates
  users/                       Signup and login templates
  error.ejs                    Shared error page
FINAL_ATLAS.md                 Existing learning/revision notes
listing.js                     Unused root-level legacy model file
package.json / package-lock.json
WANDERLUST_PORTFOLIO_HANDOFF.md This document
```

The active listing upload route imports `../cloudConfig.js` from `routes/listing.js`. `utils/cloudinary.js` is not imported by the application. The root-level `listing.js` is also not imported; the active model is `Models/listing.js`. The project tree inspected here has no separate `ClassRoom` directory.

## 5. Architecture and request flow

### Application and middleware order

`app.js` loads dotenv before importing route/controller modules when `NODE_ENV !== "production"`. It configures EJS/ejs-mate, URL-encoded form parsing, method override, static assets, Mongo-backed sessions, connect-flash, Passport initialization/session, then shared template locals (`success`, `error`, `currUser`). It mounts listing, nested review, and user routers, followed by the 404 catch-all and final error renderer.

The route middleware order matters. For example, listing update runs login check → listing ID format check → owner check (which queries MongoDB) → Multer → Joi validation → controller. Review deletion runs login check → listing ID check → review ID check → review-author check (which queries MongoDB) → controller. The ID guards avoid Mongoose casting malformed URL IDs.

### MVC and data flow

- **Routes** declare method/path and middleware composition.
- **Controllers** query/update models and choose render/redirect responses.
- **Models** define persisted document shape and references.
- **EJS** renders HTML on the server. There is no SPA or frontend API layer.
- **Mongoose** reads and writes MongoDB Atlas using `ATLASDB_URL`.

Typical listing creation: browser multipart form → `POST /listings` → login middleware → Multer writes image to Cloudinary → Joi validation → controller geocodes the location → controller creates a Listing with image metadata, GeoJSON coordinates, and current user owner ID → MongoDB save → flash message → redirect.

Typical review creation: review form → URL-encoded POST → login and Joi validation → controller loads listing → saves a Review with current user as author → appends the review ID to the listing → saves listing → flash and redirect.

## 6. Routes, models, and implemented features

### Route-to-controller map

| Method + path | Middleware / handler | Purpose |
|---|---|---|
| GET `/` | `app.js` | Redirects to `/listings` |
| GET `/listings` | `listingController.index` | Search, category filtering, listing index |
| GET `/listings/new` | `isLoggedIn`, `renderNewForm` | New listing form |
| POST `/listings` | `isLoggedIn`, Multer, `validateListing`, `createListing` | Upload and create listing |
| GET `/listings/:id` | `validateListingId`, `showListing` | Listing details, populated owner/reviews, map data |
| GET `/listings/:id/edit` | `isLoggedIn`, ID check, `isOwner`, `editListing` | Edit form |
| PUT `/listings/:id` | `isLoggedIn`, ID check, `isOwner`, Multer, Joi, `updateListing` | Update listing and optionally replace image |
| DELETE `/listings/:id` | `isLoggedIn`, ID check, `isOwner`, `deleteListing` | Delete listing |
| POST `/listings/:id/reviews` | `isLoggedIn`, listing ID check, Joi, `createReview` | Add review |
| DELETE `/listings/:id/reviews/:reviewId` | `isLoggedIn`, both ID checks, `isReviewAuthor`, `deleteReview` | Delete own review |
| GET/POST `/signup` | `renderSignupForm` / `signup` | Register and log in a user |
| GET/POST `/login` | `renderLoginForm`; `saveRedirectUrl`, Passport, `login` | Login and return to saved URL or listings |
| GET `/logout` | `logout` | Log out and redirect to listings |

### Models and relationships

- **Listing** (`Models/listing.js`): title, description, image `{ url, filename }`, price, category, location, country, required GeoJSON Point geometry, owner User ObjectId, and Review ObjectId array. A `findOneAndDelete` post-hook deletes associated Review documents. It does not delete Cloudinary assets.
- **Review** (`Models/reviews.js`): comment, rating constrained to 1–5 in Mongoose, `createdAt` defaulted with the `Date.now` function, and author User ObjectId. There is no automatic `updatedAt` field.
- **User** (`Models/user.js`): unique required username/email and `passport-local-mongoose` plugin configured to use username. The plugin supplies salt/hash-based password helpers; raw passwords are passed to registration/authentication and are not stored as plain text by this code.

The listing stores review IDs; each review stores its author ID. Listing detail uses Mongoose `populate` for owner and review authors. Users have no reverse listing/review arrays in the inspected schema.

### Feature behavior

- **Search:** `GET /listings?q=...`; controller trims the query, escapes regex metacharacters, then case-insensitively searches title, description, location, and country. Empty searches show the ordinary listing set; no matches show an explanatory message.
- **Categories:** fixed options are defined in `schema.js`, stored on listings, and rendered as links in `views/listings/index.ejs`. “Trending” is a category label, **not** a popularity algorithm. The current query also includes old listings with no category in that category. Search and category filters can be combined.
- **Listing CRUD:** create requires an uploaded file in the route validation and controller. Edit does not require a replacement file; controller only changes image fields if a file arrives. Update geocodes a changed location and saves coordinates only after a result is found. Listing edit/delete require the current owner.
- **Reviews/ratings:** review request fields pass Joi validation; user is assigned as author. Detail page displays review author/comment/rating. Deletion requires authorship and that the review be associated with the listing. The delete button is rendered for all reviews, but unauthorized deletion is rejected server-side.
- **Authentication:** Passport local strategy and `passport-local-mongoose`; signup uses `User.register` and `req.login`; login uses Passport; logout uses `req.logout`. `isLoggedIn`, `isOwner`, and `isReviewAuthor` enforce access.
- **Sessions/flash:** `express-session` with `connect-mongo` uses the same Atlas URL as Mongoose. `connect-flash` messages are copied to shared EJS locals in `app.js` and rendered by `views/includes/flash.ejs`.
- **Malformed and missing IDs:** current `validateListingId`/`validateReviewId` middleware checks 24 hexadecimal characters and passes 404 `ExpressError`s to the existing error handler. Valid-format IDs with no document are also handled as 404s by owner/author middleware and controllers.
- **Image upload:** file input only; the app does not accept a Pinterest page URL or general image URL in these forms. Multer uses Cloudinary storage. MongoDB stores Cloudinary URL/public ID metadata, not image bytes.
- **Map:** `createListing` forward-geocodes the location through Mapbox and stores `[longitude, latitude]` in GeoJSON. `updateListing` updates coordinates only when location text changes. `show.ejs` passes listing data/token to `public/js/map.js`, which creates a Mapbox map and marker. The map JS assumes geometry exists.
- **GST switch:** index page JavaScript shows/hides a `+18% GST` note. It does not compute tax or a tax-inclusive total; the label “Display total before taxes” is misleading.

## 7. Local setup and deployment

### Local setup

1. Install the Node version required by `package.json` (`24.21.0`).
2. From the project root, run `npm ci` to install the lockfile versions.
3. Create a local `.env` with the variable names below and valid account credentials/tokens. `.gitignore` excludes `.env`; never commit or share its values.
4. Start the app from the project root with `node app.js`. There is no `start` script in `package.json`; `npm start` is not configured. The `test` script is only a failing placeholder.

Environment names verified from the current source and local `.env` key names (values intentionally omitted):

- `ATLASDB_URL`
- `SESSION_SECRET`
- `CLOUD_NAME`
- `CLOUD_API_KEY`
- `CLOUD_API_SECRET`
- `MAP_KEY`

`NODE_ENV` controls whether `dotenv` is loaded; it is not one of the six application credentials above. The current server code does not read `PORT`.

### External services and Render

- **MongoDB Atlas:** application data and `connect-mongo` sessions use `ATLASDB_URL`.
- **Cloudinary:** `cloudConfig.js` configures the SDK and Multer storage from the three Cloudinary variables.
- **Mapbox:** `@mapbox/mapbox-sdk` uses `MAP_KEY` for forward geocoding; the same value is rendered into `show.ejs` for browser Mapbox GL JS.
- **CDNs:** Bootstrap, Font Awesome, and Mapbox GL CSS/JS are loaded by the shared EJS layout.

The project has been associated with the Render URL `https://wanderlust-mh1t.onrender.com` in prior project context. The current deployed commit and current live behavior have not been verified here. Do not claim the staged/local changes are deployed. The app hard-codes `app.listen(8080)` rather than reading `process.env.PORT`; confirm Render’s port configuration or update this before relying on portable deployment behavior. Production secrets must be entered in Render’s environment settings because dotenv loading is skipped in production. No Render configuration file was found in the current project tree.

## 8. Known limitations and security/reliability risks

These are source-based findings or explicit uncertainties, not claims that a live exploit/outage was reproduced.

### High priority

1. **Potential stored XSS in map title:** `show.ejs` embeds `JSON.stringify(listing)` into a script using unescaped EJS output, then `public/js/map.js` interpolates user-controlled `listing.title` into `Popup.setHTML`. A malicious title may break out of the script context or be interpreted as popup HTML. Escape JSON for the HTML script context and render popup text as text rather than HTML before public use.
2. **Mapbox token is browser-visible:** `show.ejs` emits `MAP_KEY` to the browser while server geocoding also uses it. Use a public browser token with appropriate URL/scope restrictions; do not expose a secret-scoped token. The actual token value was not inspected or included here.
3. **Database startup race:** `app.js` calls `main()` without awaiting it, then calls `app.listen(8080)` independently. The server may accept requests even when Atlas connection fails; the failure is only logged. Recent user-provided output showed this condition and subsequent session/template errors.
4. **Seed script/schema mismatch:** `init/index.js` deletes all local listings, then inserts sample data lacking `geometry`, while `Models/listing.js` requires geometry. It is destructive and currently likely to fail validation. Do not run against production.
5. **Cloudinary allowed-format uncertainty:** active `cloudConfig.js` passes `allowedFormats` (camel case), whereas the Cloudinary SDK/API option is named `allowed_formats`. The adapter forwards upload params; the active spelling may not enforce a format restriction. Verify/fix it before claiming server-side format enforcement. The unused `utils/cloudinary.js` uses the snake-case spelling but is not active.

### Other relevant issues

- **Stale post-login redirect:** `saveRedirectUrl` copies `req.session.redirectUrl` to `res.locals.redirectUrl` but does not clear the session value. A later login may reuse an old destination.
- **Search scalability:** query fields are searched using case-insensitive regex and all matches are loaded at once. There is no pagination or search index. Regex characters are escaped, but data growth will increase query/render cost.
- **Map data assumption:** `map.js` dereferences `listing.geometry.coordinates` without checking geometry. Legacy/incomplete listings can break the map.
- **Session security:** cookie sets `httpOnly` and `maxAge`, but not `secure` or `sameSite`; `app.js` does not configure proxy trust. Production HTTPS behavior should be reviewed.
- **CSRF/logout:** no CSRF protection was found; logout is a GET route.
- **Error disclosure:** the error handler renders `err.message` to users. Database/provider detail may leak; production errors should be logged privately and presented generically.
- **Upload constraints and cleanup:** Multer has no explicit file-size `limits`. Old/replaced/deleted Cloudinary assets are not cleaned up. The form’s `accept="image/*"` is client-side guidance, not server validation.
- **Auth redirect message:** `isLoggedIn` uses a listing-specific flash message for protected review routes too.
- **HTML and UI polish:** several templates include a nested `<body>` despite the layout already defining one; signup/login inputs repeat `id` attributes. GST label does not match its behavior. Footer links/icons do not have complete corresponding content/routes in this source.
- **Unneeded files/dependencies:** `cookie-parser` is installed but unused. `utils/cloudinary.js` and the root-level `listing.js` duplicate/legacy files are not active imports.
- **No automated checks:** no actual test suite, pagination, monitoring setup, booking, payments, or upload lifecycle cleanup was found.

## 9. Portfolio presentation

### Accurate short answers

**What is WanderLust?**  
A server-rendered accommodation listing app where users can discover stays through search/category filters, create listings, upload images, view geocoded locations on a map, and leave reviews.

**What technologies did you use?**  
Node.js, Express 5, EJS/ejs-mate, MongoDB Atlas/Mongoose, Passport local authentication, express-session/connect-mongo/connect-flash, Multer with Cloudinary storage, Joi, Mapbox geocoding/GL JS, Bootstrap, and Font Awesome.

**What are its most impressive features?**  
The connected flow from authenticated listing creation through image upload, geocoding, MongoDB persistence, owner-controlled editing/deletion, and review authoring; plus search and combined category filtering.

**What technical challenges did you solve?**  
Organizing routes/controllers/models, preserving login redirects, enforcing ownership and review authorship, handling multipart Cloudinary uploads, validating inputs, maintaining listing/review references, handling malformed IDs as 404s, and synchronizing map coordinates after a location edit.

**What did you learn?**  
How middleware order affects requests, how Passport uses sessions, how Mongoose references/populate connect documents, how to validate request bodies, and how external services fit into an Express request flow.

**Why showcase it?**  
It demonstrates an end-to-end full-stack learning project with authentication, authorization, CRUD, user-generated content, external storage/geocoding, search, and server-rendered UI. Present the feature status honestly and don’t imply production readiness or verified deployment for untested behavior.

### Five LinkedIn highlights

1. Built a full-stack accommodation listing app with Express, EJS, MongoDB Atlas, and Mongoose.
2. Implemented Passport local authentication with MongoDB-backed sessions.
3. Protected listing edits/deletes by owner and review deletion by author.
4. Added Cloudinary-backed image uploads and optional image replacement on edit.
5. Added destination search, category filtering, and Mapbox geocoding with coordinate updates.

## 10. Interview questions grounded in this implementation

1. **How does `GET /listings` render a page?**  
   `app.js` mounts `listingRouter` at `/listings`; its GET `/` calls `listingController.index`. That controller builds a query from `q` and `category`, queries `Listing`, and renders `views/listings/index.ejs`.

2. **Why are routes and controllers separate?**  
   Routes define URL/method and middleware order; controllers perform database/service work and choose a response. For example, route composition is in `routes/listing.js`, while `createListing` is in `controllers/listings.js`.

3. **How are passwords stored?**  
   Signup calls `User.register` from passport-local-mongoose. The plugin manages password salt/hash fields and authentication helpers; this controller does not store the raw password as a user field.

4. **How does Passport persist login across requests?**  
   Express session middleware runs before `passport.session()`. Passport serializes a user identifier into the session and deserializes it into `req.user` on later requests.

5. **How does protected listing creation work?**  
   The route checks login, lets Multer upload the required file to Cloudinary, validates request data with Joi, then calls `createListing` to geocode and save the listing.

6. **What is authentication versus authorization here?**  
   Passport establishes the logged-in user. `isOwner` and `isReviewAuthor` decide whether that user can change a specific listing or review.

7. **How does login return to a protected destination?**  
   `isLoggedIn` saves `req.originalUrl` in the session. `saveRedirectUrl` copies it to locals before Passport authenticates; `users.login` redirects there or to `/listings`. The session value is not currently cleared, which is a stale-redirect risk.

8. **Why use `mergeParams: true` on the review router?**  
   The parent mount includes `/listings/:id/reviews`; `mergeParams` makes that listing ID available inside review handlers along with `:reviewId`.

9. **How are listings, reviews, and users related?**  
   Listings store Review ObjectIds and an owner User ObjectId. Reviews store an author User ObjectId. The listing detail controller populates those references for EJS display.

10. **How does review deletion work?**  
    `isReviewAuthor` checks the review author against the logged-in user. The controller verifies the review belongs to the requested listing, pulls the reference, deletes the Review, and redirects.

11. **What does Multer do?**  
    It parses multipart form data and passes the file to the configured Cloudinary storage engine. The controller stores the returned URL and public ID metadata in the Listing, not binary image data.

12. **What does the app store for listing images?**  
    An image object with `url` and `filename` (Cloudinary public ID). Editing without a new file leaves the existing image fields untouched.

13. **How are map coordinates created and updated?**  
    Listing create forward-geocodes its location and stores GeoJSON `[longitude, latitude]`. Update repeats geocoding only when the location text changes, and rejects a no-result response before saving coordinates.

14. **Why use Joi and Mongoose validation?**  
    Joi validates untrusted HTTP request bodies before controller writes. Mongoose defines the persisted document schema and validates model writes. They protect different boundaries.

15. **What would you improve before production?**  
    Fix the potential XSS path and verify Mapbox token restrictions; make startup wait for MongoDB; resolve Cloudinary format-option uncertainty; fix the seed data/schema mismatch; configure Render’s port and secure session settings; add CSRF protection, tests, pagination, and Cloudinary asset cleanup.

## 11. Current Git state and inspection limits

At this review, the current branch is `fix/wanderlust-functional-features` and HEAD is `201bec6` (`Improve WanderLust functionality`). The worktree has staged application changes in `controllers/listings.js`, `middleware.js`, `routes/listing.js`, `routes/review.js`, `views/includes/flash.ejs`, and `views/includes/navbar.ejs`. The handoff document is untracked. These changes are **not represented by the HEAD commit**; this document does not claim they are committed or deployed.

The local source, package manifest/lockfile, installed top-level dependency tree, templates/assets, and environment-variable names were inspected. No secret values were copied into this document. Not verified: current Render commit/runtime logs, current live database contents, current deployed environment settings, stable Atlas connectivity, live signup/login behavior, marker rendering in a browser, or whether the staged source changes have been deployed. Manual tests listed above are owner-reported and local only.
