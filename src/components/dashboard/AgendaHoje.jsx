import Link from "next/link";
import {
  CalendarDaysIcon,
  ExclamationTriangleIcon,
  TruckIcon,
} from "@heroicons/react/24/outline";
import { formatHorario } from "../../libs/agenda";

/** Agendamentos de hoje. Não ocupa espaço quando não há nada. */
export default function AgendaHoje({ agenda }) {
  if (!agenda || (!agenda.servicos.length && !agenda.semFinalizar)) return null;
  return (
    <Link
      href="/dashboard/agenda"
      className="block bg-white rounded-lg shadow-md border border-gray-200 p-4 sm:p-6 mb-3 sm:mb-6 hover:border-blue-300"
    >
      <h2 className="flex items-center gap-2 font-semibold text-gray-900">
        <CalendarDaysIcon className="h-5 w-5 text-blue-600" /> Agenda de hoje
      </h2>
      {agenda.servicos.length === 0 ? (
        <p className="text-sm text-gray-500 mt-2">Nada agendado para hoje.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {agenda.servicos.map((s) => (
            <li key={s._id} className="flex gap-3 text-sm">
              <span className="w-28 shrink-0 font-medium text-blue-700">
                {formatHorario(s) || "Sem horário"}
              </span>
              <span className="min-w-0 text-gray-900">
                {s.cliente}{" "}
                <span className="text-gray-500">
                  {s.nomeCarro}
                  {s.tipoServico?.nome && ` · ${s.tipoServico.nome}`}
                </span>
                {s.transporte === "busca" && (
                  <span className="flex items-center gap-1 text-gray-600">
                    <TruckIcon className="h-4 w-4 shrink-0" />
                    Buscar{s.endereco && ` em ${s.endereco}`}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {agenda.semFinalizar > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-amber-700">
          <ExclamationTriangleIcon className="h-4 w-4 shrink-0" />
          {agenda.semFinalizar} agendamento(s) de dias anteriores sem finalizar
        </p>
      )}
    </Link>
  );
}
