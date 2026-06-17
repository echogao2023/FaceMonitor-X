/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up substantial request limits for camera frame Base64 snapshots
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ limit: "25mb", extended: true }));

// Lazy initializer for Google GenAI client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not defined in the environment secrets. " +
      "Please configure your Gemini API Key in the Secrets panel in AI Studio Settings."
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// 1. Diagnostics endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    geminiConfigured: !!process.env.GEMINI_API_KEY,
  });
});

// 2. Multimodal Face Biometrics & TCM facial diagnostics
app.post("/api/analyze-health", async (req, res) => {
  try {
    const { biometrics, image } = req.body;
    if (!biometrics) {
      return res.status(400).json({ error: "Biometric measurements are required" });
    }

    let ai;
    try {
      ai = getGeminiClient();
    } catch (err: any) {
      // Graceful error when API key is missing. This prevents crashing and advises the user.
      return res.status(403).json({
        error: "GEMINI_API_KEY_MISSING",
        message: err.message,
        fallbackData: generateFallbackDiagnostic(biometrics),
      });
    }

    const parts: any[] = [];

    // Analyze image if provided
    let imageAnnotation = "";
    if (image && image.startsWith("data:image/")) {
      const match = image.match(/^data:(image\/\w+);base64,(.+)$/);
      if (match) {
        const mimeType = match[1];
        const base64Data = match[2];
        parts.push({
          inlineData: {
            mimeType,
            data: base64Data,
          },
        });
        imageAnnotation = "I have uploaded an actual camera frame photo containing my facial skin tone, eye conditions, and micro-expression parameters. Apply Traditional Chinese Medicine (TCM) diagnostic methods (面诊) on this face frame image and correlate it with the measured biometrics to yield high-quality, customized recommendations.";
      }
    } else {
      imageAnnotation = "No camera frame snapshot was captured, so please run an expert clinical projection and correlation strictly on the measured biometrics, applying advanced physiology trends and statistical models.";
    }

    const metricText = `
      Physiological rPPG Biometrics:
      - Real-time Heart Rate (HR): ${biometrics.heartRate} BPM (Beats Per Minute)
      - Blood Oxygen Saturation (SpO2): ${biometrics.spo2}%
      - Heart Rate Variability (HRV): ${biometrics.hrv} ms (high variance implies robust parasympathetic recovery; low implies stress/tension)
      - Respiration Rate (RR): ${biometrics.respRate} breaths/minute
      - Sympathovagal Mental Stress Index: ${biometrics.stressIndex}/100
      - Sensor Signal Quality: ${biometrics.signalQuality}/100
    `;

    const instructions = `
      You are FaceMonitor X, a clinical physiologist specializing in contactless remote photoplethysmography (rPPG) and Traditional Chinese Medicine (TCM) diagnostic arts (中医面诊).
      
      Your task is to analyze the user's physiological data and facial thermal/complexion state to produce a comprehensive wellness profile.
      
      ${imageAnnotation}

      ${metricText}

      Please synthetically correlate these parameters. For example:
      - High Heart Rate + Low HRV + high Respiration Rate suggests high Sympathetic activity (high mental stress).
      - Moderate Heart Rate + High HRV suggests good autonomic balance.
      - Slightly lower SpO2 under deep breathing may benefit from resonant pacing.
      
      Formulate a detailed, structured diagnosis that fits the JSON format requested. Your response MUST be written in Chinese and structured exactly as specified below:
      
      1. "tcm": Estimate the Traditional Chinese Medicine constitution (平和质, 气虚质, 阳虚质, 阴虚质, 痰湿质, 湿热质, 血瘀质, 气郁质, 特禀质).
         Explain how their face (Shen/vitality, complexion) correlates with this constitution and body state. 
      2. "mood": An emotional valence-arousal check (state label, in-depth text description, and float valence/arousal coordinate on a -100 to 100 spectrum).
      3. "recommendations": At least 4 highly customized recommendations involving:
         - A specific Chinese nutritional/herbal suggestion (e.g., 百合、菊花, Ginseng, Ginger)
         - Practical acupuncture/acupressure points with simple guide instruction (e.g., 内关穴 Neiguan, 百会穴 Baihui, 神门穴 Shenmen)
         - Light visual & physical somatic feedback tip.
      4. "breathingPacer": Configure a resonant breathing pattern (target breaths per minute, a pattern name, and duration of phases in milliseconds). Ensure the inhalation, holds, and exhalations match the relaxation direction.
      5. "soundscape": A tailored relaxing acoustic audio type to play during deep breathing (type: peaceful, focused, grounding, or binaural).

      Please return the response as pure JSON matching the schema definitions exactly.
    `;

    parts.push({ text: instructions });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: parts,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["tcm", "mood", "recommendations", "breathingPacer", "soundscape"],
          properties: {
            tcm: {
              type: Type.OBJECT,
              required: ["constitution", "vitalityBrief", "skinCirculation", "explanation"],
              properties: {
                constitution: { type: Type.STRING, description: "One of the 9 中医体质 (平和质, 气虚质, 阴虚质, 阳虚质, 痰湿质, 湿热质, 血瘀质, 气郁质, 特禀质)" },
                vitalityBrief: { type: Type.STRING, description: "Brief visual expression 'Shen' status, e.g., 神采奕奕, 略显倦容, 情绪内敛" },
                skinCirculation: { type: Type.STRING, description: "Facial color circulating description, e.g., 面色红润, 气色晦暗, 双目无神, 面部油光" },
                explanation: { type: Type.STRING, description: "Detailed diagnostic analysis describing Qi, Blood, organs, and dynamic biometric signs in Chinese" }
              }
            },
            mood: {
              type: Type.OBJECT,
              required: ["state", "description", "coordinate"],
              properties: {
                state: { type: Type.STRING, description: "Emotional state category, e.g., 宁静放松, 脑力疲劳, 轻度焦虑, 情绪充沛" },
                description: { type: Type.STRING, description: "Contextual mental status analysis linking HRV, stress index, and breath rates" },
                coordinate: {
                  type: Type.OBJECT,
                  required: ["x", "y"],
                  properties: {
                    x: { type: Type.INTEGER, description: "Valence (happiness/relaxation scale): -100 to 100" },
                    y: { type: Type.INTEGER, description: "Arousal (energy/activation scale): -100 to 100" }
                  }
                }
              }
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of Chinese wellness suggestions (nutrition, acupressure directions, daily workflow modifiers)"
            },
            breathingPacer: {
              type: Type.OBJECT,
              required: ["targetRate", "patternName", "phaseInMs"],
              properties: {
                targetRate: { type: Type.NUMBER, description: "Ideal breathing frequency in breaths/min" },
                patternName: { type: Type.STRING, description: "Recommended breathing technique name, e.g. 腹式箱式呼吸法, 4-7-8安神法, 共振减压呼吸" },
                phaseInMs: {
                  type: Type.OBJECT,
                  required: ["inhale", "hold1", "exhale", "hold2"],
                  properties: {
                    inhale: { type: Type.INTEGER, description: "Inhale time in milliseconds" },
                    hold1: { type: Type.INTEGER, description: "Hold inhale breathing in milliseconds" },
                    exhale: { type: Type.INTEGER, description: "Exhale time in milliseconds" },
                    hold2: { type: Type.INTEGER, description: "Hold empty breathing in milliseconds" }
                  }
                }
              }
            },
            soundscape: {
              type: Type.OBJECT,
              required: ["name", "description", "type"],
              properties: {
                name: { type: Type.STRING, description: "Name of ambient wellness generator track" },
                description: { type: Type.STRING, description: "Aesthetic explanation of soundscapes" },
                type: { type: Type.STRING, description: "One of: peaceful, focused, grounding, binaural" }
              }
            }
          }
        }
      }
    });

    const reportJson = response.text ? JSON.parse(response.text.trim()) : null;
    if (!reportJson) {
      throw new Error("Unable to parse health analysis payload from Gemini.");
    }

    res.json(reportJson);
  } catch (error: any) {
    console.error("Health Analysis API Error:", error);
    // Gracefully fallback to high-fidelity localized diagnostic synthesis if the Gemini API is busy or returns errors (e.g. 503 Spikes)
    const biometrics = req.body?.biometrics || { heartRate: 75, spo2: 98, hrv: 50, respRate: 15, stressIndex: 40, signalQuality: 90 };
    const fallbackDiagnostic = generateFallbackDiagnostic(biometrics);
    res.json({
      ...fallbackDiagnostic,
      isFallback: true,
      fallbackReason: error.message || "Model high demand",
    });
  }
});

