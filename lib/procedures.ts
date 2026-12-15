// Procedimentos do simulador. Cada um tem o texto mostrado ao cliente e a instrução enviada ao modelo de imagem.
export type Intensity = "discreto" | "moderado";
export type Group = "injetaveis" | "contorno" | "cirurgicos";

export const INTENSITIES: { id: Intensity; label: string; hint: string }[] = [
  { id: "discreto", label: "Discreto", hint: "Mudança sutil e natural" },
  { id: "moderado", label: "Moderado", hint: "Mudança mais perceptível" },
];

export const GROUPS: { id: Group; label: string; note?: string }[] = [
  { id: "injetaveis", label: "Injetáveis e pele" },
  { id: "contorno", label: "Contorno e harmonização" },
  { id: "cirurgicos", label: "Cirúrgicos", note: "A simulação é só uma ideia visual: o resultado cirúrgico real depende da avaliação do cirurgião." },
];

export type Proc = {
  label: string;
  short: string;
  emoji: string;
  group: Group;
  // Ângulos sugeridos (até 3). O primeiro é obrigatório; sem isso, só a foto de frente.
  angles?: string[];
  photoTip: string;
  // Só esta região pode mudar; o resto da foto fica idêntico.
  region: string;
  discreto: string;
  moderado: string;
};

export const PROCEDURES = {
  labios: {
    label: "Preenchimento labial", short: "Volume e contorno dos lábios", emoji: "💋", group: "injetaveis",
    photoTip: "Rosto de frente, boca fechada e relaxada, boa luz.",
    region: "the lips",
    discreto: "a subtle, natural increase in lip volume (about 15 to 20 percent), slightly softer hydration and a gently defined cupid's bow",
    moderado: "a noticeably fuller but still proportional and natural lip volume (about 30 to 40 percent), with a defined cupid's bow and smooth, hydrated contour",
  },
  toxina: {
    label: "Toxina botulínica (botox)", short: "Testa, entre as sobrancelhas e pés de galinha", emoji: "🌿", group: "injetaveis",
    photoTip: "Rosto de frente, expressão neutra e relaxada, testa e olhos visíveis (cabelo fora da testa).",
    region: "the forehead, the area between the eyebrows and the outer corners of the eyes",
    discreto: "softer expression lines in those areas, still visible but lighter, keeping a natural, mobile and non-frozen look",
    moderado: "clearly smoothed expression lines in those areas, with a relaxed but natural look, keeping the eyebrow position and eye shape unchanged",
  },
  olheiras: {
    label: "Olheiras e sulco das lágrimas", short: "Preenchimento da região sob os olhos", emoji: "👁️", group: "injetaveis",
    photoTip: "Rosto de frente, olhando para a câmera, boa luz de frente e sem maquiagem nas olheiras.",
    region: "the under-eye area (tear trough and dark hollows)",
    discreto: "a slightly smoother transition between lower eyelid and cheek, with the hollow and shadow lightly reduced",
    moderado: "a clearly smoother, more rested under-eye area, with the hollow and dark shadow visibly reduced while keeping natural skin texture",
  },
  bigode: {
    label: "Sulco do bigode chinês", short: "Preenchimento ao lado do nariz e boca", emoji: "🌸", group: "injetaveis",
    photoTip: "Rosto de frente, expressão neutra, boca relaxada, boa luz.",
    region: "the nasolabial folds (lines from the sides of the nose to the corners of the mouth)",
    discreto: "slightly softer nasolabial folds, still naturally visible",
    moderado: "clearly softened nasolabial folds, with natural depth kept so the face does not look artificial or overfilled",
  },
  pele: {
    label: "Firmeza da pele (bioestimulador)", short: "Flacidez leve e qualidade da pele", emoji: "✨", group: "injetaveis",
    photoTip: "Rosto de frente, sem maquiagem pesada, boa luz.",
    region: "overall skin firmness of the lower face and cheeks",
    discreto: "slightly firmer, subtly lifted skin along the cheeks and jawline, keeping all natural skin texture, pores and freckles",
    moderado: "visibly firmer, lifted skin along the cheeks and jawline, keeping all natural skin texture, pores and freckles",
  },
  malar: {
    label: "Maçãs do rosto", short: "Projeção e volume do malar", emoji: "🍑", group: "contorno",
    photoTip: "Rosto de frente ou em 3/4, boa luz, cabelo fora do rosto.",
    region: "the cheekbones (malar area)",
    discreto: "slightly higher and fuller cheekbones with a gentle, natural projection",
    moderado: "clearly higher, fuller and more defined cheekbones, harmonious with the rest of the face",
  },
  mandibula: {
    label: "Mandíbula e queixo", short: "Definição do contorno do rosto", emoji: "💎", group: "contorno",
    angles: ["Frente", "Perfil direito", "Perfil esquerdo"],
    photoTip: "Rosto de frente ou de perfil, queixo levemente para cima, boa luz e pescoço visível.",
    region: "the jawline and the chin",
    discreto: "a slightly more defined jawline and a marginally more projected chin, in natural proportion",
    moderado: "a clearly more defined, sharper jawline and a more projected chin, still in natural proportion with the face",
  },
  harmonizacao: {
    label: "Harmonização facial", short: "Lábios, maçãs, mandíbula e queixo juntos", emoji: "🌟", group: "contorno", angles: ["Frente", "Perfil direito", "Perfil esquerdo"],
    photoTip: "Rosto de frente e, se puder, de perfil dos dois lados. Cabelo fora do rosto, boa luz.",
    region: "the lips, the cheekbones, the jawline and the chin",
    discreto: "a subtle, balanced harmonization: slightly fuller lips, slightly higher cheekbones, a slightly more defined jawline and chin, all in natural proportion",
    moderado: "a clearly harmonized face: fuller lips, higher and more defined cheekbones, a sharper jawline and a more projected chin, all balanced and natural-looking",
  },
  papada: {
    label: "Papada", short: "Redução da gordura embaixo do queixo", emoji: "🪞", group: "contorno",
    angles: ["Frente", "Perfil direito", "Perfil esquerdo"],
    photoTip: "De perfil ou de frente com o queixo levemente para cima, pescoço bem visível e boa luz.",
    region: "the area under the chin (submental fat) and the neck line",
    discreto: "slightly less fullness under the chin and a slightly better defined neck-to-jaw angle",
    moderado: "clearly less fullness under the chin and a sharper, better defined neck-to-jaw angle",
  },
  nariz: {
    label: "Rinomodelação", short: "Ponte e ponta do nariz", emoji: "👃", group: "contorno",
    angles: ["Frente", "Perfil direito", "Perfil esquerdo"],
    photoTip: "Rosto de frente ou de perfil, cabelo longe do rosto, boa luz.",
    region: "the nose",
    discreto: "a subtle refinement: a slightly straighter nasal bridge and a slightly more defined, marginally lifted tip, keeping the nostrils and overall nose size natural",
    moderado: "a clearer refinement: a straighter, slimmer nasal bridge and a more defined, gently lifted tip, keeping proportions harmonious with the face",
  },
  palpebras: {
    label: "Pálpebras (blefaroplastia)", short: "Pálpebras caídas e bolsas", emoji: "👀", group: "cirurgicos",
    photoTip: "Rosto de frente, olhos abertos olhando para a câmera, sobrancelhas visíveis, boa luz.",
    region: "the upper and lower eyelids",
    discreto: "slightly less drooping upper eyelid skin and slightly reduced under-eye bags, eyes a bit more open and rested",
    moderado: "clearly lifted upper eyelids with the excess skin removed and reduced under-eye bags, eyes more open and rested, keeping the original eye shape and color",
  },
  rinoplastia: {
    label: "Rinoplastia", short: "Cirurgia do nariz", emoji: "🩺", group: "cirurgicos",
    angles: ["Frente", "Perfil direito", "Perfil esquerdo"],
    photoTip: "Rosto de frente ou de perfil, cabelo longe do rosto, boa luz.",
    region: "the nose",
    discreto: "a refined nose: slightly smaller overall size, a straighter bridge and a more defined tip, harmonious with the face",
    moderado: "a clearly reshaped nose: noticeably straighter, slimmer bridge, refined and lifted tip, proportional to the face",
  },
} satisfies Record<string, Proc>;

