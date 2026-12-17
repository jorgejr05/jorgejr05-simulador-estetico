"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, Download, Loader2, LogOut, MessageCircle, RefreshCw, Search, Users, X, Wallet, Image as ImageIcon, CheckCircle2 } from "lucide-react";
import { PROC, type ProcedureId } from "@/lib/procedures";

type Usage = { cost_brl?: number; cost_usd?: number; text_in?: number; image_in?: number; out?: number; size?: string; model?: string };
type Row = { id: string; clinic_slug: string; procedure: string; intensity: string; name: string; whatsapp: string; status: string; usage: Usage | null; error: string | null; created_at: string; has_image: boolean };
type Tab = "overview" | "leads" | "sims";

const STATUS: Record<string, { label: string; cls: string }> = {
  done: { label: "Concluída", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  failed: { label: "Falhou", cls: "bg-red-50 text-red-700 ring-red-600/20" },
  refused: { label: "Recusada", cls: "bg-amber-50 text-amber-700 ring-amber-600/20" },
  pending: { label: "Em andamento", cls: "bg-slate-100 text-slate-600 ring-slate-500/20" },
};
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dt = (s: string) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const fmtPhone = (d: string) => { const x = d.replace(/^55(?=\d{10,11}$)/, ""); return x.length === 11 ? `(${x.slice(0, 2)}) ${x.slice(2, 7)}-${x.slice(7)}` : x.length === 10 ? `(${x.slice(0, 2)}) ${x.slice(2, 6)}-${x.slice(6)}` : d; };
const waLink = (d: string, text?: string) => `https://wa.me/${d.length <= 11 ? "55" + d : d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
function procLabel(p: string) {
  if (p.startsWith("final: ")) return "Resultado final: " + p.slice(7).split("+").map((id) => PROC[id as ProcedureId]?.label ?? id).join(", ");
  return PROC[p as ProcedureId]?.label ?? p;
}
const isFinal = (p: string) => p.startsWith("final: ");

function Badge({ s }: { s: string }) {
  const m = STATUS[s] ?? STATUS.pending;
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${m.cls}`}>{m.label}</span>;
}
function Avatar({ name }: { name: string }) {
  return <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-rose-100 text-xs font-bold text-rose-700">{initials(name) || "?"}</span>;
}
function Kpi({ icon: Icon, label, value, sub }: { icon: typeof Users; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-500"><Icon size={16} /></span></div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export function Admin() {
  const [k, setK] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [period, setPeriod] = useState("all");
  const [sel, setSel] = useState<Row | null>(null);
  const [img, setImg] = useState<string | null>(null);
  const [imgLoading, setImgLoading] = useState(false);

  const load = useCallback(async (key: string) => {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/admin/list", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: key }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Erro");
      setRows(d.rows);
      setK(key);
      try { sessionStorage.setItem("sim_k", key); } catch {}
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro");
      try { sessionStorage.removeItem("sim_k"); } catch {}
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    try { const s = sessionStorage.getItem("sim_k"); if (s) load(s); } catch {}
  }, [load]);

  useEffect(() => {
    if (!sel) { setImg(null); return; }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", onKey);
    if (sel.has_image) {
      setImgLoading(true);
      fetch("/api/admin/image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k, id: sel.id }) })
        .then((r) => r.json()).then((d) => setImg(d.image || null)).catch(() => setImg(null)).finally(() => setImgLoading(false));
    } else setImg(null);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel, k]);

  const inPeriod = useMemo(() => {
    const days = period === "7" ? 7 : period === "30" ? 30 : 0;
    const from = days ? Date.now() - days * 864e5 : 0;
    return (rows ?? []).filter((r) => new Date(r.created_at).getTime() >= from);
  }, [rows, period]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const sd = s.replace(/\D/g, "");
    return inPeriod.filter((r) => (status === "all" || r.status === status) && (!s || r.name.toLowerCase().includes(s) || (sd && r.whatsapp.includes(sd)) || procLabel(r.procedure).toLowerCase().includes(s)));
  }, [inPeriod, q, status]);

  const stats = useMemo(() => {
    const done = inPeriod.filter((r) => r.status === "done");
    const cost = done.reduce((a, r) => a + (r.usage?.cost_brl || 0), 0);
    const leads = new Set(inPeriod.map((r) => r.whatsapp)).size;
    const days: { d: string; n: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(Date.now() - i * 864e5);
      const key = day.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      days.push({ d: key, n: inPeriod.filter((r) => new Date(r.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) === key).length });
    }
    const byProc = new Map<string, number>();
    inPeriod.forEach((r) => { const ids = isFinal(r.procedure) ? ["Resultado final"] : [procLabel(r.procedure)]; ids.forEach((l) => byProc.set(l, (byProc.get(l) || 0) + 1)); });
    return { done: done.length, cost, avg: done.length ? cost / done.length : 0, leads, rate: inPeriod.length ? Math.round((done.length / inPeriod.length) * 100) : 0, days, top: [...byProc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6) };
  }, [inPeriod]);

  const leads = useMemo(() => {
    const m = new Map<string, { name: string; whatsapp: string; sims: Row[] }>();
    filtered.forEach((r) => { const e = m.get(r.whatsapp) || { name: r.name, whatsapp: r.whatsapp, sims: [] }; e.sims.push(r); m.set(r.whatsapp, e); });
    return [...m.values()].sort((a, b) => +new Date(b.sims[0].created_at) - +new Date(a.sims[0].created_at));
  }, [filtered]);

  function exportCsv() {
    const head = ["Data", "Nome", "WhatsApp", "Procedimento", "Intensidade", "Status", "Custo (R$)"];
    const lines = filtered.map((r) => [dt(r.created_at), r.name, r.whatsapp, procLabel(r.procedure), r.intensity, STATUS[r.status]?.label ?? r.status, (r.usage?.cost_brl ?? 0).toFixed(2)].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"));
    const blob = new Blob(["\ufeff" + [head.join(";"), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }
  function logout() { try { sessionStorage.removeItem("sim_k"); } catch {} setRows(null); setK(""); }

  // ---------- login ----------
  if (!rows) {
    return (
      <main className="grid min-h-dvh place-items-center bg-slate-50 px-5">
        <form onSubmit={(e) => { e.preventDefault(); load(k); }} className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-white"><BarChart3 size={20} /></span>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">Painel do Simulador</h1>
          <p className="mt-1 text-sm text-slate-500">Acompanhe leads, simulações e custos de IA.</p>
          <input type="password" autoFocus value={k} onChange={(e) => setK(e.target.value)} placeholder="Chave de acesso" className="mt-6 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10" />
          {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
          <button disabled={busy || !k} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40">{busy && <Loader2 size={16} className="animate-spin" />} Entrar</button>
        </form>
      </main>
    );
  }

  const nav: { id: Tab; label: string; icon: typeof Users }[] = [
    { id: "overview", label: "Visão geral", icon: Activity },
    { id: "leads", label: "Leads", icon: Users },
    { id: "sims", label: "Simulações", icon: ImageIcon },
  ];
  const maxDay = Math.max(1, ...stats.days.map((d) => d.n));
  const maxTop = Math.max(1, ...stats.top.map((t) => t[1]));

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 md:flex">
      {/* barra lateral */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <div className="flex items-center gap-2 px-2 py-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-white"><BarChart3 size={16} /></span><span className="font-semibold tracking-tight">Simulador</span></div>
        <nav className="mt-6 space-y-1">
          {nav.map((n) => (
            <button key={n.id} onClick={() => setTab(n.id)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${tab === n.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}><n.icon size={16} /> {n.label}</button>
          ))}
        </nav>
        <button onClick={logout} className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"><LogOut size={16} /> Sair</button>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
            <h1 className="text-lg font-semibold tracking-tight">{nav.find((n) => n.id === tab)?.label}</h1>
            <div className="flex items-center gap-2">
              <select value={period} onChange={(e) => setPeriod(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                <option value="all">Todo o período</option><option value="30">Últimos 30 dias</option><option value="7">Últimos 7 dias</option>
              </select>
              <button onClick={() => load(k)} aria-label="Atualizar" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><RefreshCw size={16} className={busy ? "animate-spin" : ""} /></button>
              <button onClick={exportCsv} className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 sm:flex"><Download size={16} /> Exportar CSV</button>
              <button onClick={logout} aria-label="Sair" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden"><LogOut size={16} /></button>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
            {nav.map((n) => <button key={n.id} onClick={() => setTab(n.id)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${tab === n.id ? "bg-slate-900 text-white" : "text-slate-600"}`}>{n.label}</button>)}
          </nav>
        </header>

        <main className="space-y-6 px-4 py-6 md:px-8">
          {tab === "overview" && (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Kpi icon={Users} label="Leads" value={String(stats.leads)} sub="WhatsApps únicos" />
                <Kpi icon={ImageIcon} label="Simulações" value={String(inPeriod.length)} sub={`${stats.done} concluídas`} />
                <Kpi icon={CheckCircle2} label="Taxa de sucesso" value={`${stats.rate}%`} sub="geradas sem erro" />
                <Kpi icon={Wallet} label="Custo de IA" value={brl(stats.cost)} sub={`média ${brl(stats.avg)} por simulação`} />
              </div>
              <div className="grid gap-4 lg:grid-cols-5">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
                  <h2 className="text-sm font-semibold">Simulações por dia</h2><p className="text-xs text-slate-500">Últimos 14 dias</p>
                  <div className="mt-5 flex h-40 items-end gap-1.5">
                    {stats.days.map((d) => (
                      <div key={d.d} className="group flex flex-1 flex-col items-center justify-end gap-1" title={`${d.d}: ${d.n}`}>
                        <span className="text-[10px] text-slate-400 opacity-0 transition group-hover:opacity-100">{d.n}</span>
                        <div className="w-full rounded-t-md bg-rose-400 transition group-hover:bg-rose-500" style={{ height: `${Math.max(d.n ? 6 : 2, (d.n / maxDay) * 100)}%`, opacity: d.n ? 1 : 0.25 }} />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between text-[10px] text-slate-400"><span>{stats.days[0].d}</span><span>{stats.days[13].d}</span></div>
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                  <h2 className="text-sm font-semibold">Procedimentos mais simulados</h2>
                  <div className="mt-4 space-y-3">
                    {stats.top.length === 0 && <p className="text-sm text-slate-500">Sem dados ainda.</p>}
                    {stats.top.map(([l, n]) => (
                      <div key={l}><div className="flex justify-between text-sm"><span className="truncate pr-2 text-slate-700">{l}</span><span className="font-medium">{n}</span></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-slate-900" style={{ width: `${(n / maxTop) * 100}%` }} /></div></div>
                    ))}
                  </div>
                </section>
              </div>
              <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between p-5 pb-3"><h2 className="text-sm font-semibold">Atividade recente</h2><button onClick={() => setTab("sims")} className="text-sm text-rose-600 hover:underline">Ver todas</button></div>
                <ul className="divide-y divide-slate-100">
                  {inPeriod.slice(0, 6).map((r) => (
                    <li key={r.id}><button onClick={() => setSel(r)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50"><Avatar name={r.name} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{r.name}</span><span className="block truncate text-xs text-slate-500">{procLabel(r.procedure)}</span></span><span className="hidden text-xs text-slate-400 sm:block">{dt(r.created_at)}</span><Badge s={r.status} /></button></li>
                  ))}
                  {inPeriod.length === 0 && <li className="px-5 py-8 text-center text-sm text-slate-500">Nenhuma simulação neste período.</li>}
                </ul>
              </section>
            </>
          )}

          {tab !== "overview" && (
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, WhatsApp ou procedimento" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10" /></label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700">
                <option value="all">Todos os status</option>{Object.entries(STATUS).map(([id, m]) => <option key={id} value={id}>{m.label}</option>)}
              </select>
            </div>
          )}

          {tab === "leads" && (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <ul className="divide-y divide-slate-100">
                {leads.map((l) => {
                  const cost = l.sims.reduce((a, r) => a + (r.usage?.cost_brl || 0), 0);
                  const procs = [...new Set(l.sims.map((r) => (isFinal(r.procedure) ? "Resultado final" : procLabel(r.procedure))))];
                  return (
                    <li key={l.whatsapp} className="flex flex-wrap items-center gap-3 p-4 sm:flex-nowrap">
                      <Avatar name={l.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{l.name}</p>
                        <p className="text-xs text-slate-500">{fmtPhone(l.whatsapp)} · última em {dt(l.sims[0].created_at)}</p>
                        <p className="mt-1 truncate text-xs text-slate-500">{procs.join(" · ")}</p>
                      </div>
                      <div className="text-right text-xs text-slate-500"><p className="text-sm font-semibold text-slate-900">{l.sims.length} simulaç{l.sims.length === 1 ? "ão" : "ões"}</p><p>{brl(cost)}</p></div>
                      <button onClick={() => setSel(l.sims.find((r) => r.has_image) || l.sims[0])} className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50">Detalhes</button>
                      <a href={waLink(l.whatsapp, `Olá, ${l.name.split(" ")[0]}! Aqui é da clínica. Vi que você fez uma simulação no nosso site, posso te ajudar com a avaliação?`)} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"><MessageCircle size={16} /> WhatsApp</a>
                    </li>
                  );
                })}
                {leads.length === 0 && <li className="p-10 text-center text-sm text-slate-500">Nenhum lead encontrado.</li>}
              </ul>
            </section>
          )}

          {tab === "sims" && (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3 font-medium">Cliente</th><th className="px-4 py-3 font-medium">Procedimento</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Custo</th><th className="px-4 py-3 font-medium">Data</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((r) => (
                      <tr key={r.id} onClick={() => setSel(r)} className="cursor-pointer hover:bg-slate-50">
                        <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar name={r.name} /><div><p className="font-medium">{r.name}</p><p className="text-xs text-slate-500">{fmtPhone(r.whatsapp)}</p></div></div></td>
                        <td className="max-w-[260px] px-4 py-3"><p className="truncate">{procLabel(r.procedure)}</p>{!isFinal(r.procedure) && <p className="text-xs capitalize text-slate-500">{r.intensity}</p>}</td>
                        <td className="px-4 py-3"><Badge s={r.status} /></td>
                        <td className="px-4 py-3 tabular-nums">{r.usage?.cost_brl != null ? brl(r.usage.cost_brl) : "-"}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">{dt(r.created_at)}</td>
                      </tr>
                    ))}
                    {filtered.length === 0 && <tr><td colSpan={5} className="p-10 text-center text-slate-500">Nenhuma simulação encontrada.</td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">Mostrando {filtered.length} de {rows.length} (últimas 200). As imagens ficam disponíveis por 7 dias.</p>
            </section>
          )}
        </main>
      </div>

      {/* painel lateral de detalhes */}
      {sel && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" onClick={() => setSel(null)}>
          <aside onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3"><Avatar name={sel.name} /><div><p className="font-semibold">{sel.name}</p><p className="text-sm text-slate-500">{fmtPhone(sel.whatsapp)}</p></div></div>
              <button onClick={() => setSel(null)} aria-label="Fechar" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="mt-5 overflow-hidden rounded-2xl bg-slate-100">
              {imgLoading ? <div className="grid aspect-[3/4] place-items-center"><Loader2 className="animate-spin text-slate-400" /></div> : img ? <img src={img} alt="Simulação" className="w-full" /> : <div className="grid aspect-[3/4] place-items-center px-6 text-center text-sm text-slate-500">{sel.has_image ? "Não foi possível carregar a imagem." : "Sem imagem (expirou em 7 dias ou a geração falhou)."}</div>}
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              {[
                ["Procedimento", procLabel(sel.procedure)],
                ...(isFinal(sel.procedure) ? [] : [["Intensidade", sel.intensity]]),
                ["Status", <Badge key="s" s={sel.status} />],
                ["Data", dt(sel.created_at)],
                ["Custo de IA", sel.usage?.cost_brl != null ? `${brl(sel.usage.cost_brl)} (US$ ${sel.usage.cost_usd?.toFixed(3)})` : "-"],
                ...(sel.usage ? [["Tokens", `texto ${sel.usage.text_in ?? 0} · imagem ${sel.usage.image_in ?? 0} · saída ${sel.usage.out ?? 0}`], ["Tamanho", sel.usage.size ?? "-"]] : []),
              ].map(([a, b], i) => (<div key={i} className="flex justify-between gap-4 border-b border-slate-100 pb-2"><dt className="text-slate-500">{a as string}</dt><dd className="text-right font-medium capitalize-first">{b as React.ReactNode}</dd></div>))}
            </dl>
            {sel.error && <p className="mt-3 break-words rounded-lg bg-red-50 p-3 text-xs text-red-700">{sel.error}</p>}
            <a href={waLink(sel.whatsapp, `Olá, ${sel.name.split(" ")[0]}! Aqui é da clínica. Vi que você fez uma simulação no nosso site, posso te ajudar com a avaliação?`)} target="_blank" rel="noreferrer" className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"><MessageCircle size={16} /> Chamar no WhatsApp</a>
          </aside>
        </div>
      )}
    </div>
  );
}
