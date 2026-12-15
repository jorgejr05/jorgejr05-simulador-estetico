import Link from "next/link";
import { Mannequin } from "@/components/Mannequin";
import { ArrowRight, Camera, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";

const STEPS = [
  { icon: Camera, title: "A cliente envia uma selfie", text: "Direto do celular, sem baixar app, com orientação de como tirar a foto." },
  { icon: Sparkles, title: "Escolhe o procedimento", text: "Botox, preenchimentos, contorno do rosto, papada, nariz e pálpebras. A IA mostra uma simulação visual em menos de um minuto." },
  { icon: MessageCircle, title: "Você recebe o lead pronto", text: "Nome, WhatsApp, procedimento e o resultado simulado, para a conversa já começar quente." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-8">
      <nav className="flex items-center justify-between">
        <span className="font-extrabold tracking-tight">Simulador<span className="text-rose-500">.</span></span>
        <Link href="/c/demo" className="text-sm font-semibold text-rose-600">Ver demonstração</Link>
      </nav>

      <section className="fade-up py-16 text-center sm:py-24">
        <p className="mx-auto mb-4 w-fit rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-600">Pré-atendimento com IA para clínicas de estética</p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">Mostre o resultado <span className="text-rose-500">antes</span> da consulta</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-ink/60">Sua clínica oferece uma simulação visual do procedimento. A cliente se encanta, deixa o contato e chega ao agendamento já decidida.</p>
        <Link href="/c/demo" className="btn btn-primary mt-8">Testar o simulador <ArrowRight size={18} /></Link>
      </section>

      <Mannequin />

      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.title} className="card p-6">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-100 text-rose-600"><s.icon size={20} /></span>
            <h2 className="mt-4 font-bold">{s.title}</h2>
            <p className="mt-1 text-sm text-ink/60">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="card mt-8 flex items-start gap-4 p-6">
        <ShieldCheck className="mt-1 shrink-0 text-rose-500" />
        <p className="text-sm text-ink/70">Feito com cuidado: consentimento explícito, foto original não armazenada, imagem simulada apagada em 7 dias e aviso claro de que a imagem é ilustrativa, sem promessa de resultado.</p>
      </section>
    </main>
  );
}
