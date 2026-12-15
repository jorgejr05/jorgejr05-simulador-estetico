import { fail, need } from "@/lib/server";
import { rpc } from "@/lib/supabase";
import { INTENSITIES, PRICE, PROCEDURES, combinedPrompt, procedurePrompt, type Intensity, type ProcedureId } from "@/lib/procedures";

export const runtime = "nodejs";
export const maxDuration = 120;

const SIZE = { p: "1024x1536", l: "1536x1024", s: "1024x1024" } as const;

// Recebe a selfie, gera a simulação com o Sunburst e grava o lead.
// A foto ORIGINAL não é guardada: só vai ao provedor de IA para gerar a imagem.
export async function POST(req: Request) {
  let id: string | null = null;
  try {
    const b = await req.json();
    const combo: { id: ProcedureId; intensity: Intensity }[] | null = Array.isArray(b.combo)
      ? b.combo.slice(0, 6).map((c: { id: string; intensity: string }) => ({ id: String(c?.id) as ProcedureId, intensity: String(c?.intensity) as Intensity }))
      : null;
    const procedure = (combo ? combo[0]?.id : String(b.procedure)) as ProcedureId;
    const intensity = (combo ? combo[0]?.intensity : String(b.intensity)) as Intensity;
    const aspect = (["p", "l", "s"].includes(b.aspect) ? b.aspect : "s") as keyof typeof SIZE;
    const wa = String(b.whatsapp || "").replace(/\D/g, "");
    const name = String(b.name || "").trim();
    const m = /^data:image\/(jpeg|webp);base64,(.+)$/.exec(String(b.photo || ""));
    if (!b.consent || !b.adult) return fail(new Error("É preciso aceitar o consentimento."), 400);
    const okItem = (c: { id: ProcedureId; intensity: Intensity }) => Object.hasOwn(PROCEDURES, c.id) && INTENSITIES.some((i) => i.id === c.intensity);
    if (combo ? !combo.length || !combo.every(okItem) : !okItem({ id: procedure, intensity })) return fail(new Error("Procedimento inválido."), 400);
    if (name.length < 2 || wa.length < 10 || wa.length > 13) return fail(new Error("Informe seu nome e WhatsApp com DDD."), 400);
    if (!m) return fail(new Error("Foto inválida."), 400);
    const photo = Buffer.from(m[2], "base64");
    if (photo.length > 3_800_000) return fail(new Error("Foto muito grande."), 413);

    let created;
    try {
      created = await rpc("sim_create", { p_clinic: String(b.clinic), p_procedure: combo ? `final: ${combo.map((c) => c.id).join("+")}` : procedure, p_intensity: combo ? "combo" : intensity, p_name: name, p_whatsapp: wa });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("limit_reached")) return fail(new Error("Você já fez 4 simulações hoje. Volte amanhã ou fale com a clínica."), 429);
      if (msg.includes("clinic_not_found")) return fail(new Error("Clínica não encontrada."), 404);
      throw e;
    }
    id = created.id as string;

    const form = new FormData();
    form.append("model", process.env.SUNBURST_MODEL || "gpt-image-2.5-sunburst");
    form.append("image", new Blob([photo], { type: `image/${m[1]}` }), `foto.${m[1] === "jpeg" ? "jpg" : "webp"}`);
    form.append("prompt", combo ? combinedPrompt(combo) : procedurePrompt(procedure, intensity));
    form.append("size", SIZE[aspect]);
    form.append("quality", process.env.SIM_QUALITY || "medium");
    form.append("output_format", "webp");
    form.append("n", "1");
    const res = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${need("OPENAI_API_KEY")}` }, body: form });
    if (!res.ok) {
      const body = (await res.text()).slice(0, 300);
      const refused = res.status === 400 && /moderation|safety/i.test(body);
      await rpc("sim_finish", { p_id: id, p_status: refused ? "refused" : "failed", p_b64: null, p_usage: null, p_error: body });
      return fail(new Error(refused ? "Não foi possível simular com esta foto. Tente outra, de frente e bem iluminada." : "A simulação falhou. Tente de novo em instantes."), refused ? 422 : 502);
    }
    const data = await res.json();
    const b64 = data?.data?.[0]?.b64_json as string | undefined;
    if (!b64) throw new Error("O gerador não devolveu imagem.");
    const u = data?.usage || {};
    const textIn = u.input_tokens_details?.text_tokens ?? 0;
    const imgIn = u.input_tokens_details?.image_tokens ?? 0;
    const out = u.output_tokens ?? 0;
    const usd = (textIn * PRICE.text_in + imgIn * PRICE.image_in + out * PRICE.image_out) / 1e6;
    const usage = { model: process.env.SUNBURST_MODEL || "gpt-image-2.5-sunburst", size: SIZE[aspect], text_in: textIn, image_in: imgIn, out, cost_usd: usd, cost_brl: usd * PRICE.usd_brl };
    await rpc("sim_finish", { p_id: id, p_status: "done", p_b64: b64, p_usage: usage, p_error: null });
    return Response.json({ id, image: `data:image/webp;base64,${b64}`, used: created.used });
  } catch (e) {
    if (id) await rpc("sim_finish", { p_id: id, p_status: "failed", p_b64: null, p_usage: null, p_error: e instanceof Error ? e.message : "erro" }).catch(() => {});
    return fail(e);
  }
}
