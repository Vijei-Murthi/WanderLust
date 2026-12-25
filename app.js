if(process.env.NODE_ENV !== "production"){
    require('dotenv').config();
}

const express = require("express");
const app = express();
if (process.env.NODE_ENV === "production") {
    // Render terminates HTTPS before forwarding requests to this app.
    app.set("trust proxy", 1);
}
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./Models/user.js");

const DB_URL = process.env.ATLASDB_URL;

main().then((res)=>{
    console.log("connected to DB");
})
.catch(err => console.log(err));

async function main() {
  await mongoose.connect(DB_URL);
}

// Configure EJS, parse form data, support method overrides, and serve static files.
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({extended: true}));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "/public")));

// Store sessions in MongoDB so they persist across server restarts.
const store = MongoStore.create({
    mongoUrl: DB_URL,
    crypto: { secret: process.env.SESSION_SECRET },
    touchAfter: 24 * 60 * 60 // time period in seconds
});

// Configure sessions and flash messages.
app.use(session({
    store,
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 24 * 7
    }
}));

    app.use(flash()); 

// Configure Passport for user authentication.
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy({ usernameField: "username" }, User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser()); 

// Make flash messages available to all templates.
app.use((req, res, next)=>{
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user;
    next();
});


// Handle listing and review routes in their own router.
app.use("/listings", listingRouter);

app.use("/listings/:id/reviews", reviewRouter);

app.use("/", userRouter);

// Home page.
app.get("/",(req,res)=>{
     res.redirect("/listings");
});

// Handle requests that do not match any route.
app.all("/{*splat}", (req, res, next) => {
    next(new ExpressError(404, "Page not found!"));
});

// Render a consistent error page for errors passed through the middleware chain.
app.use((err, req, res, next)=>{
    let {statusCode = 500, message = "Something Went Wrong"} = err;
    res.status(statusCode).render("error.ejs", { message });
  //  res.status(statusCode).send(message);
})

// Start the server.
const PORT = process.env.PORT || 8080;
app.listen(PORT, "0.0.0.0", ()=>{
    console.log(`listening on port ${PORT}`);
})
