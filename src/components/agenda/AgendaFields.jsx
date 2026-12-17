"use client";
import { useEffect, useState } from "react";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import Field, { inputClass } from "../ui/Field";
import DuracaoSelect from "./DuracaoSelect";
import EnderecoMapa from "./EnderecoMapa";
import { api, qs } from "../../libs/fetcher";
import { addDias, buscarConflitos } from "../../libs/agenda";

export function Opcoes({ value, onChange, options, label }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([v, texto]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`px-3 py-2 text-sm rounded-lg border ${
            value === v
              ? "bg-blue-600 border-blue-600 text-white"
              : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}

/** Horário, duração e busca. Tudo opcional. `form` é o do ServicoFormModal. */
export default function AgendaFields({ form, set, agendando, servicoId }) {
  const [conflitos, setConflitos] = useState([]);
  const { data, horaInicio, duracaoMin, duracaoDias } = form;

  useEffect(() => {
    let ativo = true;
    const id = setTimeout(async () => {
      let avisos = [];
      if (agendando && data) {
        try {
          const fim = addDias(data, Math.max(1, duracaoDias || 1) - 1);
          avisos = buscarConflitos(
            { _id: servicoId, data, horaInicio, duracaoMin, duracaoDias },
            await api(`/api/agenda${qs({ inicio: data, fim })}`),
          );
        } catch {
          // O aviso é só uma ajuda: sem ele dá para salvar normalmente
        }
      }
      if (ativo) setConflitos(avisos);
    }, 250);
    return () => {
      ativo = false;
      clearTimeout(id);
    };
  }, [agendando, servicoId, data, horaInicio, duracaoMin, duracaoDias]);

  return (
    <div className="rounded-lg border border-gray-200 p-4 space-y-4">
      <p className="text-sm font-medium text-gray-700">
        Horário e busca{" "}
        <span className="font-normal text-gray-500">(opcional)</span>
      </p>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Horário" htmlFor="horaInicio">
          <input
            id="horaInicio"
            type="time"
            value={horaInicio}
            onChange={(e) => set({ horaInicio: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Duração" htmlFor="duracao">
          <DuracaoSelect
            id="duracao"
            value={form}
            onChange={(v) => set({ ...v, duracaoEditada: true })}
          />
        </Field>
      </div>
      {conflitos.length > 0 && (
        <div
          role="status"
          className="flex gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-gray-900"
        >
          <ExclamationTriangleIcon className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-medium">Já tem algo neste horário:</p>
            <ul>
              {conflitos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p className="text-xs text-gray-600 mt-1">
              Dá para salvar mesmo assim.
            </p>
          </div>
        </div>
      )}
      <Opcoes
        label="Como o carro chega"
        value={form.transporte}
        onChange={(v) =>
          set({
            // Clicar de novo desmarca
            transporte: form.transporte === v ? "" : v,
            endereco: form.endereco || form.clienteEndereco || "",
          })
        }
        options={[
          ["traz", "Cliente traz"],
          ["busca", "Vamos buscar"],
        ]}
      />
      {form.transporte === "busca" && (
        <>
          <Field
            label="Endereço da busca"
            htmlFor="endereco"
            hint="Se não tiver agora, pode deixar vazio."
          >
            <input
              id="endereco"
              value={form.endereco}
              onChange={(e) => set({ endereco: e.target.value })}
              className={inputClass}
              placeholder="Rua, número, bairro, cidade"
              autoComplete="off"
            />
          </Field>
          <EnderecoMapa endereco={form.endereco} mostrarTexto={false} />
          <Field label="Depois do serviço">
            <Opcoes
              label="Depois do serviço"
              value={form.entrega}
              onChange={(v) => set({ entrega: v })}
              options={[
                ["leva", "Levamos de volta"],
                ["retira", "Cliente retira aqui"],
              ]}
            />
          </Field>
        </>
      )}
    </div>
  );
}
