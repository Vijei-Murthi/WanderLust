# WanderLust — Final Atlas

Focused revision notes for the Express Router, cookies, sessions, flash messages, authentication, and authorization concepts studied from Sigma Batch. The notes keep only the concepts and code patterns that are useful to understand and revise.

## 1. Express Router

An Express Router is a small, mountable group of routes and middleware. It lets us split routes by resource instead of keeping every route in `app.js`.

```js
// app.js
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
```

Router paths are relative to the mount point. `router.get("/", ...)` in `routes/listing.js` handles `GET /listings`; `router.get("/:id", ...)` handles `GET /listings/:id`.

### Restructuring Listings

`routes/listing.js` owns listing routes: index, new form, create, show, edit, update, and delete. The mount prefix `/listings` in `app.js` combines with each router path to form the full URL.

### Restructuring Reviews

Reviews belong to a listing, so the app mounts their router at `/listings/:id/reviews`. The router uses:

```js
const router = express.Router({ mergeParams: true });
```

`mergeParams: true` lets the child router access the parent route’s `:id` through `req.params.id`. Without it, the review router would not receive the listing ID.

**Remember:** the mount path and router path are joined. Keep router paths relative; don’t repeat the entire mount prefix inside them.

## 2. Web Cookies

A cookie is a small value stored by the browser for a website. The server sends it in a `Set-Cookie` response header. On later matching requests, the browser sends it back in a `Cookie` request header. Cookie attributes control details such as lifetime, path, and browser access.

### Sending Cookies

```js
res.cookie("theme", "dark", {
  httpOnly: true,
  maxAge: 60 * 60 * 1000,
});
```

The browser stores the cookie after the response and sends it with later requests that match its scope. `httpOnly` prevents client-side JavaScript from reading it; `secure` limits it to HTTPS; `sameSite` affects cross-site requests.

### Cookie Parser

`cookie-parser` reads the incoming `Cookie` header and exposes parsed values on `req.cookies`:

```js
const cookieParser = require("cookie-parser");
app.use(cookieParser());
```

It does not create cookies; the server sends cookies with `res.cookie()`.

### Signed Cookies

Signing lets the server detect whether a cookie value was changed. It does **not** hide or encrypt the value.

```js
app.use(cookieParser(process.env.COOKIE_SECRET));
res.cookie("preference", "compact", { signed: true });
// Read it from req.signedCookies.preference
```

**Project status:** `cookie-parser` is in the dependencies, but the current main `app.js` does not use it for custom cookies. Express sessions manage their own session-ID cookie and do not require `cookie-parser`.

## 3. State and Express Sessions

HTTP is stateless by default: one request does not automatically remember another. A session lets the server keep information across requests. `express-session` stores the session data server-side and sends the browser a session-ID cookie. The browser returns that ID, allowing the server to find the session.

```js
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}));

req.session.name = "Vijei"; // store data
const name = req.session.name; // read it on a later request
```

### Session options to understand

- `secret`: signs the session-ID cookie so tampering can be detected.
- `resave`: whether to save an unchanged session again.
- `saveUninitialized`: whether to save a new session that has not been modified.
- `cookie`: browser-side settings for the session-ID cookie. `maxAge` is in milliseconds; `httpOnly`, `secure`, and `sameSite` control browser/security behavior.

The session cookie contains an identifier, not the session data itself. The current main app uses the default in-memory store, which is for development and loses session data when the server restarts. Its session secret is hard-coded; deployed apps should use a private environment-based secret and a persistent store.

## 4. Flash Messages and `res.locals`

`connect-flash` stores one-time messages in the session. A route sets a message, usually redirects, and the next request reads and consumes it.

```js
// Order matters: session must come before flash.
app.use(session(sessionOptions));
app.use(flash());

req.flash("success", "Successfully created a listing!");
res.redirect("/listings");
```

`res.locals` holds values available to EJS templates rendered during the current response. WanderLust exposes the flash queues and current user globally:

```js
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;
  next();
});
```

### Success and failure includes

`views/layouts/boilerplate.ejs` includes `views/includes/flash.ejs`, so pages using the shared layout can show messages without repeating markup. The include checks `success` and `error`; flash reads return arrays, and reading consumes the queued messages.

**Important order:** install `express-session` before `connect-flash`, and install both before routes that use `req.flash()`. The main app has this order. The current `ClassRoom/server.js` has flash before session, so that file’s middleware order is not a working pattern.

## 5. Authentication and Authorization

- **Authentication:** Who is making this request? Example: checking a username and password during login.
- **Authorization:** Is this authenticated user allowed to perform this action on this resource? Example: only a listing’s owner may edit it.

Being logged in does not mean a user owns every listing or review. Authorization must be checked on the server; hiding an Edit/Delete button in EJS is not access control.

### Passwords, hashing, and salting

Never store a raw password. A password-hashing function derives a stored value that can be checked later, but is not meant to be reversed like encryption. A random salt is added so identical passwords do not produce identical stored hashes and precomputed hash attacks are harder. A suitable password-hashing system also uses a deliberately expensive computation to slow guessing.

In this project, `passport-local-mongoose` handles password hashing and verification. `User.register(user, password)` accepts the raw password to create the stored credential fields; the app should not add a plaintext password field to the User schema.

## 6. Passport and the User Model

`Models/user.js` defines the user’s `username` and `email`, then adds the `passport-local-mongoose` plugin. The plugin supplies authentication methods and fields for the password hash and salt.

Passport Local checks credentials. Passport’s session support remembers the authenticated user between requests by serializing an identifier into the session and deserializing it on later requests as `req.user`.

```js
app.use(session(sessionOptions));
app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(
  { usernameField: "username" },
  User.authenticate()
));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());
```

The strategy’s `usernameField` must match the login form input name and the User plugin configuration. Session middleware must be installed before `passport.session()`.

## 7. Signup, Login, and Demo User

The signup **GET** route only displays `views/users/signup.ejs`. The signup **POST** route receives the submitted fields, creates a User, calls `User.register(user, password)`, then logs the new user in with `req.login(...)`.

The login **GET** route displays `views/users/login.ejs`. The login **POST** route uses `passport.authenticate("local", ...)` to check the submitted credentials and establish the session. The form’s field names must match the strategy and User model configuration.

The `/demouser` route is a development example, not a complete feature. In the current code it creates a user without a username even though the User schema requires one, and it reuses a fixed email. Those issues can make the route fail on validation or duplicate email.

## 8. WanderLust Patterns to Remember

- Listing creation assigns `newListing.owner = req.user._id`; review creation assigns `newReview.author = req.user._id`. Take identity from the authenticated session, not from a form field.
- `Listing.owner` and `Review.author` are references to User documents. `populate()` follows stored IDs; it does not create a missing reference.
- To display review authors, populate the nested reference: `.populate({ path: "reviews", populate: { path: "author" } })`.
- For login redirects, save the protected URL in the session, copy it to `res.locals` before Passport authenticates, then redirect to that saved local value after successful login.
