const mongoose = require('mongoose');

const ProfileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  bloodGroup: { type: String, required: true },
  phone: { type: String, required: true },
  locationAccess: { type: Boolean, default: true },
  medicalConditions: [{ type: String }],
  allergies: [{ type: String }],
  medicines: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Profile', ProfileSchema);
