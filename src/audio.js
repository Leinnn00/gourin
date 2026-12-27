// 音はすべてその場で合成する（音声ファイルなし）
let ac, sfxG, musG, engG, nb, cur = null, curN = '', want = '', eng = null, eng2 = null, voices = 0; const last = {}, bufs = {};
export const vol = { m: .5, s: .8 };
export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const c = ac.createDynamicsCompressor(); c.threshold.value = -13; c.ratio.value = 6; c.attack.value = .004; c.release.value = .16; { const w = ac.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 511.5 - 1) * 2; cv[i] = Math.tanh(x * .95) * .97; } w.curve = cv; w.oversample = '2x'; const pre = ac.createGain(); pre.gain.value = .5; c.connect(pre).connect(w).connect(ac.destination); } /* 最後に丸めて音割れを防ぐ */ sfxG = ac.createGain(); sfxG.connect(c); musG = ac.createGain(); musG.connect(c); engG = ac.createGain(); engG.connect(sfxG); nb = noise(ac); setVol(); if (want) music(want);
}
export function setVol() { if (!ac) return; sfxG.gain.value = vol.s * .9; musG.gain.setTargetAtTime(vol.m * .8, ac.currentTime, .05); }
export const state = () => ac && { st: ac.state, cur: curN, v: voices };
const noise = a => { const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
let V = 1, P = 0; // 今鳴らす音の大きさと左右
const out = (n, a, t, d) => { const p = ac.createStereoPanner(); p.pan.value = P; a.connect(p).connect(sfxG); voices++; n.onended = () => { voices--; p.disconnect(); }; n.start(t); n.stop(t + d + .03); };
function N(t, d, type, f0, f1, q, g) { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.loopStart = Math.random(); const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); const a = ac.createGain(); a.gain.setValueAtTime(g * V, t); a.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(f).connect(a); out(s, a, t, d); }
function O(t, d, type, f0, f1, g, at = .002) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + d); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g * V, t + at); a.gain.exponentialRampToValueAtTime(.0006, t + d); o.connect(a); out(o, a, t, d); }
const GAP = { gun: .045, dgun: .05, hit: .05, tick: .05, crunch: .06, break: .05, grind: .07, boom: .05, missile: .04, flame: .1, wall: .08, shield: .06 };
export function sfx(n, o = {}) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime + .002, l = o.lv || 0; if (GAP[n] && t - (last[n] || 0) < GAP[n]) return; if (voices > 70 && !/ko|ult|boom|go|cannon/.test(n)) return; last[n] = t; V = o.v ?? 1; P = Math.max(-.85, Math.min(.85, o.pan || 0)); const r = .93 + Math.random() * .14;
  switch (n) {
    case 'move': O(t, .05, 'square', 720, 720, .05); break;
    case 'ok': O(t, .07, 'square', 620, 930, .08); O(t + .06, .14, 'square', 1240, 1240, .07); break;
    case 'back': O(t, .11, 'square', 560, 300, .07); break;
    case 'count': O(t, .16, 'square', 440, 440, .13); O(t, .22, 'sine', 220, 110, .3); break;
    case 'go': O(t, .5, 'square', 880, 880, .13); O(t, .5, 'sawtooth', 440, 440, .1); N(t, .5, 'bandpass', 600, 5000, 1, .4); O(t, .5, 'sine', 130, 40, .7); break;
    case 'od': O(t, .9, 'sawtooth', 90, 700, .2); O(t, .9, 'sawtooth', 91, 706, .2); N(t, .9, 'bandpass', 300, 5000, 1.4, .35); O(t + .85, .8, 'sine', 90, 28, .9); break;
    case 'cannon': N(t, .05, 'highpass', 2600 * r, 900, .7, .8); N(t, .42 + l * .3, 'lowpass', 1700 * r, 70, .7, 1.25); O(t, .34 + l * .3, 'sine', 150 * r, 30, 1.3); O(t, .12, 'triangle', 320, 70, .6); N(t + .2, .16, 'bandpass', 2200, 1500, 5, .12); break;
    case 'rail': O(t, .5, 'sawtooth', 2400 * r, 90, .22); N(t, .55, 'bandpass', 5200, 400, .8, .8); O(t, .4, 'sine', 180, 32, 1.1); N(t, .05, 'highpass', 5000, 3000, .7, .6); break;
    case 'gun': N(t, .045, 'highpass', 2300 * r, 1500, .8, .30 + l * .1); N(t, .075, 'bandpass', 900 * r, 300, 1.1, .42 + l * .1); O(t, .06, 'triangle', 240 * r, 80, .32); break;
    case 'dgun': N(t, .04, 'bandpass', 3000 * r, 1600, 1.6, .16); break;
    case 'scatter': N(t, .06, 'highpass', 2000, 1200, .7, .9); N(t, .3, 'lowpass', 2600, 140, .7, 1.1); O(t, .22, 'sine', 170, 40, 1); N(t + .16, .1, 'bandpass', 1800, 2600, 4, .14); break;
    case 'missile': N(t, .34, 'bandpass', 500 * r, 2600, 1, .42); O(t, .1, 'triangle', 220, 90, .3); break;
    case 'mortar': O(t, .16, 'sine', 210, 70, .6); N(t, .12, 'lowpass', 900, 200, 1, .4); break;
    case 'lunge': N(t, .32, 'bandpass', 320, 2600, 1.1, .8); O(t, .3, 'sawtooth', 70, 260, .22); O(t, .2, 'sine', 110, 60, .6); break;
    case 'smash': N(t, .05, 'highpass', 3000 * r, 1500, .7, .9); N(t, .28 + l * .2, 'lowpass', 2100, 80, .8, 1.3); O(t, .32 + l * .2, 'sine', 130, 30, 1.3); for (const f of [523, 811, 1370]) O(t, .22, 'square', f * r, f * .86, .05); break;
    case 'crunch': N(t, .12 + l * .08, 'bandpass', 1300 * r, 260, .9, .75); O(t, .16 + l * .08, 'sine', 150 * r, 45, .7); O(t, .1, 'square', 640 * r, 420, .05); break;
    case 'hit': O(t, .05, 'square', (l ? 300 : 1500) * r, (l ? 180 : 1100), .06); N(t, .05, 'bandpass', (l ? 1200 : 3300) * r, 900, 1.4, .3); break;
    case 'wall': N(t, .14, 'bandpass', 900 * r, 220, .9, .6); O(t, .14, 'sine', 120, 45, .5); break;
    case 'grind': N(t, .09, 'bandpass', 4300 * r, 3400, 5, .34); O(t, .09, 'sawtooth', 380 * r, 330, .06); break;
    case 'hook': N(t, .2, 'bandpass', 900, 3200, 2, .4); O(t, .08, 'square', 300, 160, .12); break;
    case 'hooked': O(t, .3, 'triangle', 1900 * r, 1500, .18); O(t, .3, 'triangle', 2870 * r, 2500, .1); N(t, .08, 'bandpass', 1500, 500, 1, .7); O(t, .16, 'sine', 160, 60, .7); break;
    case 'skid': N(t, .34, 'bandpass', 1700 * r, 1300, 7, .20); break;
    case 'turbo': N(t, .4, 'bandpass', 700, 3400 + l * 600, 1.2, .5); O(t, .3, 'sawtooth', 160 + l * 60, 520 + l * 140, .1); O(t, .18, 'sine', 120, 50, .5); break;
    case 'boost': N(t, .5, 'lowpass', 500, 2600, .8, .55); O(t, .25, 'sine', 90, 45, .6); break;
    case 'jump': N(t, .25, 'bandpass', 500, 1500, 1, .2); break;
    case 'land': O(t, .2, 'sine', 100, 34, .9); N(t, .18, 'lowpass', 900, 100, .8, .6); break;
    case 'tick': O(t, .03, 'square', 2100 * r, 1500, .035); N(t, .03, 'highpass', 4200, 3000, 1, .09); break;
    case 'break': N(t, .22 + l * .14, 'bandpass', 2300 * r, 420, .8, .75); O(t, .14, 'triangle', 300 * r, 90, .4); for (let i = 0; i < 3 + l * 2; i++) N(t + .03 + i * .035 * (1 + Math.random()), .05, 'highpass', 3500 + Math.random() * 3000, 3000, 2, .14); break;
    case 'boom': { const g = [.55, .95, 1.35][l], d = [.32, .6, 1.25][l]; N(t, .05, 'highpass', 2200, 900, .6, g * .7); N(t, d, 'lowpass', [1500, 1500, 1900][l] * r, 48, .7, g * 1.15); O(t, d * .8, 'sine', [130, 105, 84][l] * r, 24, g); if (l) for (let i = 0; i < 4; i++) N(t + .12 + i * .07 * Math.random() * 2, .1, 'bandpass', 700 + Math.random() * 1200, 300, 1.2, .16 * g); break; }
    case 'shield': O(t, .14, 'sine', 1250 * r, 900, .16); O(t, .14, 'triangle', 1880 * r, 1400, .07); break;
    case 'shbreak': for (const f of [2100, 1500, 980]) O(t, .4, 'triangle', f, f * .4, .12); N(t, .35, 'highpass', 5200, 1800, 1, .4); break;
    case 'zap': for (let i = 0; i < 5; i++) N(t + i * .03, .05, 'highpass', 3000 + Math.random() * 3000, 1800, 1.2, .4); O(t, .3, 'sawtooth', 110, 55, .22); N(t, .5, 'lowpass', 1400, 60, .7, .8); break;
    case 'flame': N(t, .3, 'lowpass', 1300, 500, .7, .3); break;
    case 'steam': N(t, .9, 'highpass', 3600, 2200, .8, .28); O(t, .3, 'square', 300, 150, .05); break;
    case 'pkup': [660, 880, 1320].forEach((f, i) => O(t + i * .07, .25, 'triangle', f, f, .14)); break;
    case 'pick': [523, 784, 1047, 1568].forEach((f, i) => O(t + i * .05, .3, 'square', f, f, .07)); N(t, .3, 'highpass', 3000, 7000, 1, .15); break;
    case 'ready': O(t, .07, 'square', 990, 990, .06); O(t + .07, .1, 'square', 1480, 1480, .05); break;
    case 'mark': O(t, .5, 'square', 1200, 400, .08); break;
    case 'ult': O(t, .6, 'sawtooth', 70, 620, .22); O(t, .6, 'sawtooth', 70.7, 627, .22); N(t, .65, 'bandpass', 260, 5600, 1.4, .55); O(t, .5, 'sine', 90, 34, 1); O(t + .02, .34, 'square', 1760, 1760, .05); O(t + .1, .34, 'square', 2637, 2637, .04); break;
    case 'ko': N(t, 1.8, 'lowpass', 2300, 36, .6, 1.5); O(t, 1.5, 'sine', 110, 20, 1.4); N(t, .14, 'highpass', 2200, 800, .6, 1); O(t, 1.2, 'sawtooth', 233, 55, .12); break;
    case 'equip': N(t, .07, 'bandpass', 2400, 1200, 2, .6); O(t, .12, 'square', 180, 90, .2); N(t + .14, .07, 'bandpass', 3000, 1400, 2, .6); O(t + .14, .14, 'square', 240, 110, .2); [0, 4, 7, 12, 16].slice(0, 3 + l).forEach((s, i) => O(t + .28 + i * .06, .4, 'square', 523 * 2 ** (s / 12), 523 * 2 ** (s / 12), .07)); break;
    case 'win': [0, 4, 7, 12, 16, 19].forEach((s, i) => { O(t + i * .09, .6, 'square', 392 * 2 ** (s / 12), 392 * 2 ** (s / 12), .07); O(t + i * .09, .6, 'triangle', 196 * 2 ** (s / 12), 196 * 2 ** (s / 12), .14); }); break;
    case 'lose': [0, -2, -5, -9].forEach((s, i) => O(t + i * .16, .6, 'sawtooth', 294 * 2 ** (s / 12), 290 * 2 ** (s / 12), .09)); break;
  }
}
// エンジン音。自分(a)と相手(b)
const mkE = k => { const o = ac.createOscillator(), p = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(), pn = ac.createStereoPanner(), sh = ac.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.4); sh.curve = cv; o.type = 'sawtooth'; p.type = 'square'; f.type = 'lowpass'; f.Q.value = 2; g.gain.value = 0; n.buffer = nb; n.loop = true; nf.type = 'bandpass'; nf.Q.value = .8; ng.gain.value = 0; o.connect(sh); p.connect(sh); sh.connect(f).connect(g).connect(pn); n.connect(nf).connect(ng).connect(pn); pn.connect(engG); o.start(); p.start(); n.start(); return { o, p, f, g, nf, ng, pn, k, gear: 0, stop() { const t = ac.currentTime; g.gain.setTargetAtTime(0, t, .05); ng.gain.setTargetAtTime(0, t, .05); for (const q of [o, p, n]) q.stop(t + .4); setTimeout(() => pn.disconnect(), 600); } }; };
const BASE = { red: 34, blue: 52, yellow: 42, boss: 26 };
export function engine(a, b) {
  if (!ac) return; const t = ac.currentTime, set = (E, q, far) => { const v = Math.min(1.7, q.v), gr = Math.min(4, Math.floor(v * 3.2)), rp = .35 + (v * 3.2 - gr) * .55 + gr * .13, f = BASE[q.k] * (1 + rp * 1.5 + v * .5) * (q.bo ? 1.12 : 1) * (q.air ? 1.15 : 1); E.o.frequency.setTargetAtTime(f, t, .035); E.p.frequency.setTargetAtTime(f * .502, t, .035); E.f.frequency.setTargetAtTime(260 + v * 620 + (q.bo ? 900 : 0), t, .06); E.g.gain.setTargetAtTime((.055 + v * .03) * far, t, .05); E.nf.frequency.setTargetAtTime(q.dr ? 1500 : 420 + v * 900, t, .08); E.ng.gain.setTargetAtTime((q.dr ? .085 : v * .028 + (q.bo ? .1 : 0)) * far, t, .07); };
  if (!a) { eng?.stop(); eng = null; } else { eng ||= mkE(a.k); set(eng, a, 1); } if (!b) { eng2?.stop(); eng2 = null; } else { eng2 ||= mkE(b.k); set(eng2, b, Math.max(0, 1 - b.d / 45) * .7); eng2.pn.pan.setTargetAtTime(b.pan || 0, t, .05); }
}
// ---- 曲（tools/compose.js で書き出したもの。頭と尻に同じ音を 0.1 秒ずつ重ねてあり、つなぎ目なく回せる）
import bBattle from '../assets/battle.ogg'; import bTitle from '../assets/title.ogg'; import bParts from '../assets/parts.ogg'; import bResult from '../assets/result.ogg';
const OGG = { battle: [bBattle, 44.6511628], title: [bTitle, 34.2857143], parts: [bParts, 19.2], result: [bResult, 15.2380952] };
export async function music(n) { want = n; if (!ac || curN === n) return; curN = n; const old = cur; if (old) { old.g.gain.setTargetAtTime(0, ac.currentTime, .12); setTimeout(() => { try { old.s.stop(); } catch { } }, 700); cur = null; } if (!n) return; try { const b = bufs[n] ||= await ac.decodeAudioData(OGG[n][0].slice().buffer); if (curN !== n) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .05; s.loopEnd = .05 + OGG[n][1]; g.gain.value = .0001; g.gain.setTargetAtTime(1, ac.currentTime, .06); s.connect(g).connect(musG); s.start(0, .05); cur = { s, g }; } catch (e) { console.warn('music', e); } }
export function hype(on) { if (cur && curN === 'battle') cur.s.playbackRate.setTargetAtTime(on ? 1.06 : 1, ac.currentTime, .4); }
