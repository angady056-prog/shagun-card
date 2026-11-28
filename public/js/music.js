(function (global) {
  'use strict';

  class WeddingMusicEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.audioEl = null;
      this.timer = null;
      this.playing = false;
      this.track = 'piano-romance';
      this.customUrl = '';
      this.step = 0;
    }

    configure(track, customUrl) {
      const changed = this.track !== track || this.customUrl !== (customUrl || '');
      this.track = track || 'piano-romance';
      this.customUrl = customUrl || '';
      if (changed && this.playing) {
        this.stop();
        this.start();
      }
    }

    start() {
      if (this.playing) return;
      this.playing = true;

      if (this.customUrl) {
        if (!this.audioEl) {
          this.audioEl = new Audio();
          this.audioEl.loop = true;
          this.audioEl.volume = 0.45;
        }
        if (this.audioEl.src !== location.origin + this.customUrl && this.audioEl.src !== this.customUrl) {
          this.audioEl.src = this.customUrl;
        }
        this.audioEl.play().catch(() => {});
        return;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.001;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(0.001, now);
      this.masterGain.gain.linearRampToValueAtTime(0.16, now + 1.4);

      this.step = 0;
      this._scheduleStep();
      const tempoMs = this.track === 'classical-strings' ? 1400 : this.track === 'sitar-harp' ? 760 : 640;
      this.timer = setInterval(() => this._scheduleStep(), tempoMs);
    }

    stop() {
      this.playing = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      if (this.audioEl) {
        this.audioEl.pause();
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      }
    }

    toggle() {
      if (this.playing) {
        this.stop();
      } else {
        this.start();
      }
      return this.playing;
    }

    playChime() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.16;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        this._playTone(freq, this.ctx.currentTime + i * 0.08, 1.3, 'sine', 0.12);
      });
    }

    _scheduleStep() {
      if (!this.playing || !this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime + 0.02;

      if (this.track === 'sitar-harp') {
        // Raga Yaman inspired gentle wedding notes (C, D, E, F#, G, A, B)
        const melody = [261.63, 329.63, 369.99, 392.0, 493.88, 392.0, 369.99, 329.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63];
        const note = melody[this.step % melody.length];
        this._playTone(note, t, 1.8, 'triangle', 0.24);
        this._playTone(note * 2, t + 0.02, 1.1, 'sine', 0.06);
        if (this.step % 4 === 0) {
          this._playTone(130.81, t, 3.2, 'sine', 0.22);
          this._playTone(196.0, t, 3.2, 'sine', 0.12);
        }
      } else if (this.track === 'classical-strings') {
        // Warm Canon-inspired string chords
        const chords = [
          [293.66, 369.99, 440.0],
          [220.0, 277.18, 329.63],
          [246.94, 293.66, 369.99],
          [185.0, 220.0, 277.18],
          [196.0, 246.94, 293.66],
          [146.83, 220.0, 293.66],
          [196.0, 246.94, 392.0],
          [220.0, 277.18, 329.63]
        ];
        const chord = chords[this.step % chords.length];
        chord.forEach((f) => this._playTone(f, t, 2.5, 'sine', 0.14, 0.35));
        this._playTone(chord[2] * 2, t + 0.35, 1.6, 'triangle', 0.08, 0.12);
      } else {
        // Piano Romance (soft arpeggiated felt piano)
        const arp = [
          261.63, 329.63, 392.0, 493.88, 392.0, 329.63,
          220.0, 261.63, 329.63, 392.0, 329.63, 261.63,
          174.61, 220.0, 261.63, 329.63, 261.63, 220.0,
          196.0, 246.94, 293.66, 392.0, 293.66, 246.94
        ];
        const freq = arp[this.step % arp.length];
        this._playTone(freq, t, 1.7, 'sine', 0.25);
        this._playTone(freq * 2, t, 0.9, 'triangle', 0.05);
        if (this.step % 6 === 0) {
          this._playTone(freq / 2, t, 3.6, 'sine', 0.22);
        }
      }
      this.step++;
    }

    _playTone(freq, startTime, duration, type, peakGain, attack = 0.04) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    }
  }

  global.WeddingMusicEngine = WeddingMusicEngine;
})(window);
