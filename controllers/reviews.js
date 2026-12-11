const Listing = require("../Models/listing.js");
const Review = require("../Models/reviews.js");
const ExpressError = require("../utils/ExpressError.js");

// Create a review, associate it with its author, and attach it to the listing.
module.exports.createReview = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }

    const newReview = new Review(req.body.review);
    newReview.author = req.user._id;

    await newReview.save();
    listing.reviews.push(newReview._id);
    await listing.save();

    req.flash("success", "Successfully created a new review!");
    res.redirect(`/listings/${id}`);
};

// Remove a review reference from its listing, then delete the review document.
module.exports.deleteReview = async (req, res) => {
    const { id, reviewId } = req.params;

    const listing = await Listing.findById(id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }

    const reviewBelongsToListing = listing.reviews.some((review) => review.equals(reviewId));
    if (!reviewBelongsToListing) {
        throw new ExpressError(404, "Review not found for this listing");
    }

    await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
    await Review.findByIdAndDelete(reviewId);

    req.flash("success", "Successfully deleted the review!");
    res.redirect(`/listings/${id}`);
};
