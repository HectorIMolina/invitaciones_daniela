const KEY_CACHE = "boda_db_cache_v1";
const KEY_LEGACY = "boda_invitados_db";
const ENDPOINT = "/.netlify/functions/estado";

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(KEY_CACHE) || "null") || {
      invitados: [],
      asistencias: {},
      escaneos: [],
    };
  } catch {
    return { invitados: [], asistencias: {}, escaneos: [] };
  }
}

function guardarCache(data) {
  try {
    localStorage.setItem(KEY_CACHE, JSON.stringify(data));
    if (Array.isArray(data?.invitados)) {
      localStorage.setItem(KEY_LEGACY, JSON.stringify(data.invitados));
    }
  } catch {}
}

export async function obtenerEstadoJSON() {
  try {
    const res = await fetch(`${ENDPOINT}?accion=estado&t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    guardarCache(data);
    return data;
  } catch (err) {
    console.warn("Sync GET falló, usando caché local:", err);
    return leerCache();
  }
}

export async function guardarInvitadoJSON(invitado) {
  const res = await fetch(`${ENDPOINT}?accion=invitado`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(invitado),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function eliminarInvitadoJSON(id) {
  const res = await fetch(`${ENDPOINT}?accion=eliminar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function registrarAsistenciaJSON(payload) {
  const res = await fetch(`${ENDPOINT}?accion=asistencia`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

export async function registrarEscaneoJSON(id) {
  const res = await fetch(`${ENDPOINT}?accion=escaneo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, dispositivo: navigator.userAgent.slice(0, 80) }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}
