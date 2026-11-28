import { createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";

const ADMIN_EMAIL = "administrador@kpchardware.com";
const ADMIN_PASSWORD = "KPCHardware2026";
const SAMPLE_PASSWORD = "ClienteKPC26";
const DEDUPE_MS = 3 * 60 * 1000;
const BUDGETS = [
  "Menos de $800",
  "$800 a $1,200",
  "$1,200 a $1,800",
  "$1,800 a $2,500",
  "Más de $2,500",
  "Aún no lo sé"
];

const SAMPLE_CLIENTS = [
  ["CLI-C01", "Camila Herrera", "camila.herrera@correo.com", "2026-11-18T14:10:00.000Z"],
  ["CLI-C02", "Diego Molina", "diego.molina@correo.com", "2026-11-19T16:05:00.000Z"],
  ["CLI-C03", "Valeria Cruz", "valeria.cruz@correo.com", "2026-11-20T13:40:00.000Z"],
  ["CLI-C04", "Andrés Pineda", "andres.pineda@correo.com", "2026-11-21T18:15:00.000Z"],
  ["CLI-C05", "Sofía Ramírez", "sofia.ramirez@correo.com", "2026-11-19T11:25:00.000Z"],
  ["CLI-C06", "Luis Gómez", "luis.gomez@correo.com", "2026-11-23T15:50:00.000Z"],
  ["CLI-C07", "Mariana Solís", "mariana.solis@correo.com", "2026-11-25T12:05:00.000Z"],
  ["CLI-C08", "Pablo Quintanilla", "pablo.quintanilla@correo.com", "2026-11-22T17:30:00.000Z"],
  ["CLI-C09", "Elena Vásquez", "elena.vasquez@correo.com", "2026-11-26T19:10:00.000Z"],
  ["CLI-C10", "Ricardo Mejía", "ricardo.mejia@correo.com", "2026-11-20T09:45:00.000Z"],
  ["CLI-C11", "Natalia Flores", "natalia.flores@correo.com", "2026-11-24T20:20:00.000Z"],
  ["CLI-C12", "Jorge Castillo", "jorge.castillo@correo.com", "2026-11-26T10:12:00.000Z"]
];

const SAMPLE_QUOTES = [
  ["KPC-20261118-C1A2", "2026-11-18T15:20:00.000Z", "CLI-C01", "Camila Herrera", "camila.herrera@correo.com", "+503 7011-2201", "PC gamer completa", "Más de $2,500", "Nivel avanzado", "Quiero el nivel avanzado con Ryzen 7 7800X3D y RTX 4070 Ti. Juego en 1440p y también edito video. El monitor de la foto no lo necesito, ya tengo uno.", true],
  ["KPC-20261122-C1B4", "2026-11-22T19:05:00.000Z", "CLI-C01", "Camila Herrera", "camila.herrera@correo.com", "+503 7011-2201", "Actualización o componentes", "$1,200 a $1,800", "RTX 4060 8 GB", "Si el nivel avanzado se pasa de presupuesto, cotícenme solo la RTX 4060 para actualizar la PC que ya tengo.", false],
  ["KPC-20261119-D2M8", "2026-11-19T16:40:00.000Z", "CLI-C02", "Diego Molina", "diego.molina@correo.com", "+503 7890-4412", "PC gamer completa", "$1,800 a $2,500", "Nivel intermedio", "Busco el nivel intermedio para jugar y hacer streams. ¿El gabinete y la fuente van incluidos en la cotización?", false],
  ["KPC-20261120-V3C1", "2026-11-20T14:12:00.000Z", "CLI-C03", "Valeria Cruz", "valeria.cruz@correo.com", "+503 7204-8831", "Accesorios", "$800 a $1,200", "Monitor AOC 24 pulgadas", "Quiero el monitor AOC de 24 pulgadas, Full HD y 180 Hz, para acompañar el equipo que ya tengo.", true],
  ["KPC-20261121-A4P6", "2026-11-21T18:48:00.000Z", "CLI-C04", "Andrés Pineda", "andres.pineda@correo.com", "+503 6102-3390", "Necesito asesoría", "Aún no lo sé", "", "No sé qué PC necesito. Juego casual y uso la computadora para la universidad. Quisiera que me orienten antes de elegir un rango.", false],
  ["KPC-20261119-S5R3", "2026-11-19T11:55:00.000Z", "CLI-C05", "Sofía Ramírez", "sofia.ramirez@correo.com", "+503 7745-1028", "PC gamer completa", "Menos de $800", "Nivel inicial", "Quiero empezar con el nivel inicial. Mi presupuesto está por debajo de $800 y puedo esperar si hay que ajustar componentes.", true],
  ["KPC-20261124-S5R9", "2026-11-24T13:18:00.000Z", "CLI-C05", "Sofía Ramírez", "sofia.ramirez@correo.com", "+503 7745-1028", "Actualización o componentes", "$800 a $1,200", "Memoria RAM DDR5 32 GB", "También me interesa la RAM DDR5 de 32 GB, pero confirmen si es compatible con el nivel inicial. Sé que esa plataforma usa DDR4.", false],
  ["KPC-20261123-L6G2", "2026-11-23T16:22:00.000Z", "CLI-C06", "Luis Gómez", "luis.gomez@correo.com", "+503 6988-5510", "Actualización o componentes", "$1,200 a $1,800", "Ryzen 7 5800X y placa B550", "Quiero cotizar el Ryzen 7 5800X y la placa B550 por separado. Mi equipo actual usa DDR4, así que no quiero mezclarlo con RAM DDR5.", false],
  ["KPC-20261125-M7S4", "2026-11-25T12:36:00.000Z", "CLI-C07", "Mariana Solís", "mariana.solis@correo.com", "+503 7550-9088", "PC gamer completa", "Más de $2,500", "Nivel avanzado", "Quiero el nivel avanzado completo. Confirmen si incluye mantenimiento de agencia por un año y qué cubre.", true],
  ["KPC-20261122-P8Q7", "2026-11-22T17:58:00.000Z", "CLI-C08", "Pablo Quintanilla", "pablo.quintanilla@correo.com", "+503 6301-7744", "Accesorios", "$1,200 a $1,800", "Monitor Gigabyte 27 pulgadas", "Me interesa el monitor Gigabyte de 27 pulgadas, QHD y 180 Hz. ¿El precio es solo del monitor?", false],
  ["KPC-20261120-R0M1", "2026-11-20T10:08:00.000Z", "CLI-C10", "Ricardo Mejía", "ricardo.mejia@correo.com", "+503 7844-2190", "Actualización o componentes", "$800 a $1,200", "SSD NVMe 1 TB", "Quiero el SSD NVMe de 1 TB para reemplazar el disco de mi PC. No necesito cambiar el resto todavía.", false],
  ["KPC-20261126-R0M5", "2026-11-26T09:30:00.000Z", "CLI-C10", "Ricardo Mejía", "ricardo.mejia@correo.com", "+503 7844-2190", "Necesito asesoría", "Menos de $800", "Mantenimiento y soporte poscompra", "Quiero conocer el mantenimiento y soporte. ¿Aplica mantenimiento de agencia gratuito por un año? Quisiera confirmar cobertura y frecuencia.", true],
  ["KPC-20261124-N1F8", "2026-11-24T20:44:00.000Z", "CLI-C11", "Natalia Flores", "natalia.flores@correo.com", "+503 7219-4405", "PC gamer completa", "$1,800 a $2,500", "Nivel intermedio", "Quiero cotizar el nivel intermedio, con Ryzen 7 7700, RTX 4060, 32 GB DDR5 y SSD de 1 TB. Lo quiero para jugar y editar fotos.", true],
  ["KPC-20261126-J2C6", "2026-11-26T10:40:00.000Z", "CLI-C12", "Jorge Castillo", "jorge.castillo@correo.com", "+503 6455-1182", "PC gamer completa", "$800 a $1,200", "Nivel inicial", "", false]
];

function hashPassword(password, email) {
  return createHash("sha256").update(`${email.toLowerCase()}|${password}|kpc-hardware`).digest("hex");
}

function defaultPreference() {
  return {
    useQuotes: true,
    minQuotes: 2,
    useBudget: true,
    budgets: ["$1,800 a $2,500", "Más de $2,500"]
  };
}

function emptyStore() {
  const users = [{
    id: "ADM-KPC",
    name: "Administración KPC",
    email: ADMIN_EMAIL,
    passwordHash: hashPassword(ADMIN_PASSWORD, ADMIN_EMAIL),
    role: "administrador",
    createdAt: "2026-11-18T12:00:00.000Z"
  }];
  for (const [id, name, email, createdAt] of SAMPLE_CLIENTS) {
    users.push({
      id,
      name,
      email,
      passwordHash: hashPassword(SAMPLE_PASSWORD, email),
      role: "cliente",
      createdAt
    });
  }
  const leads = SAMPLE_QUOTES.map(([id, createdAt, userId, name, email, phone, interest, budget, level, comment, promoConsent]) => ({
    id,
    createdAt,
    name,
    phone,
    interest,
    budget,
    level,
    comment,
    promoConsent,
    userId,
    userEmail: email,
    accountName: name,
    source: "",
    status: "nuevo",
    whatsappOpenedAt: "",
    emailOpenedAt: ""
  }));
  return { users, leads, preference: defaultPreference() };
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
  };
}

