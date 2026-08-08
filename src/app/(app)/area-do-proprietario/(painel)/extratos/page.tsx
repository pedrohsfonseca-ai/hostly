// Rota mantida para compatibilidade — redireciona para /proprietario/documentos
import { redirect } from "next/navigation";

export default function ExtratosPage() {
  redirect("/area-do-proprietario/documentos");
}
