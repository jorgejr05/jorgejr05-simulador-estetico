"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, Check, ImagePlus, Layers, Loader2, MessageCircle, Plus, ShieldCheck, Sparkles, X } from "lucide-react";
import { GROUPS, INTENSITIES, PROC, type Intensity, type ProcedureId } from "@/lib/procedures";
import { fileToResized } from "@/lib/image";

type Clinic = { slug: string; name: string; whatsapp: string; tagline?: string | null };
type Step = "procedure" | "photo" | "contact" | "making" | "result";
type Aspect = "p" | "l" | "s";
type Photo = { dataUrl: string; aspect: Aspect };
type Item = { angle: number; after: string };
type Combo = { id: ProcedureId; intensity: Intensity };
type Version = { key: number; label: string; procedure: ProcedureId; intensity: Intensity; items: Item[]; failed: number; combo?: Combo[] };
const ALL_ANGLES = ["Frente", "Perfil direito", "Perfil esquerdo"];

const MAKING = ["Analisando a sua foto…", "Mapeando a região escolhida…", "Aplicando a simulação…", "Ajustando luz e naturalidade…", "Quase pronto…"];
const ANGLE_FALLBACK = ["Frente"];

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
const ratio = (a: Aspect) => (a === "p" ? "2/3" : a === "l" ? "3/2" : "1/1");

