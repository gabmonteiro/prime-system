import Badge from "../ui/Badge";
import { SITUACOES, situacaoDe } from "../../libs/agenda";

/** Só aparece quando foge do normal: serviço finalizado não ganha selo. */
export default function SituacaoBadge({ servico, sempre = false }) {
  const situacao = situacaoDe(servico);
  if (situacao === "finalizado" && !sempre) return null;
  const { label, color } = SITUACOES[situacao];
  return <Badge color={color}>{label}</Badge>;
}
