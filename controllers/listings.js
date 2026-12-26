const Listing = require("../Models/listing.js");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const ExpressError = require("../utils/ExpressError.js");
const { listingCategories } = require("../schema.js");
const mapKey = process.env.MAP_KEY;
const geocodingClient = mbxGeocoding({ accessToken: mapKey });

module.exports.index = async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const selectedCategory = listingCategories.includes(req.query.category)
        ? req.query.category
        : "";
    const filters = [];

    if (selectedCategory === "Trending") {
        // Older listings without a category remain visible in the Trending filter.
        filters.push({ $or: [
            { category: "Trending" },
            { category: { $exists: false } },
            { category: null },
            { category: "" },
        ] });
    } else if (selectedCategory) {
        filters.push({ category: selectedCategory });
    }

    if (q) {
        const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const search = new RegExp(safeQ, "i");
        filters.push({ $or: [
            { title: search },
            { description: search },
            { location: search },
            { country: search },
        ] });
    }

    const query = filters.length ? { $and: filters } : {};
    const allListings = await Listing.find(query);
    res.render("./listings/index.ejs", { allListings, q, selectedCategory, listingCategories });
};

module.exports.renderNewForm = (req, res) => {
    res.render("./listings/new.ejs", { listingCategories });
};

module.exports.showListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id).populate({ path: "reviews", populate: { path: "author" }, }).populate("owner");
    if(!listing){
        throw new ExpressError(404, "Listing not found");
    }
    console.log(listing);
    res.render("./listings/show.ejs", { listing });
};

module.exports.createListing = async (req, res) => {
    if (!req.file) {
        throw new ExpressError(400, "Please upload an image for the listing.");
    }

    const response = await geocodingClient.forwardGeocode({
        query: req.body.listing.location,
        limit: 1,
    }).send();

    if (!response.body.features.length) {
        throw new ExpressError(400, "Could not find that listing location. Please enter a more specific place.");
    }

    const newListing = new Listing(req.body.listing);
    newListing.image = { url: req.file.path, filename: req.file.filename };
    newListing.geometry = {
        type: "Point",
        coordinates: response.body.features[0].geometry.coordinates
    };
    newListing.owner = req.user._id; // Set the owner of the listing to the currently logged-in user.
    await newListing.save();
    req.flash("success", "Successfully created a new listing!");
    res.redirect("/listings");
};

module.exports.editListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if(!listing){
        throw new ExpressError(404, "Listing not found");
    }

    let OriginalImageUrl = listing.image.url;
    OriginalImageUrl = OriginalImageUrl.replace("/upload", "/upload/w_250");
    res.render("./listings/edit.ejs", { listing, OriginalImageUrl, listingCategories });
};

module.exports.updateListing = async (req, res) => {
    if (!req.body.listing) {
        throw new ExpressError(400, "Send Valid Data for listing");
    }

    const { id } = req.params;

    const listing = await Listing.findById(id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }

    const listingData = { ...req.body.listing };
    if (req.file) {
        listingData.image = { filename: req.file.filename, url: req.file.path };
    }

    if (listingData.location !== listing.location) {
        const response = await geocodingClient.forwardGeocode({
            query: listingData.location,
            limit: 1,
        }).send();

        if (!response.body.features.length) {
            throw new ExpressError(400, "Could not find that listing location. Please enter a more specific place.");
        }

        listingData.geometry = {
            type: "Point",
            coordinates: response.body.features[0].geometry.coordinates,
        };
    }

    await Listing.findByIdAndUpdate(id, listingData, { runValidators: true });

    req.flash("success", "Successfully updated the listing!");
    res.redirect(`/listings/${id}`);
};

module.exports.deleteListing = async (req, res) => {
    const { id } = req.params;
    const deletedListing = await Listing.findByIdAndDelete(id);
    if (!deletedListing) {
        throw new ExpressError(404, "Listing not found");
    }
    req.flash("success", "Successfully deleted the listing!");
    res.redirect("/listings");
};
