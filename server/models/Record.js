const mongoose = require('mongoose');

const RecordSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  heartRate: { type: Number, required: true },
  spo2: { type: Number, required: true },
  bodyTemp: { type: Number, required: true },
  roomTemp: { type: Number, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Record', RecordSchema);
