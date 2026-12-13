import { fail } from "@/lib/server";
import { rpc } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { k, id } = await req.json();
    const b64 = await rpc("sim_admin_image", { p_secret: String(k || ""), p_id: String(id || "") });
    return Response.json({ image: b64 ? `data:image/webp;base64,${b64}` : null });
  } catch {
    return fail(new Error("Chave inválida."), 403);
  }
}
