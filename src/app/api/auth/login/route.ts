import { NextResponse } from "next/server";
import { fetchProprietarioByCredentials, SenhaNaoConfiguradaError } from "@/lib/queries";

// Verificação de credenciais no servidor: o hash da senha nunca trafega
// para o browser. bcryptjs é JS puro, mas garantimos runtime Node.
export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }

  const { email, password } = body;
  if (!email || !password) {
    return NextResponse.json({ error: "Preencha todos os campos" }, { status: 400 });
  }

  try {
    const owner = await fetchProprietarioByCredentials(email, password);
    if (!owner) {
      return NextResponse.json({ error: "Email ou senha incorretos" }, { status: 401 });
    }
    // owner já vem sem a coluna `senha` (ver fetchProprietarioByCredentials)
    return NextResponse.json({ owner });
  } catch (err) {
    // Distingue "senha errada" de "senha nunca configurada" — o segundo
    // caso não é culpa de quem está a tentar entrar.
    if (err instanceof SenhaNaoConfiguradaError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json({ error: "Erro ao entrar" }, { status: 500 });
  }
}