export function Simulator({ clinic, initial }: { clinic: Clinic; initial?: ProcedureId }) {
  const [step, setStep] = useState<Step>(initial ? "photo" : "procedure");
  const [procedure, setProcedure] = useState<ProcedureId | null>(initial ?? null);
  const [intensity, setIntensity] = useState<Intensity>("discreto");
  const [photos, setPhotos] = useState<(Photo | null)[]>([null, null, null]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState(0);
  const [versions, setVersions] = useState<Version[]>([]);
  const [active, setActive] = useState(0);
  const [angle, setAngle] = useState(0);
  const [pos, setPos] = useState(50);
  const [more, setMore] = useState(false);
  const [combine, setCombine] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef(0);
  const counter = useRef(0);

  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem("sim_contact") || "null");
      if (c?.name) setName(c.name);
      if (c?.phone) setPhone(c.phone);
    } catch {}
  }, []);

  useEffect(() => {
    if (step !== "making") return;
    const t = setInterval(() => setMsg((m) => Math.min(m + 1, MAKING.length - 1)), 4500);
    return () => clearInterval(t);
  }, [step]);

  const have = photos.filter(Boolean) as Photo[];
  const angles = (procedure && PROC[procedure].angles) || ANGLE_FALLBACK;
  const canGenerate = name.trim().length >= 2 && phone.replace(/\D/g, "").length >= 10 && adult && consent && !!photos[0];

  function pick(slot: number, capture: boolean) {
    slotRef.current = slot;
    const el = fileRef.current;
    if (!el) return;
    if (capture) el.setAttribute("capture", "user");
    else el.removeAttribute("capture");
    el.click();
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError("");
    try {
      const p = await fileToResized(f);
      const slot = slotRef.current;
      setPhotos((cur) => {
        const n = [...cur];
        n[slot] = p;
        // a foto de frente define o formato das demais: mantém os ângulos coerentes
        return n;
      });
      if (angles.length === 1 && slot === 0) setStep("contact");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não consegui abrir essa foto.");
    }
  }

  // Gera uma versão. `base` = imagens de partida (fotos originais ou o resultado da versão atual).
  async function run(proc: ProcedureId, inten: Intensity, fromResult: boolean, combo?: Combo[]) {
    const prev = versions[active];
    const wanted = combo ? (combo.some((c) => PROC[c.id].angles) ? ALL_ANGLES : ANGLE_FALLBACK) : PROC[proc].angles || ANGLE_FALLBACK;
    const sources: { angle: number; src: string; aspect: Aspect }[] = [];
    photos.forEach((p, i) => {
      if (!p || i >= wanted.length) return;
      const fromPrev = fromResult ? prev?.items.find((it) => it.angle === i)?.after : null;
      sources.push({ angle: i, src: fromPrev || p.dataUrl, aspect: p.aspect });
    });
    if (!sources.length) throw new Error("Envie ao menos a foto de frente.");
    setError("");
    setMsg(0);
    setStep("making");
    try {
      localStorage.setItem("sim_contact", JSON.stringify({ name: name.trim(), phone }));
    } catch {}
    const settled = await Promise.allSettled(
      sources.map(async (s) => {
        const res = await fetch("/api/simular", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clinic: clinic.slug, ...(combo ? { combo } : { procedure: proc, intensity: inten }), photo: s.src, aspect: s.aspect, name: name.trim(), whatsapp: phone, consent, adult }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "A simulação falhou.");
        return { angle: s.angle, after: data.image as string, id: data.id as string };
      }),
    );
    const ok = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    if (!ok.length) {
      const first = settled.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      setError(first?.reason instanceof Error ? first.reason.message : "A simulação falhou.");
      setStep(versions.length ? "result" : "contact");
      return;
    }
    const label = combo ? `Resultado final (${combo.length})` : fromResult && prev ? `${prev.label} + ${PROC[proc].label}` : PROC[proc].label;
    const v: Version = { key: ++counter.current, label, procedure: proc, intensity: inten, items: ok.map((o) => ({ angle: o.angle, after: o.after })), failed: sources.length - ok.length, combo };
    setVersions((cur) => [...cur, v]);
    setActive(versions.length);
    setAngle(v.items[0].angle);
    setLastId(ok[0].id);
    setPos(50);
    setMore(false);
    setCombine(false);
    setStep("result");
  }

  async function generate() {
    if (!procedure) return;
    await run(procedure, intensity, false).catch((e) => setError(e instanceof Error ? e.message : "Erro"));
  }

  function openFinal() {
    const seen = new Map<ProcedureId, Intensity>();
    versions.filter((v) => !v.combo).forEach((v) => seen.set(v.procedure, v.intensity));
    setFin([...seen.entries()].map(([id, intensity]) => ({ id, intensity, on: true })));
    setFinOpen(true);
    setMore(false);
  }
  async function runFinal() {
    const chosen = fin.filter((f) => f.on).map(({ id, intensity }) => ({ id, intensity }));
    if (!chosen.length) return;
    setFinOpen(false);
    await run(chosen[0].id, chosen[0].intensity, false, chosen).catch((e) => setError(e instanceof Error ? e.message : "Erro"));
  }
  const distinct = new Set(versions.filter((v) => !v.combo).map((v) => v.procedure)).size;

  function newProcedure() {
    setProcedure(null);
    setStep("procedure");
  }

  const cur = versions[active];
  const curItem = cur?.items.find((i) => i.angle === angle) || cur?.items[0];
  const before = curItem ? photos[curItem.angle]?.dataUrl : null;
  const aspect = (curItem && photos[curItem.angle]?.aspect) || "s";

  const wa = `https://wa.me/${clinic.whatsapp}?text=${encodeURIComponent(
    `Olá! Sou ${name.trim()}. Fiz uma simulação de ${cur ? (cur.combo ? cur.combo.map((c) => PROC[c.id].label.toLowerCase()).join(", ") : cur.label.toLowerCase()) : "procedimento"} no site e gostaria de agendar uma avaliação. (código ${lastId ? lastId.slice(0, 8) : ""})`,
  )}`;
  const back = step === "photo" ? (have.length ? "contact" : "procedure") : step === "contact" ? "procedure" : step === "procedure" && versions.length ? "result" : null;
  const [finOpen, setFinOpen] = useState(false);
  const [fin, setFin] = useState<(Combo & { on: boolean })[]>([]);
  const [mp, setMp] = useState<ProcedureId>("labios");
  const [mi, setMi] = useState<Intensity>("discreto");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-5 pb-10 pt-6">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
      <header className="mb-6 flex items-center justify-between">
        {back ? (
          <button onClick={() => setStep(back as Step)} className="flex items-center gap-1 text-sm text-ink/60 hover:text-ink"><ArrowLeft size={16} /> Voltar</button>
        ) : (
          <span className="text-sm font-semibold text-rose-600">{clinic.name}</span>
        )}
        <span className="text-xs text-ink/40">Simulação com IA</span>
      </header>

      {step === "procedure" && (
        <section className="fade-up">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight">{versions.length ? "Escolha outro procedimento" : "Veja como você poderia ficar"}</h1>
          <p className="mt-2 text-ink/60">{versions.length ? "Suas fotos continuam aqui: não precisa enviar de novo." : clinic.tagline || "Simule o resultado visual antes da sua avaliação com a equipe."}</p>
          {GROUPS.map((g) => (
            <div key={g.id} className="mt-6">
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink/50">{g.label}</h2>
              {g.note && <p className="mb-2 text-xs text-ink/50">{g.note}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {(Object.keys(PROC) as ProcedureId[]).filter((id) => PROC[id].group === g.id).map((id) => (
                  <button key={id} onClick={() => { setProcedure(id); setStep(photos[0] ? "contact" : "photo"); }} className="card flex w-full items-center gap-3 p-4 text-left transition hover:-translate-y-0.5">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-100 text-xl">{PROC[id].emoji}</span>
                    <span>
                      <span className="block text-[15px] font-bold leading-tight">{PROC[id].label}</span>
                      <span className="block text-xs text-ink/60">{PROC[id].short}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="mt-6 flex items-start gap-2 text-xs text-ink/50"><ShieldCheck size={14} className="mt-0.5 shrink-0" /> Sua foto original não é guardada. A imagem simulada fica disponível por 7 dias.</p>
        </section>
      )}

      {step === "photo" && procedure && (
        <section className="fade-up">
          <h1 className="text-2xl font-extrabold tracking-tight">{angles.length > 1 ? "Envie fotos de ângulos diferentes" : "Envie uma foto sua"}</h1>
          <p className="mt-2 text-ink/60">{PROC[procedure].photoTip}</p>
          <ul className="mt-4 space-y-1.5 text-sm text-ink/70">
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-rose-500" /> Sem óculos, boné ou filtros</li>
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-rose-500" /> Expressão neutra, rosto inteiro visível</li>
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-rose-500" /> Apenas você na foto, com 18 anos ou mais</li>
          </ul>

          {angles.length > 1 ? (
            <>
              <div className="mt-5 grid grid-cols-3 gap-3">
                {angles.map((label, i) => (
                  <div key={label}>
                    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-dashed border-ink/20 bg-white">
                      {photos[i] ? (
                        <>
                          <img src={photos[i]!.dataUrl} alt={label} className="h-full w-full object-cover" />
                          <button aria-label="Remover" onClick={() => setPhotos((c) => c.map((p, k) => (k === i ? null : p)))} className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white"><X size={14} /></button>
                        </>
                      ) : (
                        <button onClick={() => pick(i, false)} className="grid h-full w-full place-items-center text-ink/40 hover:text-rose-500"><Plus size={28} /></button>
                      )}
                    </div>
                    <p className="mt-1.5 text-center text-xs font-semibold">{label}{i === 0 ? "" : " · opcional"}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button className="btn btn-soft" onClick={() => pick(photos[0] ? (photos[1] ? 2 : 1) : 0, true)}><Camera size={18} /> Tirar selfie</button>
                <button className="btn btn-soft" onClick={() => pick(photos[0] ? (photos[1] ? 2 : 1) : 0, false)}><ImagePlus size={18} /> Galeria</button>
              </div>
              <p className="mt-3 text-xs text-ink/50">Com mais ângulos a simulação fica mais completa. Cada ângulo gera uma imagem.</p>
              <button className="btn btn-primary mt-5 w-full" disabled={!photos[0]} onClick={() => setStep("contact")}>Continuar</button>
            </>
          ) : (
            <div className="mt-6 grid gap-3">
              <button className="btn btn-primary" onClick={() => pick(0, true)}><Camera size={18} /> Tirar uma selfie</button>
              <button className="btn btn-soft" onClick={() => pick(0, false)}><ImagePlus size={18} /> Escolher da galeria</button>
              {photos[0] && <button className="btn btn-soft" onClick={() => setStep("contact")}>Continuar com a foto atual</button>}
            </div>
          )}
          {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
        </section>
      )}

      {step === "contact" && procedure && photos[0] && (
        <section className="fade-up">
          <div className="flex items-center gap-4">
            <div className="flex -space-x-3">
              {have.map((p, i) => <img key={i} src={p.dataUrl} alt="" className="h-16 w-16 rounded-2xl border-2 border-white object-cover" />)}
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">{PROC[procedure].label}</h1>
              <button className="text-sm text-rose-600 underline" onClick={() => setStep("photo")}>{angles.length > 1 ? "Trocar ou adicionar fotos" : "Trocar foto"}</button>
            </div>
          </div>
          {angles.length > 1 && have.length < angles.length && <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">Você enviou {have.length === 1 ? "só a foto de frente" : `${have.length} de ${angles.length} fotos`}. Para este procedimento, mais ângulos deixam a simulação melhor.</p>}

          <p className="mt-6 text-sm font-semibold">Intensidade da simulação</p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {INTENSITIES.map((i) => (
              <button key={i.id} onClick={() => setIntensity(i.id)} className={`rounded-2xl border p-3 text-left transition ${intensity === i.id ? "border-rose-500 bg-rose-50" : "border-ink/10 bg-white"}`}>
                <span className="block font-bold">{i.label}</span>
                <span className="block text-xs text-ink/60">{i.hint}</span>
              </button>
            ))}
          </div>

          <p className="mt-6 text-sm font-semibold">Para onde enviamos o resultado</p>
          <div className="mt-2 space-y-3">
            <input className="field" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <input className="field" placeholder="(11) 91234-5678" inputMode="tel" value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} autoComplete="tel" />
          </div>

          <div className="mt-5 space-y-3 text-sm text-ink/70">
            <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 h-4 w-4 accent-rose-500" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> <span>Tenho 18 anos ou mais e estas fotos são minhas.</span></label>
            <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 h-4 w-4 accent-rose-500" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>Autorizo o uso das minhas fotos, enviadas ao provedor de IA apenas para gerar esta simulação, e que {clinic.name} entre em contato comigo pelo WhatsApp. Posso pedir a exclusão dos meus dados a qualquer momento.</span></label>
          </div>

          {error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-600">{error}</p>}
          <button className="btn btn-primary mt-6 w-full" disabled={!canGenerate} onClick={generate}>Gerar minha simulação</button>
        </section>
      )}

      {step === "making" && (
        <section className="fade-up flex flex-1 flex-col items-center justify-center text-center">
          <div className="flex gap-2">{have.map((p, i) => <img key={i} src={p.dataUrl} alt="" className="shimmer h-40 w-28 rounded-2xl object-cover opacity-80" />)}</div>
          <Loader2 className="mt-8 animate-spin text-rose-500" />
          <p className="mt-3 font-semibold">{MAKING[msg]}</p>
          <p className="mt-1 text-sm text-ink/50">Leva cerca de 30 a 60 segundos. Não feche esta página.</p>
        </section>
      )}

      {step === "result" && cur && curItem && before && (
        <section className="fade-up">
          <h1 className="text-2xl font-extrabold tracking-tight">Sua simulação está pronta</h1>

          {versions.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
              {versions.map((v, i) => (
                <button key={v.key} onClick={() => { setActive(i); setAngle(v.items[0].angle); setPos(50); }} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${i === active ? "border-rose-500 bg-rose-50 text-rose-700" : "border-ink/10 bg-white text-ink/60"}`}>{v.combo ? "⭐ " : `${i + 1}. `}{v.label}{v.combo ? "" : ` · ${v.intensity}`}</button>
              ))}
            </div>
          )}
          {cur.items.length > 1 && (
            <div className="mt-3 flex gap-2">
              {cur.items.map((it) => (
                <button key={it.angle} onClick={() => { setAngle(it.angle); setPos(50); }} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${it.angle === curItem.angle ? "bg-ink text-white" : "bg-white text-ink/60 ring-1 ring-ink/10"}`}>{(cur.combo ? ALL_ANGLES : PROC[cur.procedure].angles || ANGLE_FALLBACK)[it.angle]}</button>
              ))}
            </div>
          )}

          <div className="relative mt-4 select-none overflow-hidden rounded-3xl bg-ink/5" style={{ aspectRatio: ratio(aspect), maxHeight: "70dvh", marginInline: "auto" }}>
            <img src={curItem.after} alt="Simulação" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
              <img src={before} alt="Original" className="h-full w-full object-cover" />
            </div>
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
              <span className="absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs shadow-lg">↔</span>
            </div>
            <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white">Antes</span>
            <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white">Simulação</span>
            <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Comparar antes e depois" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
          </div>
          {cur.failed > 0 && <p className="mt-2 text-xs text-ink/50">Um dos ângulos não pôde ser simulado (a foto foi recusada). Os demais estão acima.</p>}
          <p className="mt-3 text-xs text-ink/50">Imagem ilustrativa gerada por IA. Não é uma promessa de resultado: o planejamento real é definido na avaliação com o profissional.{(cur.combo ? cur.combo.some((c) => PROC[c.id].group === "cirurgicos") : PROC[cur.procedure].group === "cirurgicos") ? " Em procedimentos cirúrgicos, o resultado real pode ser bem diferente da simulação." : ""}</p>
          {error && !more && !finOpen && <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-600">{error}</p>}
          {cur.combo && <p className="mt-3 text-sm font-semibold">Inclui: <span className="font-normal text-ink/70">{cur.combo.map((c) => `${PROC[c.id].label} (${c.intensity})`).join(" · ")}</span></p>}
          {distinct >= 2 && !finOpen && (
            <button onClick={openFinal} className="mt-5 flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-rose-500 to-rose-600 p-4 text-left text-white shadow-lg shadow-rose-500/25">
              <Sparkles className="shrink-0" />
              <span><span className="block font-bold">Ver o resultado final com tudo junto</span><span className="block text-xs text-white/80">Combine os {distinct} procedimentos que você simulou em uma única imagem</span></span>
            </button>
          )}
          {finOpen && (
            <div className="card mt-5 p-4">
              <div className="flex items-center justify-between"><p className="font-bold">Resultado final</p><button aria-label="Fechar" onClick={() => setFinOpen(false)} className="text-ink/40"><X size={18} /></button></div>
              <p className="mt-1 text-xs text-ink/50">Escolha o que entra. Tudo é aplicado de uma vez na sua foto original.</p>
              <div className="mt-3 space-y-2">
                {fin.map((f, i) => (
                  <div key={f.id} className="flex items-center gap-3 rounded-xl border border-ink/10 p-2.5">
                    <input type="checkbox" className="h-4 w-4 accent-rose-500" checked={f.on} onChange={(e) => setFin((c) => c.map((x, k) => (k === i ? { ...x, on: e.target.checked } : x)))} />
                    <span className="flex-1 text-sm font-semibold">{PROC[f.id].label}</span>
                    <select className="rounded-lg border border-ink/10 bg-white px-2 py-1 text-xs" value={f.intensity} onChange={(e) => setFin((c) => c.map((x, k) => (k === i ? { ...x, intensity: e.target.value as Intensity } : x)))}>
                      {INTENSITIES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                    </select>
                  </div>
                ))}
              </div>
              {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
              <button className="btn btn-primary mt-3 w-full" disabled={!fin.some((f) => f.on)} onClick={runFinal}>Gerar resultado final</button>
            </div>
          )}
          <a href={wa} target="_blank" rel="noreferrer" className="btn btn-primary mt-5 w-full"><MessageCircle size={18} /> Quero uma avaliação com a {clinic.name}</a>

          {!more ? (
            <button className="btn btn-soft mt-3 w-full" onClick={() => { setMp(cur.procedure); setMi(cur.intensity === "discreto" ? "moderado" : "discreto"); setMore(true); }}><Sparkles size={16} /> Testar outra versão</button>
          ) : (
            <div className="card mt-3 p-4">
              <div className="flex items-center justify-between"><p className="font-bold">Testar outra versão</p><button aria-label="Fechar" onClick={() => setMore(false)} className="text-ink/40"><X size={18} /></button></div>
              <p className="mt-1 text-xs text-ink/50">Usa as mesmas fotos, sem enviar de novo.</p>
              <select className="field mt-3" value={mp} onChange={(e) => setMp(e.target.value as ProcedureId)}>
                {GROUPS.map((g) => (
                  <optgroup key={g.id} label={g.label}>
                    {(Object.keys(PROC) as ProcedureId[]).filter((id) => PROC[id].group === g.id).map((id) => <option key={id} value={id}>{PROC[id].label}</option>)}
                  </optgroup>
                ))}
              </select>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {INTENSITIES.map((i) => (
                  <button key={i.id} onClick={() => setMi(i.id)} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${mi === i.id ? "border-rose-500 bg-rose-50" : "border-ink/10 bg-white"}`}>{i.label}</button>
                ))}
              </div>
              <label className="mt-3 flex items-start gap-2 text-sm text-ink/70"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-rose-500" checked={combine} onChange={(e) => setCombine(e.target.checked)} /><span><Layers size={14} className="mr-1 inline" />Somar ao resultado atual (ex.: lábios e depois o nariz)</span></label>
              {(PROC[mp].angles?.length || 1) > have.length && <p className="mt-2 text-xs text-ink/50">Este procedimento rende mais com ângulos extras. <button className="text-rose-600 underline" onClick={() => { setProcedure(mp); setStep("photo"); }}>Adicionar fotos</button></p>}
              {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
              <button className="btn btn-primary mt-3 w-full" onClick={() => { setProcedure(mp); setIntensity(mi); run(mp, mi, combine).catch((e) => setError(e instanceof Error ? e.message : "Erro")); }}>Simular</button>
            </div>
          )}
          <button className="mt-3 w-full text-center text-sm text-ink/50 underline" onClick={newProcedure}>Escolher na lista de procedimentos</button>
        </section>
      )}
    </main>
  );
}
