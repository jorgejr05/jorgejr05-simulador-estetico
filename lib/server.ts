export function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variável de ambiente ausente: ${name}`);
  return v;
}
export function fail(e: unknown, status = 500): Response {
  const message = e instanceof Error ? e.message : "Erro inesperado";
  return Response.json({ error: message }, { status });
}
