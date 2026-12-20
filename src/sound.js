// Deep water and a few soft notes, made from code. Off until someone presses the button.
let c, g, timer;
export function sound() {
  if (!c) {
    c = new (window.AudioContext || window.webkitAudioContext)(); g = c.createGain(); g.gain.value = 0; g.connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * 6, c.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[d.length - 4000 + i] * (1 - i / 4000);
    const s = c.createBufferSource(); s.buffer = n; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; const ng = c.createGain(); ng.gain.value = .5; s.connect(f).connect(ng).connect(g); s.start();
  }
  const on = !timer; c.resume(); g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(on ? .5 : 0, c.currentTime, .6);
  if (on) { const S = [220, 261.6, 293.7, 329.6, 392, 440, 523.3], play = () => { const o = c.createOscillator(), a = c.createGain(), t = c.currentTime; o.type = 'sine'; o.frequency.value = S[Math.floor(Math.random() * S.length)]; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.09, t + .05); a.gain.exponentialRampToValueAtTime(.0004, t + 3.8); o.connect(a).connect(g); o.start(); o.stop(t + 4); timer = setTimeout(play, 1300 + Math.random() * 2800); }; timer = 1; play(); } else { clearTimeout(timer); timer = null; }
  return on;
}
