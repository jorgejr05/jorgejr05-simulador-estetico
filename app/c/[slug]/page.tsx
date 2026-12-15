import { notFound } from "next/navigation";
import { rpc } from "@/lib/supabase";
import { PROCEDURES, type ProcedureId } from "@/lib/procedures";
import { Simulator } from "@/components/Simulator";

export const dynamic = "force-dynamic";

export default async function ClinicPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ p?: string }> }) {
  const { slug } = await params;
  const { p } = await searchParams;
  const clinic = await rpc("sim_clinic_get", { p_slug: slug }).catch(() => null);
  if (!clinic) notFound();
  const initial = p && Object.hasOwn(PROCEDURES, p) ? (p as ProcedureId) : undefined;
  return <Simulator clinic={clinic} initial={initial} />;
}
