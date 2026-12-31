import express from "express";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "data", "db.json");
const PORT = process.env.PORT || 3001;

const app = express();
app.use(express.json());

// Cola simple para evitar escrituras simultáneas en el JSON
let colaEscritura = Promise.resolve();

async function leerDB() {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      invitados: Array.isArray(parsed.invitados) ? parsed.invitados : [],
      asistencias: parsed.asistencias && typeof parsed.asistencias === "object" ? parsed.asistencias : {},
      escaneos: Array.isArray(parsed.escaneos) ? parsed.escaneos : [],
    };
  } catch {
    return { invitados: [], asistencias: {}, escaneos: [] };
  }
}

function guardarDB(data) {
  colaEscritura = colaEscritura.then(async () => {
    const tmp = `${DB_PATH}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, DB_PATH);
  });
  return colaEscritura;
}

app.get("/api/estado", async (_req, res) => {
  const db = await leerDB();
  res.json(db);
});

app.post("/api/invitados", async (req, res) => {
  const { id, nombre, pases = 1 } = req.body || {};
  if (!id || !nombre) return res.status(400).json({ error: "Falta id o nombre" });

  const db = await leerDB();
  const idx = db.invitados.findIndex((i) => String(i.id).toUpperCase() === String(id).toUpperCase());
  const registro = {
    id: String(id).trim().toUpperCase(),
    nombre: String(nombre).trim(),
    pases: Number(pases) || 1,
    estado: idx >= 0 ? db.invitados[idx].estado : "PENDIENTE",
    ingresado: idx >= 0 ? Boolean(db.invitados[idx].ingresado) : false,
    actualizadoAt: new Date().toISOString(),
  };

  if (idx >= 0) db.invitados[idx] = { ...db.invitados[idx], ...registro };
  else db.invitados.push(registro);

  await guardarDB(db);
  res.json(registro);
});

app.delete("/api/invitados/:id", async (req, res) => {
  const id = String(req.params.id).toUpperCase();
  const db = await leerDB();
  db.invitados = db.invitados.filter((i) => String(i.id).toUpperCase() !== id);
  delete db.asistencias[id];
  await guardarDB(db);
  res.json({ ok: true });
});

app.post("/api/asistencia", async (req, res) => {
  const { id, confirma, pasesConfirmados, mensaje = "", origen = "rsvp" } = req.body || {};
  if (!id) return res.status(400).json({ error: "Falta id" });

  const clave = String(id).trim().toUpperCase();
  const db = await leerDB();
  const estado = confirma === false ? "NO_ASISTIRA" : "CONFIRMADO";

  db.asistencias[clave] = {
    id: clave,
    confirma: confirma !== false,
    pasesConfirmados: Number(pasesConfirmados) || 0,
    mensaje,
    origen,
    actualizadoAt: new Date().toISOString(),
  };

  db.invitados = db.invitados.map((inv) =>
    String(inv.id).toUpperCase() === clave
      ? { ...inv, estado, pasesConfirmados: Number(pasesConfirmados) || inv.pases, actualizadoAt: new Date().toISOString() }
      : inv
  );

  await guardarDB(db);
  res.json(db.asistencias[clave]);
});

app.post("/api/escaneos", async (req, res) => {
  const { id, dispositivo = "web" } = req.body || {};
  if (!id) return res.status(400).json({ error: "Falta id" });

  const clave = String(id).trim().toUpperCase();
  const db = await leerDB();
  const evento = {
    id: clave,
    dispositivo,
    fecha: new Date().toISOString(),
  };

  db.escaneos.unshift(evento);
  db.escaneos = db.escaneos.slice(0, 500);

  db.invitados = db.invitados.map((inv) =>
    String(inv.id).toUpperCase() === clave
      ? { ...inv, ingresado: true, estado: "CONFIRMADO", ingresadoAt: evento.fecha }
      : inv
  );

  await guardarDB(db);
  res.json({ evento, invitados: db.invitados });
});

app.listen(PORT, () => {
  console.log(`API interna JSON escuchando en http://localhost:${PORT}`);
});
