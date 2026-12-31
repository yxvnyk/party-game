// Web Audio: без задержки при приземлении и работает на iOS после первого касания.
let ctx;
const buffers = {};
const MUTE = 'pg_muted';
const playing = new Set(); // звуки, которые сейчас играют и которые можно оборвать
let muted = localStorage.getItem(MUTE) === '1';
export const isMuted = () => muted;
/** выключает все звуки, кроме монеток; выбор запоминается на этом телефоне */
export function toggleMute() {
  muted = !muted;
  localStorage.setItem(MUTE, muted ? '1' : '0');
  if (muted) playing.forEach(src => src.stop());
  return muted;
}

function load(name) {
  return (buffers[name] ||= fetch(`assets/sounds/${name}.mp3`)
    .then(r => r.arrayBuffer())
    .then(b => ctx.decodeAudioData(b))
    .catch(() => null)); // нет файла — тишина
}

/** вызывать из обработчика касания */
export function unlockAudio(preload = []) {
  // iPhone: без этого звук сайта молчит при выключенном боковом переключателе звонка (iOS 16.4+)
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== 'running') ctx.resume();
  preload.forEach(load);
}

/** возвращает источник звука (можно .stop()) или undefined, если звук не заиграл */
export async function play(name) {
  if (!ctx || (muted && name !== 'coin')) return;
  const buf = await load(name);
  if (!buf || (muted && name !== 'coin')) return; // выключить могли, пока файл грузился
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  if (name !== 'coin') {
    playing.add(src);
    src.onended = () => playing.delete(src);
  }
  src.start();
  return src;
}

/** зацикленный звук с плавной громкостью 0..1; начинает молча */
export function loop(name) {
  let src, gain, level = 0, stopped = false;
  if (ctx) load(name).then(buf => {
    if (!buf || stopped) return;
    src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    gain = ctx.createGain();
    gain.gain.value = level;
    src.connect(gain).connect(ctx.destination);
    src.start();
  });
  return {
    /** fade — за сколько примерно секунд громкость догоняет новую; 0 — сразу */
    volume(v, fade = 0.3) {
      level = muted ? 0 : v;
      if (!gain) return;
      if (fade) gain.gain.setTargetAtTime(level, ctx.currentTime, fade);
      else {
        gain.gain.cancelScheduledValues(0);
        gain.gain.setValueAtTime(level, ctx.currentTime);
      }
    },
    stop() {
      stopped = true;
      src?.stop();
    },
  };
}

/** мотор без файла: две «пилы» через фильтр; set(обороты 0..1, газ) */
export function engine() {
  if (!ctx) return null;
  const gain = ctx.createGain(), filter = ctx.createBiquadFilter();
  gain.gain.value = 0;
  filter.type = 'lowpass';
  filter.connect(gain).connect(ctx.destination);
  const oscs = [1, 0.505].map(ratio => { // чуть расстроенная октава даёт «тарахтение»
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.connect(filter);
    osc.start();
    return { osc, ratio };
  });
  return {
    set(rpm, gas) {
      const hz = 45 + 110 * rpm, now = ctx.currentTime;
      for (const { osc, ratio } of oscs) osc.frequency.setTargetAtTime(hz * ratio, now, 0.08);
      filter.frequency.setTargetAtTime(gas ? 900 : 400, now, 0.08);
      gain.gain.setTargetAtTime(muted ? 0 : gas ? 0.12 : 0.05, now, 0.08);
    },
    stop() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      oscs.forEach(({ osc }) => osc.stop(ctx.currentTime + 0.3));
    },
  };
}

/** редкий вариант с вероятностью 1 из n */
export const playRare = (common, rare, n) => play(Math.random() < 1 / n ? rare : common);
