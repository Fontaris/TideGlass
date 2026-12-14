export function cover(kind) {
  const [sky, sun, water] = kind === 0 ? ["#d97775", "#fff1bf", "#242043"] : ["#4c77ac", "#cbffe6", "#102b48"];
  const lines = Array.from({ length: 42 }, (_, i) => {
    const y = 276 + i * 7;
    return (
      '<path d="M0 ' +
      y +
      " q120 " +
      Math.sin(i * 0.24) * 55 +
      " 272 -18 T600 " +
      (y - 35) +
      ' V600H0Z" fill="' +
      water +
      '" stroke="' +
      sun +
      '" stroke-opacity="' +
      (0.21 + 0.2 * Math.cos(i * 0.6)) +
      '" stroke-width="2"/>'
    );
  });
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="' +
    sky +
    '"/><stop offset=".83" stop-color="' +
    sun +
    '"/></linearGradient></defs><rect width="600" height="540" fill="url(#s)"/><circle cx="' +
    (kind === 0 ? 396 : 201) +
    '" cy="195" r="86" fill="' +
    sun +
    '"/>' +
    lines.join("") +
    "</svg>";
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

function study(notes) {
  const rate = 16000,
    beats = 24,
    length = (rate * beats) / 2;
  const data = new ArrayBuffer(44 + length * 2),
    view = new DataView(data);
  const word = (at, n) => view.setUint32(at, n, true);
  const label = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  label(0, "RIFF");
  word(4, data.byteLength - 8);
  label(8, "WAVEfmt ");
  word(16, 16);
  word(20, 65537);
  word(24, rate);
  word(28, rate * 2);
  word(32, 16 * 65536 + 2);
  label(36, "data");
  word(40, length * 2);
  const wave = new Float32Array(length);
  for (let beat = 0; beat < beats; beat++) {
    const f = 440 * Math.pow(2, (notes[beat % notes.length] - 69) / 12),
      offset = (beat * rate) / 2;
    for (let i = 0; i < 2 * rate && i + offset < length; i++) {
      const t = i / rate,
        phase = t * f * 2 * Math.PI;
      const env = Math.min(1, t * 65) * Math.exp(-t * 3.5);
      wave[i + offset] += env * (Math.sin(phase) + 0.23 * Math.sin(phase * 2.003) + 0.34 * Math.sin(0.5 * phase));
    }
  }
  wave.forEach((s, i) => view.setInt16(44 + i * 2, s * 5400 * Math.min(1, (length - i) / 4000), true));
  return URL.createObjectURL(new Blob([data], { type: "audio/wav" }));
}
let songs;
export function soundtrack() {
  return (songs ??= [
    {
      title: "潮汐来信",
      artist: "TideGlass · 01",
      artwork: cover(0),
      src: study([57, 64, 69, 71, 72, 71, 67, 64, 53, 60, 64, 67, 65, 64, 60, 55]),
    },
    {
      title: "蓝色时刻",
      artist: "TideGlass · 02",
      artwork: cover(1),
      src: study([50, 57, 62, 66, 69, 66, 64, 57, 55, 59, 62, 69, 71, 69, 66, 62]),
    },
  ]);
}
