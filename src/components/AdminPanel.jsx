import React, { useState, useEffect, useRef } from "react";
import "./AdminPanel.css";
import { BODA } from "../config";

export default function AdminPanel({ invitados, setInvitados, setInvitadoActual, volverAInvitacion }) {

  const [escaneandoQR, setEscaneandoQR] = useState(false);
  const [estadoQR, setEstadoQR] = useState("");
  const videoQRRef = useRef(null);
  const streamQRRef = useRef(null);
  const rafQRRef = useRef(null);

  const detenerCamaraQR = () => {
    if (rafQRRef.current) {
      cancelAnimationFrame(rafQRRef.current);
      rafQRRef.current = null;
    }
    if (streamQRRef.current) {
      streamQRRef.current.getTracks().forEach((t) => t.stop());
      streamQRRef.current = null;
    }
    setEscaneandoQR(false);
  };

  const extraerCodigoQR = (raw) => {
    if (!raw) return "";
    try {
      const url = new URL(raw);
      return (url.searchParams.get("guestId") || url.searchParams.get("id") || raw).trim();
    } catch {
      const match = String(raw).match(/INV[-_ ]?\d+/i);
      return (match ? match[0] : String(raw)).trim();
    }
  };

  const confirmarDesdeCodigo = (rawValue) => {
    const codigo = extraerCodigoQR(rawValue);
    if (!codigo) return;
    detenerCamaraQR();
    setEstadoQR(`QR detectado: ${codigo} — confirmando asistencia...`);

    if (typeof setCodigoValidar === "function") setCodigoValidar(codigo);
    if (typeof codigoInput !== "undefined" && typeof setCodigoInput === "function") setCodigoInput(codigo);

    if (typeof onValidarQR === "function") {
      onValidarQR(codigo);
    } else if (typeof validarEntrada === "function") {
      validarEntrada(codigo);
    }

    if (typeof setInvitados === "function") {
      setInvitados((prev) =>
        Array.isArray(prev)
          ? prev.map((inv) => {
              const coincide =
                String(inv.id || "").toUpperCase() === codigo.toUpperCase() ||
                String(inv.codigo || "").toUpperCase() === codigo.toUpperCase();
              if (!coincide) return inv;
              return {
                ...inv,
                estado: "CONFIRMADO",
                confirmado: true,
                asistenciaConfirmada: true,
                ingresado: true,
              };
            })
          : prev
      );
    }
    setEstadoQR(`Asistencia confirmada para ${codigo}.`);
  };

  const iniciarCamaraQR = async () => {
    if (escaneandoQR) {
      detenerCamaraQR();
      return;
    }
    if (!navigator?.mediaDevices?.getUserMedia) {
      setEstadoQR("Este navegador no permite abrir la cámara. Usa 'Subir foto QR' o escribe el ID.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamQRRef.current = stream;
      setEscaneandoQR(true);
      setEstadoQR("Apunta la cámara al código QR del invitado...");

      setTimeout(async () => {
        const video = videoQRRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play().catch(() => {});

        const Detector = typeof window !== "undefined" ? window.BarcodeDetector : null;
        if (!Detector) {
          setEstadoQR("Cámara activa. Si no detecta automáticamente, usa 'Subir foto QR' o el ID.");
          return;
        }
        const detector = new Detector({ formats: ["qr_code"] });
        const tick = async () => {
          if (!streamQRRef.current || !videoQRRef.current) return;
          try {
            const codes = await detector.detect(videoQRRef.current);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              confirmarDesdeCodigo(codes[0].rawValue);
              return;
            }
          } catch {}
          rafQRRef.current = requestAnimationFrame(tick);
        };
        rafQRRef.current = requestAnimationFrame(tick);
      }, 120);
    } catch {
      setEstadoQR("No se pudo acceder a la cámara. Revisa permisos o usa 'Subir foto QR'.");
    }
  };

  const leerArchivoQR = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const Detector = typeof window !== "undefined" ? window.BarcodeDetector : null;
    if (!Detector) {
      setEstadoQR("Tu navegador no soporta leer QR desde imagen; escribe el ID en el campo.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new Detector({ formats: ["qr_code"] });
      const codes = await detector.detect(bitmap);
      if (codes && codes.length > 0 && codes[0].rawValue) {
        confirmarDesdeCodigo(codes[0].rawValue);
      } else {
        setEstadoQR("No se encontró un código QR legible en la imagen.");
      }
    } catch {
      setEstadoQR("No se pudo procesar la imagen del QR.");
    }
  };

  useEffect(() => () => detenerCamaraQR(), []);

  const [nombreInput, setNombreInput] = useState("");
  const [pasesInput, setPasesInput] = useState(2);
  const [editandoId, setEditandoId] = useState(null);
  const [editNombre, setEditNombre] = useState("");
  const [editPases, setEditPases] = useState(2);
  const [codigoEscanear, setCodigoEscanear] = useState("");
  const [resultadoEscaneo, setResultadoEscaneo] = useState(null);

  const totalInvitados = invitados.length;
  const totalPasesConfirmados = invitados.reduce((acc, curr) => acc + Number(curr.pasesConfirmados || 0), 0);
  const totalIngresados = invitados.filter((i) => i.ingresado).length;

  const guardar = (lista) => {
    setInvitados(lista);
    localStorage.setItem("boda_invitados_db", JSON.stringify(lista));
  };

  const agregarInvitado = (e) => {
    e.preventDefault();
    if (!nombreInput.trim()) return;
    const nuevo = {
      id: "INV-" + Math.floor(1000 + Math.random() * 9000),
      nombre: nombreInput.trim(),
      pasesMax: Number(pasesInput),
      pasesConfirmados: Number(pasesInput),
      estadoRsvp: "pendiente",
      ingresado: false,
      fechaIngreso: null,
    };
    guardar([...invitados, nuevo]);
    setNombreInput("");
    setPasesInput(2);
  };

  const guardarEdicion = (id) => {
    guardar(
      invitados.map((inv) =>
        inv.id === id ? { ...inv, nombre: editNombre, pasesMax: Number(editPases), pasesConfirmados: Number(editPases) } : inv
      )
    );
    setEditandoId(null);
  };

  const eliminarInvitado = (id) => guardar(invitados.filter((inv) => inv.id !== id));

  const compartirWhatsApp = (inv) => {
    const baseUrl = window.location.origin + window.location.pathname.replace(/\/admin\/?$/, "");
    const link = `${baseUrl}?guestId=${inv.id}`;
    const msg = `¡Hola ${inv.nombre}! ${BODA.novia} y ${BODA.novio} te invitan a celebrar su boda. Mira tu invitación 3D y pase QR aquí:\n${link}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const procesarValidacionQR = (e) => {
    e.preventDefault();
    setResultadoEscaneo(null);
    const idLimpio = codigoEscanear.trim().toUpperCase();
    const inv = invitados.find((i) => i.id.toUpperCase() === idLimpio);

    if (!inv) {
      setResultadoEscaneo({ tipo: "error", titulo: "Código inválido", detalle: "No existe ninguna invitación con ese ID." });
      return;
    }
    if (inv.ingresado) {
      setResultadoEscaneo({ tipo: "alerta", titulo: "Invitación ya utilizada", detalle: `"${inv.nombre}" ingresó el ${inv.fechaIngreso}.` });
    } else {
      const hora = `${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}, ${new Date().toLocaleDateString()}`;
      guardar(invitados.map((i) => (i.id === inv.id ? { ...i, ingresado: true, fechaIngreso: hora } : i)));
      setResultadoEscaneo({ tipo: "exito", titulo: "Entrada confirmada", detalle: `Bienvenido(a) ${inv.nombre} (${inv.pasesConfirmados} pases).` });
    }
    setCodigoEscanear("");
  };

  return (
    <div className="admin-panel-wrap admin-wrapper">
      <div className="admin-header">
        <div>
          <h2>Panel de Control — {BODA.novia} & {BODA.novio}</h2>
          <p className="text-suave">Gestión de invitados, pases y validación QR.</p>
        </div>
        <button className="btn-action btn-outline" onClick={volverAInvitacion} type="button">
          Ver Invitación 3D
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span className="stat-val">{totalInvitados}</span><span className="stat-lbl">Grupos</span></div>
        <div className="stat-card"><span className="stat-val">{totalPasesConfirmados}</span><span className="stat-lbl">Pases</span></div>
        <div className="stat-card"><span className="stat-val">{totalIngresados} / {totalInvitados}</span><span className="stat-lbl">Ingresados</span></div>
      </div>

      <div className="admin-grid">
        <div className="glass-card">
          <h3>Agregar Invitado</h3>
          <form onSubmit={agregarInvitado} className="admin-form">
            <input className="form-input" value={nombreInput} onChange={(e) => setNombreInput(e.target.value)} placeholder="Nombre o Familia" required />
            <input type="number" min="1" max="10" className="form-input" value={pasesInput} onChange={(e) => setPasesInput(e.target.value)} required />
            <button type="submit" className="btn-action btn-coral">Generar Invitación & QR</button>
          </form>
        </div>

        <div className="glass-card">
          <h3>Validador QR</h3>
          <form onSubmit={procesarValidacionQR} className="admin-form">
            <input className="form-input" value={codigoEscanear} onChange={(e) => setCodigoEscanear(e.target.value)} placeholder="Ej. INV-8821" required />
            <button type="submit" className="btn-action btn-coral">Validar Entrada</button>
          
            <div className="admin-qr-box">
              <div className="admin-qr-actions">
                <button type="button" className="admin-qr-btn" onClick={iniciarCamaraQR}>
                  {escaneandoQR ? "Detener cámara" : "Escanear QR con cámara"}
                </button>
                <label className="admin-qr-btn" style={{ textAlign: "center" }}>
                  Subir foto QR
                  <input type="file" accept="image/*" capture="environment" onChange={leerArchivoQR} style={{ display: "none" }} />
                </label>
              </div>
              {escaneandoQR && <video ref={videoQRRef} className="admin-qr-video" muted playsInline />}
              {estadoQR && <p className="admin-qr-status">{estadoQR}</p>}
            </div>
</form>
          {resultadoEscaneo && (
            <div className={`alerta-box alerta-${resultadoEscaneo.tipo}`}>
              <strong>{resultadoEscaneo.titulo}</strong>
              <p>{resultadoEscaneo.detalle}</p>
            </div>
          )}
        </div>
      </div>

      <div className="glass-card" style={{ marginTop: "1.5rem" }}>
        <h3>Lista de Invitados ({invitados.length})</h3>
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr><th>ID</th><th>Invitado</th><th>Pases</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {invitados.map((inv) => (
                <tr key={inv.id}>
                  <td><code>{inv.id}</code></td>
                  <td>
                    {editandoId === inv.id ? (
                      <input className="form-input form-input-sm" value={editNombre} onChange={(e) => setEditNombre(e.target.value)} />
                    ) : (
                      <strong>{inv.nombre}</strong>
                    )}
                  </td>
                  <td>
                    {editandoId === inv.id ? (
                      <input type="number" min="1" max="10" className="form-input form-input-sm" value={editPases} onChange={(e) => setEditPases(e.target.value)} />
                    ) : (
                      `${inv.pasesConfirmados} pases`
                    )}
                  </td>
                  <td>
                    <span className={`badge ${inv.ingresado ? "badge-rojo" : "badge-verde"}`}>
                      {inv.ingresado ? `INGRESADO (${inv.fechaIngreso})` : "PENDIENTE"}
                    </span>
                  </td>
                  <td className="table-actions">
                    {editandoId === inv.id ? (
                      <button className="btn-action btn-small btn-coral" onClick={() => guardarEdicion(inv.id)} type="button">Guardar</button>
                    ) : (
                      <button className="btn-action btn-small btn-outline" onClick={() => { setEditandoId(inv.id); setEditNombre(inv.nombre); setEditPases(inv.pasesConfirmados); }} type="button">Editar</button>
                    )}
                    <button className="btn-action btn-small btn-coral" onClick={() => compartirWhatsApp(inv)} type="button">WhatsApp</button>
                    <button className="btn-action btn-small btn-outline" onClick={() => { setInvitadoActual(inv); volverAInvitacion(); }} type="button">Ver</button>
                    <button className="btn-action btn-small btn-danger" onClick={() => eliminarInvitado(inv.id)} type="button">✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
