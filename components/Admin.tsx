"use client";

import { useState } from "react";

type Row = { id: string; clinic_slug: string; procedure: string; intensity: string; name: string; whatsapp: string; status: string; usage: { cost_brl?: number; out?: number } | null; error: string | null; created_at: string; has_image: boolean };

export function Admin() {
  const [k, setK] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const [img, setImg] = useState<string | null>(null);

  async function load() {
    setErr("");
    const r = await fetch("/api/admin/list", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k }) });
    const d = await r.json();
    if (!r.ok) return setErr(d.error || "Erro");
    setRows(d.rows);
    try { sessionStorage.setItem("sim_k", k); } catch {}
  }
  async function view(id: string) {
    const r = await fetch("/api/admin/image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k, id }) });
    const d = await r.json();
    setImg(d.image || null);
  }

  const done = rows?.filter((r) => r.status === "done") ?? [];
  const cost = done.reduce((s, r) => s + (r.usage?.cost_brl || 0), 0);

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-2xl font-extrabold">Painel de leads e custos</h1>
      {!rows ? (
        <div className="mt-6 flex max-w-sm gap-2">
          <input className="field" type="password" placeholder="Chave de acesso" value={k} onChange={(e) => setK(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} />
          <button className="btn btn-primary" onClick={load}>Entrar</button>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="card p-4"><p className="text-xs text-ink/50">Pedidos</p><p className="text-2xl font-bold">{rows.length}</p></div>
            <div className="card p-4"><p className="text-xs text-ink/50">Simulações geradas</p><p className="text-2xl font-bold">{done.length}</p></div>
            <div className="card p-4"><p className="text-xs text-ink/50">Custo de IA</p><p className="text-2xl font-bold">R$ {cost.toFixed(2)}</p><p className="text-xs text-ink/50">média R$ {(done.length ? cost / done.length : 0).toFixed(2)} por simulação</p></div>
          </div>
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-ink/50"><tr><th className="p-3">Quando</th><th>Nome</th><th>WhatsApp</th><th>Procedimento</th><th>Status</th><th>Custo</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-ink/5">
                    <td className="p-3 whitespace-nowrap">{new Date(r.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td>{r.name}</td>
                    <td><a className="text-rose-600 underline" href={`https://wa.me/55${r.whatsapp.replace(/^55/, "")}`} target="_blank" rel="noreferrer">{r.whatsapp}</a></td>
                    <td>{r.procedure} · {r.intensity}</td>
                    <td title={r.error || ""}>{r.status}</td>
                    <td>{r.usage?.cost_brl != null ? `R$ ${r.usage.cost_brl.toFixed(2)}` : "-"}</td>
                    <td>{r.has_image && <button className="text-rose-600 underline" onClick={() => view(r.id)}>ver</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {err && <p className="mt-3 text-sm text-rose-600">{err}</p>}
      {img && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setImg(null)}>
          <img src={img} alt="" className="max-h-full max-w-full rounded-2xl" />
        </div>
      )}
    </main>
  );
}
