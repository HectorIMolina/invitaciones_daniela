const KEY_CACHE = "boda_db_cache_v1";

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
  } catch {}
}

export async function obtenerEstadoJSON() {
  try {
    const res = await fetch("/api/estado");
    if (!res.ok) throw new Error("HTTP");
    const data = await res.json();
    guardarCache(data);
    return data;
  } catch {
    return leerCache();
  }
}

export async function guardarInvitadoJSON(invitado) {
  try {
    const res = await fetch("/api/estado?accion=invitado", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(invitado),
    });
    if (res.ok) return await res.json();
  } catch {}
  return invitado;
}

export async function registrarAsistenciaJSON(payload) {
  try {
    const res = await fetch("/api/estado?accion=asistencia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch {}
  return payload;
}

export async function registrarEscaneoJSON(id) {
  try {
    const res = await fetch("/api/estado?accion=escaneo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, dispositivo: navigator.userAgent.slice(0, 80) }),
    });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}
