import { notFound } from "next/navigation";
import { rpc } from "@/lib/supabase";
import { Simulator } from "@/components/Simulator";

export const dynamic = "force-dynamic";

export default async function ClinicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const clinic = await rpc("sim_clinic_get", { p_slug: slug }).catch(() => null);
  if (!clinic) notFound();
  return <Simulator clinic={clinic} />;
}
