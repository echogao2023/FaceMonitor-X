/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BiometricData {
  heartRate: number;      // Beats per minute (60-105)
  spo2: number;           // Blood Oxygen percentage (95-100)
  hrv: number;            // Heart Rate Variability in ms (20-100)
  respRate: number;       // Respiration rate in bpm (12-20)
  stressIndex: number;    // Stress index (0-100)
  signalQuality: number;  // Quality index (0-100)
}

export interface TcmReport {
  constitution: string;      // TCM Constitution Type (e.g., 平和质, 气虚质, 阴虚质...)
  vitalityBrief: string;     // 神态 (Shen / Vitality description)
  skinCirculation: string;   // 气血与面部色泽 (Qi-Blood & complexion)
  explanation: string;       // Concise explanation combining TCM facial diagnosis
}

export interface MoodAssessment {
  state: string;             // Broad emotional state (e.g., Calm/Focused, Fatigued/Relaxed, Hyperactive/Anxious)
  description: string;       // Textual emotional analysis
  coordinate: {
    x: number;               // Valence (-100 to 100)
    y: number;               // Arousal (-100 to 100)
  };
}

export interface BreathingPacer {
  targetRate: number;        // Ideal breath rate (breaths per minute) based on stress & heart rate
  patternName: string;       // Breath pattern (e.g., "Box Breathing", "Calmer Resonance", "Energizing 4-7-8")
  phaseInMs: {
    inhale: number;          // duration in ms
    hold1: number;           // duration in ms (inhale hold)
    exhale: number;          // duration in ms
    hold2: number;           // duration in ms (exhale hold)
  };
}

export interface Soundscape {
  name: string;
  description: string;
  type: "peaceful" | "focused" | "grounding" | "binaural";
}

export interface AnalysisResult {
  id: string;
  timestamp: string;
  biometrics: BiometricData;
  tcm: TcmReport;
  mood: MoodAssessment;
  recommendations: string[];
  breathingPacer: BreathingPacer;
  soundscape: Soundscape;
  notes?: string;
  imageUrl?: string; // Captured photo during scan for memory
}

export interface HistoryRecord {
  id: string;
  timestamp: string;
  heartRate: number;
  spo2: number;
  stressIndex: number;
  constitution: string;
  moodState: string;
}
