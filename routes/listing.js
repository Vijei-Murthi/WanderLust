const express = require("express");
const wrapAsync = require("../utils/wrapAsync.js");
const {isLoggedIn, isOwner, validateListing, validateListingId} = require("../middleware.js");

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
router.get("/:id/edit", isLoggedIn, validateListingId, isOwner, wrapAsync(listingController.editListing));


router.route("/:id")
.put(isLoggedIn, validateListingId, isOwner, upload.single("listing[image]"), validateListing, wrapAsync(listingController.updateListing))
.delete(isLoggedIn, validateListingId, isOwner, wrapAsync(listingController.deleteListing))
.get(validateListingId, wrapAsync(listingController.showListing));

module.exports = router;
