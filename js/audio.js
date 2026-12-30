// Web Audio: без задержки при приземлении и работает на iOS после первого касания.
let ctx;
const buffers = {};

function load(name) {
  return (buffers[name] ||= fetch(`assets/sounds/${name}.mp3`)
    .then(r => r.arrayBuffer())
    .then(b => ctx.decodeAudioData(b))
    .catch(() => null)); // нет файла — тишина
}

/** вызывать из обработчика касания */
export function unlockAudio(preload = []) {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== 'running') ctx.resume();
  preload.forEach(load);
}

export async function play(name) {
  if (!ctx) return;
  const buf = await load(name);
  if (!buf) return;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  src.start();
}

/** редкий вариант с вероятностью 1 из n */
export const playRare = (common, rare, n) => play(Math.random() < 1 / n ? rare : common);
