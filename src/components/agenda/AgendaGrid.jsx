"use client";
import { NoSymbolIcon, TruckIcon } from "@heroicons/react/24/outline";
import { formatDate, toDateOnly, toYmd } from "../../libs/dates";
import {
  formatHorario,
  isAgendado,
  minParaHora,
  ocupacaoBloqueio,
  ocupacaoServico,
} from "../../libs/agenda";

const HORA_PX = 56;
const DIA_MIN = 24 * 60;

const diaSemana = (ymd) =>
  toDateOnly(ymd)
    .toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" })
    .replace(".", "");

const corServico = (s) =>
  isAgendado(s)
    ? "bg-blue-100 border-blue-600 text-blue-900 hover:bg-blue-200"
    : "bg-gray-100 border-green-500 text-gray-600 hover:bg-gray-200";

/** Separa o dia em: faixa do topo (sem horário / dia inteiro) e grade de horas. */
function montarDia(dia, servicos, bloqueios) {
  const topo = [];
  const grade = [];
  for (const b of bloqueios) {
    const o = ocupacaoBloqueio(b, dia);
    if (!o) continue;
    const item = { tipo: "bloqueio", ref: b, ini: o[0], fim: o[1] };
    if (o[0] === 0 && o[1] === DIA_MIN) topo.push(item);
    else grade.push(item);
  }
  for (const s of servicos) {
    const inicio = toYmd(s.data);
    const o = ocupacaoServico(s, dia);
    const dias = s.duracaoDias > 1 ? s.duracaoDias : 1;
    if (!o && dia !== inicio) continue;
    const n = Math.round((toDateOnly(dia) - toDateOnly(inicio)) / 864e5) + 1;
    const item = {
      tipo: "servico",
      ref: s,
      parte: dias > 1 ? `${n}/${dias}` : "",
    };
    if (!o || (o[0] === 0 && o[1] === DIA_MIN)) topo.push(item);
    else grade.push({ ...item, ini: o[0], fim: o[1] });
  }
  // Colunas lado a lado quando os horários se cruzam
  grade.sort((a, b) => a.ini - b.ini || b.fim - a.fim);
  let grupo = [];
  let fimGrupo = -1;
  const fechar = () => {
    const total = Math.max(0, ...grupo.map((g) => g.col + 1));
    grupo.forEach((g) => (g.cols = total));
    grupo = [];
  };
  for (const item of grade) {
    if (item.ini >= fimGrupo) fechar();
    let col = 0;
    while (grupo.some((g) => g.col === col && g.fim > item.ini)) col++;
    item.col = col;
    grupo.push(item);
    fimGrupo = Math.max(fimGrupo, item.fim);
  }
  fechar();
  return { dia, topo, grade };
}

