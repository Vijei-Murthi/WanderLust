const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema({
    title: { 
        type: String,
        required: true
    },
    description: String,
    image: {
        type: String,
        set: (v) =>
            v === "" ?
                  "https://images.search.yahoo.com/search/images;_ylt=A2RTAEFO7tVq9wIAvhuJzbkF;_ylu=Y29sbwNhcC1zb3V0aGVhc3QtMQRwb3MDMzAEdnRpZAMEc2VjA3Ny?fr=mcafee&p=goa&imgurl=https%3A%2F%2Ftravelogyindia.b-cdn.net%2Fstorage%2Fapp%2Fitinerary%2F263%2Fsouth-india-with-goa.jpeg"
                  : v,
                  
    },
    price: Number,
    location: String,
    country: String,
});

const Listing = mongoose.model("Listing", listingSchema);

modules.export = Listing;