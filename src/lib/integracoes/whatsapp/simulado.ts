import type { ProvedorWhatsApp } from "./tipos";

/** Não envia nada. Guarda as mensagens para inspeção e devolve um id local. */
export class WhatsAppSimulado implements ProvedorWhatsApp {
  readonly nome = "simulado" as const;
  readonly real = false;
  readonly enviadas: { telefone: string; texto: string }[] = [];
  async enviarTexto(telefone: string, texto: string) {
    this.enviadas.push({ telefone, texto });
    return { idExterno: `simulado-${this.enviadas.length}-${Date.now()}` };
  }
}
