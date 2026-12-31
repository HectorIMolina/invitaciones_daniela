import { getStore } from "@netlify/blobs";

const STORE_NAME = "boda-db";
const KEY = "db.json";

const DB_INICIAL = {
  invitados: [
    { id: "INV-8821", nombre: "José y Laura Gómez", pases: 2, estado: "PENDIENTE", ingresado: false },
    { id: "INV-4109", nombre: "Familia Martínez Silva", pases: 4, estado: "PENDIENTE", ingresado: false },
    { id: "INV-9023", nombre: "Carlos Eduardo Ramos", pases: 1, estado: "PENDIENTE", ingresado: false },
    { id: "INV-1154", nombre: "Dra. Sofía Mendoza", pases: 2, estado: "PENDIENTE", ingresado: false },
  ],
  asistencias: {},
  escaneos: [],
};

async function leerDB(store) {
  const actual = await store.get(KEY, { type: "json" });
  if (!actual) {
    await store.setJSON(KEY, DB_INICIAL);
    return DB_INICIAL;
  }
  return {
    invitados: Array.isArray(actual.invitados) ? actual.invitados : [],
    asistencias: actual.asistencias && typeof actual.asistencias === "object" ? actual.asistencias : {},
    escaneos: Array.isArray(actual.escaneos) ? actual.escaneos : [],
  };
}

export default async (req) => {
  const store = getStore(STORE_NAME);
  const url = new URL(req.url);
  const accion = url.searchParams.get("accion") || "estado";

  if (req.method === "GET") {
    const db = await leerDB(store);
    return Response.json(db);
  }

  if (req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    const db = await leerDB(store);

    if (accion === "invitado" && body.id && body.nombre) {
      const id = String(body.id).trim().toUpperCase();
      const idx = db.invitados.findIndex((i) => String(i.id).toUpperCase() === id);
      const reg = {
        id,
        nombre: String(body.nombre).trim(),
        pases: Number(body.pases) || 1,
        estado: idx >= 0 ? db.invitados[idx].estado : "PENDIENTE",
        ingresado: idx >= 0 ? Boolean(db.invitados[idx].ingresado) : false,
        actualizadoAt: new Date().toISOString(),
      };
      if (idx >= 0) db.invitados[idx] = { ...db.invitados[idx], ...reg };
      else db.invitados.push(reg);
      await store.setJSON(KEY, db);
      return Response.json(reg);
    }

    if (accion === "asistencia" && body.id) {
      const id = String(body.id).trim().toUpperCase();
      const estado = body.confirma === false ? "NO_ASISTIRA" : "CONFIRMADO";
      db.asistencias[id] = {
        id,
        confirma: body.confirma !== false,
        pasesConfirmados: Number(body.pasesConfirmados) || 0,
        mensaje: body.mensaje || "",
        origen: body.origen || "rsvp",
        actualizadoAt: new Date().toISOString(),
      };
      db.invitados = db.invitados.map((inv) =>
        String(inv.id).toUpperCase() === id ? { ...inv, estado, actualizadoAt: new Date().toISOString() } : inv
      );
      await store.setJSON(KEY, db);
      return Response.json(db.asistencias[id]);
    }

    if (accion === "escaneo" && body.id) {
      const id = String(body.id).trim().toUpperCase();
      const evento = { id, dispositivo: body.dispositivo || "web", fecha: new Date().toISOString() };
      db.escaneos = [evento, ...db.escaneos].slice(0, 500);
      db.invitados = db.invitados.map((inv) =>
        String(inv.id).toUpperCase() === id ? { ...inv, ingresado: true, estado: "CONFIRMADO", ingresadoAt: evento.fecha } : inv
      );
      await store.setJSON(KEY, db);
      return Response.json({ evento, invitados: db.invitados });
    }
  }

  return Response.json({ error: "Solicitud no válida" }, { status: 400 });
};
