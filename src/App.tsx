import React from 'react';
import { AlertTriangle, User, History, Activity, Settings, Heart, Thermometer, Wind, Home, Download, Phone, ChevronDown, ChevronUp, Calendar, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Gauge } from './components/Gauge';
import { HealthTips } from './components/HealthTips';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from './utils';

// Types
interface HealthData {
  heartRate: number;
  spo2: number;
  bodyTemp: number;
  roomTemp: number;
  humidity: number;
}

interface HealthRecord {
  id: string;
  date: string;
  time: string;
  type?: string;
  message?: string;
  heartRate?: number;
  spo2?: number;
  bodyTemp?: number;
  roomTemp?: number;
}

interface Thresholds {
  hrNormalMax: number;
  hrCriticalMax: number;
  spo2NormalMin: number;
  spo2CriticalMin: number;
}

const DEFAULT_THRESHOLDS: Thresholds = {
  hrNormalMax: 100,
  hrCriticalMax: 120,
  spo2NormalMin: 95,
  spo2CriticalMin: 92,
};

const INITIAL_RECORDS: HealthRecord[] = [
  { id: '1', date: '2026-03-09', time: '08:00', heartRate: 72, spo2: 98, bodyTemp: 36.6, roomTemp: 24.5 },
  { id: '2', date: '2026-03-09', time: '12:00', heartRate: 75, spo2: 97, bodyTemp: 36.7, roomTemp: 25.1 },
  { id: '3', date: '2026-03-09', time: '16:00', heartRate: 82, spo2: 98, bodyTemp: 36.8, roomTemp: 25.5 },
  { id: '4', date: '2026-03-10', time: '08:00', heartRate: 78, spo2: 99, bodyTemp: 36.5, roomTemp: 24.2 },
  { id: '5', date: '2026-03-10', time: '12:00', heartRate: 85, spo2: 96, bodyTemp: 36.9, roomTemp: 25.8 },
];

interface UserProfile {
  name: string;
  bloodGroup: string;
  phone: string;
  locationAccess: boolean;
  medicalConditions: string[];
  allergies: string[];
  medicines: string[];
}

const INITIAL_PROFILE: UserProfile = {
  name: "Sarah Jenkins",
  bloodGroup: "O+",
  phone: "+1 (555) 9876",
  locationAccess: true,
  medicalConditions: ["Hypertension", "Type 2 Diabetes"],
  allergies: ["Penicillin", "Peanuts"],
  medicines: ["Lisinopril 10mg", "Metformin 500mg"],
};

