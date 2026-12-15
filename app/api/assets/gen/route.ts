import { after } from "next/server";
import { fail, need } from "@/lib/server";
import { rpc } from "@/lib/supabase";
import { PROC, type ProcedureId } from "@/lib/procedures";

export const runtime = "nodejs";
export const maxDuration = 300;

// Gera (uma vez) as imagens do manequim da landing: base + um "depois" por procedimento + regiões de zoom.
// Protegida pela chave do painel. Roda em segundo plano; acompanhe com ?status=1.
const MODEL = () => process.env.SUNBURST_MODEL || "gpt-image-2.5-sunburst";
const QUALITY = () => process.env.MANNEQUIN_QUALITY || "high";
export const MANNEQUIN_PROCS: ProcedureId[] = ["labios", "nariz", "mandibula", "papada"];

const BASE_PROMPT =
  "Studio photograph of a realistic female mannequin head, neck and shoulders, matte porcelain-like skin in a warm neutral tone, head turned about 30 degrees to the left, chin level, relaxed neutral closed-mouth expression, a slight natural fullness under the chin, visible neck and collarbones, soft even studio lighting, plain warm cream background, high detail, vertical composition with the face large and centered, no text, no jewelry, no logos.";
const HUMAN_BASE =
  "Photorealistic studio portrait of a fictional adult woman around 35 years old (an AI-generated person, not a real individual), natural skin with visible texture and pores, natural relaxed lips, minimal makeup, hair pulled back so the jawline and neck are fully visible, head turned about 30 degrees to the left, chin level, relaxed neutral closed-mouth expression, a slight natural fullness under the chin, bare neck and collarbones with a simple neckline, soft even studio lighting, plain warm cream background, high detail, vertical composition with the face large and centered, no text, no jewelry, no logos.";
const HUMAN_KEEP = "Keep EXACTLY the same: the person's identity and facial features, skin tone and texture, eyes, eyebrows, hair, expression, head pose, clothing, lighting, background and framing. Change nothing outside the requested area. The result must look like the same real studio photograph, photorealistic and natural.";
const KEEP = "Keep EXACTLY the same: the mannequin, its material, skin tone, expression, head pose, hair, lighting, background and framing. Change nothing outside the requested area. The result must look like the same studio photograph, photorealistic.";

async function put(k: string, name: string, b64: string) {
  await rpc("sim_asset_put", { p_secret: k, p_name: name, p_b64: b64 });
}
async function genBase(human: boolean): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${need("OPENAI_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL(), prompt: human ? HUMAN_BASE : BASE_PROMPT, size: "1024x1536", quality: QUALITY(), output_format: "webp", n: 1 }),
  });
  if (!res.ok) throw new Error(`base ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()).data[0].b64_json;
}
async function editFrom(baseB64: string, id: ProcedureId, human: boolean): Promise<string> {
  const p = PROC[id];
  const prompt = human
    ? `Edit this studio photo of an adult woman to illustrate the visual effect of a ${p.label.toLowerCase()} treatment. Change ONLY ${p.region}: apply ${p.moderado}. ${HUMAN_KEEP}`
    : `Edit this studio photo of a realistic mannequin head to illustrate the visual effect of a ${p.label.toLowerCase()} treatment. Change ONLY ${p.region}: apply ${p.moderado}. ${KEEP}`;
  const form = new FormData();
  form.append("model", MODEL());
  form.append("image", new Blob([Buffer.from(baseB64, "base64")], { type: "image/webp" }), "base.webp");
  form.append("prompt", prompt);
  form.append("size", "1024x1536");
  form.append("quality", QUALITY());
  form.append("output_format", "webp");
  form.append("n", "1");
  const res = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${need("OPENAI_API_KEY")}` }, body: form });
  if (!res.ok) throw new Error(`${id} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()).data[0].b64_json;
}
// Pede ao modelo de visão as caixas (0 a 1) de cada região no manequim; se falhar, a landing usa valores padrão.
async function regions(baseB64: string, human: boolean): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${need("OPENAI_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.LUNA_MODEL || "gpt-6-luna",
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: [
        { type: "text", text: `This is a studio portrait${human ? "" : " of a mannequin"}. Return JSON with normalized bounding boxes (x,y = top-left corner, w,h = size, all between 0 and 1, relative to the full image) for: "lips" (the mouth/lips only), "nose" (whole nose), "jaw" (the lower face: jawline and chin together), "neck" (the area under the chin and the neck). Format: {"lips":{"x":0,"y":0,"w":0,"h":0},"nose":{...},"jaw":{...},"neck":{...}}` },
        { type: "image_url", image_url: { url: `data:image/webp;base64,${baseB64}` } },
      ] }],
    }),
  });
  if (!res.ok) throw new Error(`regions ${res.status}`);
  const txt = (await res.json()).choices[0].message.content as string;
  JSON.parse(txt);
  return txt;
}

export async function GET(req: Request) {
  try {
    const u = new URL(req.url);
    const k = u.searchParams.get("k") || "";
    if (!(await rpc("sim_check_secret", { p_secret: k }))) return fail(new Error("Chave inválida."), 403);
    if (u.searchParams.get("status")) return Response.json({ assets: await rpc("sim_asset_list", { p_secret: k }) });
    const step = u.searchParams.get("step") || "all";
    const human = u.searchParams.get("style") === "human";
    const pre = human ? "h_" : "";
    after(async () => {
      const log: string[] = [];
      try {
        let base: string | null = step === "all" || step === "base" ? null : await rpc("sim_asset_get", { p_name: `${pre}base` });
        if (!base) {
          base = await genBase(human);
          await put(k, `${pre}base`, base);
          log.push("base ok");
        }
        if (step === "all" || step === "procs") {
          const results = await Promise.allSettled(MANNEQUIN_PROCS.map(async (id) => put(k, `${pre}${id}`, await editFrom(base!, id, human))));
          results.forEach((r, i) => log.push(`${MANNEQUIN_PROCS[i]} ${r.status === "fulfilled" ? "ok" : (r.reason as Error).message}`));
        }
        if (step === "all" || step === "regions") {
          try { await put(k, `${pre}regions`, Buffer.from(await regions(base!, human)).toString("base64")); log.push("regions ok"); } catch (e) { log.push(`regions falhou: ${(e as Error).message}`); }
        }
      } catch (e) {
        log.push(`erro: ${(e as Error).message}`);
      }
      await put(k, `${pre}log`, Buffer.from(log.join("\n")).toString("base64")).catch(() => {});
    });
    return Response.json({ started: true, step });
  } catch (e) {
    return fail(e);
  }
}
