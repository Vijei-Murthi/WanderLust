const initData = require("./data.js");
const mongoose = require("mongoose");
const Listing = require("../Models/listing.js");

const Mongo_URL = 'mongodb://127.0.0.1:27017/wanderLust';

main().then((res)=>{
    console.log("connected to DB");
})
.catch(err => console.log(err));

async function main() {
  await mongoose.connect(Mongo_URL);
}

const initDB = async () =>{
    await Listing.deleteMany({});
    initData.data = initData.data.map((obj) => ({
        ...obj,
        owner: "6b129d07da573dab1fd4176f"
    }));
    await Listing.insertMany(initData.data);
    console.log("Data was initialized");
}

initDB();
