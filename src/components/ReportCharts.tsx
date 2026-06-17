import React from "react";
import { BiometricData } from "../types";

interface ReportChartsProps {
  biometrics: BiometricData;
}

export default function ReportCharts({ biometrics }: ReportChartsProps) {
  // Generate simulated realistic PPG (Photoplethysmogram) pulse wave aligned to their actual heart rate
  // Normal arterial pressure pulse: Rapid rise, dicrotic notch, slow decay
  const generatePpgPoints = () => {
    const hr = biometrics.heartRate || 75;
    const pointsCount = 180;
    const period = 60 / hr * 30; // index period based on HR
    const points: { x: number; y: number }[] = [];

    for (let i = 0; i < pointsCount; i++) {
      const phase = (i % period) / period;
      let amplitude = 0;

      if (phase < 0.25) {
        // Systolic peak (rapid upstroke)
        amplitude = Math.sin((phase / 0.25) * (Math.PI / 2));
      } else if (phase < 0.35) {
        // Systolic decay
        amplitude = 1.0 - 0.3 * Math.sin(((phase - 0.25) / 0.1) * (Math.PI / 2));
      } else if (phase < 0.45) {
        // Dicrotic notch (reflexive spike)
        amplitude = 0.7 + 0.1 * Math.sin(((phase - 0.35) / 0.1) * (Math.PI / 2));
      } else {
        // Diastolic runoff
        const t = (phase - 0.45) / 0.55;
        amplitude = 0.8 * Math.exp(-3 * t);
      }

      // Add slight baseline drift and raw physical noise for realism
      const baselineDrift = Math.sin(i / 15) * 0.05;
      const physicalNoise = (Math.sin(i * 0.8) + Math.cos(i * 1.5)) * 0.015;
      const combined = Math.max(0, amplitude + baselineDrift + physicalNoise);

      // Map to drawing coordinates (x: 0-400, y: 15-85 with 100 max height)
      points.push({
        x: (i / (pointsCount - 1)) * 400,
        y: 85 - combined * 65,
      });
    }

    return points;
  };

  const ppgPoints = generatePpgPoints();
  const ppgPath = ppgPoints.reduce(
    (acc, pt, idx) => (idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
    ""
  );

  // Normalized biometric parameters vs clinical averages
  // We specify clinical average, normal range, and user value
  const stats = [
    {
      label: "心率 (HR)",
      val: biometrics.heartRate,
      unit: "bpm",
      avg: 72,
      min: 60,
      max: 100,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
      barColor: "from-emerald-500 to-teal-400",
    },
    {
      label: "血氧 (SpO2)",
      val: biometrics.spo2,
      unit: "%",
      avg: 98,
      min: 95,
      max: 100,
      color: "text-sky-400",
      bgColor: "bg-sky-500/10",
      barColor: "from-sky-500 to-blue-400",
    },
    {
      label: "心变异 (HRV)",
      val: biometrics.hrv,
      unit: "ms",
      avg: 50,
      min: 20,
      max: 100,
      color: "text-fuchsia-400",
      bgColor: "bg-fuchsia-500/10",
      barColor: "from-fuchsia-500 to-pink-400",
    },
    {
      label: "呼吸 (Resp)",
      val: biometrics.respRate,
      unit: "次/分",
      avg: 15,
      min: 12,
      max: 20,
      color: "text-orange-400",
      bgColor: "bg-orange-500/10",
      barColor: "from-orange-500 to-amber-400",
    },
    {
      label: "压力 (Stress)",
      val: biometrics.stressIndex,
      unit: "/100",
      avg: 40,
      min: 0,
      max: 100,
      color: "text-red-400",
      bgColor: "bg-red-500/10",
      barColor: "from-rose-500 to-red-400",
    },
  ];

  return (
    <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <h4 className="text-sm font-bold text-slate-150 uppercase tracking-wide">
          生理指标频谱图与自主均衡比 (Physiological Waveforms & Ratio)
        </h4>
        <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 uppercase">
          Capillary Flow Active
        </span>
      </div>

      {/* PPG pulse wave container */}
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between items-center">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
            光电容积微循环搏动波 (Contactless Capillary PPG Waveform)
          </span>
          <span className="text-[9.5px] font-mono text-emerald-400">
            {biometrics.heartRate} BPM | 极低频噪波过滤
          </span>
        </div>

        <div className="relative h-28 w-full bg-slate-950/90 rounded-2xl border border-white/5 overflow-hidden">
          {/* Subtle Grid Lines background */}
          <div className="absolute inset-0 grid grid-cols-10 grid-rows-4 pointer-events-none opacity-10">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={`col-${i}`} className="border-r border-emerald-400 h-full" style={{ gridColumnStart: i + 1 }} />
            ))}
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={`row-${i}`} className="border-b border-emerald-400 w-full" style={{ gridRowStart: i + 1 }} />
            ))}
          </div>

          <svg className="w-full h-full" viewBox="0 0 400 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="ppgGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {/* Shaded area */}
            <path
              d={`${ppgPath} L 400 100 L 0 100 Z`}
              fill="url(#ppgGlow)"
              className="transition-all duration-300"
            />
            {/* Core curve line */}
            <path
              d={ppgPath}
              fill="none"
              stroke="#10b981"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-300 shadow-md"
            />
          </svg>

          {/* Scrolling marker */}
          <div className="absolute top-2 right-3 flex items-center gap-1.5 bg-slate-900/95 border border-white/10 px-1.5 py-0.5 rounded text-[9px] font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-slate-400 uppercase">TELEMETRY SECURE</span>
          </div>
        </div>
      </div>

      {/* Normalized Distribution Columns */}
      <div className="flex flex-col gap-3 mt-1 text-xs">
        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
          多维生物标志物分布图 (Biomarker Normalized Distributions)
        </span>

        <div className="grid grid-cols-1 gap-2.5">
          {stats.map((st, i) => {
            // Normalize current value as percentage of normal max range
            const normalizedVal = Math.min(
              100,
              Math.max(5, ((st.val - st.min * 0.5) / (st.max * 1.2 - st.min * 0.5)) * 100)
            );
            const avgIndicatorPos = Math.min(
              100,
              Math.max(5, ((st.avg - st.min * 0.5) / (st.max * 1.2 - st.min * 0.5)) * 100)
            );

            return (
              <div key={i} className="flex flex-col gap-1 p-2 bg-white/[0.02] border border-white/5 rounded-xl">
                <div className="flex items-center justify-between font-mono">
                  <span className="font-semibold text-slate-300">{st.label}</span>
                  <div className="flex items-center gap-2">
                    <span className={`font-bold ${st.color}`}>
                      {st.val}
                      <span className="text-[10px] text-slate-400 ml-0.5">{st.unit}</span>
                    </span>
                    <span className="text-[9px] text-slate-500">
                      (参考平均: {st.avg}
                      {st.unit})
                    </span>
                  </div>
                </div>

                {/* Progress bar and clinical averages */}
                <div className="relative h-3 w-full bg-slate-950/80 rounded-full border border-white/5 overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r ${st.barColor} transition-all duration-1000`}
                    style={{ width: `${normalizedVal}%` }}
                  />
                  {/* National/Clinical average spot marker */}
                  <div
                    className="absolute top-0 bottom-0 w-[2px] bg-white border-x border-slate-950/80 pointer-events-none"
                    style={{ left: `${avgIndicatorPos}%` }}
                    title="Clinical Reference Point"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
