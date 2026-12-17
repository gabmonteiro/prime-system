"use client";
import { useState } from "react";
import { MapIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { mapaEmbedUrl, rotaUrl } from "../../libs/agenda";

/** Endereço com rota no Google Maps e mapa sob demanda. */
export default function EnderecoMapa({ endereco, mostrarTexto = true }) {
  const [aberto, setAberto] = useState(null);
  if (!endereco?.trim()) return null;
  const visivel = aberto === endereco;
  return (
    <div>
      {mostrarTexto && (
        <p className="flex items-start gap-1.5 text-sm text-gray-900">
          <MapPinIcon className="h-4 w-4 mt-0.5 text-gray-400 shrink-0" />
          {endereco}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <a
          href={rotaUrl(endereco)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100"
        >
          <MapPinIcon className="h-4 w-4" /> Abrir rota
        </a>
        <button
          type="button"
          onClick={() => setAberto(visivel ? null : endereco)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
        >
          <MapIcon className="h-4 w-4" />
          {visivel ? "Esconder mapa" : "Ver no mapa"}
        </button>
      </div>
      {visivel && (
        <iframe
          title={`Mapa: ${endereco}`}
          src={mapaEmbedUrl(endereco)}
          className="mt-2 w-full h-56 rounded-lg border border-gray-200"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
}
