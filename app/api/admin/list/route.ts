import { fail } from "@/lib/server";
import { rpc } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { k, clinic } = await req.json();
    const rows = await rpc("sim_admin_list", { p_secret: String(k || ""), p_clinic: clinic || null });
    return Response.json({ rows });
  } catch (e) {
    return fail(new Error("Chave inválida."), 403);
  }
}
