export type PlaygroundSound =
  | 'start'
  | 'flip'
  | 'match'
  | 'mismatch'
  | 'hint'
  | 'win'
  | 'pause'
  | 'resume';

interface ToneOptions {
  frequency: number;
  endFrequency?: number;
  duration: number;
  delay?: number;
  type?: OscillatorType;
  volume?: number;
}

/**
 * Tiny synthesized cue set built with the Web Audio API. No songs or samples
 * are used, and the AudioContext is only created from a user gesture so
 * browser autoplay policies are respected.
 */
class PlaygroundSoundEngine {
  private context: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.context) {
      const AudioContextCtor =
        window.AudioContext ??
        (window as typeof window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextCtor) return null;
      try {
        this.context = new AudioContextCtor();
      } catch {
        return null;
      }
    }
    if (this.context.state === 'suspended') {
      void this.context.resume().catch(() => undefined);
    }
    return this.context;
  }

  private tone(
    context: AudioContext,
    {
      frequency,
      endFrequency,
      duration,
      delay = 0,
      type = 'sine',
      volume = 0.045,
    }: ToneOptions
  ): void {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFrequency),
        start + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  play(name: PlaygroundSound): void {
    if (!this.enabled) return;
    const context = this.ensureContext();
    if (!context) return;

    switch (name) {
      case 'start':
        this.tone(context, { frequency: 392, endFrequency: 587, duration: 0.16, type: 'triangle', volume: 0.035 });
        this.tone(context, { frequency: 784, duration: 0.12, delay: 0.1, type: 'sine', volume: 0.03 });
        break;
      case 'flip':
        this.tone(context, { frequency: 540, endFrequency: 820, duration: 0.07, type: 'triangle', volume: 0.03 });
        break;
      case 'match':
        this.tone(context, { frequency: 659.25, duration: 0.14, type: 'sine', volume: 0.045 });
        this.tone(context, { frequency: 987.77, duration: 0.18, delay: 0.08, type: 'sine', volume: 0.04 });
        break;
      case 'mismatch':
        this.tone(context, { frequency: 196, endFrequency: 146, duration: 0.16, type: 'square', volume: 0.02 });
        this.tone(context, { frequency: 147, endFrequency: 110, duration: 0.18, delay: 0.08, type: 'triangle', volume: 0.025 });
        break;
      case 'hint':
        this.tone(context, { frequency: 1046, duration: 0.1, type: 'sine', volume: 0.03 });
        this.tone(context, { frequency: 1568, duration: 0.12, delay: 0.07, type: 'sine', volume: 0.025 });
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((frequency, index) => {
          this.tone(context, {
            frequency,
            duration: index === 4 ? 0.5 : 0.2,
            delay: index * 0.09,
            type: index === 4 ? 'sine' : 'triangle',
            volume: index === 4 ? 0.045 : 0.035,
          });
        });
        break;
      case 'pause':
        this.tone(context, { frequency: 440, endFrequency: 294, duration: 0.12, type: 'sine', volume: 0.025 });
        break;
      case 'resume':
        this.tone(context, { frequency: 294, endFrequency: 440, duration: 0.12, type: 'sine', volume: 0.025 });
        break;
    }
  }
}

export const playgroundSound = new PlaygroundSoundEngine();
