import { rpc } from "@/lib/supabase";

export const runtime = "nodejs";

const OK = /^(h_)?(base|labios|nariz|mandibula|papada|regions)$/;

// Serve as imagens do manequim guardadas no banco (geradas uma vez, cacheadas na borda).
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!OK.test(name)) return new Response("not found", { status: 404 });
  const b64: string | null = await rpc("sim_asset_get", { p_name: name }).catch(() => null);
  if (!b64) return new Response("not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const bytes = Buffer.from(b64, "base64");
  if (name.endsWith("regions")) return new Response(bytes, { headers: { "Content-Type": "application/json", "Cache-Control": "public, s-maxage=300, max-age=60" } });
  return new Response(bytes, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800" } });
}
