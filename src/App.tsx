import React, { useState, useEffect, useRef } from 'react';
import { 
  ComposedChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Area
} from 'recharts';
import { 
  Activity, 
  Volume2, 
  Zap, 
  Info, 
  Maximize2, 
  RefreshCw,
  Sliders
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---
interface DataPoint {
  time: number;
  raw: number;
  filtered: number;
}

// --- Constants ---
const MAX_DATA_POINTS = 60;
const SIMULATION_INTERVAL = 150; // Faster update for smoother feel

export default function App() {
  // --- State ---
  const [data, setData] = useState<DataPoint[]>([]);
  const [windowSize, setWindowSize] = useState(15); // 'k' for SMA (Optimized for lower lag)
  const [noiseLevel, setNoiseLevel] = useState(50); // Base noise amplitude
  const [isSimulating, setIsSimulating] = useState(true);
  const [rmsLoudness, setRmsLoudness] = useState(0);
  
  // --- Refs ---
  const dataRef = useRef<DataPoint[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // --- Simulation Logic ---
  useEffect(() => {
    if (isSimulating) {
      timerRef.current = setInterval(() => {
        const now = Date.now();
        
        // Generate raw analog-like waves with high-frequency noise
        const t = now / 1000;
        const analogWave = Math.sin(t * 2.5) * 12 + Math.sin(t * 4.8) * 6; 
        const highFreqNoise = (Math.random() - 0.5) * 30; 
        
        const rawNoise = Math.max(0, Math.min(100, 
          noiseLevel + analogWave + highFreqNoise
        ));

        // Update data history
        const newDataPoint: DataPoint = {
          time: now,
          raw: rawNoise,
          filtered: 0 
        };

        const updatedHistory = [...dataRef.current, newDataPoint].slice(-MAX_DATA_POINTS);
        
        // Apply SMA Filter
        const k = Math.min(windowSize, updatedHistory.length);
        const lastKPoints = updatedHistory.slice(-k);
        const sma = lastKPoints.reduce((sum, p) => sum + p.raw, 0) / k;
        
        newDataPoint.filtered = sma;
        
        // Calculate RMS Loudness
        const rms = Math.sqrt(
          lastKPoints.reduce((sum, p) => sum + Math.pow(p.raw, 2), 0) / k
        );
        
        setRmsLoudness(rms);
        dataRef.current = updatedHistory;
        setData([...updatedHistory]);
      }, SIMULATION_INTERVAL);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isSimulating, windowSize, noiseLevel]);

  // --- UI Components ---
  const Meter = ({ value, label, colorClass }: { value: number, label: string, colorClass: string }) => (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-[10px] uppercase tracking-widest text-gray-500 font-bold">
        <span>{label}</span>
        <span>{Math.round(value)}%</span>
      </div>
      <div className="h-4 bg-black/40 rounded-sm overflow-hidden p-0.5 border border-white/5">
        <motion.div 
          className={cn("h-full rounded-xs shadow-[0_0_10px_rgba(0,0,0,0.5)]", colorClass)}
          initial={false}
          animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center justify-center bg-panel-bg">
      {/* Main Control Panel Container */}
      <div className="w-full max-w-6xl brushed-metal rounded-xl border border-white/10 p-1 shadow-2xl">
        <div className="bg-panel-bg rounded-lg overflow-hidden flex flex-col">
          
          {/* Header */}
          <header className="px-6 py-4 border-b border-white/5 flex items-center justify-between bg-black/20">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent-primary/10 rounded-lg">
                <Activity className="w-6 h-6 text-accent-primary" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight uppercase italic">SonicAdapt <span className="text-accent-primary not-italic">v1.1</span></h1>
                <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em]">Adaptive Volume Compensation System</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1 bg-black/40 rounded-full border border-white/5">
                <div className={cn("w-2 h-2 rounded-full", isSimulating ? "bg-green-500 shadow-[0_0_8px_#22c55e] animate-pulse" : "bg-red-500")} />
                <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400">
                  {isSimulating ? "Live Signal" : "Standby"}
                </span>
              </div>
              <button 
                onClick={() => setIsSimulating(!isSimulating)}
                className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400 hover:text-white"
              >
                <RefreshCw className={cn("w-5 h-5", isSimulating && "animate-spin-slow")} />
              </button>
            </div>
          </header>

          {/* Main Content Grid */}
          <main className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-white/5">
            
            {/* Left Sidebar: Controls */}
            <aside className="lg:col-span-3 bg-panel-bg p-6 flex flex-col gap-8">
              <section>
                <div className="flex items-center gap-2 mb-6">
                  <Sliders className="w-4 h-4 text-accent-primary" />
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">DSP Parameters</h2>
                </div>
                
                <div className="space-y-8">
                  {/* SMA Window Size Slider */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Window Size (k)</label>
                      <span className="lcd-display px-2 py-0.5 rounded text-xs glow-text">{windowSize} samples</span>
                    </div>
                    <input 
                      type="range" 
                      min="2" 
                      max="40" 
                      value={windowSize} 
                      onChange={(e) => setWindowSize(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-black/60 rounded-lg appearance-none cursor-pointer accent-accent-primary"
                    />
                    <p className="text-[9px] text-gray-600 leading-relaxed italic">
                      Current balance: k={windowSize}. Optimized for lower lag while maintaining high-frequency jitter removal.
                    </p>
                  </div>

                  {/* Noise Intensity Slider */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Noise Floor</label>
                      <span className="lcd-display px-2 py-0.5 rounded text-xs glow-text">{noiseLevel}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      value={noiseLevel} 
                      onChange={(e) => setNoiseLevel(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-black/60 rounded-lg appearance-none cursor-pointer accent-accent-primary"
                    />
                  </div>
                </div>
              </section>

              <div className="mt-auto pt-6 border-t border-white/5">
                <div className="flex items-center gap-2 text-gray-500 mb-2">
                  <Info className="w-3 h-3" />
                  <span className="text-[9px] uppercase tracking-widest font-bold">System Info</span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] font-mono text-gray-600">
                    <span>BUFFER_SIZE</span>
                    <span>{MAX_DATA_POINTS}</span>
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-gray-600">
                    <span>SAMPLE_RATE</span>
                    <span>{Math.round(1000 / SIMULATION_INTERVAL)}Hz</span>
                  </div>
                </div>
              </div>
            </aside>

            {/* Center: Graph Area */}
            <section className="lg:col-span-6 bg-black/40 p-6 flex flex-col min-h-[450px]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-accent-primary/40 border border-accent-primary" />
                    <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">Raw Signal</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-white/20 border border-white/40" />
                    <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">SMA Filtered</span>
                  </div>
                </div>
                <Maximize2 className="w-4 h-4 text-gray-600 cursor-pointer hover:text-white transition-colors" />
              </div>

              <div className="flex-1 w-full relative">
                <div className="absolute inset-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRaw" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-accent-primary)" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="var(--color-accent-primary)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <XAxis 
                        dataKey="time" 
                        hide 
                      />
                      <YAxis 
                        domain={[0, 100]} 
                        stroke="#ffffff20" 
                        fontSize={10} 
                        tickFormatter={(val) => `${val}%`}
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1c1c1f', border: '1px solid #ffffff10', borderRadius: '8px', fontSize: '10px' }}
                        itemStyle={{ color: '#fff' }}
                        labelStyle={{ display: 'none' }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="raw" 
                        stroke="var(--color-accent-primary)" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorRaw)" 
                        isAnimationActive={false}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="filtered" 
                        stroke="#ffffff60" 
                        strokeWidth={2} 
                        dot={false}
                        isAnimationActive={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* Right Sidebar: Output/Analysis */}
            <aside className="lg:col-span-3 bg-panel-bg p-6 flex flex-col gap-8">
              <section>
                <div className="flex items-center gap-2 mb-6">
                  <Volume2 className="w-4 h-4 text-accent-primary" />
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Output Analysis</h2>
                </div>

                <div className="space-y-8">
                  {/* RMS Loudness Display */}
                  <div className="p-4 bg-black/40 rounded-lg border border-white/5 flex flex-col items-center gap-2">
                    <span className="text-[9px] uppercase tracking-[0.2em] text-gray-500 font-bold">RMS Loudness</span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-mono font-bold text-accent-primary glow-text">
                        {rmsLoudness.toFixed(1)}
                      </span>
                      <span className="text-xs font-mono text-gray-600">LUFS</span>
                    </div>
                    <div className="w-full h-1 bg-accent-primary/20 rounded-full mt-2 overflow-hidden">
                      <motion.div 
                        className="h-full bg-accent-primary shadow-[0_0_10px_var(--color-accent-glow)]"
                        animate={{ width: `${Math.min(100, rmsLoudness)}%` }}
                      />
                    </div>
                  </div>

                  {/* Meters */}
                  <div className="space-y-6">
                    <Meter 
                      value={data.length > 0 ? data[data.length - 1].raw : 0} 
                      label="Input Gain" 
                      colorClass="bg-gradient-to-r from-meter-low via-meter-mid to-meter-high" 
                    />
                    <Meter 
                      value={rmsLoudness * 0.8} 
                      label="Comp. Ratio" 
                      colorClass="bg-accent-primary" 
                    />
                  </div>
                </div>
              </section>

              <section className="mt-auto">
                <div className="p-4 rounded-lg bg-accent-primary/5 border border-accent-primary/20 flex gap-3">
                  <Zap className="w-5 h-5 text-accent-primary shrink-0" />
                  <div className="space-y-1">
                    <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-300">Adaptive Logic</h3>
                    <p className="text-[9px] text-gray-500 leading-relaxed">
                      Volume is currently being compensated by <span className="text-accent-primary font-bold">{(rmsLoudness / 2.5).toFixed(1)}dB</span> based on real-time <span className="text-white font-bold">RMS Loudness</span> analysis.
                    </p>
                  </div>
                </div>
              </section>
            </aside>

          </main>

          {/* Footer Status Bar */}
          <footer className="px-6 py-2 border-t border-white/5 bg-black/40 flex justify-between items-center">
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">DSP_ENGINE_OK</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-primary" />
                <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">SMA_ACTIVE</span>
              </div>
            </div>
            <span className="text-[9px] font-mono text-gray-600 uppercase tracking-widest">
              © 2026 SONICADAPT TECHNOLOGIES
            </span>
          </footer>
        </div>
      </div>

      {/* Background Ambience */}
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_50%_50%,_#1c1c1f_0%,_#0a0a0c_100%)]" />
      <div className="fixed inset-0 -z-10 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/brushed-alum.png')]" />
    </div>
  );
}