/** Calendário de um ou vários dias. Tocar num horário livre abre o agendamento. */
export default function AgendaGrid({
  dias,
  hoje,
  servicos,
  bloqueios,
  canCreate,
  onSlot,
  onServico,
  onBloqueio,
}) {
  const colunas = dias.map((d) => montarDia(d, servicos, bloqueios));
  const itens = colunas.flatMap((c) => c.grade);
  // 7h às 19h, aumentando se houver algo fora disso
  const horaIni = Math.min(7, ...itens.map((i) => Math.floor(i.ini / 60)));
  const horaFim = Math.max(
    19,
    ...itens.filter((i) => i.fim < DIA_MIN).map((i) => Math.ceil(i.fim / 60)),
    ...itens.map((i) => Math.floor(i.ini / 60) + 1),
  );
  const horas = Array.from(
    { length: horaFim - horaIni },
    (_, i) => horaIni + i,
  );
  const temTopo = colunas.some((c) => c.topo.length);
  const grid = {
    gridTemplateColumns: `3rem repeat(${dias.length}, minmax(0, 1fr))`,
  };
  const y = (min) => ((min - horaIni * 60) / 60) * HORA_PX;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {dias.length > 1 && (
        <div className="grid border-b border-gray-200" style={grid}>
          <span />
          {dias.map((d) => (
            <div
              key={d}
              className={`py-2 text-center text-sm border-l border-gray-100 ${d === hoje ? "bg-blue-50 text-blue-700 font-semibold" : "text-gray-600"}`}
            >
              <span className="capitalize">{diaSemana(d)}</span>{" "}
              {d.slice(8, 10)}
            </div>
          ))}
        </div>
      )}
      {temTopo && (
        <div className="grid border-b border-gray-200" style={grid}>
          <span className="p-1 text-[10px] leading-tight text-gray-500">
            Sem hora / dia todo
          </span>
          {colunas.map((c) => (
            <div
              key={c.dia}
              className="p-1 space-y-1 border-l border-gray-100 min-w-0"
            >
              {c.topo.map((i) => (
                <Item
                  key={i.ref._id}
                  item={i}
                  onServico={onServico}
                  onBloqueio={onBloqueio}
                  className="w-full py-1"
                />
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="grid" style={grid}>
        <div>
          {horas.map((h) => (
            <div
              key={h}
              className="text-right pr-2 text-xs text-gray-500"
              style={{ height: HORA_PX }}
            >
              {String(h).padStart(2, "0")}h
            </div>
          ))}
        </div>
        {colunas.map((c) => (
          <div
            key={c.dia}
            className={`relative border-l border-gray-100 min-w-0 ${dias.length > 1 && c.dia === hoje ? "bg-blue-50/40" : ""}`}
            style={{ height: horas.length * HORA_PX }}
          >
            {horas.flatMap((h) =>
              [0, 30].map((m) => {
                const hora = minParaHora(h * 60 + m);
                return (
                  <button
                    key={hora}
                    type="button"
                    disabled={!canCreate}
                    onClick={() => onSlot(c.dia, hora)}
                    aria-label={`Agendar ${formatDate(c.dia)} às ${hora}`}
                    className={`group block w-full text-left px-2 text-xs text-transparent border-t ${m ? "border-gray-50" : "border-gray-200"} enabled:hover:bg-blue-50 enabled:hover:text-blue-700 focus-visible:text-blue-700`}
                    style={{ height: HORA_PX / 2 }}
                  >
                    + {hora}
                  </button>
                );
              }),
            )}
            {c.grade.map((i) => {
              const topo = y(i.ini);
              const fim = Math.min(y(i.fim), horas.length * HORA_PX);
              return (
                <Item
                  key={i.ref._id}
                  item={i}
                  onServico={onServico}
                  onBloqueio={onBloqueio}
                  className="absolute overflow-hidden py-0.5"
                  style={{
                    top: topo + 1,
                    height: Math.max(22, fim - topo - 2),
                    left: `calc(${(i.col / i.cols) * 100}% + 2px)`,
                    width: `calc(${100 / i.cols}% - 4px)`,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function Item({ item, onServico, onBloqueio, className, style }) {
  if (item.tipo === "bloqueio") {
    return (
      <button
        type="button"
        onClick={() => onBloqueio(item.ref)}
        className={`flex items-start gap-1 text-left text-xs px-1.5 rounded border-l-4 bg-red-50 border-red-400 text-red-800 hover:bg-red-100 ${className}`}
        style={style}
      >
        <NoSymbolIcon className="h-3.5 w-3.5 mt-px shrink-0" />
        <span className="truncate">{item.ref.motivo || "Bloqueado"}</span>
      </button>
    );
  }
  const s = item.ref;
  return (
    <button
      type="button"
      onClick={() => onServico(s)}
      className={`flex flex-col justify-start items-stretch text-left text-xs leading-tight px-1.5 rounded border-l-4 ${corServico(s)} ${className}`}
      style={style}
      title={`${s.cliente} · ${s.nomeCarro} ${formatHorario(s)}`}
    >
      <span className="flex items-center gap-1 font-semibold">
        {s.transporte === "busca" && (
          <TruckIcon className="h-3.5 w-3.5 shrink-0" aria-label="Buscar" />
        )}
        <span className="truncate">{s.cliente}</span>
        {item.parte && (
          <span className="font-normal shrink-0">{item.parte}</span>
        )}
      </span>
      <span className="block truncate">{s.nomeCarro}</span>
      <span className="block truncate opacity-80">
        {[s.horaInicio, s.semTipo ? "" : s.tipoServico?.nome]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </button>
  );
}