export type ProcedureId = keyof typeof PROCEDURES;

const KEEP =
  "Keep EXACTLY the same: the person's identity and facial features, face shape, skin tone, skin texture and pores, eyes, eyebrows, hair, expression, clothing, background, lighting, framing and photo quality. Do not smooth or retouch the skin elsewhere, do not add makeup, filters or effects, and do not change anything outside the requested area. The result must look like the same real photograph, photorealistic and natural.";

export function procedurePrompt(id: ProcedureId, intensity: Intensity): string {
  const p: Proc = PROCEDURES[id];
  const surgical = p.group === "cirurgicos" ? "surgery" : "aesthetic treatment";
  return `Edit this photo of an adult to preview a possible result of a ${p.label.toLowerCase()} ${surgical}. Change ONLY ${p.region}: apply ${p[intensity]}. ${KEEP}`;
}

// Vários procedimentos de uma vez, partindo da foto ORIGINAL (uma única edição preserva melhor a identidade que várias em cadeia).
export function combinedPrompt(items: { id: ProcedureId; intensity: Intensity }[]): string {
  const list = items.map(({ id, intensity }, i) => `${i + 1}. ${PROC[id].label} - change ONLY ${PROC[id].region}: ${PROC[id][intensity]}.`).join(" ");
  return `Edit this photo of an adult to preview the combined result of several facial aesthetic treatments done together. Apply all of these, each limited to its own region: ${list} The changes must work together harmoniously and look natural and proportional on this specific face; do not over-correct. ${KEEP}`;
}

// Preços de referência do modelo de imagem (USD por 1M de tokens) e câmbio. Ajuste aqui se mudarem.
export const PRICE = { text_in: 5, image_in: 8, image_out: 30, usd_brl: 5.5 };

// Versão tipada para leitura (ângulos são opcionais).
export const PROC: Record<ProcedureId, Proc> = PROCEDURES;
export const MAX_ANGLES = 3;
