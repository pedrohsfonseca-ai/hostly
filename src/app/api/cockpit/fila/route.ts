import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";

/** GET /api/cockpit/fila?status=pendente : fila única do cockpit, urgente primeiro. */
export async function GET(req: NextRequest) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const status = req.nextUrl.searchParams.get("status") ?? "pendente";
  let q = auth.supabase
    .from("fila_aprovacao")
    .select("*, imoveis(nome)")
    .limit(100);
  q = status === "pendente"
    ? q.eq("status", "pendente").order("prioridade", { ascending: true }).order("criado_em", { ascending: true })
    : q.neq("status", "pendente").order("decidido_em", { ascending: false });
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // Fotos do QA ficam em bucket privado: assina na hora de mostrar.
  const itens = await Promise.all(
    (data ?? []).map(async (i) => {
      const fotos = (i.dados as { fotos?: { caminho: string }[] })?.fotos;
      if (!fotos?.length) return i;
      const assinadas = await Promise.all(
        fotos.map(async (f) => ({ ...f, url: (await auth.supabase.storage.from("limpezas").createSignedUrl(f.caminho, 3600)).data?.signedUrl ?? "" })),
      );
      return { ...i, dados: { ...i.dados, fotos: assinadas } };
    }),
  );
  return NextResponse.json({ itens });
}
