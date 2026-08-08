/**
 * Paleta do relatório em valores literais.
 *
 * Nem o @react-pdf/renderer nem o gerador .docx leem CSS: ambos precisam das
 * cores em hex. Esta é a cópia em JS dos tokens de globals.css — e a razão de
 * viver num ficheiro próprio é não ter uma terceira cópia quando o segundo
 * exportador apareceu. Se mexeres nos tokens, sincroniza aqui.
 *
 * `hex` (sem #) existe porque o docx exige a cor nesse formato.
 */

export const C = {
  marrom: "#453021",
  bege: "#DBAB87",
  begeClaro: "#F4E1D2",
  creme: "#FAF6F1",
  cinza: "#7A6A5D",
  cinzaClaro: "#E8D8CB", // sincronizado com --border
  branco: "#FFFFFF",
  sucesso: "#4A5F3C", // sincronizado com --success (oliva contábil)
  perigo: "#A65B4B",
  terracota: "#B8794E", // --brand-accent
  texto: "#2B1D15",
} as const

/** As mesmas cores sem o `#` — formato exigido pelo docx. */
export const HEX = Object.fromEntries(
  Object.entries(C).map(([k, v]) => [k, v.slice(1)])
) as Record<keyof typeof C, string>
