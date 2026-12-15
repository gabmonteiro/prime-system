// Telefone do cliente: sempre celular com DDD, salvo como "(51)99999-9999".

const DDDS = new Set(
  (
    "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 " +
    "41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 " +
    "71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99"
  ).split(" "),
);

/** Tira caracteres invisíveis e traços especiais que vêm ao copiar do WhatsApp. */
function limpar(telefone) {
  return String(telefone || "")
    .replace(/[​-‏‪-‮⁠-⁩﻿]/g, "")
    .replace(/[‐-―−]/g, "-")
    .trim();
}

/**
 * Só os números (DDD + 9 dígitos), para comparar e evitar duplicados:
 * "(51) 99999-9999", "051 99999-9999" e "+55 51 9999-9999" => "51999999999".
 *
 * O WhatsApp mostra números sem o 9 extra. Ele só é acrescentado quando há
 * certeza: número com +55, escrito como 9999-9999, ou começando com 6, 7 ou 8.
 * Em "(51)99990-001" pode faltar o 9 ou o último dígito: fica incompleto e
 * `phoneProblem` avisa. Vazio => undefined.
 */
export function normalizePhone(telefone) {
  const texto = limpar(telefone);
  let digitos = texto.replace(/\D/g, "").replace(/^0+/, "");
  const comPais =
    digitos.startsWith("55") && (digitos.length >= 12 || /\+\s*55/.test(texto));
  if (comPais) digitos = digitos.slice(2).replace(/^0+/, "");
  const escrito4e4 = /(^|\D)\d{4}[-\s.]?\d{4}$/.test(texto);
  if (
    /^\d{2}[6-8]\d{7}$/.test(digitos) ||
    (/^\d{2}9\d{7}$/.test(digitos) && (comPais || escrito4e4))
  ) {
    digitos = comNove(digitos);
  }
  return digitos || undefined;
}

function comNove(digitos) {
  return `${digitos.slice(0, 2)}9${digitos.slice(2)}`;
}

/**
 * O que está errado no telefone, ou null se estiver certo (ou vazio).
 * Retorna { mensagem, sugestao } — `sugestao` é o número com o 9 na frente.
 */
export function phoneProblem(telefone) {
  if (!limpar(telefone)) return null;
  const d = normalizePhone(telefone) || "";
  const faltam = 11 - d.length;
  if (d.length > 11) {
    return { mensagem: "Telefone com dígitos a mais. Use (51)99999-9999" };
  }
  if (d.length === 10 && d[2] === "9" && DDDS.has(d.slice(0, 2))) {
    return {
      mensagem: "Falta 1 dígito no telefone. Pode ser o 9 na frente",
      sugestao: aplicarMascara(comNove(d)),
    };
  }
  if (d.length === 10 && /[2-5]/.test(d[2])) {
    return {
      mensagem:
        "Falta 1 dígito, ou é um telefone fixo. Use o celular: (51)99999-9999",
    };
  }
  if (d.length === 8 || d.length === 9) {
    return {
      mensagem: `Faltam ${faltam} dígitos no telefone. Confira se colocou o DDD`,
    };
  }
  if (faltam > 0) {
    return {
      mensagem: `${faltam === 1 ? "Falta 1 dígito" : `Faltam ${faltam} dígitos`} no telefone. Use (51)99999-9999`,
    };
  }
  if (!DDDS.has(d.slice(0, 2))) {
    return { mensagem: `O DDD ${d.slice(0, 2)} não existe` };
  }
  if (d[2] !== "9") {
    return { mensagem: "Depois do DDD, o celular precisa começar com 9" };
  }
  return null;
}

export function isPhoneValid(telefone) {
  return Boolean(normalizePhone(telefone)) && !phoneProblem(telefone);
}

/** "(51)99999-9999". Número incompleto volta como foi escrito. */
export function formatPhone(telefone) {
  if (!isPhoneValid(telefone)) return telefone;
  return aplicarMascara(normalizePhone(telefone));
}

/** Valor do campo enquanto a pessoa digita, cola ou usa o preenchimento automático. */
export function maskPhone(texto, anterior = "") {
  const contar = (t) => String(t || "").replace(/\D/g, "").length;
  // Entrou de uma vez (colado): já normaliza, inclusive o 9
  if (contar(texto) - contar(anterior) >= 8 && isPhoneValid(texto)) {
    return formatPhone(texto);
  }
  const limpo = limpar(texto);
  let d = limpo.replace(/\D/g, "").replace(/^0+/, "");
  const comPais = /\+\s*55/.test(limpo) || d.length >= 13;
  // 55 também é um DDD: com 12 dígitos, "55 9..." é um dígito a mais, não o país
  if (d.startsWith("55") && (comPais || (d.length > 11 && d[2] !== "9"))) {
    d = d.slice(2);
  }
  return aplicarMascara(d.slice(0, 11));
}

function aplicarMascara(d) {
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)})${d.slice(2)}`;
  return `(${d.slice(0, 2)})${d.slice(2, 7)}-${d.slice(7)}`;
}
