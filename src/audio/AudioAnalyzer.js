/**
 * @module audio
 */
import Meyda from "meyda";

/**
 * Audio reactivity from a playing <video> or <audio> element.
 *
 * Uses the same names and math as hydra's `a` object, so a hydra line like
 *   osc(10, 0, () => a.fft[0] * 4)
 * reads the same value here as `a.fft[0] * 4`. The difference is the input:
 * hydra listens to the microphone, this reads the element's own audio, so
 * levels will be different and cutoff / scale usually need retuning.
 *
 * How the numbers are made (same as hydra):
 *   Meyda "loudness" splits the sound into 24 perceptual bands.
 *   Those are summed into numBins groups, low to high frequency -> bins
 *   Each bin is blended with last frame's value by `smooth`
 *   fft[i] = max(0, (bins[i] - cutoff) / scale)   roughly 0..1, can go over 1
 *   vol    = total loudness
 *
 * Call tick() once per frame, then read fft / vol.
 *
 * @class
 * @alias module:audio.AudioAnalyzer
 */
export default class AudioAnalyzer {
  /**
   * @param {HTMLMediaElement} mediaElement the <video> or <audio> to listen to
   * @param {object} [options]
   * @param {number} [options.numBins=4] number of frequency bands
   * @param {number} [options.cutoff=2] loudness that maps to 0 (noise gate)
   * @param {number} [options.smooth=0.4] 0 = jumpy, closer to 1 = slower
   * @param {number} [options.scale=10] loudness above cutoff that maps to 1
   */
  constructor(
    mediaElement,
    { numBins = 4, cutoff = 2, smooth = 0.4, scale = 10 } = {},
  ) {
    this.mediaElement = mediaElement;
    this.vol = 0;
    this.cutoff = cutoff;
    this.smooth = smooth;
    this.scale = scale;
    this.setBins(numBins);

    /**
     * beat detection settings, a beat fires onBeat() when vol jumps past
     * both threshold and an adaptive level that rises on each beat and
     * falls by decay after holdFrames frames
     */
    this.beat = {
      threshold: 40,
      decay: 0.98,
      holdFrames: 20,
      _level: 0,
      _framesSinceBeat: 0,
    };
    this.onBeat = () => {};

    /** @type {AudioContext | null} */
    this.context = null;
    this.meyda = null;

    // browsers only allow audio after the user has interacted with the page,
    // so the audio graph is built the first time the media plays
    mediaElement.addEventListener("play", () => this._start());
    // if the context still started suspended, the next click or key resumes it
    for (const type of ["pointerdown", "keydown"]) {
      document.addEventListener(type, () => this.context?.resume());
    }

    this._meter = null;
  }

  _start() {
    if (!this.context) {
      this.context = new AudioContext();
      // reroutes the element's sound through web audio, can only happen once
      const source = this.context.createMediaElementSource(this.mediaElement);
      // so it is still heard
      source.connect(this.context.destination);
      this.meyda = Meyda.createMeydaAnalyzer({
        audioContext: this.context,
        source,
        featureExtractors: ["loudness"],
      });
    }
    this.context.resume();
  }

  /** read the latest audio and update bins, fft, vol. Call once per frame. */
  tick() {
    const features = this.meyda?.get();
    if (!features) {
      return;
    }

    const { total, specific } = features.loudness;
    this.vol = total;
    this._detectBeat(total);

    const perBin = Math.floor(specific.length / this.bins.length);
    this.prevBins = this.bins;
    this.bins = this.bins.map((_, i) => {
      let sum = 0;
      for (let k = i * perBin; k < (i + 1) * perBin; k++) {
        sum += specific[k];
      }
      const { smooth } = this.settings[i];
      return sum * (1 - smooth) + this.prevBins[i] * smooth;
    });
    this.fft = this.bins.map((bin, i) => {
      const { cutoff, scale } = this.settings[i];
      return Math.max(0, (bin - cutoff) / scale);
    });

    if (this._meter) {
      this._drawMeter();
    }
  }

  _detectBeat(level) {
    const b = this.beat;
    if (level > b._level && level > b.threshold) {
      this.onBeat();
      b._level = level * 1.2;
      b._framesSinceBeat = 0;
    } else if (b._framesSinceBeat <= b.holdFrames) {
      b._framesSinceBeat++;
    } else {
      b._level = Math.max(b._level * b.decay, b.threshold);
    }
  }

  /** @param {number} numBins number of frequency bands, resets values */
  setBins(numBins) {
    this.bins = new Array(numBins).fill(0);
    this.prevBins = new Array(numBins).fill(0);
    this.fft = new Array(numBins).fill(0);
    this.settings = this.bins.map(() => ({
      cutoff: this.cutoff,
      scale: this.scale,
      smooth: this.smooth,
    }));
  }

  /** @param {number} cutoff loudness that maps to 0, for every bin */
  setCutoff(cutoff) {
    this.cutoff = cutoff;
    this.settings.forEach((s) => (s.cutoff = cutoff));
  }

  /** @param {number} smooth 0 = jumpy, closer to 1 = slower, for every bin */
  setSmooth(smooth) {
    this.smooth = smooth;
    this.settings.forEach((s) => (s.smooth = smooth));
  }

  /** @param {number} scale loudness above cutoff that maps to 1, for every bin */
  setScale(scale) {
    this.scale = scale;
    this.settings.forEach((s) => (s.scale = scale));
  }

  /**
   * Show a small meter in the bottom right: bars are bins, the lower line
   * of each is its cutoff and the upper line is cutoff + scale.
   */
  show() {
    if (!this._meter) {
      const canvas = document.createElement("canvas");
      canvas.width = 100;
      canvas.height = 80;
      Object.assign(canvas.style, {
        position: "fixed",
        right: "0px",
        bottom: "0px",
        background: "rgba(0, 0, 0, 0.6)",
        zIndex: 1000,
        pointerEvents: "none",
      });
      document.body.appendChild(canvas);
      this._meter = canvas;
    }
    this._meter.style.display = "block";
  }

  hide() {
    if (this._meter) {
      this._meter.remove();
      this._meter = null;
    }
  }

  _drawMeter() {
    const canvas = this._meter;
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    const unit = height / 30; // meter shows loudness 0..30
    const barWidth = width / this.bins.length;

    ctx.clearRect(0, 0, width, height);
    this.bins.forEach((bin, i) => {
      const x = i * barWidth;
      ctx.fillStyle = "#dfffff";
      ctx.fillRect(x, height - bin * unit, barWidth - 1, bin * unit);

      const { cutoff, scale } = this.settings[i];
      ctx.strokeStyle = "#0ff";
      ctx.beginPath();
      for (const level of [cutoff, cutoff + scale]) {
        ctx.moveTo(x, height - level * unit);
        ctx.lineTo(x + barWidth, height - level * unit);
      }
      ctx.stroke();
    });
  }
}
