import type { ProcedureId } from "./procedures";

// Textos informativos (não promessa de resultado). Devem ser revisados por um profissional da clínica antes de ir ao ar.
export type Info = { title: string; region: "lips" | "nose" | "jaw" | "neck"; what: string; helps: string; steps: string[]; note: string };

export const INFO: Partial<Record<ProcedureId, Info>> = {
  labios: {
    title: "Preenchimento labial",
    region: "lips",
    what: "Aplicação de ácido hialurônico, substância que o próprio corpo já produz, nos lábios para dar volume e realçar o contorno.",
    helps: "Lábios mais finos, com pouco contorno ou que perderam volume com o tempo.",
    steps: ["Conversa e avaliação para entender o que você deseja.", "Aplicação com agulha ou cânula fina, geralmente com anestésico tópico.", "O resultado aparece logo depois e vai se assentando nos dias seguintes."],
    note: "A duração e o resultado variam de pessoa para pessoa.",
  },
  nariz: {
    title: "Rinomodelação",
    region: "nose",
    what: "Aplicação de ácido hialurônico em pontos específicos do nariz para suavizar irregularidades e melhorar a harmonia, sem cirurgia.",
    helps: "Pequenos desníveis no dorso, ponta mais caída ou assimetrias leves.",
    steps: ["Avaliação do formato do nariz e do que pode ser feito.", "Aplicação em pequenos pontos, com anestésico tópico.", "O efeito é visto na hora; o nariz não diminui, o preenchimento apenas ajusta a aparência."],
    note: "Não é indicada para todos os casos. A avaliação define se faz sentido.",
  },
  mandibula: {
    title: "Mandíbula e queixo",
    region: "jaw",
    what: "Aplicação de preenchedores ou bioestimuladores para definir o ângulo da mandíbula e dar projeção ao queixo.",
    helps: "Contorno do rosto pouco marcado, queixo mais recuado ou falta de definição entre rosto e pescoço.",
    steps: ["Avaliação do rosto de frente e de perfil.", "Aplicação em pontos planejados ao longo da mandíbula e do queixo.", "Os efeitos aparecem logo, e alguns produtos continuam atuando nas semanas seguintes."],
    note: "O planejamento é sempre individual.",
  },
  papada: {
    title: "Papada",
    region: "neck",
    what: "Tratamentos para reduzir a gordura acumulada embaixo do queixo, como aplicações que ajudam a dissolver gordura localizada ou procedimentos para flacidez.",
    helps: "Acúmulo de gordura sob o queixo que deixa o contorno do pescoço menos definido.",
    steps: ["Avaliação para entender se o caso é de gordura, de pele ou dos dois.", "Escolha do tratamento mais adequado para o seu caso.", "Acompanhamento do resultado, que costuma ser gradual."],
    note: "O melhor tratamento depende da avaliação de cada pessoa.",
  },
};
export const INFO_ORDER: ProcedureId[] = ["labios", "nariz", "mandibula", "papada"];
