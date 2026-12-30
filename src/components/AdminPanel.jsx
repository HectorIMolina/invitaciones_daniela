import React, { useState } from "react";
import { BODA } from "../config";

export default function AdminPanel({ invitados, setInvitados, setInvitadoActual, volverAInvitacion }) {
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
    <div className="admin-wrapper">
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
