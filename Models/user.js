const mongoose = require('mongoose');
const Schema = mongoose.Schema;
// This package exposes its plugin as the default export in the installed version.
const passportLocalMongoose = require('passport-local-mongoose').default;

// Define the user schema with an email login identifier.
const userSchema = new Schema({
  email: { type: String, required: true, unique: true },
  username: { type: String, required: true, unique: true },
});

// Use username as the login identifier. The plugin adds authentication methods
// and stores password hashes/salts; the raw password is passed to User.register().
userSchema.plugin(passportLocalMongoose, { usernameField: 'username' });

module.exports = mongoose.model('User', userSchema);
