export class ProvedorNaoConfiguradoWhatsApp extends Error {
  constructor(faltando: string[]) {
    super(`WhatsApp sem credenciais: defina ${faltando.join(", ")}.`);
    this.name = "ProvedorNaoConfiguradoWhatsApp";
  }
}
