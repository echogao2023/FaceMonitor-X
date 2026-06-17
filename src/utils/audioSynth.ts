/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioSynthesizer {
  private ctx: AudioContext | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isRunning: boolean = false;

  public init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.error("Web Audio is not supported in this environment.", e);
    }
  }

  public start(type: "peaceful" | "focused" | "grounding" | "binaural") {
    this.init();
    if (!this.ctx) return;

    if (this.isRunning) {
      this.stop();
    }

    try {
      this.isRunning = true;
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, now);
      // Smooth fade-in
      this.masterGain.gain.linearRampToValueAtTime(0.2, now + 1.2);
      this.masterGain.connect(this.ctx.destination);

      // Main peaceful drone
      this.osc1 = this.ctx.createOscillator();
      this.osc2 = this.ctx.createOscillator();
      const droneGain = this.ctx.createGain();
      droneGain.gain.setValueAtTime(0.08, now);

      if (type === "peaceful") {
        // Soft major chord warm sines
        this.osc1.type = "sine";
        this.osc1.frequency.setValueAtTime(220, now); // A3
        this.osc2.type = "sine";
        this.osc2.frequency.setValueAtTime(275, now); // C#4
      } else if (type === "focused") {
        // Higher harmonic focus sines
        this.osc1.type = "sine";
        this.osc1.frequency.setValueAtTime(329.63, now); // E4
        this.osc2.type = "sine";
        this.osc2.frequency.setValueAtTime(440, now); // A4
      } else if (type === "grounding") {
        // Deep grounding waves
        this.osc1.type = "triangle";
        this.osc1.frequency.setValueAtTime(110, now); // A2
        this.osc2.type = "sine";
        this.osc2.frequency.setValueAtTime(165, now); // E3
        droneGain.gain.setValueAtTime(0.05, now);
      } else {
        // Binaural beats (theta, ~110Hz left and 115Hz right for brain calming)
        this.osc1.type = "sine";
        this.osc1.frequency.setValueAtTime(110, now);
        this.osc2.type = "sine";
        this.osc2.frequency.setValueAtTime(115, now);
      }

      // Connect oscillators to spatial nodes or separate channels to simulate stereo binaural shift
      const splitter = this.ctx.createChannelMerger(2);
      this.osc1.connect(splitter, 0, 0);
      this.osc2.connect(splitter, 0, 1);
      splitter.connect(droneGain);

      // Low Frequency Oscillator (LFO) to simulate wave rolling
      this.lfo = this.ctx.createOscillator();
      this.lfoGain = this.ctx.createGain();
      this.lfo.frequency.setValueAtTime(0.12, now); // Very slow 8-second cycle
      this.lfoGain.gain.setValueAtTime(0.03, now);

      this.lfo.connect(this.lfoGain);
      this.lfoGain.connect(this.masterGain.gain);

      droneGain.connect(this.masterGain);

      this.osc1.start(now);
      this.osc2.start(now);
      this.lfo.start(now);
    } catch (e) {
      console.error("Failed to start audio synthesizer nodes:", e);
    }
  }

  // Fade out and shut down to avoid click/pop sounds
  public stop() {
    if (!this.ctx || !this.isRunning) return;

    try {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
      }

      const o1 = this.osc1;
      const o2 = this.osc2;
      const lf = this.lfo;

      setTimeout(() => {
        try {
          o1?.stop();
          o2?.stop();
          lf?.stop();
        } catch (err) {
          // Ignore if already stopped
        }
      }, 900);

      this.isRunning = false;
    } catch (err) {
      console.error("Failed to stop synth cleanly", err);
    }
  }

  // Modulates sound level based on breathing progress (0 to 1) to provide auditory feedback
  public setBreathingVolume(scale: number) {
    if (!this.ctx || !this.masterGain || !this.isRunning) return;
    const now = this.ctx.currentTime;
    // Base level 0.05, max volume 0.25
    const targetGain = 0.05 + scale * 0.22;
    this.masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.15);
  }

  public dispose() {
    this.stop();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}

export const synth = new AudioSynthesizer();
