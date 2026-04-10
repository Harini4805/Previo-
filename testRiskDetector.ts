import { EchoLocustRiskDetector, SensorData } from './src/riskDetector';

const detector = new EchoLocustRiskDetector(5);

const testData: SensorData[] = [
  // Normal / Low Risk reading
  { heartRate: 80, spO2: 98, temperature: 36.5 },
  // Moderate Risk reading
  { heartRate: 110, spO2: 92, temperature: 38 },
  // Spike 1
  { heartRate: 125, spO2: 88, temperature: 39.5 },
  // Spike 2
  { heartRate: 130, spO2: 87, temperature: 39.2 },
  // Reset back to Normal
  { heartRate: 90, spO2: 96, temperature: 37 },
  // 5 Consecutive High Risks
  { heartRate: 121, spO2: 89, temperature: 39.1 }, // 1
  { heartRate: 125, spO2: 88, temperature: 39.5 }, // 2
  { heartRate: 130, spO2: 87, temperature: 39.2 }, // 3
  { heartRate: 135, spO2: 85, temperature: 40.0 }, // 4
  { heartRate: 140, spO2: 84, temperature: 40.2 }, // 5 - CONFIRMED
  // Continued High Risk
  { heartRate: 142, spO2: 83, temperature: 40.5 }, // 6 - still CONFIRMED
];

console.log('Testing Echo Locust Risk Detection Algorithm...\n');

testData.forEach((data, index) => {
  const result = detector.processReading(data);
  console.log(`Reading ${index + 1}: HR=${data.heartRate}, SpO2=${data.spO2}, Temp=${data.temperature}`);
  console.log(`Risk Status: ${result.status}\n`);
});
