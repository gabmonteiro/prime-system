// Prepara os clientes já cadastrados para o telefone único.
//
//   node scripts/telefone-unico.mjs            # só mostra o relatório (não grava nada)
//   node scripts/telefone-unico.mjs --aplicar  # padroniza "(51)99999-9999" e cria o índice único
//
// MONGODB_URI vem do ambiente ou do .env.local. Idempotente.
// Se houver telefones repetidos, NADA é gravado: mescle os clientes no sistema e rode de novo.
import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
import mongoose from "mongoose";
import {
  formatPhone,
  isPhoneValid,
  normalizePhone,
} from "../src/libs/phone.js";

const APLICAR = process.argv.includes("--aplicar");

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI não definido");
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const col = db.collection("clientes");
  console.log(
    `📞 Telefone único em "${db.databaseName}"${APLICAR ? "" : " (simulação: nada será gravado)"}`,
  );

  const clientes = await col.find({}).toArray();
  const porTelefone = new Map();
  for (const c of clientes) {
    const n = normalizePhone(c.telefone);
    if (n) porTelefone.set(n, [...(porTelefone.get(n) || []), c]);
  }
  const comTelefone = [...porTelefone.values()].flat();
  const repetidos = [...porTelefone.values()].filter((l) => l.length > 1);
  const incompletos = comTelefone.filter((c) => !isPhoneValid(c.telefone));
  console.log(
    `   Clientes: ${clientes.length} · com telefone: ${comTelefone.length} · sem telefone: ${clientes.length - comTelefone.length}`,
  );
  for (const c of incompletos) {
    console.log(`   ⚠️  sem DDD ou incompleto: ${c.nome} (${c.telefone})`);
  }
  for (const l of repetidos) {
    console.log(
      `   ❌ repetido: ${l.map((c) => `${c.nome} (${c.telefone})`).join(" | ")}`,
    );
  }
  if (repetidos.length) {
    console.log("\nMescle os clientes repetidos e rode de novo. Nada gravado.");
    process.exitCode = 1;
    return;
  }

  const pendentes = comTelefone.filter(
    (c) =>
      c.telefoneNormalizado !== normalizePhone(c.telefone) ||
      c.telefone !== formatPhone(c.telefone),
  );
  for (const c of pendentes) {
    console.log(`   ${c.nome}: ${c.telefone} → ${formatPhone(c.telefone)}`);
  }
  if (APLICAR) {
    // Mesmo índice definido em src/models/cliente.js
    await col.createIndex(
      { telefoneNormalizado: 1 },
      {
        unique: true,
        partialFilterExpression: { telefoneNormalizado: { $type: "string" } },
      },
    );
    for (const c of pendentes) {
      await col.updateOne(
        { _id: c._id },
        {
          $set: {
            telefone: formatPhone(c.telefone),
            telefoneNormalizado: normalizePhone(c.telefone),
          },
        },
      );
    }
  }
  console.log(
    `✅ ${pendentes.length} cliente(s) ${APLICAR ? "atualizados, índice criado" : "seriam atualizados"}`,
  );
}

main()
  .catch((e) => {
    console.error("❌", e.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
