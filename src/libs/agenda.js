// Regras da agenda (compartilhado entre servidor e navegador).
//
// `situacao` é independente do pagamento. Serviços antigos não têm o campo e
// contam como finalizados.
import { toDateOnly, toYmd } from "./dates.js";

export const SITUACOES = {
  agendado: { label: "Agendado", color: "blue" },
  finalizado: { label: "Finalizado", color: "green" },
  cancelado: { label: "Cancelado", color: "gray" },
  nao_veio: { label: "Não veio", color: "gray" },
};

/** Filtro do MongoDB: só o que foi feito de verdade (inclui registros antigos). */
export const FILTRO_FINALIZADO = {
  situacao: { $nin: ["agendado", "cancelado", "nao_veio"] },
};

export const situacaoDe = (s) => s?.situacao || "finalizado";
export const isAgendado = (s) => situacaoDe(s) === "agendado";
export const isCancelado = (s) =>
  ["cancelado", "nao_veio"].includes(situacaoDe(s));

/** Duração usada no desenho e nos conflitos quando não foi informada. */
export const DURACAO_PADRAO_MIN = 60;
const DIA_MIN = 24 * 60;

export function isHora(valor) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(valor || "");
}

export function horaParaMin(hora) {
  if (!isHora(hora)) return null;
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

export function minParaHora(min) {
  const m = Math.min(Math.max(min, 0), DIA_MIN - 1);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function addDias(ymd, dias) {
  const d = toDateOnly(ymd);
  return toYmd(new Date(d.getTime() + dias * 864e5));
}

/** Segunda-feira da semana de `ymd`. */
export function inicioDaSemana(ymd) {
  const dia = toDateOnly(ymd).getUTCDay();
  return addDias(ymd, -((dia + 6) % 7));
}

export function formatDuracao({ duracaoMin, duracaoDias } = {}) {
  if (duracaoDias > 1) return `${duracaoDias} dias`;
  if (!duracaoMin) return "";
  const h = Math.floor(duracaoMin / 60);
  const m = duracaoMin % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** "14:00 às 16:00", "a partir das 14:00" (vários dias) ou "". */
export function formatHorario(s) {
  if (!isHora(s?.horaInicio)) return "";
  if (s.duracaoDias > 1) return `a partir das ${s.horaInicio}`;
  if (!s.duracaoMin) return s.horaInicio;
  return `${s.horaInicio} às ${minParaHora(horaParaMin(s.horaInicio) + s.duracaoMin)}`;
}

/** Trecho [início, fim) em minutos que o serviço ocupa no dia, ou null. */
export function ocupacaoServico(s, dia) {
  const inicio = toYmd(s.data);
  const dias = Math.max(1, s.duracaoDias || 1);
  const fim = addDias(inicio, dias - 1);
  if (dia < inicio || dia > fim) return null;
  const hora = horaParaMin(s.horaInicio);
  if (dias > 1) return [dia === inicio ? (hora ?? 0) : 0, DIA_MIN];
  if (hora == null) return null;
  return [hora, Math.min(DIA_MIN, hora + (s.duracaoMin || DURACAO_PADRAO_MIN))];
}

export function ocupacaoBloqueio(b, dia) {
  if (dia < toYmd(b.dataInicio) || dia > toYmd(b.dataFim)) return null;
  const ini = horaParaMin(b.horaInicio);
  const fim = horaParaMin(b.horaFim);
  return ini == null || fim == null ? [0, DIA_MIN] : [ini, fim];
}

/**
 * O que já ocupa o horário de `candidato` (a lavagem atende um carro por vez).
 * Só avisa, nunca impede. Retorna textos prontos para exibir.
 */
export function buscarConflitos(candidato, { servicos = [], bloqueios = [] }) {
  const avisos = new Set();
  const inicio = toYmd(candidato.data);
  if (!inicio) return [];
  const cruza = (a, b) => a && b && a[0] < b[1] && b[0] < a[1];
  for (let i = 0; i < Math.max(1, candidato.duracaoDias || 1); i++) {
    const dia = addDias(inicio, i);
    const meu = ocupacaoServico(candidato, dia);
    for (const s of servicos) {
      if (!isAgendado(s) || String(s._id) === String(candidato._id)) continue;
      if (cruza(meu, ocupacaoServico(s, dia))) {
        const quando = formatHorario(s) || "o dia todo";
        avisos.add(`${s.cliente} (${s.nomeCarro}), ${quando}`);
      }
    }
    for (const b of bloqueios) {
      // Sem horário, só avisa se o dia inteiro estiver bloqueado
      const dele = ocupacaoBloqueio(b, dia);
      const diaInteiro = dele && dele[0] === 0 && dele[1] === DIA_MIN;
      if (cruza(meu, dele) || (!meu && diaInteiro)) {
        avisos.add(`Bloqueado: ${b.motivo || "sem atendimento"}`);
      }
    }
  }
  return [...avisos];
}

// ---------------------------------------------------------------------------
// Links externos
// ---------------------------------------------------------------------------

export const mapaEmbedUrl = (endereco) =>
  `https://www.google.com/maps?q=${encodeURIComponent(endereco)}&output=embed`;

export const rotaUrl = (endereco) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(endereco)}`;

/** Conversa do WhatsApp com a confirmação já escrita, ou null sem telefone. */
export function whatsappUrl(servico) {
  const numero = String(servico?.clienteRef?.telefone || "").replace(/\D/g, "");
  if (!/^\d{11}$/.test(numero)) return null;
  const dia = toDateOnly(servico.data).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  });
  const nome = String(servico.cliente || "")
    .trim()
    .split(/\s+/)[0];
  const tipo = servico.semTipo ? "" : servico.tipoServico?.nome;
  let texto = `Oi ${nome}! Confirmando o seu horário: ${tipo ? `${tipo}, ` : ""}${servico.nomeCarro}, ${dia}`;
  if (isHora(servico.horaInicio)) texto += ` às ${servico.horaInicio}`;
  texto += ".";
  if (servico.transporte === "busca") {
    texto += servico.endereco
      ? ` Vamos buscar o carro em: ${servico.endereco}.`
      : " Vamos buscar o carro. Pode me passar o endereço?";
  }
  return `https://wa.me/55${numero}?text=${encodeURIComponent(`${texto} Pode ser?`)}`;
}
