# Simulador Estético

Pré-atendimento com IA para clínicas de estética: a cliente envia uma selfie, escolhe o procedimento (lábios ou nariz), vê uma simulação (GPT-Image Sunburst, edição de imagem) e deixa nome e WhatsApp. A clínica recebe o lead.

- `/` landing · `/c/{slug}` simulador de cada clínica · `/admin` painel de leads e custo real por simulação.
- Dados no Supabase (tabelas `sim_*`, acesso só por funções RPC). A foto original não é guardada; a imagem simulada expira em 7 dias (pg_cron).
- Variáveis na Vercel: `OPENAI_API_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, opcionais `SUNBURST_MODEL`, `SIM_QUALITY`.
