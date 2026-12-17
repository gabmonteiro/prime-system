"use client";
import Select from "../ui/Select";
import { formatDuracao } from "../../libs/agenda";

const OPCOES = [
  ...Array.from({ length: 20 }, (_, i) => ({ duracaoMin: (i + 1) * 30 })),
  ...Array.from({ length: 9 }, (_, i) => ({ duracaoDias: i + 2 })),
];
const chave = (d) =>
  d?.duracaoDias > 1
    ? `d:${d.duracaoDias}`
    : d?.duracaoMin
      ? `m:${d.duracaoMin}`
      : "";

/** Duração de 30 min a 10 h, ou de 2 a 10 dias. value: { duracaoMin, duracaoDias } */
export default function DuracaoSelect({ id, value, onChange }) {
  const atual = chave(value);
  const opcoes = OPCOES.map((o) => ({
    value: chave(o),
    label: formatDuracao(o),
  }));
  if (atual && !opcoes.some((o) => o.value === atual)) {
    opcoes.unshift({ value: atual, label: formatDuracao(value) });
  }
  return (
    <Select
      id={id}
      value={atual}
      options={[{ value: "", label: "Não definida" }, ...opcoes]}
      onChange={(v) => {
        const [tipo, n] = v.split(":");
        onChange({
          duracaoMin: tipo === "m" ? Number(n) : null,
          duracaoDias: tipo === "d" ? Number(n) : null,
        });
      }}
    />
  );
}
