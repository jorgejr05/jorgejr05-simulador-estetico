// Procedimentos do simulador. Cada um tem o texto mostrado ao cliente e a instrução enviada ao modelo de imagem.
export type Intensity = "discreto" | "moderado";
export type ProcedureId = "labios" | "nariz";

export const INTENSITIES: { id: Intensity; label: string; hint: string }[] = [
  { id: "discreto", label: "Discreto", hint: "Mudança sutil e natural" },
  { id: "moderado", label: "Moderado", hint: "Mudança mais perceptível" },
];

export const PROCEDURES: Record<ProcedureId, { label: string; short: string; photoTip: string; emoji: string }> = {
  labios: { label: "Preenchimento labial", short: "Volume e contorno dos lábios", photoTip: "Rosto de frente, boca fechada e relaxada, boa luz.", emoji: "💋" },
  nariz: { label: "Rinomodelação", short: "Ponte e ponta do nariz", photoTip: "Rosto de frente ou de perfil, cabelo longe do rosto, boa luz.", emoji: "✨" },
};

const KEEP =
  "Keep EXACTLY the same: the person's identity and facial features, face shape, skin tone, skin texture and pores, eyes, eyebrows, hair, expression, clothing, background, lighting, framing and photo quality. Do not smooth or retouch the skin, do not add makeup, filters or effects, do not change anything outside the requested area. The result must look like the same real photograph, photorealistic and natural.";

export function procedurePrompt(id: ProcedureId, intensity: Intensity): string {
  if (id === "labios") {
    const amount =
      intensity === "discreto"
        ? "a subtle, natural increase in lip volume (about 15 to 20 percent), with slightly softer hydration and a gently defined cupid's bow"
        : "a noticeably fuller but still proportional and natural lip volume (about 30 to 40 percent), with a defined cupid's bow and smooth, hydrated contour";
    return `Edit this photo of an adult to preview the result of a lip filler treatment. Change ONLY the lips: apply ${amount}. Keep the lips' original shape, color and asymmetries recognizable. ${KEEP}`;
  }
  const amount =
    intensity === "discreto"
      ? "a subtle refinement: a slightly straighter nasal bridge and a slightly more defined, marginally lifted tip, keeping the nostrils and overall nose size natural"
      : "a clearer refinement: a straighter, slimmer nasal bridge and a more defined, gently lifted tip, keeping proportions harmonious with the face";
  return `Edit this photo of an adult to preview the result of a non-surgical nose reshaping (rhinomodelation) treatment. Change ONLY the nose: apply ${amount}. ${KEEP}`;
}

// Preços de referência do modelo de imagem (USD por 1M de tokens) e câmbio. Ajuste aqui se mudarem.
export const PRICE = { text_in: 5, image_in: 8, image_out: 30, usd_brl: 5.5 };