export default function App() {
  const [activeTab, setActiveTab] = React.useState<'monitor' | 'records' | 'profile'>('monitor');
  const [healthData, setHealthData] = React.useState<HealthData>({
    heartRate: 81.7,
    spo2: 94,
    bodyTemp: 36.5,
    roomTemp: 25,
    humidity: 45
  });
  const [isAlerting, setIsAlerting] = React.useState(false);
  const [alertSeverity, setAlertSeverity] = React.useState<'none' | 'warning' | 'critical'>('none');
  const [alertMessage, setAlertMessage] = React.useState('');
  const [records, setRecords] = React.useState<HealthRecord[]>(INITIAL_RECORDS);
  const [profile, setProfile] = React.useState<UserProfile>(INITIAL_PROFILE);
  const [location, setLocation] = React.useState<{ lat: number | null; lng: number | null }>({ lat: null, lng: null });
  const [isRecordModalOpen, setIsRecordModalOpen] = React.useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = React.useState(false);
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [thresholds] = React.useState<Thresholds>(DEFAULT_THRESHOLDS);
  const [locustPheromoneLevel, setLocustPheromoneLevel] = React.useState(0);
  const [aiDiagnosis, setAiDiagnosis] = React.useState<any>(null);

  // Records Search Range and Expansion
  const [filterStartDate, setFilterStartDate] = React.useState('');
  const [filterEndDate, setFilterEndDate] = React.useState('');
  const [expandedDate, setExpandedDate] = React.useState<string | null>(null);

  // Hardware Connection State
  const [isConnected, setIsConnected] = React.useState(false);
  const [isConnecting, setIsConnecting] = React.useState(false);
  const [espIp, setEspIp] = React.useState('10.137.32.141');  //IP address of the ESP32
  const [hasInitialConnectionStated, setHasInitialConnectionStated] = React.useState(false);

  // Connection Event Tracker
  React.useEffect(() => {
    if (!hasInitialConnectionStated && !isConnected) return;
    setHasInitialConnectionStated(true);

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-CA');
    const timeStr = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    fetch('http://10.137.32.188:5000/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: Math.random().toString(36).substr(2, 9),
        type: isConnected ? 'connection_established' : 'connection_lost',
        message: isConnected ? 'Hardware Connected' : 'Hardware Disconnected',
        date: dateStr,
        time: timeStr
      })
    })
      .then(res => res.json())
      .then(data => setRecords(prev => [...prev, data]))
      .catch(e => console.error('Failed to log connection event:', e));
  }, [isConnected]);


  // MongoDB Initial Fetch
  React.useEffect(() => {
    fetch('http://10.137.32.188:5000/api/profile')
      .then(res => res.json())
      .then(data => { if (data) setProfile(data); })
      .catch(err => console.error('MongoDB Profile Fetch Error:', err));

    fetch('http://10.137.32.188:5000/api/records')
      .then(res => res.json())
      .then(data => { if (Array.isArray(data) && data.length) setRecords(data); })
      .catch(err => console.error('MongoDB Records Fetch Error:', err));
  }, []);

  const handleSaveProfile = async (updatedProfile: Partial<UserProfile>) => {
    try {
      const resp = await fetch('http://10.137.32.188:5000/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProfile)
      });
      if (!resp.ok) {
        throw new Error('Server returned ' + resp.status);
      }
      const data = await resp.json();
      setProfile(data);
      setIsProfileModalOpen(false);
    } catch (e) {
      console.error('Failed to save profile to MongoDB:', e);
      alert('Failed to save profile. Please ensure the backend server is running on port 5000.');
    }
  };

  const handleDownloadRecords = () => {
    const headers = ['Date', 'Time', 'Type', 'Message', 'Heart Rate (BPM)', 'SpO2 (%)', 'Body Temp (°C)', 'Room Temp (°C)'];
    const csvRows = records.map(r => [
      r.date,
      r.time,
      r.type || 'vitals',
      r.message || '',
      r.heartRate || '',
      r.spo2 || '',
      r.bodyTemp || '',
      r.roomTemp || ''
    ].join(','));

    const csvContent = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `health_records_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(`http://10.137.32.188:5000/api/proxy/esp?ip=${espIp}`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (response.ok) {
        setIsConnected(true);
      } else {
        setIsConnected(false);
        alert("Received error from device.");
      }
    } catch (e) {
      console.error(e);
      setIsConnected(false);
      alert("Failed to connect. The ESP32 took too long to respond, or the IP is incorrect.");
    } finally {
      setIsConnecting(false);
    }
  };

  // Fetch IoT Data from ESP32 or fallback to simulation
  React.useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (isConnected) {
      interval = setInterval(async () => {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);

          const response = await fetch(`http://10.137.32.188:5000/api/proxy/esp?ip=${espIp}`, { signal: controller.signal });
          clearTimeout(timeoutId);

          if (response.ok) {
            const data = await response.json();
            setHealthData(prev => ({
              ...prev,
              heartRate: data.heartRate !== undefined ? Number(data.heartRate) : prev.heartRate,
              spo2: data.spo2 !== undefined ? Number(data.spo2) : prev.spo2,
              bodyTemp: data.bodyTemp !== undefined ? Number(data.bodyTemp) : prev.bodyTemp,
              roomTemp: data.roomTemp !== undefined ? Number(data.roomTemp) : prev.roomTemp,
              humidity: data.humidity !== undefined ? Number(data.humidity) : prev.humidity
            }));

            if (data.heartRate > 0) {
              const now = new Date();
              fetch('http://10.137.32.188:5000/api/records', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  id: Math.random().toString(36).substr(2, 9),
                  date: now.toLocaleDateString('en-CA'),
                  time: now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
                  type: 'vitals',
                  message: 'Automated Hardware Reading',
                  heartRate: data.heartRate,
                  spo2: data.spo2,
                  bodyTemp: data.bodyTemp,
                  roomTemp: data.roomTemp
                })
              })
                .then(r => r.json())
                .then(saved => setRecords(prev => [...prev, saved]))
                .catch(e => console.error('Failed to log hardware reading:', e));
            }
          }

          // Poll ML Diagnosis
          try {
            const aiResponse = await fetch('http://localhost:5001/api/diagnosis');
            if (aiResponse.ok) {
              const aiData = await aiResponse.json();
              if (aiData.updated_at) {
                setAiDiagnosis(aiData);
              }
            }
          } catch (e) {
            console.warn('ML Diagnosis server not reachable');
            setAiDiagnosis(null);
          }

        } catch (error) {
          console.warn('Hardware fetch failed. Keeping connection open & retrying next cycle...');
          // Intentionally NOT disconnecting here per user request!
        }
      }, 4000);
    } else {
      // Hardware disconnected: Do NOT simulate physics, stay at 0
      interval = setInterval(() => {
        setHealthData(prev => ({
          ...prev,
          heartRate: 0,
          spo2: 0,
          bodyTemp: 0,
          roomTemp: 0,
          humidity: 0
        }));
      }, 3000);
    }

    const filteredRecords = records.filter(record => {
      if (filterStartDate && record.date < filterStartDate) return false;
      if (filterEndDate && record.date > filterEndDate) return false;
      return true;
    });

    const groupedRecords = filteredRecords.reduce((acc, record) => {
      if (!acc[record.date]) acc[record.date] = [];
      acc[record.date].push(record);
      return acc;
    }, {} as Record<string, HealthRecord[]>);

    const sortedDates = Object.keys(groupedRecords).sort((a, b) =>
      sortOrder === 'desc' ? b.localeCompare(a) : a.localeCompare(b)
    );

    return () => clearInterval(interval);
  }, [isConnected, espIp]);

  // Geolocation Tracking
  React.useEffect(() => {
    if (profile.locationAccess && "geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          // Gracefully handle geolocation errors without noisy console errors
          const errorMessages: Record<number, string> = {
            1: "Permission denied",
            2: "Position unavailable",
            3: "Timeout"
          };
          console.warn(`Geolocation notice: ${errorMessages[error.code] || "Unknown error"}`);
        },
        { enableHighAccuracy: true }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [profile.locationAccess]);

  // Audible Alerts Logic
  const playAlertSound = React.useCallback((type: 'warning' | 'critical') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (type === 'critical') {
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.5);
      } else {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.3);
      }
    } catch (e) {
      console.warn("Audio alert failed (likely browser policy):", e);
    }
  }, []);

  // Bio-Inspired Algorithm: Echo Locust Risk Monitoring
  React.useEffect(() => {
    // Only process if we have actual valid readings (ignore 0 baseline when disconnected)
    if (healthData.heartRate === 0 && healthData.spo2 === 0) return;

    // 1. Evaluate Current Sensor Data Risk Level
    const isCriticalSpO2 = healthData.spo2 < thresholds.spo2CriticalMin;
    const isCriticalHR = healthData.heartRate > thresholds.hrCriticalMax;
    const isAbnormalTemp = healthData.bodyTemp < 35.0 || healthData.bodyTemp > 39.0;

    // Warning thresholds
    const isWarningSpO2 = healthData.spo2 < thresholds.spo2NormalMin;
    const isWarningHR = healthData.heartRate > thresholds.hrNormalMax;

    let currentReadingRisk = 'LOW';
    if (isCriticalSpO2 || isCriticalHR || isAbnormalTemp) {
      currentReadingRisk = 'HIGH';
    } else if (isWarningSpO2 || isWarningHR) {
      currentReadingRisk = 'MODERATE';
    }

    // 2. Apply Locust Phase Transitions based on "Pheromones" (Consecutive readings)
    setLocustPheromoneLevel(prev => {
      let newPheromone = prev;

      if (currentReadingRisk === 'HIGH') {
        newPheromone = Math.min(prev + 1, 5); // Gregarious accumulation
      } else if (currentReadingRisk === 'MODERATE') {
        newPheromone = Math.max(0, prev - 1); // Slow dissipation
      } else {
        newPheromone = 0; // Rapid dissipation in Solitary phase
      }

      // 3. Status Classification & Alerting
      if (newPheromone >= 5) {
        // SWARM PHASE (CONFIRMED HIGH RISK)
        if (alertSeverity !== 'critical') {
          setIsAlerting(true);
          setAlertSeverity('critical');
          setAlertMessage(`SWARM PHASE (CONFIRMED HIGH RISK): Critical metrics sustained for 5 consecutive readings. High Stroke Risk! Emergency protocols activated.`);
          playAlertSound('critical');
        }
      } else if (newPheromone > 0) {
        // GREGARIOUS PHASE (MODERATE/HIGH RISK GATHERING)
        setIsAlerting(true);
        setAlertSeverity('warning');
        setAlertMessage(`GREGARIOUS PHASE: Critical reading detected (Level ${newPheromone}/5). Monitoring closely to prevent false alarms...`);
        if (prev === 0) playAlertSound('warning'); // Play sound on initial transition
      } else if (currentReadingRisk === 'MODERATE') {
        // SOLITARY PHASE WITH MINOR WARNING
        if (alertSeverity === 'none') {
          setIsAlerting(true);
          setAlertSeverity('warning');
          setAlertMessage(`SOLITARY PHASE: Vitals moderately outside normal range. Continuing observation.`);
          playAlertSound('warning');
        }
      } else {
        // SOLITARY PHASE (LOW RISK)
        setIsAlerting(false);
        setAlertSeverity('none');
      }

      return newPheromone;
    });
  }, [healthData, alertSeverity, thresholds, playAlertSound]);

  const handleSaveRecord = async (record: Omit<HealthRecord, 'id'>) => {
    try {
      const resp = await fetch('http://10.137.32.188:5000/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...record, id: Math.random().toString(36).substr(2, 9) })
      });
      const data = await resp.json();
      setRecords(prev => [...prev, data]);
      setIsRecordModalOpen(false);
    } catch (e) {
      console.error('Failed to save record to MongoDB:', e);
    }
  };

  const sortedRecords = [...records].sort((a, b) => {
    const dateA = new Date(`${a.date} ${a.time}`).getTime();
    const dateB = new Date(`${b.date} ${b.time}`).getTime();
    return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
  });





  const filteredRecords = records.filter(record => {
    if (filterStartDate && record.date < filterStartDate) return false;
    if (filterEndDate && record.date > filterEndDate) return false;
    return true;
  });

  const groupedRecords = filteredRecords.reduce((acc, record) => {
    if (!acc[record.date]) acc[record.date] = [];
    acc[record.date].push(record);
    return acc;
  }, {} as Record<string, HealthRecord[]>);

  const sortedDates = Object.keys(groupedRecords).sort((a, b) =>
    sortOrder === 'desc' ? b.localeCompare(a) : a.localeCompare(b)
  );

  return (
    <div className="flex h-screen bg-[#0f1115] text-white overflow-hidden">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-[#1a1d23] border-r border-white/5">
        <div className="p-6 border-b border-white/5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <Activity className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight">VitalGuard</h1>
            <p className="text-[10px] text-white/40 uppercase tracking-widest">Live Monitoring</p>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <NavButton
            active={activeTab === 'monitor'}
            onClick={() => setActiveTab('monitor')}
            icon={<Activity className="w-5 h-5" />}
            label="Monitor"
            sidebar
          />
          <NavButton
            active={activeTab === 'records'}
            onClick={() => setActiveTab('records')}
            icon={<History className="w-5 h-5" />}
            label="Records"
            sidebar
          />
          <NavButton
            active={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
            icon={<User className="w-5 h-5" />}
            label="Profile"
            sidebar
          />
        </nav>
        <div className="p-4 border-t border-white/5 space-y-3">
          <button
            onClick={isConnected ? () => setIsConnected(false) : handleConnect}
            disabled={isConnecting}
            className={cn(
              "w-full py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-colors",
              isConnected ? "bg-red-500/20 text-red-500 hover:bg-red-500/30" : "bg-emerald-500/20 text-emerald-500 hover:bg-emerald-500/30"
            )}
          >
            {isConnecting ? 'Connecting...' : isConnected ? 'Disconnect' : 'Connect'}
          </button>

          <div className="flex items-center gap-2 px-1">
            <div className={cn("w-2 h-2 rounded-full", isConnected ? "bg-emerald-500 animate-pulse" : "bg-red-500")} />
            <span className={cn("text-[10px] font-mono uppercase tracking-widest", isConnected ? "text-emerald-500" : "text-red-500")}>
              {isConnected ? "Hardware Connected" : "Simulated"}
            </span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header for Mobile */}
        <header className="md:hidden bg-[#1a1d23] p-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight">VitalGuard</h1>
              <p className="text-[10px] text-white/40 uppercase tracking-widest">Live Monitoring</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={isConnected ? () => setIsConnected(false) : handleConnect}
              disabled={isConnecting}
              className={cn(
                "px-2 py-1 rounded text-[10px] font-bold uppercase",
                isConnected ? "bg-red-500/20 text-red-500" : "bg-emerald-500/20 text-emerald-500"
              )}
            >
              {isConnecting ? '...' : isConnected ? 'Disconnect' : 'Connect'}
            </button>
            <div className="flex items-center gap-1.5">
              <div className={cn("w-1.5 h-1.5 rounded-full", isConnected ? "bg-emerald-500 animate-pulse" : "bg-red-500")} />
              <span className={cn("text-[8px] font-mono", isConnected ? "text-emerald-500" : "text-red-500")}>
                {isConnected ? "HW CONNECTED" : "DISCONNECTED"}
              </span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-5xl mx-auto w-full">
            <AnimatePresence>
              {isAlerting && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mb-6 overflow-hidden"
                >
                  <div className={cn(
                    "p-4 rounded-xl border flex items-start gap-3",
                    alertMessage.includes('CRITICAL')
                      ? "bg-red-500/10 border-red-500/50 text-red-500"
                      : "bg-orange-500/10 border-orange-500/50 text-orange-500"
                  )}>
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider mb-1">Emergency Alert</p>
                      <p className="text-sm leading-tight">{alertMessage}</p>
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => console.log('Calling 108...')}
                          className="px-3 py-1.5 bg-red-500 text-white text-[10px] font-bold rounded-lg uppercase"
                        >
                          Call 108
                        </button>
                        <button
                          onClick={() => setIsAlerting(false)}
                          className="px-3 py-1.5 bg-white/10 text-white text-[10px] font-bold rounded-lg uppercase"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {activeTab === 'monitor' && (
                <motion.div
                  key="monitor"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  {/* Metrics Grid */}
                  
                  {/* Finger Placement Notification */}
                  {isConnected && healthData.heartRate === 0 && healthData.spo2 === 0 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-blue-500/10 border border-blue-500/50 rounded-xl p-4 flex items-center justify-center gap-3 text-blue-400 max-w-2xl mx-auto mb-6 shadow-[0_0_15px_rgba(59,130,246,0.2)]"
                    >
                      <div className="animate-bounce">
                        <User className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-sm font-bold tracking-wider uppercase">Sensors Ready</p>
                        <p className="text-xs">Please place your finger/hand properly on the sensors to begin reading.</p>
                      </div>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 max-w-2xl mx-auto">
                    {/* Central SpO2 Gauge */}
                    <div className="flex flex-col items-center justify-center py-6 relative bg-[#1a1d23] rounded-3xl border border-white/5 p-6">
                      <Gauge
                        label="SpO2 Level"
                        value={healthData.spo2}
                        max={100}
                        unit="%"
                        color={healthData.spo2 < 95 ? "#ff944d" : "#4d94ff"}
                        size={180}
                      />
                      {healthData.spo2 < 95 && (
                        <div className="absolute top-4 right-4 animate-[pulse_1s_infinite]">
                          <div className="bg-red-500 rounded-full p-1 shadow-[0_0_15px_rgba(239,68,68,0.5)]">
                            <AlertTriangle className="w-6 h-6 text-white" />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-center justify-center py-6 bg-[#1a1d23] rounded-3xl border border-white/5 p-6">
                      <Gauge
                        label="Heart Rate"
                        value={healthData.heartRate}
                        max={150}
                        unit="BPM"
                        color="#ff4d4d"
                        size={160}
                      />
                    </div>

                  </div>

                  {/* Secondary Metrics Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#1a1d23] rounded-2xl border border-white/5 p-4 flex flex-col items-center">
                      <Gauge
                        label="Body Temp"
                        value={healthData.bodyTemp}
                        max={42}
                        unit="°C"
                        color="#4dff88"
                        size={100}
                      />
                    </div>
                    <div className="bg-[#1a1d23] rounded-2xl border border-white/5 p-4 flex flex-col items-center">
                      <Gauge
                        label="Room Temp"
                        value={healthData.roomTemp}
                        max={50}
                        unit="°C"
                        color="#4d94ff"
                        size={100}
                      />
                    </div>
                    <div className="bg-[#1a1d23] rounded-2xl border border-white/5 p-4 flex flex-col items-center">
                      <Gauge
                        label="Humidity"
                        value={healthData.humidity}
                        max={100}
                        unit="%"
                        color="#ff944d"
                        size={100}
                      />
                    </div>
                  </div>

                  {/* AI Diagnosis Panel */}
                  {aiDiagnosis && (
                    <div className="bg-[#1a1d23] rounded-2xl border border-white/5 p-6 space-y-4">
                      <div className="flex items-center gap-2">
                        <Activity className="w-5 h-5 text-purple-400" />
                        <h3 className="text-sm font-bold uppercase tracking-widest text-white/80">Diagnosis: Parkinson & Stroke</h3>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5 text-center">
                          <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Risk Level</p>
                          <p className={cn("text-lg font-bold",
                            aiDiagnosis.risk === "HIGH" ? "text-red-500" :
                              aiDiagnosis.risk === "MODERATE" ? "text-orange-500" : "text-emerald-500"
                          )}>
                            {aiDiagnosis.risk}
                          </p>
                        </div>
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5 text-center">
                          <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Motion</p>
                          <p className="text-lg font-bold text-white/80">{aiDiagnosis.motion}</p>
                        </div>
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5 text-center">
                          <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Parkinson Prob</p>
                          <p className="text-lg font-bold text-blue-400">{aiDiagnosis.parkinson_prob}%</p>
                        </div>
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5 text-center">
                          <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Stroke Prob</p>
                          <p className="text-lg font-bold text-purple-400">{aiDiagnosis.stroke_prob}%</p>
                        </div>
                      </div>

                      {aiDiagnosis.reasons && aiDiagnosis.reasons.length > 0 && (
                        <div className="mt-4 bg-red-500/10 border border-red-500/20 p-4 rounded-xl">
                          <p className="text-[10px] text-red-400 font-bold uppercase tracking-widest mb-2">Detected Reasons:</p>
                          <ul className="list-disc list-inside text-xs text-white/80 space-y-1">
                            {aiDiagnosis.reasons.map((r: string, idx: number) => (
                              <li key={idx}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <HealthTips />
                </motion.div>
              )}

              {activeTab === 'records' && (
                <motion.div
                  key="records"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Historical Records</h3>
                    <div className="flex gap-3">
                      <button
                        onClick={handleDownloadRecords}
                        className="text-[10px] font-bold uppercase tracking-widest text-blue-400 flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        Download
                      </button>
                      <button
                        onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                        className="text-[10px] font-bold uppercase tracking-widest text-white/40 flex items-center gap-1"
                      >
                        <History className="w-3 h-3" />
                        {sortOrder === 'desc' ? 'Newest' : 'Oldest'}
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#1a1d23] p-4 rounded-2xl border border-white/5">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-4">Heart Rate Trend</h3>
                    <div className="h-48 w-full min-h-[192px]">
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                        <LineChart data={filteredRecords.sort((a, b) => new Date(`${a.date} ${a.time}`).getTime() - new Date(`${b.date} ${b.time}`).getTime())}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                          <XAxis
                            dataKey="time"
                            stroke="rgba(255,255,255,0.3)"
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            stroke="rgba(255,255,255,0.3)"
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            domain={[60, 100]}
                          />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1a1d23', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                            itemStyle={{ color: '#ff4d4d', fontSize: '12px' }}
                          />
                          <Line
                            type="monotone"
                            dataKey="heartRate"
                            stroke="#ff4d4d"
                            strokeWidth={2}
                            dot={{ fill: '#ff4d4d', r: 4 }}
                            activeDot={{ r: 6 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 bg-[#1a1d23] p-4 rounded-xl border border-white/5 mb-6">
                    <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
                      <Calendar className="w-4 h-4 text-white/40" />
                      <input
                        type="date"
                        value={filterStartDate}
                        onChange={(e) => setFilterStartDate(e.target.value)}
                        className="bg-transparent text-xs w-full text-white/60 focus:outline-none placeholder-white/20"
                        placeholder="Start Date"
                      />
                    </div>
                    <div className="flex items-center justify-center text-white/40 text-[10px] font-bold">TO</div>
                    <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
                      <Calendar className="w-4 h-4 text-white/40" />
                      <input
                        type="date"
                        value={filterEndDate}
                        onChange={(e) => setFilterEndDate(e.target.value)}
                        className="bg-transparent text-xs w-full text-white/60 focus:outline-none placeholder-white/20"
                        placeholder="End Date"
                      />
                    </div>
                    {(filterStartDate || filterEndDate) && (
                      <button
                        onClick={() => { setFilterStartDate(''); setFilterEndDate(''); }}
                        className="px-3 py-2 bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors text-xs font-bold uppercase tracking-widest rounded-lg"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {sortedDates.length === 0 ? (
                      <div className="p-8 text-center text-white/40 text-xs font-bold uppercase tracking-widest">
                        No records found in this range.
                      </div>
                    ) : (
                      sortedDates.map((dateStr) => (
                        <div key={dateStr} className="bg-[#1a1d23] rounded-xl border border-white/5 overflow-hidden transition-all duration-300">
                          <button
                            onClick={() => setExpandedDate(expandedDate === dateStr ? null : dateStr)}
                            className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <History className="w-4 h-4 text-white/40" />
                              <p className="text-sm font-bold tracking-wider">{dateStr}</p>
                              <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-white/60 font-medium">
                                {groupedRecords[dateStr].length} Entry(s)
                              </span>
                            </div>
                            {expandedDate === dateStr ? (
                              <ChevronUp className="w-5 h-5 text-white/40" />
                            ) : (
                              <ChevronDown className="w-5 h-5 text-white/40" />
                            )}
                          </button>

                          <AnimatePresence>
                            {expandedDate === dateStr && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="bg-black/20"
                              >
                                <div className="p-4 space-y-3 border-t border-white/5">
                                  {groupedRecords[dateStr]
                                    .sort((a, b) => sortOrder === 'desc' ? b.time.localeCompare(a.time) : a.time.localeCompare(b.time))
                                    .map((record) => (
                                      record.type === 'connection_established' || record.type === 'connection_lost' ? (
                                        <div key={record.id} className="bg-[#1a1d23] p-3 rounded-lg border border-white/5 flex items-center justify-between">
                                          <div className="flex items-center gap-3">
                                            <div className={cn("w-2 h-2 rounded-full", record.type === 'connection_established' ? "bg-emerald-500" : "bg-red-500")} />
                                            <p className="text-sm font-bold text-white/80">{record.message}</p>
                                          </div>
                                          <span className="text-[10px] text-white/40 uppercase tracking-widest bg-white/5 px-2 py-1 rounded">
                                            TIME: {record.time}
                                          </span>
                                        </div>
                                      ) : (
                                        <div key={record.id} className="bg-[#1a1d23] p-3 rounded-lg border border-white/5 space-y-3">
                                          <div className="flex items-center justify-between border-b border-white/5 pb-2">
                                            <p className="text-[10px] text-white/40 uppercase tracking-widest bg-white/5 px-2 py-1 rounded">
                                              Time: {record.time}
                                            </p>
                                            <div className="text-right">
                                              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">
                                                Stable
                                              </span>
                                            </div>
                                          </div>
                                          <div className="grid grid-cols-3 gap-2">
                                            <div className="text-center">
                                              <p className="text-[8px] text-white/40 uppercase mb-1">Heart (BPM)</p>
                                              <p className="text-sm font-mono font-bold text-red-400">{record.heartRate}</p>
                                            </div>
                                            <div className="text-center border-x border-white/5">
                                              <p className="text-[8px] text-white/40 uppercase mb-1">SpO2 (%)</p>
                                              <p className="text-sm font-mono font-bold text-blue-400">{record.spo2}</p>
                                            </div>
                                            <div className="text-center">
                                              <p className="text-[8px] text-white/40 uppercase mb-1">Temp (°C)</p>
                                              <p className="text-sm font-mono font-bold text-emerald-400">{record.bodyTemp}</p>
                                            </div>
                                          </div>
                                        </div>
                                      )
                                    ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === 'profile' && (
                <motion.div
                  key="profile"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex flex-col items-center gap-4 py-4">
                    <div className="w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-emerald-500/50 flex items-center justify-center relative">
                      <User className="w-12 h-12 text-emerald-500" />
                      <div className="absolute bottom-0 right-0 w-6 h-6 bg-emerald-500 rounded-full border-4 border-[#0f1115] flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      </div>
                    </div>
                    <div className="text-center">
                      <h2 className="text-xl font-bold tracking-tight">{profile.name}</h2>
                      <p className="text-xs text-white/40 uppercase tracking-widest font-medium">Patient ID: #SG-8821</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#1a1d23] p-4 rounded-2xl border border-white/5">
                      <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Blood Group</p>
                      <p className="text-lg font-bold text-red-500">{profile.bloodGroup}</p>
                    </div>
                    <div className="bg-[#1a1d23] p-4 rounded-2xl border border-white/5">
                      <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Location Access</p>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <div className={cn("w-2 h-2 rounded-full", profile.locationAccess ? "bg-emerald-500" : "bg-red-500")} />
                          <p className="text-sm font-bold">{profile.locationAccess ? "Active" : "Disabled"}</p>
                        </div>
                        {profile.locationAccess && location.lat && (
                          <p className="text-[10px] font-mono text-white/30">
                            {location.lat.toFixed(6)}, {location.lng?.toFixed(6)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#1a1d23] p-5 rounded-2xl border border-white/5 space-y-4">
                    <div>
                      <h4 className="text-[10px] text-white/40 uppercase tracking-widest mb-2">Medical Conditions</h4>
                      <div className="flex flex-wrap gap-2">
                        {profile.medicalConditions.map((c, i) => (
                          <span key={i} className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-xs font-medium">{c}</span>
                        ))}
                      </div>
                    </div>
                    <div className="h-px bg-white/5" />
                    <div>
                      <h4 className="text-[10px] text-white/40 uppercase tracking-widest mb-2">Allergies</h4>
                      <div className="flex flex-wrap gap-2">
                        {profile.allergies.map((a, i) => (
                          <span key={i} className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs font-medium">{a}</span>
                        ))}
                      </div>
                    </div>
                    <div className="h-px bg-white/5" />
                    <div>
                      <h4 className="text-[10px] text-white/40 uppercase tracking-widest mb-2">Intake Medicines</h4>
                      <div className="space-y-2">
                        {profile.medicines.map((m, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span className="font-medium">{m}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#1a1d23] p-5 rounded-2xl border border-white/5">
                    <h4 className="text-[10px] text-white/40 uppercase tracking-widest mb-3">Contact Information</h4>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                        <Phone className="w-5 h-5 text-white/40" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">{profile.phone}</p>
                        <p className="text-[10px] text-white/40">Primary Contact Number</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsProfileModalOpen(true)}
                    className="w-full bg-white/5 border border-white/10 py-4 rounded-2xl flex items-center justify-center gap-2 text-white/60 hover:bg-white/10 transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-widest">Edit Medical History</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Edit Profile Modal */}
            <AnimatePresence>
              {isProfileModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-[#1a1d23] w-full max-w-md rounded-3xl border border-white/10 shadow-2xl overflow-hidden"
                  >
                    <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold">Edit Medical Profile</h3>
                        <button onClick={() => setIsProfileModalOpen(false)} className="text-white/40 hover:text-white">
                          <Settings className="w-5 h-5 rotate-45" />
                        </button>
                      </div>

                      <form onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        handleSaveProfile({
                          name: formData.get('name') as string,
                          phone: formData.get('phone') as string,
                          bloodGroup: formData.get('bloodGroup') as string,
                          medicalConditions: (formData.get('medicalConditions') as string).split(',').map(s => s.trim()).filter(Boolean),
                          allergies: (formData.get('allergies') as string).split(',').map(s => s.trim()).filter(Boolean),
                          medicines: (formData.get('medicines') as string).split(',').map(s => s.trim()).filter(Boolean),
                        });
                      }} className="space-y-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Full Name</label>
                          <input name="name" type="text" defaultValue={profile.name} required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Phone Number</label>
                            <input name="phone" type="text" defaultValue={profile.phone} required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Blood Group</label>
                            <input name="bloodGroup" type="text" defaultValue={profile.bloodGroup} required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Medical Conditions (Comma Separated)</label>
                          <textarea name="medicalConditions" defaultValue={profile.medicalConditions.join(', ')} rows={2} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs resize-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Allergies (Comma Separated)</label>
                          <textarea name="allergies" defaultValue={profile.allergies.join(', ')} rows={2} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs resize-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Intake Medicines (Comma Separated)</label>
                          <textarea name="medicines" defaultValue={profile.medicines.join(', ')} rows={2} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs resize-none" />
                        </div>
                        <div className="pt-4 flex gap-3">
                          <button type="button" onClick={() => setIsProfileModalOpen(false)} className="w-full bg-white/5 border border-white/10 text-white py-3 rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-white/10 transition-colors">
                            Cancel
                          </button>
                          <button type="submit" className="w-full bg-emerald-500 text-white py-3 rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-emerald-400 transition-colors">
                            Save Profile
                          </button>
                        </div>
                      </form>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Manual Record Modal */}
            <AnimatePresence>
              {isRecordModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-[#1a1d23] w-full max-w-sm rounded-3xl border border-white/10 shadow-2xl overflow-hidden"
                  >
                    <div className="p-6 space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold">Manual Entry</h3>
                        <button onClick={() => setIsRecordModalOpen(false)} className="text-white/40 hover:text-white">
                          <Settings className="w-5 h-5 rotate-45" />
                        </button>
                      </div>

                      <form onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        handleSaveRecord({
                          date: formData.get('date') as string,
                          time: formData.get('time') as string,
                          heartRate: Number(formData.get('heartRate')),
                          spo2: Number(formData.get('spo2')),
                          bodyTemp: Number(formData.get('bodyTemp')),
                          roomTemp: Number(formData.get('roomTemp'))
                        });
                      }} className="grid grid-cols-2 gap-4">
                        <div className="col-span-1 space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Date</label>
                          <input name="date" type="date" required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div className="col-span-1 space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Time</label>
                          <input name="time" type="time" required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">HR (BPM)</label>
                          <input name="heartRate" type="number" required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">SpO2 (%)</label>
                          <input name="spo2" type="number" required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Temp (°C)</label>
                          <input name="bodyTemp" type="number" step="0.1" required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">Room Temp (°C)</label>
                          <input name="roomTemp" type="number" step="0.1" required className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs" />
                        </div>
                        <div className="col-span-2 pt-4 flex gap-3">
                          <button type="button" onClick={() => setIsRecordModalOpen(false)} className="w-full bg-white/5 border border-white/10 text-white py-3 rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-white/10 transition-colors">
                            Cancel
                          </button>
                          <button type="submit" className="w-full bg-emerald-500 text-white py-3 rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-emerald-400 transition-colors">
                            Save Record
                          </button>
                        </div>
                      </form>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* Navigation Bar for Mobile */}
        <nav className="md:hidden absolute bottom-0 left-0 right-0 bg-[#1a1d23]/80 backdrop-blur-xl border-t border-white/5 p-2 flex items-center justify-around z-40">
          <NavButton
            active={activeTab === 'monitor'}
            onClick={() => setActiveTab('monitor')}
            icon={<Activity className="w-5 h-5" />}
            label="Monitor"
          />
          <NavButton
            active={activeTab === 'records'}
            onClick={() => setActiveTab('records')}
            icon={<History className="w-5 h-5" />}
            label="Records"
          />
          <NavButton
            active={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
            icon={<User className="w-5 h-5" />}
            label="Profile"
          />
        </nav>
      </div>
    </div>
  );
}

function NavButton({ active, onClick, icon, label, sidebar }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; sidebar?: boolean }) {
  if (sidebar) {
    return (
      <button
        onClick={onClick}
        className={cn(
          "flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all relative group",
          active ? "bg-emerald-500/10 text-emerald-500" : "text-white/40 hover:text-white/60 hover:bg-white/5"
        )}
      >
        <div className={cn(
          "transition-transform duration-300",
          active ? "scale-110" : "group-hover:scale-105"
        )}>
          {icon}
        </div>
        <span className="text-xs font-bold uppercase tracking-widest">{label}</span>
        {active && (
          <motion.div
            layoutId="sidebar-indicator"
            className="absolute left-0 w-1 h-6 bg-emerald-500 rounded-r-full"
          />
        )}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all",
        active ? "text-emerald-500" : "text-white/40 hover:text-white/60"
      )}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
      {active && (
        <motion.div
          layoutId="nav-indicator"
          className="w-1 h-1 rounded-full bg-emerald-500 absolute bottom-1"
        />
      )}
    </button>
  );
}
