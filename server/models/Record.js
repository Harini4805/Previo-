const mongoose = require('mongoose');

const RecordSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  type: { type: String, default: 'vitals' },
  message: { type: String },
  heartRate: { type: Number },
  spo2: { type: Number },
  bodyTemp: { type: Number },
  roomTemp: { type: Number }
}, { timestamps: true });

module.exports = mongoose.model('Record', RecordSchema);
