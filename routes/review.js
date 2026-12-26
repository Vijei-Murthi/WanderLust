const express = require("express");
const wrapAsync = require("../utils/wrapAsync.js");
const{validateReview, isLoggedIn, isReviewAuthor, validateListingId, validateReviewId} = require("../middleware.js");
const reviewController = require("../controllers/reviews.js");

// Keep the listing ID supplied by the parent route available in this router.
const router = express.Router({ mergeParams: true });

// Save a review and add its reference to the parent listing.
router.post("/", isLoggedIn, validateListingId, validateReview, wrapAsync(reviewController.createReview));

// Remove the review reference from the listing, then delete the review document.
router.delete("/:reviewId", isLoggedIn, validateListingId, validateReviewId, isReviewAuthor, wrapAsync(reviewController.deleteReview));

module.exports = router;
