export type RiskLevel = 'LOW RISK' | 'MODERATE RISK' | 'HIGH RISK';
export type OutputStatus = 'LOW RISK' | 'MODERATE RISK' | 'MONITORING (POTENTIAL HIGH RISK)' | 'CONFIRMED HIGH RISK';

export interface SensorData {
  heartRate: number; // bpm
  spO2: number;      // %
  temperature: number; // °C
}

export interface RiskStatusOutput {
  status: OutputStatus;
  timestamp: string;
  data: SensorData;
}

export class EchoLocustRiskDetector {
  private highRiskCounter: number;
  private readonly threshold: number;

  constructor(threshold: number = 5) {
    this.highRiskCounter = 0;
    this.threshold = threshold;
  }

  /**
   * Determine the raw risk level for a single reading based on predefined thresholds.
   */
  private determineRawRisk(data: SensorData): RiskLevel {
    const { heartRate, spO2, temperature } = data;

    // HIGH RISK CONDITIONS (Any of these triggers HIGH RISK)
    if (heartRate > 120 || spO2 < 90 || temperature > 39) {
      return 'HIGH RISK';
    }

    // MODERATE RISK CONDITIONS (Any of these and NOT high risk triggers MODERATE RISK)
    if (
      (heartRate >= 100 && heartRate <= 120) ||
      (spO2 >= 90 && spO2 <= 94) ||
      (temperature >= 37.5 && temperature <= 39)
    ) {
      return 'MODERATE RISK';
    }

    // LOW RISK (Default if none of the above match, matching the specific ranges given)
    // Heart Rate < 100, SpO2 > 94, Temp 36-37.5
    return 'LOW RISK';
  }

  /**
   * Process incoming sensor data and apply the Echo Locust logic to handle spikes.
   */
  public processReading(data: SensorData): RiskStatusOutput {
    const rawRisk = this.determineRawRisk(data);

    if (rawRisk === 'HIGH RISK') {
      this.highRiskCounter += 1;
    } else {
      // Reset on LOW or MODERATE
      this.highRiskCounter = 0;
    }

    let finalStatus: OutputStatus;

    if (this.highRiskCounter >= this.threshold) {
      finalStatus = 'CONFIRMED HIGH RISK';
    } else {
      if (rawRisk === 'LOW RISK') {
        finalStatus = 'LOW RISK';
      } else if (rawRisk === 'MODERATE RISK') {
        finalStatus = 'MODERATE RISK';
      } else {
        // rawRisk is HIGH RISK but counter < threshold
        finalStatus = 'MONITORING (POTENTIAL HIGH RISK)';
      }
    }

    return {
      status: finalStatus,
      timestamp: new Date().toISOString(),
      data: { ...data }
    };
  }

  /**
   * Force reset the counter (useful for manual interventions or testing)
   */
  public reset(): void {
    this.highRiskCounter = 0;
  }
}
