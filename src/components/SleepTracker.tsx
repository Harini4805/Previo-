import React from 'react';
import { Moon, Bed, Clock, Star, ChevronRight, Watch, RefreshCw, Target, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { cn } from '../utils';

interface SleepRecord {
  id: string;
  date: string;
  duration: number;
  quality: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  deepSleep: number;
}

interface SleepTrackerProps {
  records: SleepRecord[];
  goal: number;
  onSetGoal: (goal: number) => void;
  onSync: () => void;
  isSyncing: boolean;
}

export const SleepTracker: React.FC<SleepTrackerProps> = ({ records, goal, onSetGoal, onSync, isSyncing }) => {
  const averageSleep = records.reduce((acc, curr) => acc + curr.duration, 0) / records.length;
  const averageDeepSleep = records.reduce((acc, curr) => acc + curr.deepSleep, 0) / records.length;
  
  const lastNight = records[records.length - 1];
  const progress = Math.min(100, (lastNight.duration / goal) * 100);

  const chartData = records.map(r => ({
    name: new Date(r.date).toLocaleDateString('en-US', { weekday: 'short' }),
    duration: r.duration,
    deep: r.deepSleep,
    fullDate: r.date
  }));

  return (
    <div className="space-y-6 pb-10">
      {/* Wearable Integration & Goal Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Watch className="w-4 h-4 text-emerald-500" />
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Wearable Sync</h3>
        </div>
        <button 
          onClick={onSync}
          disabled={isSyncing}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
            isSyncing ? "bg-emerald-500/20 text-emerald-500" : "bg-white/5 text-white/60 hover:bg-white/10"
          )}
        >
          <RefreshCw className={cn("w-3 h-3", isSyncing && "animate-spin")} />
          {isSyncing ? "Syncing..." : "Sync Device"}
        </button>
      </div>

      {/* Goal Progress Card */}
      <div className="bg-[#1a1d23] p-5 rounded-3xl border border-white/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Target className="w-20 h-20 text-emerald-500" />
        </div>
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Daily Sleep Goal</p>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-bold tracking-tight">{goal}</p>
                <p className="text-xs text-white/40 font-medium">hours / night</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-white/40 uppercase tracking-widest mb-1">Last Night</p>
              <p className="text-xl font-bold text-emerald-400">{lastNight.duration}h</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Progress</p>
              <p className="text-xs font-bold text-emerald-500">{progress.toFixed(0)}%</p>
            </div>
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.3)]"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            {[6, 7, 8, 9].map(h => (
              <button
                key={h}
                onClick={() => onSetGoal(h)}
                className={cn(
                  "flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all border",
                  goal === h 
                    ? "bg-emerald-500 border-emerald-500 text-white" 
                    : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                )}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sleep Trends Chart */}
      <div className="bg-[#1a1d23] p-5 rounded-3xl border border-white/5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Sleep Trends (7 Days)</h3>
          <div className="flex gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-[9px] text-white/40 uppercase font-bold">Total</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-[9px] text-white/40 uppercase font-bold">Deep</span>
            </div>
          </div>
        </div>
        
        <div className="h-48 w-full min-h-[192px]">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10, fontWeight: 600 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
              />
              <Tooltip 
                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                contentStyle={{ 
                  backgroundColor: '#1a1d23', 
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  fontSize: '10px'
                }}
              />
              <Bar dataKey="duration" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={12} />
              <Bar dataKey="deep" fill="#10b981" radius={[4, 4, 0, 0]} barSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#1a1d23] p-4 rounded-2xl border border-white/5">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-blue-400" />
            <p className="text-[10px] text-white/40 uppercase tracking-widest">Avg. Sleep</p>
          </div>
          <p className="text-2xl font-bold tracking-tight">{averageSleep.toFixed(1)}<span className="text-xs text-white/40 ml-1">hrs</span></p>
        </div>
        <div className="bg-[#1a1d23] p-4 rounded-2xl border border-white/5">
          <div className="flex items-center gap-2 mb-2">
            <Star className="w-4 h-4 text-emerald-400" />
            <p className="text-[10px] text-white/40 uppercase tracking-widest">Avg. Deep</p>
          </div>
          <p className="text-2xl font-bold tracking-tight">{averageDeepSleep.toFixed(1)}<span className="text-xs text-white/40 ml-1">hrs</span></p>
        </div>
      </div>

      {/* Sleep Log */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Recent Sleep Log</h3>
          {lastNight.duration >= goal && (
            <div className="flex items-center gap-1 text-emerald-500">
              <CheckCircle2 className="w-3 h-3" />
              <span className="text-[9px] font-bold uppercase">Goal Met</span>
            </div>
          )}
        </div>
        <div className="space-y-3">
          {records.slice().reverse().map((record) => (
            <motion.div 
              key={record.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-[#1a1d23] p-4 rounded-2xl border border-white/5 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                  <Moon className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-bold">{new Date(record.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest">{record.quality} Quality</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold">{record.duration}h</p>
                <p className="text-[10px] text-white/40 uppercase tracking-widest">{record.deepSleep}h deep</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Sleep Tips */}
      <div className="bg-blue-500/5 border border-blue-500/20 p-4 rounded-2xl space-y-3">
        <div className="flex items-center gap-2">
          <Bed className="w-4 h-4 text-blue-400" />
          <h4 className="text-xs font-bold uppercase tracking-widest text-blue-400">Sleep Hygiene Tips</h4>
        </div>
        <ul className="space-y-2">
          <li className="flex items-start gap-2">
            <ChevronRight className="w-3 h-3 text-blue-400 mt-1 shrink-0" />
            <p className="text-[11px] text-white/60">Maintain a consistent sleep schedule, even on weekends.</p>
          </li>
          <li className="flex items-start gap-2">
            <ChevronRight className="w-3 h-3 text-blue-400 mt-1 shrink-0" />
            <p className="text-[11px] text-white/60">Create a restful environment: dark, quiet, and cool.</p>
          </li>
          <li className="flex items-start gap-2">
            <ChevronRight className="w-3 h-3 text-blue-400 mt-1 shrink-0" />
            <p className="text-[11px] text-white/60">Limit blue light exposure from screens 1 hour before bed.</p>
          </li>
        </ul>
      </div>
    </div>
  );
};