// Fallback logic for when GEMINI_API_KEY is not configured yet
function generateFallbackDiagnostic(biometrics: any) {
  const isHighStress = biometrics.stressIndex > 50;
  const isHypoxic = biometrics.spo2 < 97;
  const hrvState = biometrics.hrv < 45 ? "偏低（自主神经张力受限）" : "良好（副交感神经调控活跃）";

  let constitution = "平和质";
  let skinCirculation = "面色气色温润";
  let vitalityBrief = "神态安详";
  let explanation = "这是基于预置物理逻辑的生理特征推演。";
  let state = "情绪稳定 / 适中";
  let desc = "目前自主神经系统调谐指数在正常稳态。";
  let recommendations = [
    "【穴位按摩】按揉内关穴（手腕内侧横纹上二寸，两筋之间）和百会穴（头顶正中），每次3-5分钟，以调理心经气血，平复心率。",
    "【养生茶饮】推荐选用白菊、百合加枸杞冲泡，可以清肝明目、生金安神，极适合频繁用眼及处于亚健康压力的白领阶层。",
    "【呼吸调养】通过共振呼吸或箱式呼吸舒缓过度激活的交感神经，建议每天至少进行两组深呼吸回馈疗愈。",
    "【作息调整】结合心率变异性特征，建议今晚23点前入睡，避免咖啡因和强光视屏，维护心脏自主节律重建。"
  ];

  if (isHighStress) {
    constitution = "气郁质";
    skinCirculation = "面部微红燥热";
    vitalityBrief = "神态凝重或紧绷";
    explanation = "由于心率偏高且心率变异性 (HRV) 偏低，交感神经处于过度亢奋状态，中医学属‘肝气郁结，心火上炎’的表现，需及时通过共振呼吸调节。";
    state = "脑力疲劳 / 中度焦虑";
    desc = "压力应激指数偏高，脑电与自主神经张力表现出紧绷征兆。建议练习4-7-8或箱式呼吸法。";
  } else if (isHypoxic) {
    constitution = "气虚质";
    skinCirculation = "面色轻度苍白或晦暗";
    vitalityBrief = "神态疲倦乏力";
    explanation = "血氧饱和度略低于常规阈值，中医学属‘脾肺气虚，宗气不足’。由于血氧携带效能下降，容易表现为精神疲倦、舌燥短气。";
    state = "疲惫 / 缺氧状态";
    desc = "指端或颜面微循环流速随呼吸气流减弱，需要增强肺部潮气量储备。";
  }

  return {
    tcm: {
      constitution,
      vitalityBrief,
      skinCirculation,
      explanation,
    },
    mood: {
      state,
      description: desc,
      coordinate: {
        x: isHighStress ? -40 : 25,
        y: isHighStress ? 50 : -20,
      },
    },
    recommendations,
    breathingPacer: {
      targetRate: 5.5,
      patternName: "共振抗压呼吸法 (5.5s周期)",
      phaseInMs: {
        inhale: 4000,
        hold1: 1000,
        exhale: 5000,
        hold2: 1000,
      },
    },
    soundscape: {
      name: "深海潮汐",
      description: "由低频白噪音与舒缓流体合成，配合共振呼吸促进副交感迷走神经恢复。",
      type: "peaceful",
    },
  };
}

// 3. Setup Vite Dev Server / Serve Static files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Mounted Vite development middleware.");
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    console.log(`Serving static assets from ${distPath}`);

    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FaceMonitor X fullstack server running on http://0.0.0.0:${PORT}`);
    if (!process.env.GEMINI_API_KEY) {
      console.warn("⚠️  [WARN] GEMINI_API_KEY is currently undefined in this container turn. Back-end will automatically serve highly intelligent predictive TCM-biometric fallbacks until the developer inputs the key in settings.");
    }
  });
}

startServer();
