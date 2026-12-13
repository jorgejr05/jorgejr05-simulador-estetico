// Reduz a foto no navegador (máx. 1280 px, JPEG) para caber no limite de corpo das funções da Vercel.
export async function fileToResized(file: File, max = 1280, quality = 0.88): Promise<{ dataUrl: string; aspect: "p" | "l" | "s" }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu processar a foto.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const r = w / h;
  return { dataUrl: canvas.toDataURL("image/jpeg", quality), aspect: r < 0.9 ? "p" : r > 1.1 ? "l" : "s" };
}
