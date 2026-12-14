const key = "tideglass:studio:custom-backdrop";
export const formats = ["image/png", "image/jpeg", "image/webp", "image/avif"];

export function loadImage() {
  try {
    const src = sessionStorage.getItem(key);
    if (/^data:image\/(?:webp|png);base64,/.test(src)) return src;
  } catch {}
}

export function saveImage(src) {
  try {
    sessionStorage.removeItem(key);
    if (src) sessionStorage.setItem(key, src);
    return true;
  } catch {
    return false;
  }
}

export async function prepareImage(file) {
  if (!formats.includes(file.type)) throw new Error("请选择 PNG、JPEG、WebP 或 AVIF 图片");
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    const scale = Math.min(1, 2400 / Math.max(photo.naturalWidth, photo.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#294365";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.9);
  } catch {
    throw new Error("无法读取这张图片，请换一张试试");
  } finally {
    URL.revokeObjectURL(url);
  }
}
