require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const initData = require("./data.js");
const mongoose = require("mongoose");
const Listing = require("../Models/listing.js");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");

const Mongo_URL = 'mongodb://127.0.0.1:27017/wanderLust';

const initDB = async () => {
    try {
        if (!process.env.MAP_KEY) {
            throw new Error("MAP_KEY is required to geocode the sample listings.");
        }

        await mongoose.connect(Mongo_URL);
        console.log("connected to DB");

        const geocodingClient = mbxGeocoding({ accessToken: process.env.MAP_KEY });
        const listingsWithGeometry = [];

        // Resolve and validate every location before replacing existing listings.
        for (const listing of initData.data) {
            const response = await geocodingClient.forwardGeocode({
                query: `${listing.location}, ${listing.country}`,
                limit: 1,
            }).send();

            const feature = response.body.features?.[0];
            const coordinates = feature?.geometry?.coordinates;
            const validCoordinates = Array.isArray(coordinates)
                && coordinates.length === 2
                && Number.isFinite(coordinates[0])
                && Number.isFinite(coordinates[1])
                && Math.abs(coordinates[0]) <= 180
                && Math.abs(coordinates[1]) <= 90;

            if (feature?.geometry?.type !== "Point" || !validCoordinates) {
                throw new Error(`Could not find valid coordinates for ${listing.location}, ${listing.country}. Existing listings were not deleted.`);
            }

            listingsWithGeometry.push({
                ...listing,
                geometry: {
                    type: "Point",
                    coordinates,
                },
                owner: "6b129d07da573dab1fd4176f",
            });
        }

        await Listing.deleteMany({});
        await Listing.insertMany(listingsWithGeometry);
        console.log("Data was initialized");
    } catch (err) {
        console.error(err);
        process.exitCode = 1;
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
};

initDB();
