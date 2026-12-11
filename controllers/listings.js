const Listing = require("../Models/listing.js");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapKey = process.env.MAP_KEY;
const geocodingClient = mbxGeocoding({ accessToken: mapKey });

module.exports.index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render("./listings/index.ejs", { allListings });
};

module.exports.renderNewForm = (req, res) => {
    res.render("./listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id).populate({ path: "reviews", populate: { path: "author" }, }).populate("owner");
    if(!listing){
        req.flash("error", "Listing not found");
        return res.redirect("/listings");
    }
    console.log(listing);
    res.render("./listings/show.ejs", { listing });
};

module.exports.createListing = async (req, res) => {
    // const listingData = {
    //     ...req.body.listing,
    //     image: {
    //         filename: req.file?.filename,
    //         url: req.file?.path || req.body.listing.image?.url,
    //     },
    // };

    // const imageUrl = listingData.image.url?.trim();
    // if (imageUrl) {
    //     listingData.image.url = imageUrl;
    // } else {
    //     // Let the Mongoose schema apply its default image URL.
    //     delete listingData.image.url;
    // }

  let response = await geocodingClient.forwardGeocode({
  query: req.body.listing.location,
  limit: 1
})
  .send();
    
    let url = req.file.path;
    let filename = req.file.filename;

    const newListing = new Listing(req.body.listing);
    newListing.image = { url, filename }; // Set the image URL and filename from the uploaded file.
    newListing.geometry = {
        type: "Point",
        coordinates: response.body.features[0].geometry.coordinates
    };
    newListing.owner = req.user._id; // Set the owner of the listing to the currently logged-in user.
   let NewListing = await newListing.save();
   console.log(NewListing);
    req.flash("success", "Successfully created a new listing!");
    res.redirect("/listings");
};

module.exports.editListing = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    if(!listing){
        req.flash("error", "Listing not found");
        return res.redirect("/listings");
    }

    let OriginalImageUrl = listing.image.url;
    OriginalImageUrl = OriginalImageUrl.replace("/upload", "/upload/w_250");
    res.render("./listings/edit.ejs", { listing, OriginalImageUrl });
};

module.exports.updateListing = async (req, res) => {
    if (!req.body.listing) {
        throw new ExpressError(400, "Send Valid Data for listing");
    }

    const { id } = req.params;

    const listingData = { ...req.body.listing };
    if (req.file) {
        listingData.image = { filename: req.file.filename, url: req.file.path };
    }

    await Listing.findByIdAndUpdate(id, listingData);

    req.flash("success", "Successfully updated the listing!");
    res.redirect(`/listings/${id}`);
};

module.exports.deleteListing = async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Successfully deleted the listing!");
    res.redirect("/listings");
};
