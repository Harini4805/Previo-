require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const Profile = require('./models/Profile');
const Record = require('./models/Record');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/vitalguard';

// Connect to MongoDB
mongoose.connect(MONGO_URI)
  .then(() => console.log(`Connected to MongoDB at ${MONGO_URI}`))
  .catch(err => console.error('MongoDB connection error:', err));

// Initial Profile Seed Logic (Create default profile if DB is empty)
const initializeDB = async () => {
  const count = await Profile.countDocuments();
  if (count === 0) {
    await Profile.create({
      name: "Sarah Jenkins",
      bloodGroup: "O+",
      phone: "+1 (555) 9876",
      locationAccess: true,
      medicalConditions: ["Hypertension", "Type 2 Diabetes"],
      allergies: ["Penicillin", "Peanuts"],
      medicines: ["Lisinopril 10mg", "Metformin 500mg"]
    });
    console.log("Seeded default User Profile.");
  }
};
initializeDB();

// --- Profile Routes ---
app.get('/api/profile', async (req, res) => {
  try {
    const profile = await Profile.findOne();
    res.json(profile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/profile', async (req, res) => {
  try {
    let profile = await Profile.findOne();
    if (profile) {
      profile.set(req.body);
      await profile.save();
    } else {
      profile = await Profile.create(req.body);
    }
    res.json(profile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Records Routes ---
app.get('/api/records', async (req, res) => {
  try {
    const records = await Record.find().sort({ createdAt: 1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/records', async (req, res) => {
  try {
    const newRecord = await Record.create(req.body);
    res.status(201).json(newRecord);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Emergency Twilio Alert Routes ---
app.post('/api/alert', async (req, res) => {
  try {
    const { message } = req.body;
    const profile = await Profile.findOne();
    const contact = profile?.phone || '+1234567890';
    
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      console.warn(`\n🚨 [TWILIO SIMULATION] Emergency detected!`);
      console.warn(`🚨 Calling Primary Contact (${contact}): "${message}"`);
      return res.status(200).json({ status: 'simulated', message: 'Tokens missing. Simulating call.' });
    }

    const twilio = require('twilio');
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    
    await client.messages.create({
      body: `VitalGuard Emergency Alert: ${message}. Checking on Patient ${profile?.name}.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: contact
    });

    await client.calls.create({
      twiml: `<Response><Say>Vital Guard Emergency Alert. Patient ${profile?.name} is experiencing critical vitals. ${message}. Please check immediately.</Say></Response>`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: contact
    });

    res.status(200).json({ status: 'success', message: 'Alerts sent to ' + contact });
  } catch (error) {
    console.error('Twilio Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/proxy/esp', async (req, res) => {
  const { ip } = req.query;
  if (!ip) return res.status(400).json({ error: 'IP is required' });
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(`http://${ip}/data`, { signal: controller.signal });
    clearTimeout(timeoutId);
    
    if (response.ok) {
      const data = await response.json();
      res.json(data);
    } else {
      res.status(response.status).json({ error: 'Device error' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to connect to ESP32' });
  }
});

app.listen(PORT, () => {
  console.log(`VitalGuard Backend running on port ${PORT}`);
});
