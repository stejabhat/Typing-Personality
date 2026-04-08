"use client";

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler
);

interface TypingMetrics {
  delays: number[];
  backspaces: number;
  totalChars: number;
  totalTime: number;
  keystrokeTimestamps: number[];
}

interface AdvancedMetrics {
  cls: number;
  fci: number;
  ri: number;
  tv: number;
}

interface PersonalityTrait {
  trait_name: string;
  score: number;
  description: string;
  insight: string;
}

interface AnalysisResult {
  wpm: number;
  avg_delay: number;
  pause_count: number;
  max_delay: number;
  min_delay: number;
  delay_std: number;
  backspace_ratio: number;
  advanced_metrics: AdvancedMetrics;
  personality_traits: PersonalityTrait[];
  insights: string[];
}

export default function Home() {
  const [text, setText] = useState("");
  const [metrics, setMetrics] = useState<TypingMetrics>({
    delays: [],
    backspaces: 0,
    totalChars: 0,
    totalTime: 0,
    keystrokeTimestamps: [],
  });
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const lastKeystrokeTime = useRef<number>(0);
  const startTime = useRef<number>(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Backspace") {
      setMetrics((prev) => ({
        ...prev,
        backspaces: prev.backspaces + 1,
      }));
      return;
    }

    if (e.key.length !== 1) return;

    const now = performance.now();

    if (startTime.current === 0) {
      startTime.current = now;
    }

    const delay = lastKeystrokeTime.current > 0 ? now - lastKeystrokeTime.current : 0;

    setMetrics((prev) => {
      const newDelays = delay > 0 ? [...prev.delays, delay] : prev.delays;
      const newTimestamps = [...prev.keystrokeTimestamps, now];

      return {
        ...prev,
        delays: newDelays,
        totalChars: prev.totalChars + 1,
        keystrokeTimestamps: newTimestamps,
      };
    });

    lastKeystrokeTime.current = now;
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);

    const endTime = performance.now();
    if (startTime.current > 0) {
      setMetrics((prev) => ({
        ...prev,
        totalTime: endTime - startTime.current,
      }));
    }
  };

  const handleSubmit = async () => {
    if (metrics.totalChars === 0) return;

    setIsAnalyzing(true);
    setResults(null);

    const payload = {
      delays: metrics.delays,
      backspaces: metrics.backspaces,
      total_chars: metrics.totalChars,
      total_time: metrics.totalTime,
    };

    console.log("Typing Data:", JSON.stringify(payload, null, 2));

    setTimeout(async () => {
      try {
        const response = await fetch("http://localhost:8000/analyze-typing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await response.json();
        console.log("Analysis Result:", result);
        setResults(result);
      } catch (error) {
        console.error("Error:", error);
      }

      setIsAnalyzing(false);
    }, 1500);
  };

  const handleReset = () => {
    setText("");
    setMetrics({
      delays: [],
      backspaces: 0,
      totalChars: 0,
      totalTime: 0,
      keystrokeTimestamps: [],
    });
    setResults(null);
    lastKeystrokeTime.current = 0;
    startTime.current = 0;
    inputRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-cyan-500/10 via-transparent to-purple-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-purple-500/10 via-transparent to-cyan-500/10 rounded-full blur-3xl"></div>
      </div>
      
      <div className="max-w-3xl mx-auto px-6 py-20 relative">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 rounded-full mb-6">
            <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></span>
            <span className="text-cyan-400 text-sm font-medium">KPA Engine Active</span>
          </div>
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Typing Personality Analyzer
          </h1>
          <p className="text-zinc-400 text-xl max-w-xl mx-auto">
            Discover hidden facets of your personality through keystroke dynamics
          </p>
        </div>

        <div className="relative mb-8 group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-2xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 blur"></div>
          <textarea
            ref={inputRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder="Start typing to capture your keystroke patterns..."
            className="relative w-full h-56 bg-zinc-900/80 border-2 border-zinc-800 rounded-2xl p-5 text-lg resize-none focus:outline-none focus:border-cyan-500 transition-all backdrop-blur-sm placeholder:text-zinc-600"
          />
          <div className="absolute bottom-4 right-4 flex items-center gap-4 text-zinc-500 text-sm">
            <span className="px-3 py-1 bg-zinc-800 rounded-full">{metrics.totalChars} chars</span>
            <span className="px-3 py-1 bg-zinc-800 rounded-full">{metrics.backspaces} backspaces</span>
          </div>
        </div>

        <div className="flex gap-4 justify-center mb-12">
          <button
            onClick={handleSubmit}
            disabled={isAnalyzing || metrics.totalChars === 0}
            className="px-10 py-4 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-full font-semibold text-lg transition-all transform hover:scale-105 active:scale-95 flex items-center gap-3 shadow-lg shadow-cyan-500/25"
          >
            {isAnalyzing && (
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            )}
            {isAnalyzing ? "Analyzing..." : "Analyze"}
          </button>
          <button
            onClick={handleReset}
            className="px-10 py-4 bg-zinc-800 hover:bg-zinc-700 rounded-full font-semibold text-lg transition-all transform hover:scale-105 active:scale-95 border border-zinc-700 hover:border-zinc-600"
          >
            Reset
          </button>
        </div>

        <div className="bg-zinc-900/60 backdrop-blur-sm rounded-2xl p-6 border border-zinc-800/50">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-zinc-400 text-sm uppercase tracking-wider">
              Live Metrics
            </h3>
            <div className="flex items-center gap-2 text-emerald-400 text-sm">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
              Capturing
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
              <div className="text-3xl font-bold text-cyan-400">
                {metrics.totalChars}
              </div>
              <div className="text-zinc-500 text-sm mt-1">Characters</div>
            </div>
            <div className="text-center p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
              <div className="text-3xl font-bold text-purple-400">
                {metrics.backspaces}
              </div>
              <div className="text-zinc-500 text-sm mt-1">Backspaces</div>
            </div>
            <div className="text-center p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
              <div className="text-3xl font-bold text-emerald-400">
                {metrics.delays.length > 0
                  ? Math.round(
                      metrics.delays.reduce((a, b) => a + b, 0) / metrics.delays.length
                    )
                  : 0}
                <span className="text-sm text-zinc-500 ml-1">ms</span>
              </div>
              <div className="text-zinc-500 text-sm mt-1">Avg Delay</div>
            </div>
            <div className="text-center p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
              <div className="text-3xl font-bold text-amber-400">
                {metrics.totalTime > 0
                  ? Math.round((metrics.totalChars / (metrics.totalTime / 60000)))
                  : 0}
              </div>
              <div className="text-zinc-500 text-sm mt-1">WPM</div>
            </div>
          </div>
        </div>

        {isAnalyzing && (
          <div className="bg-zinc-900/60 backdrop-blur-sm rounded-2xl p-8 border border-zinc-800/50">
            <div className="text-center">
              <div className="relative w-20 h-20 mx-auto mb-6">
                <div className="absolute inset-0 border-4 border-cyan-500/20 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-transparent border-t-cyan-500 rounded-full animate-spin"></div>
                <div className="absolute inset-2 flex items-center justify-center">
                  <svg className="w-8 h-8 text-cyan-400 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
              </div>
              <h3 className="text-zinc-200 text-xl font-semibold mb-2">Analyzing typing patterns</h3>
              <p className="text-zinc-500 mb-6">Processing keystroke dynamics & computing KPA metrics</p>
              <div className="flex justify-center gap-2">
                {[0, 150, 300].map((delay, i) => (
                  <span key={i} className="w-3 h-3 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }}></span>
                ))}
              </div>
            </div>
          </div>
        )}

        {results && !isAnalyzing && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-zinc-900/60 backdrop-blur-sm rounded-2xl p-6 border border-zinc-800/50">
              <div className="flex items-center gap-2 mb-6">
                <span className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse"></span>
                <h3 className="text-zinc-400 text-sm uppercase tracking-wider">
                  Analysis Results
                </h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "WPM", value: results.wpm, color: "text-cyan-400", unit: "" },
                  { label: "Avg Delay", value: results.avg_delay, color: "text-purple-400", unit: "ms" },
                  { label: "Pauses", value: results.pause_count, color: "text-emerald-400", unit: "" },
                  { label: "Error Rate", value: (results.backspace_ratio * 100).toFixed(1), color: "text-amber-400", unit: "%" },
                ].map((item, i) => (
                  <div key={i} className="text-center p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
                    <div className={`text-3xl font-bold ${item.color}`}>{item.value}{item.unit}</div>
                    <div className="text-zinc-500 text-sm mt-1">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900/60 backdrop-blur-sm rounded-2xl p-6 border border-zinc-800/50">
              <div className="flex items-center gap-2 mb-6">
                <span className="w-3 h-3 bg-purple-400 rounded-full animate-pulse"></span>
                <h3 className="text-zinc-400 text-sm uppercase tracking-wider">
                  Keystroke Delay Pattern
                </h3>
              </div>
              <div className="h-64 p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
                <Line
                  data={{
                    labels: metrics.delays.map((_, i) => `${i + 1}`),
                    datasets: [
                      {
                        label: "Delay (ms)",
                        data: metrics.delays,
                        borderColor: "rgb(34, 211, 238)",
                        backgroundColor: "rgba(34, 211, 238, 0.1)",
                        fill: true,
                        tension: 0.4,
                        pointRadius: 4,
                        pointBackgroundColor: "rgb(34, 211, 238)",
                        pointBorderColor: "rgb(34, 211, 238)",
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: false,
                      },
                      tooltip: {
                        backgroundColor: "rgb(39, 39, 42)",
                        titleColor: "rgb(212, 212, 216)",
                        bodyColor: "rgb(212, 212, 216)",
                        borderColor: "rgb(63, 63, 70)",
                        borderWidth: 1,
                      },
                    },
                    scales: {
                      x: {
                        grid: {
                          color: "rgba(63, 63, 70, 0.5)",
                        },
                        ticks: {
                          color: "rgb(113, 113, 122)",
                        },
                      },
                      y: {
                        grid: {
                          color: "rgba(63, 63, 70, 0.5)",
                        },
                        ticks: {
                          color: "rgb(113, 113, 122)",
                        },
                        beginAtZero: true,
                      },
                    },
                  }}
                />
              </div>
            </div>

            <div className="bg-zinc-900/60 backdrop-blur-sm rounded-2xl p-6 border border-zinc-800/50">
              <div className="flex items-center gap-2 mb-6">
                <span className="w-3 h-3 bg-cyan-400 rounded-full animate-pulse"></span>
                <h3 className="text-zinc-400 text-sm uppercase tracking-wider">
                  KPA Advanced Metrics
                </h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Cognitive Latency", value: results.advanced_metrics.cls, color: "text-cyan-400" },
                  { label: "Flow Consistency", value: results.advanced_metrics.fci, color: "text-purple-400" },
                  { label: "Revision Intensity", value: results.advanced_metrics.ri, color: "text-emerald-400" },
                  { label: "Thought Velocity", value: results.advanced_metrics.tv, color: "text-amber-400" },
                ].map((item, i) => (
                  <div key={i} className="text-center p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
                    <div className={`text-3xl font-bold ${item.color}`}>{item.value}</div>
                    <div className="text-zinc-500 text-sm mt-1">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900/60 backdrop-blur-sm rounded-2xl p-6 border border-zinc-800/50">
              <div className="flex items-center gap-2 mb-6">
                <span className="w-3 h-3 bg-pink-400 rounded-full animate-pulse"></span>
                <h3 className="text-zinc-400 text-sm uppercase tracking-wider">
                  Personality Traits
                </h3>
              </div>
              <div className="space-y-4">
                {results.personality_traits.map((trait, index) => (
                  <div key={index} className="p-4 bg-gradient-to-r from-zinc-900/50 to-zinc-800/30 rounded-xl border-l-4 border-cyan-500">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-semibold text-zinc-100 text-lg">{trait.trait_name}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-zinc-700 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full" style={{ width: `${trait.score}%` }}></div>
                        </div>
                        <span className="text-cyan-400 font-bold">{trait.score}</span>
                      </div>
                    </div>
                    <p className="text-zinc-400 text-sm mb-2">{trait.description}</p>
                    <p className="text-zinc-300">{trait.insight}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900/60 backdrop-blur-sm rounded-2xl p-6 border border-zinc-800/50">
              <div className="flex items-center gap-2 mb-6">
                <span className="w-3 h-3 bg-amber-400 rounded-full animate-pulse"></span>
                <h3 className="text-zinc-400 text-sm uppercase tracking-wider">
                  Insights
                </h3>
              </div>
              <div className="space-y-4">
                {results.insights.map((insight, index) => (
                  <div key={index} className="flex items-start gap-4 p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
                    <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                      {index + 1}
                    </div>
                    <p className="text-zinc-300 leading-relaxed">{insight}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}