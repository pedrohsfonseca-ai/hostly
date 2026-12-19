/** Envio e recepção de WhatsApp atrás de uma interface (Z-API hoje, API oficial da Meta depois). */
export interface ProvedorWhatsApp {
  readonly nome: "zapi" | "simulado";
  /** true quando a mensagem sai de verdade para o número. */
  readonly real: boolean;
  enviarTexto(telefone: string, texto: string): Promise<{ idExterno: string }>;
}

export interface MensagemRecebida {
  idExterno: string;
  telefone: string; // só dígitos, com DDI
  nome: string | null;
  texto: string;
  recebidaEm: string; // ISO
}
