const express = require("express");
const wrapAsync = require("../utils/wrapAsync.js");
const {isLoggedIn, isOwner, validateListing} = require("../middleware.js");

const listingController = require("../controllers/listings.js");
const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

const router = express.Router();

router
.route("/")
.get(wrapAsync(listingController.index))
//.post(validateListing, isLoggedIn, wrapAsync(listingController.createListing));
.post(isLoggedIn, upload.single("listing[image]"), validateListing, wrapAsync(listingController.createListing));


// Show the form for creating a listing.
router.get("/new", isLoggedIn, listingController.renderNewForm);


// Show the edit form.
router.get("/:id/edit", isLoggedIn, isOwner, wrapAsync(listingController.editListing));


router.route("/:id")
.put(isLoggedIn, isOwner, upload.single("listing[image]"), validateListing, wrapAsync(listingController.updateListing))
.delete(isLoggedIn, isOwner, wrapAsync(listingController.deleteListing))
.get(wrapAsync(listingController.showListing));

module.exports = router;
