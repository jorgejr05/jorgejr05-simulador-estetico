"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Info as InfoIcon } from "lucide-react";
import { INFO, INFO_ORDER, type Info } from "@/lib/info";
import type { ProcedureId } from "@/lib/procedures";

type Box = { x: number; y: number; w: number; h: number };
type Regions = Record<Info["region"], Box>;

// Valores padrão caso as regiões medidas pelo modelo não estejam disponíveis.
const DEFAULT: Regions = {
  lips: { x: 0.38, y: 0.5, w: 0.2, h: 0.07 },
  nose: { x: 0.38, y: 0.38, w: 0.16, h: 0.14 },
  jaw: { x: 0.28, y: 0.52, w: 0.44, h: 0.2 },
  neck: { x: 0.3, y: 0.66, w: 0.4, h: 0.16 },
};

function valid(b: unknown): b is Box {
  const o = b as Box;
  return !!o && [o.x, o.y, o.w, o.h].every((n) => typeof n === "number" && n >= 0 && n <= 1) && o.w > 0.02 && o.h > 0.02;
}

export function Mannequin() {
  const [sel, setSel] = useState<ProcedureId | null>(null);
  const [reg, setReg] = useState<Regions>(DEFAULT);
  const [pos, setPos] = useState(50);
  const [bad, setBad] = useState(false);
  const [pre, setPre] = useState("");

  useEffect(() => {
    // Usa a pessoa criada por IA se estiver pronta; senão, o manequim.
    fetch("/api/mannequin/h_regions")
      .then((r) => (r.ok ? { r, p: "h_" } : fetch("/api/mannequin/regions").then((r2) => ({ r: r2, p: "" }))))
      .then(async ({ r, p }) => ({ j: r.ok ? await r.json() : null, p }))
      .then(({ j, p }) => {
        setPre(p);
        if (!j) return;
        const next = { ...DEFAULT };
        (Object.keys(DEFAULT) as (keyof Regions)[]).forEach((k) => { if (valid(j[k])) next[k] = j[k]; });
        setReg(next);
      })
      .catch(() => {});
  }, []);

  const info = sel ? INFO[sel] : null;
  const box = info ? reg[info.region] : null;
  const cx = box ? box.x + box.w / 2 : 0.5;
  const cy = box ? box.y + box.h / 2 : 0.5;
  // a região ocupa ~55% da largura da moldura (a moldura é 2:3)
  const scale = box ? Math.min(3.4, Math.max(1.4, 0.55 / Math.max(box.w, box.h * 1.5))) : 1;
  const tf = box ? `translate(${(0.5 - cx) * 100}%, ${(0.5 - cy) * 100}%) scale(${scale})` : "none";
  const layer = { transform: tf, transformOrigin: `${cx * 100}% ${cy * 100}%`, transition: "transform .9s cubic-bezier(.22,.8,.2,1)" } as const;

  function choose(id: ProcedureId | null) {
    setSel(id);
    setPos(50);
  }

  return (
    <section className="mt-16 sm:mt-24">
      <div className="mx-auto max-w-2xl text-center">
        <p className="mx-auto mb-3 w-fit rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-600">Entenda cada procedimento</p>
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Veja o que cada um faz, na prática</h2>
        <p className="mt-3 text-ink/60">Toque em um procedimento e acompanhe, de perto, a região tratada e a diferença do antes e depois.</p>
      </div>

      <div className="mx-auto mt-8 grid max-w-4xl items-start gap-6 md:grid-cols-[minmax(0,380px)_1fr]">
        <div>
          <div className="card relative mx-auto aspect-[2/3] w-full max-w-[380px] select-none overflow-hidden bg-[#f1e7da]">
            {bad ? (
              <div className="grid h-full place-items-center p-6 text-center text-sm text-ink/50">As imagens de demonstração ainda estão sendo preparadas.</div>
            ) : (
              <>
                <div className="absolute inset-0"><img src={`/api/mannequin/${pre}base`} alt={pre ? "Modelo criada por IA" : "Manequim de demonstração"} className="h-full w-full object-cover" style={layer} onError={() => setBad(true)} draggable={false} /></div>
                {sel && (
                  <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
                    <img src={`/api/mannequin/${pre}${sel}`} alt={`Depois: ${INFO[sel]?.title}`} className="h-full w-full object-cover" style={layer} draggable={false} />
                  </div>
                )}
                {sel && (
                  <>
                    <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
                      <span className="absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs shadow-lg">↔</span>
                    </div>
                    <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white">Antes</span>
                    <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white">Depois</span>
                    <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Comparar antes e depois" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
                  </>
                )}
                {!sel && INFO_ORDER.map((id) => {
                  const b = reg[INFO[id]!.region];
                  return (
                    <button key={id} aria-label={INFO[id]!.title} onClick={() => choose(id)} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${(b.x + b.w / 2) * 100}%`, top: `${(b.y + b.h / 2) * 100}%` }}>
                      <span className="relative flex h-6 w-6"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" /><span className="relative inline-flex h-6 w-6 rounded-full border-2 border-white bg-rose-500 shadow" /></span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
          <p className="mt-2 text-center text-xs text-ink/40">{pre ? "Pessoa criada por inteligência artificial, não é uma pessoa real nem uma paciente. Imagens ilustrativas." : "Imagens ilustrativas em manequim."}</p>
        </div>

        <div>
          <div className="flex flex-wrap gap-2">
            {INFO_ORDER.map((id) => (
              <button key={id} onClick={() => choose(id)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${sel === id ? "bg-ink text-white" : "bg-white text-ink/70 ring-1 ring-ink/10 hover:ring-rose-300"}`}>{INFO[id]!.title}</button>
            ))}
          </div>

          {info && sel ? (
            <div key={sel} className="card fade-up mt-4 p-5">
              <h3 className="text-xl font-extrabold tracking-tight">{info.title}</h3>
              <p className="mt-2 text-ink/80">{info.what}</p>
              <p className="mt-3 text-sm"><span className="font-bold">Quando costuma ser considerado: </span><span className="text-ink/70">{info.helps}</span></p>
              <p className="mt-4 text-sm font-bold">Como costuma ser</p>
              <ol className="mt-2 space-y-2">
                {info.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm text-ink/80"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose-100 text-xs font-bold text-rose-600">{i + 1}</span>{s}</li>
                ))}
              </ol>
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-sand p-3 text-xs text-ink/60"><InfoIcon size={14} className="mt-0.5 shrink-0" />{info.note} Conteúdo informativo, sem promessa de resultado.</p>
              <Link href={`/c/demo?p=${sel}`} className="btn btn-primary mt-4 w-full">Ver como ficaria em mim <ArrowRight size={18} /></Link>
            </div>
          ) : (
            <div className="card mt-4 p-5 text-ink/60">
              <p className="font-semibold text-ink">Escolha um procedimento</p>
              <p className="mt-1 text-sm">Toque nos pontos do rosto ou nos botões acima. Vamos aproximar a região, explicar de forma simples e mostrar uma ilustração do antes e depois.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
