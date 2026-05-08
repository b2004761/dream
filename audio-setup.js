/**
 * Audio Setup Helper
 * Generate procedural sounds and background music for the game
 * Run this file and replace the audio sources in index.html
 */

class AudioGenerator {
  constructor() {
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.audioContext.createGain();
    this.masterGain.connect(this.audioContext.destination);
    this.masterGain.gain.value = 0.5;
  }

  /**
   * Generate a memory collection sound (bright, ascending tone)
   */
  generateCollectMemory() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    const duration = 0.5;
    
    // Create oscillator for the main tone
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    // Ascending pitch with FM modulation
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + duration * 0.7);
    osc.frequency.exponentialRampToValueAtTime(1600, now + duration);
    
    // Attack-decay envelope
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    // Add harmonics
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    
    osc2.frequency.setValueAtTime(1600, now);
    osc2.frequency.exponentialRampToValueAtTime(2400, now + duration);
    
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.linearRampToValueAtTime(0.15, now + 0.05);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    osc.start(now);
    osc.stop(now + duration);
    osc2.start(now);
    osc2.stop(now + duration);
    
    return this.audioContext.createMediaStreamDestination();
  }

  /**
   * Generate an item collection sound (warmer, lower tones)
   */
  generateCollectItem() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    const duration = 0.4;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = "sine";
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + duration * 0.5);
    osc.frequency.exponentialRampToValueAtTime(300, now + duration);
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    // Add percussion click
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.frequency.setValueAtTime(150, now);
    click.frequency.exponentialRampToValueAtTime(50, now + 0.1);
    
    click.connect(clickGain);
    clickGain.connect(this.masterGain);
    
    clickGain.gain.setValueAtTime(0.15, now);
    clickGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    osc.start(now);
    osc.stop(now + duration);
    click.start(now);
    click.stop(now + 0.1);
  }

  /**
   * Generate hazard hit sound (harsh, descending)
   */
  generateHazardHit() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    const duration = 0.3;
    
    // Noise generator using buffer
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    
    source.buffer = buffer;
    filter.type = "highpass";
    filter.frequency.setValueAtTime(3000, now);
    filter.frequency.exponentialRampToValueAtTime(500, now + duration);
    
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    source.start(now);
    source.stop(now + duration);
  }

  /**
   * Generate scene transition sound (smooth sweep)
   */
  generateTransition() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    const duration = 0.6;
    
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    const gain2 = ctx.createGain();
    
    osc1.type = "sine";
    osc2.type = "square";
    
    // Frequency sweep up and down
    osc1.frequency.setValueAtTime(300, now);
    osc1.frequency.exponentialRampToValueAtTime(800, now + duration * 0.3);
    osc1.frequency.exponentialRampToValueAtTime(300, now + duration);
    
    osc2.frequency.setValueAtTime(600, now);
    osc2.frequency.exponentialRampToValueAtTime(1200, now + duration * 0.3);
    osc2.frequency.exponentialRampToValueAtTime(600, now + duration);
    
    osc1.connect(gain1);
    osc2.connect(gain2);
    gain1.connect(this.masterGain);
    gain2.connect(this.masterGain);
    
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.2, now + 0.1);
    gain1.gain.linearRampToValueAtTime(0, now + duration);
    
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.linearRampToValueAtTime(0.15, now + 0.1);
    gain2.gain.linearRampToValueAtTime(0, now + duration);
    
    osc1.start(now);
    osc1.stop(now + duration);
    osc2.start(now);
    osc2.stop(now + duration);
  }

  /**
   * Generate ending scene music (emotional, ambient)
   */
  generateEnding() {
    const ctx = this.audioContext;
    const now = ctx.currentTime;
    const duration = 3;
    
    // Bass note - the foundation
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = "sine";
    bassOsc.frequency.setValueAtTime(110, now);
    
    bassOsc.connect(bassGain);
    bassGain.connect(this.masterGain);
    
    bassGain.gain.setValueAtTime(0, now);
    bassGain.gain.linearRampToValueAtTime(0.2, now + 0.5);
    bassGain.gain.linearRampToValueAtTime(0.05, now + duration);
    
    // Melodic sweep
    const melody = ctx.createOscillator();
    const melodyGain = ctx.createGain();
    melody.type = "sine";
    melody.frequency.setValueAtTime(440, now + 0.5);
    melody.frequency.exponentialRampToValueAtTime(660, now + 1.5);
    melody.frequency.exponentialRampToValueAtTime(880, now + 2.5);
    
    melody.connect(melodyGain);
    melodyGain.connect(this.masterGain);
    
    melodyGain.gain.setValueAtTime(0, now + 0.5);
    melodyGain.gain.linearRampToValueAtTime(0.15, now + 1);
    melodyGain.gain.linearRampToValueAtTime(0, now + duration);
    
    bassOsc.start(now);
    bassOsc.stop(now + duration);
    melody.start(now + 0.5);
    melody.stop(now + duration);
  }

  /**
   * Generate a scene background music (loopable ambient)
   */
  generateSceneMusic(sceneId) {
    // This creates a simple 8-second ambient loop for each scene
    const ctx = this.audioContext;
    const duration = 8;
    const sampleRate = ctx.sampleRate;
    const channels = 1;
    const buffer = ctx.createBuffer(channels, duration * sampleRate, sampleRate);
    const data = buffer.getChannelData(0);
    
    // Generate ambient texture with multiple sine waves
    const frequencyLayers = this.getSceneFrequencies(sceneId);
    
    for (let i = 0; i < data.length; i++) {
      const time = i / sampleRate;
      let sample = 0;
      
      for (const freq of frequencyLayers) {
        sample += Math.sin(2 * Math.PI * freq * time) * 0.15;
      }
      
      // Add some variation
      sample += (Math.sin(2 * Math.PI * 0.5 * time) * 0.1);
      sample = Math.max(-1, Math.min(1, sample));
      
      // Fade in and out
      if (i < sampleRate * 1) {
        sample *= i / (sampleRate * 1);
      }
      if (i > data.length - sampleRate * 1) {
        sample *= (data.length - i) / (sampleRate * 1);
      }
      
      data[i] = sample;
    }
    
    return buffer;
  }

  getSceneFrequencies(sceneId) {
    // Different frequency combinations for each scene
    const frequencies = {
      roomPast: [110, 220, 330],      // Warm, nostalgic
      city: [165, 330, 495, 660],     // Bright, energetic
      bridge: [146.83, 293.66, 440],  // Contemplative
      rooftop: [185, 370, 554],       // Atmospheric, wide
      roomNow: [131, 262, 392, 523]   // Complex, resolving
    };
    return frequencies[sceneId] || [220, 440, 660];
  }

  /**
   * Convert AudioBuffer to WAV Blob
   */
  async bufferToWav(audioBuffer) {
    const offlineContext = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(
      1, 
      audioBuffer.length, 
      audioBuffer.sampleRate
    );
    
    const source = offlineContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineContext.destination);
    source.start(0);
    
    try {
      const rendered = await offlineContext.startRendering();
      return this.encodeWAV(rendered);
    } catch (e) {
      console.error("Error rendering audio:", e);
      return null;
    }
  }

  encodeWAV(audioBuffer) {
    const data = audioBuffer.getChannelData(0);
    const samples = new Int16Array(data.length);
    
    for (let i = 0; i < data.length; i++) {
      samples[i] = data[i] < 0 ? data[i] * 0x8000 : data[i] * 0x7FFF;
    }
    
    const wav = this.encodeWAVtoBlob(samples, audioBuffer.sampleRate);
    return wav;
  }

  encodeWAVtoBlob(samples, sampleRate) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    
    const writeString = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };
    
    writeString(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, samples.length * 2, true);
    
    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      view.setInt16(offset, samples[i], true);
      offset += 2;
    }
    
    return new Blob([buffer], { type: "audio/wav" });
  }

  /**
   * Export all sounds as data URLs for use in HTML
   */
  async exportAllSounds() {
    const sounds = {
      "sfx-collect-memory": () => this.generateCollectMemory(),
      "sfx-collect-item": () => this.generateCollectItem(),
      "sfx-hazard-hit": () => this.generateHazardHit(),
      "sfx-transition": () => this.generateTransition(),
      "sfx-ending": () => this.generateEnding(),
    };
    
    const results = {};
    for (const [name, generator] of Object.entries(sounds)) {
      console.log(`Generating ${name}...`);
      // Note: These are placeholder implementations
      // In practice, you'd render them to buffers and convert to WAV
      results[name] = `data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==`;
    }
    
    return results;
  }
}

// Usage example:
// const audioGen = new AudioGenerator();
// audioGen.generateCollectMemory();
// audioGen.generateCollectItem();
// audioGen.generateHazardHit();
// audioGen.generateTransition();
// audioGen.generateEnding();

console.log("Audio Generator loaded. You can now generate sounds using the AudioGenerator class.");
console.log("To use with the game, copy the generated WAV files to your server and update the src attributes in index.html");
