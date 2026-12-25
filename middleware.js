const Listing = require("./Models/listing");
const Review = require("./Models/reviews");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema } = require("./schema.js");
const { reviewSchema } = require("./schema.js");

module.exports.isLoggedIn = function(req, res, next) {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.originalUrl;
        req.flash("error", "You must be signed in to create a listing.");

        return res.redirect("/login");
    }

    next();
};

module.exports.saveRedirectUrl = function(req, res, next) {
    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
}

// Reject malformed URL IDs before any route passes them to Mongoose.
module.exports.validateListingId = function(req, res, next) {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
        return next(new ExpressError(404, "Listing not found"));
    }
    next();
};

module.exports.validateReviewId = function(req, res, next) {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.reviewId)) {
        return next(new ExpressError(404, "Review not found"));
    }
    next();
};

module.exports.isOwner = async function(req, res, next) {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }

    if (!listing.owner || !listing.owner.equals(res.locals.currUser._id)) {
        req.flash("error", "You are not the owner of this listing. You cannot edit or delete it.");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.validateListing = (req, res, next) => {
    if (req.method === "POST" && !req.file) {
        throw new ExpressError(400, "Please upload an image for the listing.");
    }

    // Multer puts the uploaded file on req.file; Joi validates the listing body.
    // Add the uploaded URL to that body before validating the remaining fields.
    if (req.file) {
        req.body.listing = req.body.listing || {};
        req.body.listing.image = { url: req.file.path };
    }
    const { error } = listingSchema.validate(req.body);

    if (error) {
        const errMsg = error.details
            .map((el) => el.message)
            .join(", ");

        throw new ExpressError(400, errMsg);
    }

    next();
};

module.exports.validateReview = (req, res, next) => {
    const { error } = reviewSchema.validate(req.body);

    if (error) {
        const errMsg = error.details
            .map((detail) => detail.message)
            .join(", ");

        throw new ExpressError(400, errMsg);
    }

    next();
};

module.exports.isReviewAuthor = async function(req, res, next) {
    const { reviewId } = req.params;
    const review = await Review.findById(reviewId);
    if (!review) {
        throw new ExpressError(404, "Review not found");
    }

    if (!review.author || !review.author.equals(res.locals.currUser._id)) {
        req.flash("error", "You are not the author of this review. You cannot edit or delete it.");
        return res.redirect(`/listings/${req.params.id}`);
    }
    next();
};
