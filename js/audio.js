let ctx;
let nodes = [];

export function initAmbientAudio(volume = 0.04) {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const freqs = [130.81, 164.81, 196, 261.63];
  nodes = freqs.map((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq + (Math.random() * 1.4 - 0.7);
    gain.gain.value = volume / freqs.length;
    lfo.frequency.value = 0.03 + index * 0.01;
    lfoGain.gain.value = volume / 5;
    lfo.connect(lfoGain).connect(gain.gain);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    lfo.start();
    return { osc, gain, lfo, lfoGain };
  });
}

export function setAmbientVolume(amount) {
  if (!nodes.length) return;
  nodes.forEach((node) => {
    node.gain.gain.value = amount / nodes.length;
  });
}

export function playCelebration() {
  if (!ctx) initAmbientAudio();
  const freqs = [261.63, 329.63, 392, 523.25];
  freqs.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.05 + index * 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.25);
  });
}
