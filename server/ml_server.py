import requests
import numpy as np
import joblib
from scipy.fft import fft
import time
import threading
from flask import Flask, jsonify
from flask_cors import CORS

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Global variable to store the latest diagnosis
latest_diagnosis = {
    "motion": "UNKNOWN",
    "risk": "LOW",
    "parkinson_prob": 0,
    "stroke_prob": 0,
    "reasons": [],
    "hr": 0,
    "spo2": 0,
    "temp": 0,
    "updated_at": None
}

try:
    model = joblib.load("parkinson_rf_locust.pkl")
    scaler = joblib.load("scaler.pkl")
    selected_features = joblib.load("selected_features.pkl")
    MODEL_LOADED = True
except Exception as e:
    print("Warning: Could not load ML models. Ensure .pkl files are in the identical directory.", e)
    MODEL_LOADED = False

ESP32_IP = "http://10.137.32.141/data"
window_size = 20
buffer = []

def extract_features(window):
    features = []

    for row in window:
        row['acc_mag'] = np.sqrt(row['ax']**2 + row['ay']**2 + row['az']**2)
        row['gyro_mag'] = np.sqrt(row['gx']**2 + row['gy']**2 + row['gz']**2)

    cols = ['ax','ay','az','gx','gy','gz','acc_mag','gyro_mag']

    for col in cols:
        data = [float(row[col]) for row in window]

        features.extend([
            np.mean(data),
            np.std(data),
            np.max(data),
            np.min(data),
            np.max(np.abs(fft(data)))
        ])

    return np.array(features)

def stroke_risk(spo2, temp):
    risk = 0
    reasons = []

    if spo2 < 92:
        risk += 40
        reasons.append("Low oxygen level")

    if temp > 38:
        risk += 30
        reasons.append("High body temperature")

    return min(risk,100), reasons

def sensor_loop():
    global buffer, latest_diagnosis
    while True:
        try:
            data = requests.get(ESP32_IP, timeout=5).json()
            buffer.append(data)

            if len(buffer) >= window_size:
                if MODEL_LOADED:
                    features = extract_features(buffer)
                    features = scaler.transform(features.reshape(1,-1))
                    features = features[:, selected_features]

                    pred = model.predict(features)[0]
                    prob = model.predict_proba(features)[0]
                    prob_dict = dict(zip(model.classes_, prob))

                    parkinson_prob = prob_dict.get("tremor", 0) * 100
                else:
                    pred = "unknown"
                    parkinson_prob = 0

                stroke_prob, stroke_reason = stroke_risk(data['spo2'], data['bodyTemp'])

                motion = pred.upper()

                if parkinson_prob > 70 or stroke_prob > 60:
                    risk = "HIGH"
                elif parkinson_prob > 40:
                    risk = "MODERATE"
                else:
                    risk = "LOW"

                reasons = []
                if pred == "tremor":
                    reasons.append("Abnormal tremor detected")
                    reasons.append("Unstable motion pattern")
                reasons.extend(stroke_reason)
                
                # Update global state
                latest_diagnosis = {
                    "motion": motion,
                    "risk": risk,
                    "parkinson_prob": round(parkinson_prob, 2),
                    "stroke_prob": round(stroke_prob, 2),
                    "reasons": reasons,
                    "hr": data.get('heartRate', 0),
                    "spo2": data.get('spo2', 0),
                    "temp": data.get('bodyTemp', 0),
                    "updated_at": time.time()
                }

                # Push to MongoDB via your Node.js Backend API
                try:
                    import datetime
                    now = datetime.datetime.now()
                    record_payload = {
                        "type": "diagnosis",
                        "message": f"AI Risk: {risk} (Motion: {motion})",
                        "date": now.strftime("%Y-%m-%d"),
                        "time": now.strftime("%H:%M:%S"),
                        "heartRate": latest_diagnosis["hr"],
                        "spo2": latest_diagnosis["spo2"],
                        "bodyTemp": latest_diagnosis["temp"],
                        "parkinson_prob": latest_diagnosis["parkinson_prob"],
                        "stroke_prob": latest_diagnosis["stroke_prob"],
                        "reasons": ", ".join(reasons)
                    }
                    requests.post("http://127.0.0.1:5000/api/records", json=record_payload, timeout=2)
                except Exception as db_err:
                    print("Could not push to MongoDB Node backend:", db_err)

                buffer = [] # Reset buffer

            time.sleep(0.2)
        except Exception as e:
            print("Sensor Loop Error:", e)
            time.sleep(1)

@app.route('/api/diagnosis', methods=['GET'])
def get_diagnosis():
    return jsonify(latest_diagnosis)

if __name__ == '__main__':
    # Start the background thread to pull sensor data
    thread = threading.Thread(target=sensor_loop, daemon=True)
    thread.start()
    
    # Run the Flask app
    app.run(host='0.0.0.0', port=5001)