function publicView(data, extra) {
  return {
    users: data.users.map(publicUser),
    leads: data.leads,
    preference: data.preference,
    ...extra
  };
}

function text(value, max) {
  return String(value || "").trim().slice(0, max);
}

function cleanEmail(value) {
  return text(value, 120).toLowerCase();
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validHash(value) {
  return /^[a-f0-9]{64}$/.test(value || "");
}

function normalizePreference(input) {
  const fallback = defaultPreference();
  const minQuotes = Math.min(20, Math.max(1, Number(input && input.minQuotes) || fallback.minQuotes));
  const budgets = Array.isArray(input && input.budgets)
    ? input.budgets.filter((item) => BUDGETS.includes(item))
    : fallback.budgets;
  return {
    useQuotes: !input || input.useQuotes !== false,
    minQuotes,
    useBudget: !input || input.useBudget !== false,
    budgets
  };
}

function makeId(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KPC-${y}${m}${d}-${suffix}`;
}

function reply(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "netlify-cdn-cache-control": "no-store"
    }
  });
}

function addUser(data, account) {
  const email = cleanEmail(account.email);
  if (!validEmail(email) || !validHash(account.passwordHash)) return "invalid";
  if (data.users.some((user) => user.email === email)) return "exists";
  const name = text(account.name, 80);
  if (name.length < 2) return "invalid";
  const role = account.role === "administrador" && email === ADMIN_EMAIL ? "administrador" : "cliente";
  if (role === "administrador" && data.users.some((user) => user.role === "administrador")) return "exists";
  const id = text(account.id, 40);
  if (!/^CLI-[A-Z0-9-]+$/.test(id) && id !== "ADM-KPC") return "invalid";
  if (data.users.some((user) => user.id === id)) return "exists";
  data.users.push({
    id,
    name,
    email,
    passwordHash: account.passwordHash,
    role,
    createdAt: text(account.createdAt, 40) || new Date().toISOString()
  });
  return "added";
}

function addLead(data, input, allowId) {
  const phone = text(input.phone, 20);
  const interest = text(input.interest, 80);
  const budget = text(input.budget, 40);
  if (!phone || !interest || !budget) return { error: "invalid" };
  const now = Date.now();
  const existing = data.leads.find((item) => {
    return item.phone === phone
      && item.interest === interest
      && item.budget === budget
      && now - Date.parse(item.createdAt) < DEDUPE_MS;
  });
  if (existing && !allowId) {
    existing.name = text(input.name, 80) || existing.name;
    existing.level = text(input.level, 80);
    existing.comment = text(input.comment, 400);
    existing.promoConsent = input.promoConsent === true;
    existing.userId = text(input.userId, 40);
    existing.userEmail = cleanEmail(input.userEmail);
    existing.accountName = text(input.accountName, 80);
    return { lead: existing, reused: true };
  }
  const created = input.createdAt ? new Date(input.createdAt) : new Date();
  const when = Number.isNaN(created.getTime()) ? new Date() : created;
  let id = allowId ? text(input.id, 40) : "";
  if (!/^KPC-\d{8}-[A-Z0-9]+$/.test(id)) id = makeId(when);
  if (data.leads.some((item) => item.id === id)) return { error: "exists" };
  const lead = {
    id,
    createdAt: when.toISOString(),
    name: text(input.name, 80),
    phone,
    interest,
    budget,
    level: text(input.level, 80),
    comment: text(input.comment, 400),
    promoConsent: input.promoConsent === true,
    userId: text(input.userId, 40),
    userEmail: cleanEmail(input.userEmail),
    accountName: text(input.accountName, 80),
    source: text(input.source, 120),
    status: "nuevo",
    whatsappOpenedAt: "",
    emailOpenedAt: ""
  };
  data.leads.push(lead);
  return { lead, reused: false };
}

async function loadStore(store) {
  const saved = await store.get("cuentas", { type: "json" });
  if (saved && Array.isArray(saved.users) && Array.isArray(saved.leads)) {
    saved.preference = normalizePreference(saved.preference);
    return saved;
  }
  const created = emptyStore();
  await store.setJSON("cuentas", created);
  return created;
}

export default async (request) => {
  if (request.method !== "GET" && request.method !== "POST") {
    return reply({ message: "Método no permitido" }, 405);
  }

  const store = getStore("kpc-ya-estas-listo");
  const data = await loadStore(store);
  if (request.method === "GET") return reply(publicView(data));

  let body = {};
  try {
    body = await request.json();
  } catch (error) {
    return reply({ code: "invalid", message: "No se pudo leer la solicitud." }, 400);
  }

  const action = body.action;
  if (action === "login") {
    const email = cleanEmail(body.email);
    const user = data.users.find((item) => item.email === email);
    if (!user) return reply({ code: "missing", message: "No hay una cuenta con ese correo." }, 404);
    if (!validHash(body.passwordHash) || user.passwordHash !== body.passwordHash) {
      return reply({ code: "password", message: "La contraseña no coincide con ese correo." }, 401);
    }
    return reply(publicView(data, { user: publicUser(user) }));
  }

  if (action === "register") {
    const result = addUser(data, body.account || {});
    if (result === "exists") return reply({ code: "exists", message: "Ese correo ya tiene cuenta." }, 409);
    if (result !== "added") return reply({ code: "invalid", message: "No se pudo crear la cuenta." }, 400);
    await store.setJSON("cuentas", data);
    const email = cleanEmail(body.account.email);
    return reply(publicView(data, { user: publicUser(data.users.find((item) => item.email === email)) }));
  }

  if (action === "lead") {
    const result = addLead(data, body.lead || {}, false);
    if (result.error) return reply({ code: result.error, message: "No se pudo registrar la solicitud." }, 400);
    await store.setJSON("cuentas", data);
    return reply(publicView(data, { lead: result.lead, reused: result.reused }));
  }

  if (action === "stamp") {
    const field = body.field === "emailOpenedAt" ? "emailOpenedAt" : (body.field === "whatsappOpenedAt" ? "whatsappOpenedAt" : "");
    const lead = data.leads.find((item) => item.id === body.id);
    if (lead && field && !lead[field]) {
      lead[field] = new Date().toISOString();
      await store.setJSON("cuentas", data);
    }
    return reply(publicView(data, { lead: lead || null }));
  }

  if (action === "preference") {
    data.preference = normalizePreference(body.preference);
    await store.setJSON("cuentas", data);
    return reply(publicView(data));
  }

  if (action === "import") {
    const users = Array.isArray(body.users) ? body.users.slice(0, 80) : [];
    const leads = Array.isArray(body.leads) ? body.leads.slice(0, 300) : [];
    users.forEach((account) => addUser(data, account));
    leads.forEach((lead) => addLead(data, lead, true));
    await store.setJSON("cuentas", data);
    return reply(publicView(data));
  }

  return reply({ code: "invalid", message: "Acción no reconocida." }, 400);
};
