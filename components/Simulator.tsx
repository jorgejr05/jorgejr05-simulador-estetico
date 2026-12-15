"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, Check, Loader2, MessageCircle, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import { GROUPS, INTENSITIES, PROCEDURES, type Intensity, type ProcedureId } from "@/lib/procedures";
import { fileToResized } from "@/lib/image";

type Clinic = { slug: string; name: string; whatsapp: string; tagline?: string | null };
type Step = "procedure" | "photo" | "contact" | "making" | "result";

const MAKING = ["Analisando a sua foto…", "Mapeando a região escolhida…", "Aplicando a simulação…", "Ajustando luz e naturalidade…", "Quase pronto…"];

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function Simulator({ clinic }: { clinic: Clinic }) {
  const [step, setStep] = useState<Step>("procedure");
  const [procedure, setProcedure] = useState<ProcedureId | null>(null);
  const [intensity, setIntensity] = useState<Intensity>("discreto");
  const [photo, setPhoto] = useState<{ dataUrl: string; aspect: "p" | "l" | "s" } | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const [resultId, setResultId] = useState<string | null>(null);
  const [pos, setPos] = useState(50);
  const fileRef = useRef<HTMLInputElement>(null);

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

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError("");
    try {
      setPhoto(await fileToResized(f));
      setStep("contact");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não consegui abrir essa foto.");
    }
  }

  async function generate() {
    if (!procedure || !photo) return;
    setError("");
    setMsg(0);
    setStep("making");
    try {
      localStorage.setItem("sim_contact", JSON.stringify({ name: name.trim(), phone }));
    } catch {}
    try {
      const res = await fetch("/api/simular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clinic: clinic.slug, procedure, intensity, photo: photo.dataUrl, aspect: photo.aspect, name: name.trim(), whatsapp: phone, consent, adult }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "A simulação falhou.");
      setResult(data.image);
      setResultId(data.id);
      setPos(50);
      setStep("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "A simulação falhou.");
      setStep("contact");
    }
  }

  function reset() {
    setStep("procedure");
    setProcedure(null);
    setPhoto(null);
    setResult(null);
    setResultId(null);
    setError("");
  }

  const wa = `https://wa.me/${clinic.whatsapp}?text=${encodeURIComponent(
    `Olá! Sou ${name.trim()}. Fiz uma simulação de ${procedure ? PROCEDURES[procedure].label.toLowerCase() : "procedimento"} no site e gostaria de agendar uma avaliação. (código ${resultId ? resultId.slice(0, 8) : ""})`,
  )}`;
  const canGenerate = name.trim().length >= 2 && phone.replace(/\D/g, "").length >= 10 && adult && consent;
  const back = step === "photo" ? "procedure" : step === "contact" ? "photo" : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-5 pb-10 pt-6">
      <header className="mb-6 flex items-center justify-between">
        {back ? (
          <button onClick={() => setStep(back)} className="flex items-center gap-1 text-sm text-ink/60 hover:text-ink"><ArrowLeft size={16} /> Voltar</button>
        ) : (
          <span className="text-sm font-semibold text-rose-600">{clinic.name}</span>
        )}
        <span className="text-xs text-ink/40">Simulação com IA</span>
      </header>

      {step === "procedure" && (
        <section className="fade-up">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight">Veja como você poderia ficar</h1>
          <p className="mt-2 text-ink/60">{clinic.tagline || "Simule o resultado visual antes da sua avaliação com a equipe."}</p>
          {GROUPS.map((g) => (
            <div key={g.id} className="mt-6">
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink/50">{g.label}</h2>
              {g.note && <p className="mb-2 text-xs text-ink/50">{g.note}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {(Object.keys(PROCEDURES) as ProcedureId[]).filter((id) => PROCEDURES[id].group === g.id).map((id) => (
                  <button key={id} onClick={() => { setProcedure(id); setStep("photo"); }} className="card flex w-full items-center gap-3 p-4 text-left transition hover:-translate-y-0.5">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-100 text-xl">{PROCEDURES[id].emoji}</span>
                    <span>
                      <span className="block text-[15px] font-bold leading-tight">{PROCEDURES[id].label}</span>
                      <span className="block text-xs text-ink/60">{PROCEDURES[id].short}</span>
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
          <h1 className="text-2xl font-extrabold tracking-tight">Envie uma foto sua</h1>
          <p className="mt-2 text-ink/60">{PROCEDURES[procedure].photoTip}</p>
          <ul className="mt-4 space-y-1.5 text-sm text-ink/70">
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-rose-500" /> Sem óculos, boné ou filtros</li>
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-rose-500" /> Expressão neutra, rosto inteiro visível</li>
            <li className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-rose-500" /> Apenas você na foto, com 18 anos ou mais</li>
          </ul>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="mt-6 grid gap-3">
            <button className="btn btn-primary" onClick={() => { if (fileRef.current) { fileRef.current.setAttribute("capture", "user"); fileRef.current.click(); } }}><Camera size={18} /> Tirar uma selfie</button>
            <button className="btn btn-soft" onClick={() => { if (fileRef.current) { fileRef.current.removeAttribute("capture"); fileRef.current.click(); } }}><Upload size={18} /> Escolher da galeria</button>
          </div>
          {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
        </section>
      )}

      {step === "contact" && procedure && photo && (
        <section className="fade-up">
          <div className="flex items-center gap-4">
            <img src={photo.dataUrl} alt="Sua foto" className="h-20 w-20 rounded-2xl object-cover" />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">{PROCEDURES[procedure].label}</h1>
              <button className="text-sm text-rose-600 underline" onClick={() => setStep("photo")}>Trocar foto</button>
            </div>
          </div>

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
            <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 h-4 w-4 accent-rose-500" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> <span>Tenho 18 anos ou mais e esta foto é minha.</span></label>
            <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 h-4 w-4 accent-rose-500" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>Autorizo o uso da minha foto, enviada ao provedor de IA apenas para gerar esta simulação, e que {clinic.name} entre em contato comigo pelo WhatsApp. Posso pedir a exclusão dos meus dados a qualquer momento.</span></label>
          </div>

          {error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-600">{error}</p>}
          <button className="btn btn-primary mt-6 w-full" disabled={!canGenerate} onClick={generate}>Gerar minha simulação</button>
        </section>
      )}

      {step === "making" && (
        <section className="fade-up flex flex-1 flex-col items-center justify-center text-center">
          {photo && <img src={photo.dataUrl} alt="" className="shimmer h-56 w-56 rounded-3xl object-cover opacity-80" />}
          <Loader2 className="mt-8 animate-spin text-rose-500" />
          <p className="mt-3 font-semibold">{MAKING[msg]}</p>
          <p className="mt-1 text-sm text-ink/50">Leva cerca de 30 a 60 segundos. Não feche esta página.</p>
        </section>
      )}

      {step === "result" && result && photo && (
        <section className="fade-up">
          <h1 className="text-2xl font-extrabold tracking-tight">Sua simulação está pronta</h1>
          <div className="relative mt-4 select-none overflow-hidden rounded-3xl bg-ink/5" style={{ aspectRatio: photo.aspect === "p" ? "2/3" : photo.aspect === "l" ? "3/2" : "1/1" }}>
            <img src={result} alt="Simulação" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
              <img src={photo.dataUrl} alt="Original" className="h-full w-full object-cover" />
            </div>
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
              <span className="absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs shadow-lg">↔</span>
            </div>
            <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white">Antes</span>
            <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white">Simulação</span>
            <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Comparar antes e depois" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
          </div>
          <p className="mt-3 text-xs text-ink/50">Imagem ilustrativa gerada por IA. Não é uma promessa de resultado: o planejamento real é definido na avaliação com o profissional.{procedure && PROCEDURES[procedure].group === "cirurgicos" ? " Em procedimentos cirúrgicos, o resultado real pode ser bem diferente da simulação." : ""}</p>
          <a href={wa} target="_blank" rel="noreferrer" className="btn btn-primary mt-5 w-full"><MessageCircle size={18} /> Quero uma avaliação com a {clinic.name}</a>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button className="btn btn-soft" onClick={() => setStep("contact")}><RefreshCw size={16} /> Outra intensidade</button>
            <button className="btn btn-soft" onClick={reset}>Outro procedimento</button>
          </div>
        </section>
      )}
    </main>
  );
}
