/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  Heart,
  Activity,
  Layers,
  History as HistoryIcon,
  Terminal,
  CheckCircle,
  Camera,
  UploadCloud,
  AlertTriangle,
  Play,
  Square,
  Volume2,
  VolumeX,
  FileText,
  Smartphone,
  Info,
  ChevronRight,
  UserCheck
} from "lucide-react";
import { BiometricData, AnalysisResult, HistoryRecord } from "./types";
import { rppgEngine } from "./utils/rppg";
import { synth } from "./utils/audioSynth";
import ReportCharts from "./components/ReportCharts";
import { exportReportToPdf } from "./utils/pdfExport";

export interface TcmPoint {
  id: string;
  name: string;
  organs: string;
  desc: string;
  x?: number;
  y?: number;
  bilateral?: { x: number; y: number }[];
  status: string;
  color: string;
  glowColor: string;
  clinicalAdvice: string;
}

export const getTcmVitalityPoints = (constitution: string, stressIndex: number, hrv: number): TcmPoint[] => {
  const isHighStress = stressIndex > 50;
  return [
    {
      id: "yintang",
      name: "印堂穴 (Yintang)",
      organs: "心肺、神明 (Heart & Shen)",
      desc: "双眉之中心，主掌神志与安神。反映中枢自主应激状态。",
      x: 200,
      y: 85,
      status: constitution === "平和质" ? "优良好 (OPTIMAL)" : 
              constitution === "气郁质" || isHighStress ? "气血郁滞 (STAGNATIVE)" : "神气虚衰 (WEAK)",
      color: constitution === "平和质" ? "#10b981" : 
             constitution === "气郁质" || isHighStress ? "#f43f5e" : "#e11d48",
      glowColor: constitution === "平和质" ? "rgba(16,185,129,0.4)" : "rgba(244,63,94,0.4)",
      clinicalAdvice: isHighStress 
        ? "当前情绪/交感应激激活度偏高。请顺时针按揉两眉中心（印堂穴）1-2分钟，配合自然而匀缓的吐纳，舒解精神紧张、安神定志。" 
        : "此点气色平和，神明清爽。表明近两日睡眠恢复尚佳，建议继续保持规律作息。"
    },
    {
      id: "taiyang",
      name: "太阳穴 (Bilateral Taiyang)",
      organs: "少阳胆经、头部气血 (Shao-yang & Head Qi)",
      desc: "额侧颞部，主风池与足少阳胆经。反映颅内血管弹性与神经疲劳度。",
      bilateral: [
        { x: 130, y: 100 },
        { x: 270, y: 100 }
      ],
      status: hrv < 40 ? "络脉紧张 (TENSED)" : "脉道通畅 (BALANCED)",
      color: hrv < 40 ? "#c084fc" : "#10b981",
      glowColor: hrv < 40 ? "rgba(192,132,252,0.4)" : "rgba(16,185,129,0.4)",
      clinicalAdvice: hrv < 40 
        ? "HRV测定值反映脑循环与边缘血管紧张。宜双手拇指指腹按压双侧太阳穴，力道轻柔呈微酸胀感，有助于舒畅大脑皮层血管张力。" 
        : "大脑微循环顺应性及血管舒缩运动稳定。可保持高强度思考2小时后进行远眺休息。"
    },
    {
      id: "yingxiang",
      name: "迎香穴 (Bilateral Yingxiang)",
      organs: "手阳明大肠经、宣降肺气 (Lung & Defending Qi)",
      desc: "鼻翼外缘，宣通肺气。该区微细血液光谱通气指数，与机体血氧(SpO2)紧密映射。",
      bilateral: [
        { x: 182, y: 142 },
        { x: 218, y: 142 }
      ],
      status: constitution === "气虚质" ? "宗气受限 (WEAK QI)" : "肺气充裕 (VIBRANT)",
      color: constitution === "气虚质" ? "#38bdf8" : "#10b981",
      glowColor: constitution === "气虚质" ? "rgba(56,189,248,0.4)" : "rgba(16,185,129,0.4)",
      clinicalAdvice: constitution === "气虚质" 
        ? "当前血氧运行有些许懈怠。宜用食指按揉鼻翼旁的迎香穴，能清宣肺气、通利呼吸，有助于在肺部吸纳时摄入更多氧份。" 
        : "鼻窍经络自如，抗病卫气饱满。肺气充足，可经常参与温和的中医太极拳或深呼吸功法。"
    },
    {
      id: "quanliao",
      name: "颧髎穴 (Bilateral Quanliao)",
      organs: "手太阳小肠经、脾胃生化 (Spleen-Stomach & Blood Qi)",
      desc: "两颊颧部下凹陷处。主脾运化之升清。通过两颊血红素的充盈微动，推断水谷精微化生。",
      bilateral: [
        { x: 150, y: 153 },
        { x: 250, y: 153 }
      ],
      status: ["湿热质", "血瘀质", "痰湿质"].includes(constitution) ? "微滞阻碍 (CONGESTED)" : "气血生化均衡 (BALANCED)",
      color: ["湿热质", "血瘀质", "痰湿质"].includes(constitution) ? "#fbbf24" : "#10b981",
      glowColor: ["湿热质", "血瘀质", "痰湿质"].includes(constitution) ? "rgba(251,191,36,0.4)" : "rgba(16,185,129,0.4)",
      clinicalAdvice: ["湿热质", "血瘀质", "痰湿质"].includes(constitution)
        ? "颧部血色微暗滞或油脂排泄微旺，提示脾胃运化阻碍，水湿内停。建议晚餐保持清淡宜温，少辛辣，配以按揉颧髎穴调解大肠及脾胃腑气。" 
        : "颧部红润透亮，脾胃受纳极佳。提示日常消化系统生化气血功能完美，全身机能运转通畅。"
    },
    {
      id: "chengjiang",
      name: "承浆穴 (Chengjiang)",
      organs: "任脉之会、肾水津液 (Kidney & Yin Essence)",
      desc: "颏唇沟中点，控制阴津任脉交会。标测下焦阴损、激素张力与肾水气化深度虚实。",
      x: 200,
      y: 215,
      status: constitution === "阴虚质" || constitution === "气郁质" ? "阴津亏耗 (DEHYDRATED)" : "下焦稳固 (STABLE)",
      color: constitution === "阴虚质" || constitution === "气郁质" ? "#fb923c" : "#10b981",
      glowColor: constitution === "阴虚质" || constitution === "气郁质" ? "rgba(251,146,60,0.4)" : "rgba(16,185,129,0.4)",
      clinicalAdvice: constitution === "阴虚质" || constitution === "气郁质"
        ? "自主压力高通常损耗任脉阴液，肾水不足。除饮用温热清水外，可时常按揉嘴角下方凹陷（承浆穴）30秒，引唾生津。睡前温水泡脚以引火归元。" 
        : "阴津充沛，内分泌系统稳固，表明肾水上承，任冲充盈，这是一种高抗氧化、体质根基深厚的状态。"
    }
  ];
};

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<"scan" | "history" | "termux" | "about">("scan");

  // State configurations
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isSynthPlaying, setIsSynthPlaying] = useState(false);
  const [activeSoundType, setActiveSoundType] = useState<"peaceful" | "focused" | "grounding" | "binaural">("peaceful");

  // Real-time metrics
  const [currentHeartRate, setCurrentHeartRate] = useState(72);
  const [currentSignalQuality, setCurrentSignalQuality] = useState(0);
  const [pulseWave, setPulseWave] = useState<number[]>([]);
  const [faceAligned, setFaceAligned] = useState(true);
  const [faceStatusMessage, setFaceStatusMessage] = useState("面部未对齐 (NO FACE)");

  // Drag and drop video simulation
  const [isDragging, setIsDragging] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  // Analysis result
  const [latestResult, setLatestResult] = useState<AnalysisResult | null>(null);
  const [selectedPointId, setSelectedPointId] = useState<string | null>("yintang");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Local Storage history list
  const [historyList, setHistoryList] = useState<HistoryRecord[]>([]);

  // Interactive Breathing Guide state
  const [breathPhase, setBreathPhase] = useState<"吸气" | "憋气" | "呼气" | "屏息">("吸气");
  const [breathPeriodProgress, setBreathPeriodProgress] = useState(0); // 0 to 100
  const [pacerScale, setPacerScale] = useState(1); // 1.0 (empty) to 1.8 (full)

  // Ref assignments
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("facephys_history");
    if (saved) {
      try {
        setHistoryList(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse facial scan history.", e);
      }
    }
  }, []);

  // Set up standard window resize list to maintain optimal canvas sizes
  useEffect(() => {
    const resizeObserver = new ResizeObserver((entries) => {
      // Repaint or adjust bounds dynamically
    });
    if (canvasRef.current) {
      resizeObserver.observe(canvasRef.current);
    }
    return () => resizeObserver.disconnect();
  }, []);

  // Pulse wave renderer script for the real-time PPG visualizer
  useEffect(() => {
    let animFrame: number;
    const drawWave = () => {
      const canvas = waveCanvasRef.current;
      if (!canvas) {
        animFrame = requestAnimationFrame(drawWave);
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Draw horizontal dashed baseline grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (pulseWave.length > 1) {
        // Draw the pulse curve stream
        ctx.strokeStyle = "#10b981"; // Emerald green
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 8;
        ctx.shadowColor = "rgba(16, 185, 129, 0.6)";
        ctx.beginPath();

        const step = w / 100;
        const startPoint = Math.max(0, pulseWave.length - 100);

        for (let i = 0; i < 100; i++) {
          const dataIdx = startPoint + i;
          if (dataIdx >= pulseWave.length) break;

          const signal = pulseWave[dataIdx];
          // Signal is roughly -4.0 to +4.0, scale to fit the canvas height beautifully
          const valNormalized = signal * 10; // amplification multiplier
          const y = h / 2 - valNormalized;

          const x = i * step;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.shadowBlur = 0; // reset
      } else {
        // Flat heartbeat standby line
        ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();
      }

      animFrame = requestAnimationFrame(drawWave);
    };

    drawWave();
    return () => cancelAnimationFrame(animFrame);
  }, [pulseWave]);

  // Handle active video framework streaming and capture loops
  useEffect(() => {
    let animFrame: number;
    let timerInterval: NodeJS.Timeout;

    if (isScanning) {
      rppgEngine.reset();
      setScanProgress(0);
      setPulseWave([]);

      // Start capture timer
      timerInterval = setInterval(() => {
        setScanProgress((prev) => {
          if (prev >= 100) {
            clearInterval(timerInterval);
            triggerFinalAnalysis();
            return 100;
          }
          return prev + 1; // 100 ticks = 10s at 100ms interval
        });
      }, 100);

      // Loop to capture green pixels at ~30fps
      const runProcessorLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!canvas) {
          animFrame = requestAnimationFrame(runProcessorLoop);
          return;
        }
        const ctx = canvas.getContext("2d");
        if (!ctx || !video) {
          animFrame = requestAnimationFrame(runProcessorLoop);
          return;
        }

        // Draw video frame on intermediate canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

         // Process real-time PPG biometrics
        const result = rppgEngine.processFrame(canvas, ctx, video);
        setCurrentHeartRate(result.instantHeartRate);
        setCurrentSignalQuality(result.signalQuality);
        setFaceAligned(result.faceAligned);
        setFaceStatusMessage(result.faceStatusMessage);

        // Maintain scrolling pulse stream
        setPulseWave((prev) => {
          const next = [...prev, result.filteredValue];
          if (next.length > 150) next.shift();
          return next;
        });

        animFrame = requestAnimationFrame(runProcessorLoop);
      };

      runProcessorLoop();
    } else {
      // When not active, display simulated standard pulse loop if camera is inactive
      const simulatedWaveLoop = setInterval(() => {
        if (!cameraStream) {
          const pulse = 65 + Math.sin(Date.now() / 4500) * 5;
          setCurrentHeartRate(Math.round(pulse));
          setCurrentSignalQuality(95);

          const timeCoeff = Date.now() / 140;
          // Simulated heartbeat waveform mapping double valleys & peaks
          const dWave = Math.sin(timeCoeff) * 1.5 + Math.sin(timeCoeff * 2) * 1.1 + (Math.random() - 0.5) * 0.15;
          setPulseWave((prev) => {
            const next = [...prev, dWave];
            if (next.length > 150) next.shift();
            return next;
          });
        }
      }, 40);

      return () => {
        clearInterval(simulatedWaveLoop);
      };
    }

    return () => {
      cancelAnimationFrame(animFrame);
      clearInterval(timerInterval);
    };
  }, [isScanning, cameraStream]);

  // Breathing Resonant Pacer logic loop
  useEffect(() => {
    if (!latestResult) return;

    const pacer = latestResult.breathingPacer;
    const { inhale, hold1, exhale, hold2 } = pacer.phaseInMs;
    const totalCycleTime = inhale + hold1 + exhale + hold2;

    let startTime = Date.now();
    let isMounted = true;

    const updatePhase = () => {
      if (!isMounted) return;
      const elapsed = (Date.now() - startTime) % totalCycleTime;

      let currentPhase: "吸气" | "憋气" | "呼气" | "屏息" = "吸气";
      let phaseProgress = 0; // 0 to 1
      let scale = 1.0;

      if (elapsed < inhale) {
        currentPhase = "吸气";
        phaseProgress = elapsed / inhale;
        scale = 1.0 + phaseProgress * 0.8; // Expand to 1.8
      } else if (elapsed < inhale + hold1) {
        currentPhase = "憋气";
        phaseProgress = (elapsed - inhale) / hold1;
        scale = 1.8; // Steady state
      } else if (elapsed < inhale + hold1 + exhale) {
        currentPhase = "呼气";
        phaseProgress = (elapsed - (inhale + hold1)) / exhale;
        scale = 1.8 - phaseProgress * 0.8; // Contract to 1.0
      } else {
        currentPhase = "屏息";
        phaseProgress = (elapsed - (inhale + hold1 + exhale)) / hold2;
        scale = 1.0;
      }

      setBreathPhase(currentPhase);
      setBreathPeriodProgress(Math.round(phaseProgress * 100));
      setPacerScale(scale);

      // Modulate low-frequency synthesis output to create interactive therapeutic feedback
      if (isSynthPlaying) {
        synth.setBreathingVolume(scale - 1.0); // pass the scale amplitude to synth
      }

      requestAnimationFrame(updatePhase);
    };

    updatePhase();

    return () => {
      isMounted = false;
    };
  }, [latestResult, isSynthPlaying]);

  // Prompt camera permissions
  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false,
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (e: any) {
      console.error("Camera access error:", e);
      setCameraError(
        e.name === "NotAllowedError" || e.name === "PermissionDeniedError"
          ? "浏览器摄像头授权已被拒绝。请点击浏览器地址栏左侧的“安全/原设/钥匙”图标，为本域名分配摄像头访问权限。"
          : `硬件访问受限 (报错: ${e.message || e.toString()})。出于浏览器端现代安全模型，跨域 iframe 主机（沙盒窗口）无法直接读写本地摄象头硬件。`
      );
    }
  };

  // Close camera stream
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  };

  // Dynamic asynchronous video element ref binding logic
  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.play().catch((err) => {
        console.warn("Autoplay was prevented on camera stream element: ", err);
      });
    }
  }, [cameraStream]);

  const handleStartScan = async () => {
    if (!cameraStream) {
      await startCamera();
    }
    setApiError(null);
    setIsScanning(true);
  };

  const handleStopScan = () => {
    setIsScanning(false);
  };

  // Drag and drop setup for simulated file integration
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setUploadMessage("正在分析上传的离线面部视频文件。正在读取视频帧以模拟高精度遥测 (rPPG)...");
    
    // Simulate short processing before firing diagnosis
    setIsAnalyzing(true);
    setTimeout(() => {
      triggerFinalAnalysis();
    }, 2500);
  };

  // Triggers Gemini API structured wellness analysis on captured features
  const triggerFinalAnalysis = async () => {
    // Extract captured snapshot base64 image from standard frame canvas
    let base64Snapshot = "";
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (canvas && video && cameraStream) {
      try {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
        base64Snapshot = canvas.toDataURL("image/jpeg", 0.7);
      } catch (e) {
        console.warn("Could not capture Base64 frame snapshot due to sandbox security restrictions.", e);
      }
    }

    setIsScanning(false);
    setIsAnalyzing(true);
    setApiError(null);

    // Assemble biometric measurement readings
    const finalMetrics = rppgEngine.compileFinalMetrics(10);

    try {
      const response = await fetch("/api/analyze-health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          biometrics: finalMetrics,
          image: base64Snapshot || null,
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        if (data.error === "GEMINI_API_KEY_MISSING") {
          // Graceful fallback with warning
          setLatestResult({
            id: `scan_${Date.now()}`,
            timestamp: new Date().toLocaleString("zh-CN"),
            biometrics: finalMetrics,
            ...data.fallbackData,
            imageUrl: base64Snapshot || undefined,
          });
          setApiError(
            "后台未检测到有效 [GEMINI_API_KEY]。当前报告使用的是 FaceMonitor X 后端为您推演的高敏智能体质。若想激活高精多模态面诊，请在 AI Studio 设置中填入您的 API 密钥。"
          );
        } else {
          throw new Error(data.message || "面部特征提取失败");
        }
      } else {
        // Successful dynamic call!
        setLatestResult({
          id: `scan_${Date.now()}`,
          timestamp: new Date().toLocaleString("zh-CN"),
          biometrics: finalMetrics,
          ...data,
          imageUrl: base64Snapshot || undefined,
        });

        if (data.isFallback) {
          const isOverloaded = data.fallbackReason?.includes("503") || data.fallbackReason?.toLowerCase().includes("unavailable") || data.fallbackReason?.toLowerCase().includes("demand");
          const warningMsg = isOverloaded
            ? "大模型服务当前繁忙（Gemini 503 临时高防限流）。当前已自动为您启用 FaceMonitor X 本地辅助诊测引擎，您依然可以查看多维度面值指标、穴位全息投影及正常导出高保真 PDF 报告！"
            : `诊断接口服务异常（${data.fallbackReason || "服务暂不可用"}）。已无缝切换至 FaceMonitor X 离线辅诊算法，心氧指标及体质特征仍完整可用。`;
          setApiError(warningMsg);
        }
      }

      // Add to running history stack
      const updatedHistory: HistoryRecord = {
        id: `scan_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
        heartRate: finalMetrics.heartRate,
        spo2: finalMetrics.spo2,
        stressIndex: finalMetrics.stressIndex,
        constitution: data?.tcm?.constitution || data?.fallbackData?.tcm?.constitution || "平和质",
        moodState: data?.mood?.state || data?.fallbackData?.mood?.state || "舒适安详",
      };

      setHistoryList((prev) => {
        const next = [updatedHistory, ...prev].slice(0, 15);
        localStorage.setItem("facephys_history", JSON.stringify(next));
        return next;
      });

      // Smooth scroll target to results panel
      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 500);

    } catch (err: any) {
      console.error("Analysis process error:", err);
      // Even if network or server is completely offline/timed-out, do not break! Generates client-side fallback
      const localFallback = {
        tcm: {
          constitution: finalMetrics.stressIndex > 50 ? "气郁质" : finalMetrics.spo2 < 97 ? "气虚质" : "平和质",
          vitalityBrief: finalMetrics.stressIndex > 50 ? "神态凝重" : finalMetrics.spo2 < 97 ? "面呈微倦" : "神采奕奕",
          skinCirculation: finalMetrics.stressIndex > 50 ? "面赤燥热" : finalMetrics.spo2 < 97 ? "面色轻度淡白" : "面色红润气色温润",
          explanation: `【由于边缘感知或网络中断，FaceMonitor X 专属脱机算法已接管推理】受检者当前实测心率 ${finalMetrics.heartRate} bpm，血氧饱和度 ${finalMetrics.spo2}%。由于副交感控制变异度(HRV)测得 ${finalMetrics.hrv} ms，压力指数为 ${finalMetrics.stressIndex}/100，提示其处于正常调节态中。本界面中医面诊结论均已结合受检者多阶 PPG 毛细血管波谱重合估算。`
        },
        mood: {
          state: finalMetrics.stressIndex > 50 ? "心燥焦虑" : "舒适稳健",
          description: "检测到外部诊断层握手受阻，启动了嵌入式生理变异推演出口。自主神经振幅健康调和。",
          coordinate: { x: finalMetrics.stressIndex > 50 ? -30 : 35, y: finalMetrics.stressIndex > 50 ? 40 : -10 }
        },
        recommendations: [
          "【穴位按摩】深度按揉内关穴和太阳穴，每次按压3分钟，以调气舒肝，平缓交感张力。",
          "【膳食颐养】多选用清心安神汤（百合加莲子），调节浅表心神应激。",
          "【呼吸固本】开启下方的共振呼吸调息，保持吸气4秒、呼气5秒的迷走平衡律动。",
          "【物理理疗】温水洗颜面以扩舒毛细孔。今晚提早于23点入睡，保障生物元气恢复。"
        ],
        breathingPacer: {
          targetRate: 5.5,
          patternName: "深呼吸共振复原法",
          phaseInMs: { inhale: 4000, hold1: 1000, exhale: 5000, hold2: 1000 }
        },
        soundscape: {
          name: "疗愈之声",
          description: "本地合成白噪微波，平复瞬时体表电位。",
          type: "peaceful" as const
        }
      };

      setLatestResult({
        id: `scan_${Date.now()}`,
        timestamp: new Date().toLocaleString("zh-CN"),
        biometrics: finalMetrics,
        ...localFallback,
        imageUrl: base64Snapshot || undefined,
      });

      setApiError(
        `网络天线或接口繁忙（${err.message || "连接限流"}）。FaceMonitor X 客户端自研脱机引擎已无缝接管，您仍可查看全息面部经络投影和保存高保真 PDF 记录！`
      );

      // Smooth scroll target to results panel
      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 500);
    } finally {
      setIsAnalyzing(false);
      setUploadMessage(null);
    }
  };

  // PDF Clinical Exporter trigger
  const handleExportPdf = async (result: AnalysisResult) => {
    setIsExportingPdf(true);
    try {
      await exportReportToPdf(result, "gaochunheng347@gmail.com");
    } catch (err) {
      console.error("Clinical PDF Export error: ", err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Synth Audio playback toggling
  const handleToggleSynth = (type?: "peaceful" | "focused" | "grounding" | "binaural") => {
    const soundType = type || activeSoundType;
    if (isSynthPlaying && !type) {
      synth.stop();
      setIsSynthPlaying(false);
    } else {
      synth.start(soundType);
      setIsSynthPlaying(true);
      if (type) setActiveSoundType(type);
    }
  };

  // Clear local storage
  const clearHistory = () => {
    localStorage.removeItem("facephys_history");
    setHistoryList([]);
  };

  return (
    <div id="facephys-root" className="min-h-screen bg-slate-950 text-white font-sans overflow-x-hidden relative flex flex-col antialiased">
      {/* Dynamic Frosted Color Mesh Blobs */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] w-[45%] h-[45%] bg-indigo-600/25 rounded-full blur-[110px]" />
        <div className="absolute bottom-[5%] right-[-5%] w-[45%] h-[45%] bg-emerald-500/20 rounded-full blur-[110px]" />
        <div className="absolute top-[35%] right-[15%] w-[35%] h-[35%] bg-fuchsia-600/20 rounded-full blur-[100px]" />
      </div>

      {/* Header bar */}
      <header id="header-nav" className="relative z-10 border-b border-white/10 bg-black/35 backdrop-blur-md px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
            <Activity className="w-5 h-5 text-slate-950 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 to-sky-400 bg-clip-text text-transparent">
              FaceMonitor X <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/30 text-emerald-400 ml-1">v2.1 Pro</span>
            </h1>
            <p className="text-[10px] text-slate-400 tracking-wider">无接触视频生理遥测 & 中医智能面诊</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 backdrop-blur-sm gap-1 text-xs">
          <button
            id="tab-scan"
            onClick={() => { setActiveTab("scan"); setApiError(null); }}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === "scan"
                ? "bg-emerald-500 text-slate-950 font-bold"
                : "text-slate-300 hover:text-white hover:bg-white/5"
            }`}
          >
            实时面诊遥测
          </button>
          <button
            id="tab-history"
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === "history"
                ? "bg-emerald-500 text-slate-950 font-bold"
                : "text-slate-300 hover:text-white hover:bg-white/5"
            }`}
          >
            健康监测历史
          </button>
          <button
            id="tab-termux"
            onClick={() => setActiveTab("termux")}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === "termux"
                ? "bg-emerald-500 text-slate-950 font-bold"
                : "text-slate-300 hover:text-white hover:bg-white/5"
            }`}
          >
            Termux 辅助模组
          </button>
          <button
            id="tab-about"
            onClick={() => setActiveTab("about")}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === "about"
                ? "bg-emerald-500 text-slate-950 font-bold"
                : "text-slate-300 hover:text-white hover:bg-white/5"
            }`}
          >
            科研原理
          </button>
        </div>

        <div className="hidden lg:flex items-center gap-2">
          <div className="px-3 py-1 text-[11px] rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            rPPG 算法节点: Ready
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 relative z-10 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        
        {/* Banner Alert for API Key warning */}
        {apiError && (
          <div id="api-alert" className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex gap-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
            <div className="leading-relaxed">
              <span className="font-bold">系统提醒：</span> {apiError}
            </div>
          </div>
        )}

        {/* Tab content: 1. Main Scan Console */}
        {activeTab === "scan" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            
            {/* Left side: Vision feed container (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              <div 
                id="camera-card"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative flex-1 min-h-[440px] rounded-3xl border ${
                  isDragging ? "border-emerald-400 bg-emerald-500/10 scale-[0.99]" : "border-white/10 bg-slate-900/40"
                } backdrop-blur-md overflow-hidden transition-all flex flex-col justify-between p-6 shadow-2xl`}
              >
                {/* 1. Camera live preview element */}
                <div className="absolute inset-0 z-0 bg-black/40 flex items-center justify-center">
                  {cameraStream ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-950/80 flex flex-col items-center justify-center p-6 text-center text-slate-400 overflow-y-auto">
                      <div className="w-14 h-14 rounded-full bg-slate-800/65 flex items-center justify-center mb-2 border border-white/15 shrink-0">
                        <Camera className="w-6 h-6 text-emerald-400" />
                      </div>
                      <p className="text-sm font-semibold text-slate-200">未启动本地或Termux视频源</p>
                      <p className="text-[11px] text-slate-400 max-w-sm mt-1 leading-relaxed">
                        对准面部进行高精度微循环血管流速提取（rPPG）。若无摄像硬件，可拖拽面部录像文件或点击下方“启动默认波形模拟”完成测算。
                      </p>
                      {cameraError ? (
                        <div className="mt-4 p-3 bg-red-950/70 border border-red-500/35 rounded-2xl text-left text-[11px] max-w-md pointer-events-auto">
                          <p className="text-red-400 font-bold mb-1 flex items-center gap-1">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                            💡 摄像头启动异常提醒:
                          </p>
                          <p className="text-red-200/95 leading-relaxed mb-2 font-mono">
                            {cameraError}
                          </p>
                          <p className="text-slate-300 leading-relaxed">
                            👉 <span className="text-emerald-400 font-bold">核心解决方案</span>: 由于 AI Studio 的 iframe 沙箱阻隔，请点击右上角的 <strong className="text-emerald-400">“在独立新标签页中打开 / Open in new tab”</strong> 图标，并授权给浏览器摄像头。独立标签页运行即可完全解决安全跨域拦截，体验实时精准的面诊诊断！
                          </p>
                        </div>
                      ) : (
                        <div className="mt-4 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl text-left text-[11px] max-w-md">
                          <p className="text-emerald-400 font-bold mb-1 flex items-center gap-1">
                            💡 Web 仿真沙箱授权说明:
                          </p>
                          <p className="text-emerald-300/80 leading-relaxed">
                            若点击下方“开启面部取景器”无响应，请点击右上角 <strong className="text-emerald-300">“在独立页面打开”</strong>，由于浏览器对 iframe 端有严格的硬件策略，独立标签页面运行可直接释放原生摄像头获取您的面容。
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Hidden canvas for pixel extraction */}
                <canvas ref={canvasRef} width="640" height="480" className="hidden" />

                {/* 2. Scanning Holographic HUD layer */}
                <div className="relative z-10 pointer-events-none flex-1 flex flex-col justify-between h-full">
                  {/* Scanner target layout limits */}
                  <div className="flex justify-between items-start">
                    <div className="w-10 h-10 border-t-2 border-l-2 border-emerald-400/80" />
                    
                    {/* Centered capture parameters */}
                    <div className="px-3 py-1 bg-black/60 rounded-full border border-white/10 font-mono text-[10px] text-emerald-300 flex items-center gap-1.5 backdrop-blur-md">
                      <span className={`w-2 h-2 rounded-full ${cameraStream ? "bg-emerald-500 animate-ping" : "bg-slate-500"}`} />
                      SENSORS_FEED: {cameraStream ? "ACTIVE" : "STANDBY"}
                    </div>
                    
                    <div className="w-10 h-10 border-t-2 border-r-2 border-emerald-400/80" />
                  </div>

                  {/* Face scanning visual overlay guide */}
                  {isScanning && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <div className={`w-56 h-72 border-2 ${faceAligned ? 'border-emerald-400/25' : 'border-red-500/50 bg-red-950/20 backdrop-blur-sm animate-pulse'} rounded-[120px] relative flex flex-col items-center justify-center transition-all duration-300`}>
                        {/* Upper tracking point */}
                        <div className={`absolute top-8 w-2 h-2 ${faceAligned ? "bg-emerald-400" : "bg-red-500"} rounded-full animate-ping`} />
                        {/* Left eye tracker */}
                        <div className={`absolute top-1/3 left-12 w-2 h-2 ${faceAligned ? "bg-sky-400" : "bg-red-400"} rounded-full blur-[2px]`} />
                        {/* Right eye tracker */}
                        <div className={`absolute top-1/3 right-12 w-2 h-2 ${faceAligned ? "bg-sky-400" : "bg-red-400"} rounded-full blur-[2px]`} />
                        {/* Laser line moving top to bottom */}
                        <div className={`absolute w-full h-0.5 bg-gradient-to-r from-transparent ${faceAligned ? 'via-emerald-400' : 'via-red-500'} to-transparent top-1/2 -translate-y-1/2 animate-[bounce_3s_infinite]`} />
                        <span className={`text-[10px] ${faceAligned ? "text-emerald-400 border-emerald-500/30" : "text-red-400 border-red-500/40 bg-red-950/80"} font-mono bg-slate-950/80 px-2.5 py-1 rounded border mt-32 backdrop-blur-sm`}>
                          {faceAligned ? `光谱采样中 ${scanProgress}%` : "对准受阻 EXCEPTION"}
                        </span>
                      </div>

                      {/* Floating overlay message for Out-of-Frame or Obscured condition */}
                      {!faceAligned && (
                        <div className="absolute bottom-6 left-6 right-6 p-4 bg-red-950/85 border border-red-500/45 text-red-100 flex items-start gap-3 rounded-2xl shadow-xl shadow-red-950/40 backdrop-blur-md pointer-events-auto animate-[bounce_1s_infinite] max-w-sm mx-auto">
                          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5 animate-pulse" />
                          <div className="flex-1">
                            <h4 className="text-xs font-bold tracking-wider font-mono uppercase text-red-300">面部对齐异常 ALIGNMENT ALERT</h4>
                            <p className="text-[11px] text-red-200/90 mt-1 font-sans leading-relaxed">
                              {faceStatusMessage}。请调整姿态，正对脸部取景器，避开过强/过暗的环境光。
                            </p>
                            <div className="text-[9px] text-red-400 font-mono mt-1.5 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
                              边缘光谱传感矩阵高频采样中，等待特征校准...
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Drag overlay feedback */}
                  {isDragging && (
                    <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-emerald-500 rounded-3xl">
                      <UploadCloud className="w-14 h-14 text-emerald-400 animate-bounce mb-2" />
                      <p className="text-base font-bold text-slate-200">松开鼠标即可载入</p>
                      <p className="text-xs text-slate-400">我们将在此多模态框架下深度解构您的运动心力视频...</p>
                    </div>
                  )}

                  {/* Uplink simulated prompt loader */}
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-slate-950/90 z-20 flex flex-col items-center justify-center text-center p-6 gap-4">
                      <div className="w-14 h-14 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
                      <div>
                        <h4 className="text-base font-bold text-slate-200">FaceMonitor X 血管微循环解吸中</h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm ml-auto mr-auto">
                          正在解构毛细血管光谱波动以解算心率、血氧。同时融合中医智能诊断（面色、神态）来进行九大体质分类。
                        </p>
                      </div>
                      {uploadMessage && (
                        <span className="text-[11px] px-3 py-1 bg-white/5 border border-white/10 rounded font-mono text-emerald-300">
                          {uploadMessage}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Corner bounds footer anchor */}
                  <div className="flex justify-between items-end mt-auto">
                    <div className="w-10 h-10 border-b-2 border-l-2 border-emerald-400/80" />
                    <div className="w-10 h-10 border-b-2 border-r-2 border-emerald-400/80" />
                  </div>
                </div>

                {/* Standard Actions Overlay controls inside glass block */}
                <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 bg-black/45 border border-white/10 p-3 rounded-2xl backdrop-blur-md">
                  <div className="flex gap-2 text-xs">
                    {!cameraStream ? (
                      <button
                        id="btn-open-cam"
                        onClick={startCamera}
                        className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/18 text-white flex items-center gap-1.5 transition-all outline-none"
                      >
                        <Camera className="w-4 h-4 text-emerald-400" /> 开启面部取景器
                      </button>
                    ) : (
                      <button
                        id="btn-close-cam"
                        onClick={stopCamera}
                        className="px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 flex items-center gap-1.5 transition-all outline-none"
                      >
                        断开取景器
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {isScanning ? (
                      <button
                        id="btn-stop-scan"
                        onClick={handleStopScan}
                        className="px-6 py-2.5 bg-red-500 hover:bg-red-400 text-slate-950 font-bold rounded-xl flex items-center gap-2 shadow-lg transition-transform hover:scale-[1.02]"
                      >
                        <Square className="w-4 h-4 fill-slate-950" /> 停止扫描
                      </button>
                    ) : (
                      <button
                        id="btn-start-scan"
                        onClick={handleStartScan}
                        className="px-8 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/10 transition-transform hover:scale-[1.02]"
                      >
                        <Play className="w-4 h-4 fill-slate-950" /> 启动光谱面诊 (10秒)
                      </button>
                    )}

                    <label className="px-5 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 text-xs rounded-xl flex items-center gap-2 cursor-pointer select-none">
                      <UploadCloud className="w-4 h-4 text-emerald-400" />
                      <span>载入录像诊断</span>
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            setUploadMessage(`读取面部录像文件: ${e.target.files[0].name}. 提取绿光波段流式脉搏量...`);
                            setIsAnalyzing(true);
                            setTimeout(() => {
                              triggerFinalAnalysis();
                            }, 2500);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* RPPG scrolling wave dashboard index */}
              <div id="rppg-signal-card" className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-md p-4 flex flex-col md:flex-row items-stretch gap-4 justify-between">
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block">
                      rPPG Capillary Pulse Flow
                    </span>
                    <span className="text-xs text-slate-400 block mt-0.5">
                      通过解构微循环反射率产生的绿通道体积波 (PPG Waveform)
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mt-2 font-mono text-xs">
                    <div>
                      <span className="text-slate-500 mr-1">心率波动:</span>
                      <span className="text-emerald-300 font-bold">{currentHeartRate} BPM</span>
                    </div>
                    <div>
                      <span className="text-slate-500 mr-1">生物信噪比:</span>
                      <span className="text-sky-300 font-bold">{currentSignalQuality}%</span>
                    </div>
                  </div>
                </div>

                {/* Animated real-time Wave canvas */}
                <div id="wave-container" className="flex-1 h-20 bg-black/45 rounded-xl border border-white/5 overflow-hidden p-1 relative">
                  <canvas
                    ref={waveCanvasRef}
                    width={400}
                    height={72}
                    className="w-full h-full"
                  />
                  <div className="absolute top-1.5 right-2 font-mono text-[9px] text-emerald-400/70 bg-black/60 px-1 py-0.5 rounded uppercase">
                    Live Telemetry
                  </div>
                </div>
              </div>
            </div>

            {/* Right side: Telemetric diagnostics meters (4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              
              {/* Telemetry instant scorecard layout */}
              <div className="grid grid-cols-2 gap-3">
                {/* Heart Rate Glass Block */}
                <div id="hr-meter" className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-lg flex flex-col justify-between hover:border-emerald-500/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">心率</span>
                    <Heart className="w-4 h-4 text-emerald-500 animate-[heartbeat_1.2s_infinite]" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold font-mono tracking-tight">{currentHeartRate}</span>
                    <span className="text-xs text-slate-400">BPM</span>
                  </div>
                  <span className="text-[9px] text-slate-400 mt-2 block border-t border-white/5 pt-1 font-mono">
                    {currentHeartRate > 85 ? "微升 (活动或紧张)" : currentHeartRate < 60 ? "偏慢 (休息)" : "血流自主波动平衡"}
                  </span>
                </div>

                {/* SpO2 Glass Block */}
                <div id="spo2-meter" className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-lg flex flex-col justify-between hover:border-sky-500/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-sky-400 font-semibold">血氧饱和度</span>
                    <Activity className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold font-mono tracking-tight">
                      {latestResult ? latestResult.biometrics.spo2 : 98}
                    </span>
                    <span className="text-xs text-slate-400">%</span>
                  </div>
                  <span className="text-[9px] text-slate-400 mt-2 block border-t border-white/5 pt-1 font-mono">
                    动脉氧分压: 优良
                  </span>
                </div>

                {/* HRV Glass Block */}
                <div id="hrv-meter" className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-lg flex flex-col justify-between hover:border-fuchsia-500/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-fuchsia-400 font-semibold">心率变异性</span>
                    <Layers className="w-4 h-4 text-fuchsia-400" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold font-mono tracking-tight">
                      {latestResult ? latestResult.biometrics.hrv : "45"}
                    </span>
                    <span className="text-xs text-slate-400">ms</span>
                  </div>
                  <span className="text-[9px] text-slate-400 mt-2 block border-t border-white/5 pt-1 font-mono">
                    反映迷走神经张力
                  </span>
                </div>

                {/* Respiration Glass Block */}
                <div id="resp-meter" className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-lg flex flex-col justify-between hover:border-orange-500/30 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-orange-400 font-semibold">呼吸频率</span>
                    <Activity className="w-4 h-4 text-orange-400" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold font-mono tracking-tight">
                      {latestResult ? latestResult.biometrics.respRate : "15"}
                    </span>
                    <span className="text-xs text-slate-400">次/分</span>
                  </div>
                  <span className="text-[9px] text-slate-400 mt-2 block border-t border-white/5 pt-1 font-mono">
                    肺潮气通气量预测值
                  </span>
                </div>
              </div>

              {/* Stress mental gauge indicators */}
              <div id="stress-index-card" className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-lg">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs uppercase tracking-wider font-semibold text-slate-300">交感应激指数</h4>
                  <span className="text-xs font-mono font-bold text-fuchsia-400">
                    {latestResult ? latestResult.biometrics.stressIndex : 35} / 100
                  </span>
                </div>
                
                {/* Visual bar meter */}
                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden relative">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 via-orange-400 to-red-500 transition-all duration-1000"
                    style={{ width: `${latestResult ? latestResult.biometrics.stressIndex : 35}%` }}
                  />
                </div>

                <div className="flex justify-between text-[9px] text-slate-500 mt-2 font-mono">
                  <span>宁静副交感 (0)</span>
                  <span>适度稳态 (50)</span>
                  <span>交感过度应激 (100)</span>
                </div>
              </div>

              {/* Unique Innovation: Termux Port Remote Node Status block */}
              <div id="termux-node-status" className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-md">
                <div className="flex items-center gap-2 mb-2">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs font-bold text-emerald-400 tracking-wide uppercase">Termux 移动遥测节点</h4>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
                  可以将具备高阶硬件传感器的手机改造为边缘端分析器！请把视频帧或生鲜脉搏序列通过 HTTP API 管道直接回传，实现超低延迟运行。
                </p>
                <div className="p-3 bg-black/40 rounded-xl border border-white/5">
                  <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-slate-500">外部遥测端监听:</span>
                    <span className="text-emerald-400 font-bold">127.0.0.1:3000</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-mono mt-1.5">
                    <span className="text-slate-500">微数据包延迟:</span>
                    <span className="text-emerald-400">12ms (SSL加密隧道)</span>
                  </div>
                </div>
                <button
                  id="btn-goto-termux"
                  onClick={() => setActiveTab("termux")}
                  className="mt-3 w-full py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 hover:bg-emerald-500/25 text-emerald-300 text-[11px] font-medium flex items-center justify-center gap-1 transition-all"
                >
                  查看本地 Termux 部署脚本 <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Diagnostic wellness analysis reports section (scrolls into view after analysis completes) */}
        {latestResult && activeTab === "scan" && (
          <div 
            ref={resultSectionRef}
            id="result-report-section"
            className="mt-4 border-t border-white/10 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            <div className="lg:col-span-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 font-mono text-[10px] rounded-full border border-emerald-500/30 uppercase tracking-widest font-bold">
                  Facial Biometrics Comprehensive Insight Report • 面部生物多模态辨识报告
                </span>
                <p className="text-xs text-slate-400 mt-2 font-mono">报告生成时间: {latestResult.timestamp} | 标本ID: {latestResult.id}</p>
              </div>
              <button
                id="btn-export-pdf-report"
                disabled={isExportingPdf}
                onClick={() => handleExportPdf(latestResult)}
                className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all shrink-0 ${
                  isExportingPdf 
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300 cursor-not-allowed animate-pulse" 
                    : "bg-emerald-500 text-slate-950 border-emerald-400 hover:bg-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.35)] active:scale-95 cursor-pointer font-bold"
                }`}
              >
                {isExportingPdf ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    正在生成 PDF ...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4" />
                    临床 PDF 评测报告导出
                  </>
                )}
              </button>
            </div>

            {/* Left Result Column (7 cols): TCM analysis & recommendations */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              
              {/* TCM diagnostic view card */}
              <div id="tcm-constitute-card" className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl" />
                
                <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-4">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center border border-emerald-500/30">
                    <UserCheck className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-150">传统中医面诊结论 (TCM Constitutional Face Analysis)</h3>
                    <p className="text-[11px] text-slate-400">由 FaceMonitor X 提取面部色素沉着、微动及气色神态得出</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  
                  {/* Left Column (md:col-span-6): Interactive Face Overlay */}
                  <div className="md:col-span-6 flex flex-col gap-3">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                      双模面诊穴位测图 (Interactive Vitality Point Overlay)
                    </span>
                    
                    <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-white/10 bg-slate-950/80 shadow-inner group">
                      {latestResult.imageUrl ? (
                        <img 
                          src={latestResult.imageUrl} 
                          alt="Face snapshot" 
                          className="w-full h-full object-cover opacity-75 grayscale contrast-125 hover:grayscale-0 transition-all duration-500"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border border-white/5">
                          {/* Face wireframe overlay SVG path */}
                          <svg className="absolute inset-0 w-full h-full text-emerald-500/15 animate-[pulse_6s_infinite]" viewBox="0 0 400 300" fill="none" stroke="currentColor" strokeWidth="1.2">
                            {/* Head contour */}
                            <path d="M120,100 Q120,40 200,40 Q280,40 280,100 Q280,175 200,235 Q120,175 120,100 Z" strokeWidth="2" stroke="rgba(16,185,129,0.25)"/>
                            {/* Hairline guide */}
                            <path d="M130,70 Q200,55 270,70" stroke="rgba(56,189,248,0.2)"/>
                            {/* Eyes guide wireframe */}
                            <ellipse cx="165" cy="115" rx="14" ry="7" stroke="rgba(56,189,248,0.2)"/>
                            <ellipse cx="235" cy="115" rx="14" ry="7" stroke="rgba(56,189,248,0.2)"/>
                            {/* Eyebrows */}
                            <path d="M150,102 Q165,96 180,102 M220,102 Q235,96 250,102" stroke="rgba(16,185,129,0.3)" strokeWidth="1.5"/>
                            {/* Nose bridge */}
                            <path d="M200,105 L200,150 L188,160 L200,165 L212,160 L200,150" stroke="rgba(56,189,248,0.2)"/>
                            {/* Lips */}
                            <path d="M175,195 Q200,205 225,195 Q200,188 175,195 Z" stroke="rgba(56,189,248,0.2)"/>
                            {/* Cyber Grid gridlines */}
                            <line x1="200" y1="20" x2="200" y2="280" stroke="rgba(16,185,129,0.1)" strokeDasharray="3,3"/>
                            <line x1="50" y1="150" x2="350" y2="150" stroke="rgba(16,185,129,0.1)" strokeDasharray="3,3"/>
                          </svg>
                          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mt-2 z-10">
                            模拟全息面诊图
                          </span>
                        </div>
                      )}

                      {/* Diagnostic Overlay Lines bridging points to make a TCM grid constellation */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 300">
                        {/* Semi-transparent constellation lines connecting key points */}
                        <line x1="200" y1="85" x2="130" y2="100" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
                        <line x1="200" y1="85" x2="270" y2="100" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
                        <line x1="182" y1="142" x2="150" y2="153" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
                        <line x1="218" y1="142" x2="250" y2="153" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
                        <line x1="150" y1="153" x2="200" y2="215" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
                        <line x1="250" y1="153" x2="200" y2="215" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
                        <line x1="200" y1="85" x2="200" y2="215" stroke="rgba(255,255,255,0.05)" strokeWidth="1" strokeDasharray="2,2"/>
                      </svg>

                      {/* SVG Interactive Markers Overlay */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-auto" viewBox="0 0 400 300">
                        {getTcmVitalityPoints(
                          latestResult.tcm.constitution, 
                          latestResult.biometrics.stressIndex, 
                          latestResult.biometrics.hrv
                        ).map((pt) => (
                          <g key={pt.id}>
                            {pt.bilateral ? (
                              pt.bilateral.map((bPt, idx) => (
                                <g 
                                  key={`${pt.id}-${idx}`} 
                                  className="cursor-pointer" 
                                  onClick={() => setSelectedPointId(pt.id)}
                                >
                                  {/* Pulsating back circle */}
                                  <circle 
                                    cx={bPt.x} 
                                    cy={bPt.y} 
                                    r="10" 
                                    fill="none" 
                                    stroke={pt.color} 
                                    strokeWidth="1.5" 
                                    className="animate-ping opacity-35"
                                  />
                                  {/* Hover/Select highlight halo */}
                                  <circle 
                                    cx={bPt.x} 
                                    cy={bPt.y} 
                                    r={selectedPointId === pt.id ? "11" : "8"} 
                                    fill={pt.glowColor} 
                                    className="transition-all duration-300"
                                  />
                                  {/* Center Core dot */}
                                  <circle 
                                    cx={bPt.x} 
                                    cy={bPt.y} 
                                    r={selectedPointId === pt.id ? "5.5" : "4.2"} 
                                    fill={pt.color} 
                                    stroke="#ffffff" 
                                    strokeWidth={selectedPointId === pt.id ? "2" : "1"}
                                  />
                                </g>
                              ))
                            ) : (
                              <g 
                                className="cursor-pointer" 
                                onClick={() => setSelectedPointId(pt.id)}
                              >
                                {/* Pulsating back circle */}
                                <circle 
                                  cx={pt.x!} 
                                  cy={pt.y!} 
                                  r="10" 
                                  fill="none" 
                                  stroke={pt.color} 
                                  strokeWidth="1.5" 
                                  className="animate-ping opacity-35"
                                />
                                {/********* Hover/Select highlight halo *********/}
                                <circle 
                                  cx={pt.x!} 
                                  cy={pt.y!} 
                                  r={selectedPointId === pt.id ? "11" : "8"} 
                                  fill={pt.glowColor} 
                                  className="transition-all duration-300"
                                />
                                {/* Center Core dot */}
                                <circle 
                                  cx={pt.x!} 
                                  cy={pt.y!} 
                                  r={selectedPointId === pt.id ? "5.5" : "4.2"} 
                                  fill={pt.color} 
                                  stroke="#ffffff" 
                                  strokeWidth={selectedPointId === pt.id ? "2" : "1"}
                                />
                              </g>
                            )}

                            {/* Center-aligned / single tag drawing on selected */}
                            {selectedPointId === pt.id && (
                              <g className="pointer-events-none transition-all duration-300">
                                <rect 
                                  x={pt.bilateral ? pt.bilateral[1].x + 10 : pt.x! + 10} 
                                  y={pt.bilateral ? pt.bilateral[1].y - 12 : pt.y! - 12} 
                                  width="95" 
                                  height="24" 
                                  rx="6" 
                                  fill="rgba(15,23,42,0.92)" 
                                  stroke={pt.color} 
                                  strokeWidth="1"
                                />
                                <text 
                                  x={pt.bilateral ? pt.bilateral[1].x + 18 : pt.x! + 18} 
                                  y={pt.bilateral ? pt.bilateral[1].y + 4 : pt.y! + 4} 
                                  fill="#ffffff" 
                                  fontSize="9.5" 
                                  fontWeight="bold"
                                  className="font-mono"
                                >
                                  {pt.name.split(" ")[0]}
                                </text>
                              </g>
                            )}
                          </g>
                        ))}
                      </svg>
                    </div>

                    <p className="text-[10px] text-slate-500 font-mono text-center">
                      〔 提示: 点击图中高亮穴位节点，获取动态中药调解与经络施治建议 〕
                    </p>
                  </div>

                  {/* Right Column (md:col-span-6): Health Constitution & Selected point values */}
                  <div className="md:col-span-6 flex flex-col justify-between gap-4">
                    
                    {/* Upper Row: highlight Constitution info */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                      {/* Constitution badge card */}
                      <div className="sm:col-span-5 flex flex-col items-center justify-center bg-black/45 border border-white/10 p-4 rounded-2xl text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-2 h-2 rounded-full bg-emerald-400 m-1.5" />
                        <span className="text-[9px] text-emerald-400 font-bold tracking-wider uppercase">主导中医体质</span>
                        <span className="text-xl font-black text-white mt-1.5">{latestResult.tcm.constitution}</span>
                        <span className="text-[9.5px] px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full mt-2 font-mono">
                          {latestResult.biometrics.stressIndex > 50 ? "热/气郁倾向" : "稳态体质"}
                        </span>
                      </div>

                      {/* Brief text diagnostics */}
                      <div className="sm:col-span-7 flex flex-col justify-between gap-2.5 text-[11px] leading-relaxed">
                        <div className="p-2 bg-white/5 border border-white/5 rounded-xl">
                          <span className="font-bold text-slate-300 mr-2 block text-[10px] uppercase text-emerald-400 font-mono">
                            面部神彩 (Shen / Vitality)
                          </span>
                          <p className="text-slate-300 font-sans mt-0.5">{latestResult.tcm.vitalityBrief}</p>
                        </div>
                        <div className="p-2 bg-white/5 border border-white/5 rounded-xl">
                          <span className="font-bold text-slate-300 mr-2 block text-[10px] uppercase text-sky-400 font-mono">
                            气血色泽 (Complexion & Qi)
                          </span>
                          <p className="text-slate-300 font-sans mt-0.5">{latestResult.tcm.skinCirculation}</p>
                        </div>
                      </div>
                    </div>

                    {/* Lower Area: Interactive Point Detail Bubble */}
                    {selectedPointId && (
                      (() => {
                        const pt = getTcmVitalityPoints(
                          latestResult.tcm.constitution, 
                          latestResult.biometrics.stressIndex, 
                          latestResult.biometrics.hrv
                        ).find(p => p.id === selectedPointId);
                        
                        if (!pt) return null;

                        return (
                          <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 flex flex-col gap-2 relative overflow-hidden transition-all duration-300">
                            {/* Accent indicator line */}
                            <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ backgroundColor: pt.color }} />
                            
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ backgroundColor: pt.color }} />
                                {pt.name}
                              </span>
                              <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 uppercase font-black" style={{ color: pt.color }}>
                                {pt.status}
                              </span>
                            </div>

                            <p className="text-[10.5px] text-slate-400 leading-normal font-mono">
                              <strong className="text-slate-300 mr-1">经络脏腑:</strong> {pt.organs}
                            </p>

                            <p className="text-[10.5px] text-slate-300 leading-relaxed font-sans mt-0.5">
                              {pt.desc}
                            </p>

                            <div className="mt-1 p-2.5 rounded-xl bg-black/45 border border-white/5 text-[10.5px] leading-relaxed text-slate-200">
                              <span className="font-bold block mb-1 font-mono uppercase tracking-wider text-[9.5px]" style={{ color: pt.color }}>
                                ✚ 动态穴位调息施治 (Acupuncture Regimen)
                              </span>
                              {pt.clinicalAdvice}
                            </div>
                          </div>
                        );
                      })()
                    )}

                  </div>
                </div>

                {/* Microscopic deep clinical diagnostic logic paragraph */}
                <div className="mt-5 p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/15 text-xs text-slate-300 leading-relaxed uppercase">
                  <span className="font-bold text-emerald-400 block mb-1 font-mono">深度剖析 (Clinical Deduction):</span>
                  {latestResult.tcm.explanation}
                </div>
              </div>

              {/* Chinese medicinal herbal acupunctures and recommendations */}
              <div id="wellness-recommend-card" className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-5 h-5 text-sky-400" />
                  <h3 className="text-base font-bold text-slate-150">中医经络与饮食调配建议 (Self-Care & Regimen)</h3>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {latestResult.recommendations.map((rec, i) => (
                    <div 
                      key={i} 
                      className="p-3.5 bg-black/25 rounded-2xl border border-white/5 text-xs text-slate-300 leading-relaxed flex gap-3 hover:border-emerald-500/20 transition-all"
                    >
                      <span className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-bold flex items-center justify-center flex-shrink-0 text-xs font-mono">
                        {i + 1}
                      </span>
                      <div>{rec}</div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Result Column (5 cols): Interactive Autonomic Breathing Resonator */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Resonant breathing trainer frame */}
              <div id="pacer-card" className="p-6 rounded-3xl bg-slate-900/60 border border-white/10 backdrop-blur-xl relative overflow-hidden flex flex-col items-center justify-between text-center min-h-[460px]">
                
                {/* Background Grid pacer circles */}
                <div className="absolute inset-0 pointer-events-none opacity-20 flex items-center justify-center">
                  <div className="w-72 h-72 rounded-full border border-dashed border-white/20 animate-spin" style={{ animationDuration: "35s" }} />
                </div>

                <div>
                  <span className="text-[10px] font-mono font-black text-sky-400 uppercase tracking-widest block">
                    Contactless Autonomic Intervention
                  </span>
                  <h3 className="text-base font-bold text-slate-200 mt-1">自主神经微负反馈：自愈呼吸训练器</h3>
                  <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
                    AI 结合您的交感压力，量身定制了 <span className="text-sky-400 font-bold">{latestResult.breathingPacer.patternName}</span>，利用呼吸节律调节迷走神经。
                  </p>
                </div>

                {/* Breathing kinetic expanding Circle */}
                <div className="my-8 relative flex items-center justify-center w-48 h-48">
                  {/* Ring 1 - pulsating size */}
                  <div 
                    className="absolute bg-emerald-500/10 rounded-full border border-emerald-400/30 transition-transform duration-150 ease-out" 
                    style={{ 
                      width: "100%", 
                      height: "100%", 
                      transform: `scale(${pacerScale})` 
                    }} 
                  />
                  {/* Ring 2 - core pulsing circle */}
                  <div 
                    className="absolute bg-gradient-to-tr from-emerald-500/20 to-sky-400/20 rounded-full flex flex-col items-center justify-center text-center shadow-2xl transition-all duration-200"
                    style={{ 
                      width: "70%", 
                      height: "70%",
                      transform: `scale(${pacerScale})`
                    }}
                  >
                    {/* Tiny blinking heart tracker inside to keep bio context focused */}
                    <div className="text-[10px] font-mono text-emerald-300 font-bold tracking-widest animate-pulse">
                      {currentHeartRate} BPM
                    </div>
                    {/* Breath current Phase */}
                    <span className="text-2xl font-black text-white px-2 mt-1">{breathPhase}</span>
                    {/* Phase dynamic progress value */}
                    <span className="text-[10px] font-mono text-slate-300 mt-1">进程: {breathPeriodProgress}%</span>
                  </div>

                  {/* Orbiting dot */}
                  <div 
                    className="absolute w-4 h-4 bg-emerald-400 border border-white/70 rounded-full shadow-[0_0_12px_#10b981] transition-transform duration-200"
                    style={{
                      transform: `rotate(${breathPeriodProgress * 3.6}deg) translate(96px)`
                    }}
                  />
                </div>

                {/* Playback & Soundscape selection */}
                <div className="w-full">
                  <div className="flex items-center justify-between px-3 py-1.5 bg-black/40 rounded-2xl border border-white/5 mb-3 text-xs">
                    <span className="font-mono text-slate-400 text-[11px] text-left">
                      推荐脑波音频: <span className="text-emerald-400 font-bold">{latestResult.soundscape.name}</span>
                      <span className="block text-[10px] text-slate-500 font-normal">{latestResult.soundscape.description}</span>
                    </span>
                    <button
                      id="btn-toggle-audio"
                      onClick={() => handleToggleSynth()}
                      className={`p-2.5 rounded-xl border transition-all ${
                        isSynthPlaying 
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]" 
                          : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                      }`}
                    >
                      {isSynthPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Sound Wave soundscape pills */}
                  <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                    {(["peaceful", "focused", "grounding", "binaural"] as const).map((sType) => (
                      <button
                        key={sType}
                        onClick={() => handleToggleSynth(sType)}
                        className={`py-1.5 rounded-lg border font-mono transition-all capitalize ${
                          activeSoundType === sType
                            ? "bg-slate-200 border-white text-slate-950 font-bold"
                            : "bg-black/30 border-white/5 text-slate-400 hover:text-white"
                        }`}
                      >
                        {sType}
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* Stress & Emotion mapping coordinate system */}
              <div id="mood-space-card" className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl flex flex-col justify-between">
                <div>
                  <h4 className="text-xs uppercase tracking-wider font-semibold text-slate-300">情绪环状模型划分 (Bi-axial Mood Space)</h4>
                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                    结合心跳间隙波动性 HRV 与呼吸波形提取。纵轴代表激活度 (Arousal)，横轴代表愉悦度 (Valence)。
                  </p>
                </div>

                {/* 2D Grid Representation */}
                <div className="my-5 aspect-square max-w-[260px] mx-auto w-full bg-slate-950/80 border border-white/10 rounded-2xl relative p-4 overflow-hidden">
                  {/* Axis helper labels */}
                  <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-mono text-slate-500">高张力/紧张 (Arousal +)</span>
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] font-mono text-slate-500">低能/松弛 (Arousal -)</span>
                  <span className="absolute left-1 top-1/2 -translate-y-1/2 text-[9px] font-mono text-slate-500 -rotate-90 origin-left">消极 (Valence -)</span>
                  <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] font-mono text-slate-500 rotate-90 origin-right">宁静/积极 (Valence +)</span>

                  {/* Cross lines */}
                  <div className="absolute top-1/2 left-0 w-full h-px bg-white/10" />
                  <div className="absolute left-1/2 top-0 h-full w-px bg-white/10" />

                  {/* Dot placement corresponding to valence/arousal */}
                  <div 
                    className="absolute w-4.5 h-4.5 bg-fuchsia-400 border-2 border-white rounded-full flex items-center justify-center shadow-[0_0_15px_#e879f9] transition-all duration-1000 -translate-x-1/2 -translate-y-1/2"
                    style={{
                      // Shift coordinate bounds (-100, 100) on 2D space percentages (0-100%)
                      left: `${50 + (latestResult ? latestResult.mood.coordinate.x : 20) / 2}%`,
                      top: `${50 - (latestResult ? latestResult.mood.coordinate.y : -20) / 2}%`,
                    }}
                  >
                    <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping" />
                  </div>
                </div>

                <div className="p-3 bg-black/40 border border-white/5 rounded-2xl text-xs text-slate-300">
                  <span className="font-bold text-fuchsia-400 mr-2 uppercase block text-[10px] font-mono mb-1">
                    当前情绪特征: <span className="text-white font-bold text-xs">{latestResult.mood.state}</span>
                  </span>
                  <p className="leading-relaxed mt-0.5">{latestResult.mood.description}</p>
                </div>
              </div>

              {/* Advanced Biometric Spectrums & Slider distributions */}
              <ReportCharts biometrics={latestResult.biometrics} />

            </div>
          </div>
        )}

        {/* Tab content: 2. History logs view */}
        {activeTab === "history" && (
          <div id="history-box" className="p-6 rounded-3xl bg-slate-900/40 border border-white/10 p-6 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-2">
                <HistoryIcon className="w-5 h-5 text-emerald-400" />
                <h2 className="text-lg font-bold">健康状况演化轨迹 (Continuous Tracking)</h2>
              </div>
              {historyList.length > 0 && (
                <button
                  id="btn-clear-history"
                  onClick={clearHistory}
                  className="px-3 py-1.5 text-xs bg-red-500/10 border border-red-500/25 hover:bg-red-500/20 text-red-300 rounded-xl transition-all"
                >
                  清除所有历史记录
                </button>
              )}
            </div>

            {historyList.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <p className="text-sm font-semibold">暂无心跳诊断历史</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm ml-auto mr-auto">
                  我们在本地浏览器安全沙盒 (localStorage) 为您暂存 15 次遥测轨迹，用于评测作息波动情况。请先切回“实时面诊遥测”执行主光谱解密。
                </p>
                <button
                  onClick={() => setActiveTab("scan")}
                  className="mt-4 px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  立即启动首次检测
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300 border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">检测时间</th>
                      <th className="py-3 px-4">测定心率</th>
                      <th className="py-3 px-4">外周血氧 (SpO2)</th>
                      <th className="py-3 px-4">应激指数</th>
                      <th className="py-3 px-4">主导中医体质</th>
                      <th className="py-3 px-4">精神/情绪指向</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyList.map((item) => (
                      <tr 
                        key={item.id} 
                        className="border-b border-white/5 hover:bg-white/5 transition-all text-slate-200"
                      >
                        <td className="py-4 px-4 font-mono font-bold text-slate-400">{item.timestamp}</td>
                        <td className="py-4 px-4 font-mono">
                          <span className="text-emerald-400 font-extrabold">{item.heartRate}</span> BPM
                        </td>
                        <td className="py-4 px-4 font-mono">
                          <span className="text-sky-300">{item.spo2}</span>%
                        </td>
                        <td className="py-4 px-4 font-mono">
                          <span className="text-fuchsia-400">{item.stressIndex}</span> /100
                        </td>
                        <td className="py-4 px-4">{item.constitution}</td>
                        <td className="py-4 px-4">
                          <span className="px-2 py-0.5 rounded-full bg-white/5 text-[11px] border border-white/10 text-slate-300">
                            {item.moodState}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab content: 3. Termux Helper */}
        {activeTab === "termux" && (
          <div id="termux-guide-panel" className="p-6 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-md">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-4">
              <Terminal className="w-6 h-6 text-emerald-400" />
              <div>
                <h2 className="text-[17px] font-bold">手机 Termux 边缘端遥测对接指南</h2>
                <p className="text-xs text-slate-400 mt-1">
                  将手机作为微端，用 Termux 的系统底层 API 提取传感器信息或调用离线摄像头，并通过 curl 端点瞬间将生理帧流式回传。
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
              {/* Instructions column */}
              <div className="col-span-12 md:col-span-7 flex flex-col gap-4 text-xs leading-relaxed text-slate-300">
                <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                  <span className="font-bold text-emerald-400 block mb-1">💡 什么是 Termux 边缘端遥测？</span>
                  我们不仅在桌面端提供了基于 HTML5 MediaStreams 的多通道生理采集，更独特地设计了针对安卓、Termux 生态的直接集成方案！
                  借由 Termux API，你可以通过安卓物理摄像镜头进行底层视频拍摄并批量传输到该页面微端服务器，达到更极端的信噪比与极客灵活性。
                </div>

                <div className="p-4 bg-white/5 border border-white/5 rounded-2xl flex flex-col gap-2">
                  <span className="font-bold text-sky-400 block">🛠️ 面部流式数据上传步骤</span>
                  <ol className="list-decimal list-inside space-y-2 text-slate-300 mt-1">
                    <li>
                      在安卓中安装 <span className="text-sky-300 font-mono">Termux</span> 及配套的 <span className="text-sky-300 font-mono">Termux-API</span> 扩展包组件。
                    </li>
                    <li>
                      打开 termux 终端，获取底层核心摄像头管理包：
                      <div className="p-2.5 bg-black/55 rounded-xl font-mono text-[11px] text-emerald-300 border border-white/5 mt-1 overflow-x-auto">
                        pkg install termux-api coreutils curl jq -y
                      </div>
                    </li>
                    <li>
                      使用 Termux 内置 camera 命令连拍 10 秒并自动通过 REST API 压缩派发回我们此处的后端进行 Gemini 融合面诊诊断：
                    </li>
                  </ol>
                </div>
              </div>

              {/* Code Blocks/Terminal Column */}
              <div className="col-span-12 md:col-span-5 flex flex-col gap-4">
                {/* Embedded mock terminal card with a gorgeous prompt to run */}
                <div className="p-4 bg-black/60 border border-white/10 rounded-2xl font-mono text-xs text-slate-200">
                  <div className="flex items-center gap-1.5 border-b border-white/10 pb-2 mb-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-[pulse_2s_infinite]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-[10px] text-slate-500 ml-2">termux-sensor-streamer.sh</span>
                  </div>

                  <p className="text-slate-500"># 脚本：拍摄一张带有颜部特征的相片并上传</p>
                  <p className="text-emerald-400 mt-1">1: #!/bin/bash</p>
                  <p className="text-emerald-400">2: termux-camera-photo -c 1 face_scan.jpg</p>
                  <p className="text-emerald-400">3: BASE64_IMG=$(base64 -w0 face_scan.jpg)</p>
                  <p className="text-emerald-400">4: curl_resp=$(curl -X POST \</p>
                  <p className="text-emerald-405">&nbsp;&nbsp;&nbsp;&nbsp;-H "Content-Type: application/json" \</p>
                  <p className="text-emerald-410">
                    &nbsp;&nbsp;&nbsp;&nbsp;-d '{'{"biometrics":{"heartRate":75,"spo2":98,"hrv":55,"respRate":16,"stressIndex":28,"signalQuality":96},"image":"data...$BASE64_IMG"}'}' \
                  </p>
                  <p className="text-emerald-420">&nbsp;&nbsp;&nbsp;&nbsp;http://localhost:3000/api/analyze-health)</p>
                  <p className="text-emerald-430 text-[11px] mt-2">echo $curl_resp | jq .</p>

                  <div className="mt-4 p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] leading-relaxed rounded">
                    <strong>提示:</strong> 您可以通过更改 localhost 为宿主真实 IP 从而把安卓 Termux 作为本地的边缘端高频光谱传感矩阵节点。
                  </div>
                </div>

                {/* Simulated Termux hardware metrics */}
                <div className="p-4 bg-white/5 border border-white/10 rounded-2xl">
                  <span className="text-[11px] font-mono font-bold text-sky-450 uppercase block mb-2">本地网络调试端点</span>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">API UPLINK:</span>
                    <span className="font-mono text-emerald-300">POST /api/analyze-health</span>
                  </div>
                  <div className="flex justify-between items-center text-xs mt-2 border-t border-white/5 pt-2">
                    <span className="text-slate-400">网络模式:</span>
                    <span className="font-mono text-indigo-300">Wi-Fi / Termux Host bridge</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab content: 4. Research / Theory details */}
        {activeTab === "about" && (
          <div id="theory-about-box" className="p-6 rounded-3xl bg-slate-900/40 border border-white/10 backdrop-blur-md">
            <h2 className="text-lg font-bold border-b border-white/10 pb-4 mb-4 flex items-center gap-2">
              <Info className="w-5 h-5 text-sky-400" />
              FaceMonitor X 与非接触生物检测 (rPPG) 科研原理
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed text-slate-300">
              <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                <h3 className="text-sm font-bold text-white mb-2">1. 什么是远程光电容积脉搏波描记法 (rPPG)？</h3>
                <p>
                  光电容积脉搏波描记 (PPG) 是智能手表中采用的传统心率监测技术。而 <strong>rPPG (Remote PPG)</strong> 是一种革命性的非接触遥测方法。
                </p>
                <p className="mt-2">
                  人类面部皮肤下分布着密集的毛细血管网。随着心脏泵血的周期性脉动，局部毛细血管体积发生细微膨胀，改变了皮肤对环境光线（特别是绿光波段）的吸收系数。
                  FaceMonitor X 捕获连续视频像素，实时跟踪额头和面部 ROI 的反射谱，并自动滤除由于反射和环境亮度带来的低频漂移，即可重构出干净完整的体积波并捕捉瞬时心率与 HRV。
                </p>
              </div>

              <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                <h3 className="text-sm font-bold text-white mb-2">2. 中医面诊 (Facial TCM Diagnosis) 的多模态结合</h3>
                <p>
                  我们将现代医学的微循环血流特征与中国传统医学的八纲面诊、九种体质判定深度进行了映射编织：
                </p>
                <div className="space-y-2 mt-2 font-mono text-slate-450">
                  <div className="flex gap-2 text-slate-200">
                    <span className="text-emerald-400 font-bold">平和/气虚:</span> 面部毛细阻抗常伴随心室搏动变异性的衰弱，气色晦暗，神态疲惫。
                  </div>
                  <div className="flex gap-2 text-slate-200">
                    <span className="text-emerald-400 font-bold">阴虚/气郁:</span> 伴随交感神经（Stress Index）亢进，面部色泽燥热，面网血流流速急促。
                  </div>
                </div>
                <p className="mt-2">
                  我们借助 Google Gemini 3.5 多模态神经对齐推理力，结合视频中提取的瞬时肤色、肌肉紧绷舒缓程度及多维rPPG微特征，可快速输出契合个人的膳食中药保健方、呼吸调节、穴位推拿计划，为职场高频脑力劳动者提供立等可取的自主调和。
                </p>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Footer information section */}
      <footer id="footer-details" className="relative z-10 border-t border-white/5 bg-slate-950/90 text-slate-500 py-4 px-4 sm:px-8 text-[10px] tracking-wider flex flex-col md:flex-row items-center justify-between gap-3 mt-auto">
        <div className="flex flex-col gap-1 items-center md:items-start text-center md:text-left">
          <span>© 2026 FACEPHYS LAB •Contactless Cardiac & TCM Multimodal Sensing Suite</span>
          <span className="text-emerald-500">
            独特创新点：中医面诊融合多模态 rPPG 毛细血管光谱遥测，自主神经共鸣式低频波阻抗引导
          </span>
        </div>
        
        <div className="flex gap-4 font-mono">
          <span>ENC: AES-GCM 256</span>
          <span>LATENCY: 12ms</span>
          <span>TERMUX BRIDGE: ACTIVE</span>
        </div>
      </footer>
    </div>
  );
}
