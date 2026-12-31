import React, { useState, useEffect, useRef } from "react";
import { BODA, INVITADOS_INICIALES } from "./config";
import { fmt, useCuenta } from "./utils";
import Sobre3D from "./components/Sobre3D";
import IntroJardin3D from "./components/IntroJardin3D";
import EscenaFondo3D from "./components/EscenaFondo3D";
import AdminPanel from "./components/AdminPanel";
import ReproductorMusica from "./components/Reproductor";
import FotoRasgada from "./components/FotoRasgada";
import CarruselMomentos from "./components/CarruselMomentos";
import "./App.css";
import "./Prezi3D.css";
import "./EditorialBeige.css";

const GALERIA_FOTOS = [
  { src: "/fotos/foto1.png", pos: "center 30%" },
  { src: "/fotos/foto2.png", pos: "center center" },
  { src: "/fotos/foto3.png", pos: "center 35%" },
  { src: "/fotos/foto4.png", pos: "center 40%" },
  { src: "/fotos/foto5.png", pos: "center 30%" },
  { src: "/fotos/foto6.png", pos: "center 35%" },
  { src: "/fotos/foto7.png", pos: "center 25%" },
  { src: "/fotos/foto8.png", pos: "center 30%" },
  { src: "/fotos/foto9.png", pos: "center 25%" },
];

// Coordenadas espaciales (x, y, rotación) en el lienzo Prezi 3D
const NODOS_PREZI = [
  { id: "portada", titulo: "01 · Bienvenida", x: 0, y: 0, rot: 0, scale: 1.08, width: 450, z: 40 },
  { id: "pase", titulo: "02 · Pase QR", x: 580, y: -340, rot: 7, scale: 0.86, width: 350, z: -90 },
  { id: "itinerario", titulo: "03 · Itinerario", x: 690, y: 330, rot: -6, scale: 1.02, width: 410, z: 20 },
  { id: "ubicacion", titulo: "04 · Ubicación", x: 30, y: 690, rot: 5, scale: 1.14, width: 480, z: 70 },
  { id: "momentos", titulo: "05 · Momentos", x: -640, y: 350, rot: -8, scale: 1.16, width: 490, z: 90 },
  { id: "regalos", titulo: "06 · Regalos", x: -650, y: -300, rot: 6, scale: 0.88, width: 365, z: -70 },
  { id: "vestimenta", titulo: "07 · Vestimenta", x: -130, y: -650, rot: -5, scale: 0.84, width: 345, z: -110 },
  { id: "rsvp", titulo: "08 · Confirmar", x: 0, y: -1200, rot: 0, scale: 0.96, width: 395, z: -20 },
  { id: "jardin3d", titulo: "09 · ¡TE ESPERAMOS!", x: 0, y: -770, z: 0, rot: 0, scale: 1, width: 450 },
];

export default function App() {
  const inicio = new Date(BODA.inicio);
  const cuenta = useCuenta(inicio.getTime());

  const [esRutaAdmin, setEsRutaAdmin] = useState(() => {
    if (typeof window === "undefined") return false;
    const p = window.location.pathname.toLowerCase();
    const q = new URLSearchParams(window.location.search);
    return p.endsWith("/admin") || p.endsWith("/admin/") || q.get("admin") === "true" || window.location.hash === "#admin";
  });

  const [invitados, setInvitados] = useState(() => {
    try {
      const local = localStorage.getItem("boda_invitados_db");
      return local ? JSON.parse(local) : INVITADOS_INICIALES;
    } catch {
      return INVITADOS_INICIALES;
    }
  });

  const [invitadoActual, setInvitadoActual] = useState(invitados[0] || INVITADOS_INICIALES[0]);
  const [fase, setFase] = useState(0);
  // -1 = Vista General del lienzo Prezi; 0..7 = Diapositiva enfocada con zoom 3D
  const [indiceActivo, setIndiceActivo] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [cancionActual, setCancionActual] = useState(0);
  const [copiado, setCopiado] = useState(null);
  const [rsvp, setRsvp] = useState({ asistira: "si", pasesConfirmados: invitadoActual?.pasesConfirmados || 2 });

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const ultimoScroll = useRef(0);
  const [volando, setVolando] = useState(false);
  const vueloTimer = useRef(null);
  const scrubTrackRef = useRef(null);
  const [arrastrandoRiel, setArrastrandoRiel] = useState(false);
  const [mostrarBurbuja, setMostrarBurbuja] = useState(true);
  
  const saltarDesdeRiel = (clientY) => {
    const track = scrubTrackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(1, rect.height)));
    const idx = Math.round(ratio * (NODOS_PREZI.length - 1));
    setInteraccionHecha(true);
    setMostrarGesto(false);
    setMostrarBurbuja(false);
    setIndiceActivo(idx);
  };

  useEffect(() => {
    if (!arrastrandoRiel) return;
    const onMove = (e) => {
      const y = e.touches ? e.touches[0].clientY : e.clientY;
      saltarDesdeRiel(y);
    };
    const onUp = () => setArrastrandoRiel(false);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("touchend", onUp);
    };
  }, [arrastrandoRiel]);

  const dentro = fase >= 3;
  const [mostrarGesto, setMostrarGesto] = useState(false);
  const [interaccionHecha, setInteraccionHecha] = useState(false);

  useEffect(() => {
    if (!dentro || interaccionHecha) return;
    setMostrarGesto(true);
    const t = setTimeout(() => setMostrarGesto(false), 3200);
    return () => clearTimeout(t);
  }, [dentro, interaccionHecha]);

  useEffect(() => {
    if (indiceActivo !== 0) {
      setInteraccionHecha(true);
      setMostrarGesto(false);
    }
  }, [indiceActivo]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.__BODA_NODO_ACTIVO__ = indiceActivo;
      window.dispatchEvent(new CustomEvent("boda:nodo-cambio", { detail: { indice: indiceActivo } }));
    }
    setVolando(true);
    clearTimeout(vueloTimer.current);
    vueloTimer.current = setTimeout(() => setVolando(false), 620);
    return () => clearTimeout(vueloTimer.current);
  }, [indiceActivo]);


  useEffect(() => {
    const onKey = (e) => {
      if ((e.altKey && e.key.toLowerCase() === "a") || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a")) {
        setEsRutaAdmin((prev) => !prev);
      }
      if (!dentro) return;
      if (e.key === "ArrowRight") setIndiceActivo((i) => (i + 1) % NODOS_PREZI.length);
      if (e.key === "ArrowLeft") setIndiceActivo((i) => (i <= 0 ? NODOS_PREZI.length - 1 : i - 1));
      if (e.key === "Escape") setIndiceActivo(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dentro]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const guestId = q.get("guestId");
    if (guestId) {
      const hallado = invitados.find((i) => i.id.toUpperCase() === guestId.trim().toUpperCase());
      if (hallado) setInvitadoActual(hallado);
    }
  }, [invitados]);

  useEffect(() => {
    if (invitadoActual) setRsvp((p) => ({ ...p, pasesConfirmados: invitadoActual.pasesConfirmados }));
  }, [invitadoActual]);

  const abrirSobre = () => {
    setFase(1);
    setReproduciendo(true);
    setTimeout(() => setFase(2), 1100);
    setTimeout(() => setFase(3), 4300);
  };

  const hora = (min) => fmt(new Date(inicio.getTime() + min * 60000), { hour: "numeric", minute: "2-digit", hour12: true });
  const fechaLarga = fmt(inicio, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const copiarTexto = (txt, clave) => {
    navigator.clipboard.writeText(txt);
    setCopiado(clave);
    setTimeout(() => setCopiado(null), 2500);
  };

  const enviarWhatsApp = (e) => {
    e.preventDefault();
    const estado = rsvp.asistira === "si" ? "¡Sí, asistiré con mucho gusto!" : "Lamentablemente no podré asistir";
    const msg = `*CONFIRMACIÓN - BODA ${BODA.novia.toUpperCase()} & ${BODA.novio.toUpperCase()}*\n\nInvitado: ${invitadoActual.nombre}\nRespuesta: ${estado}\nPases: ${rsvp.pasesConfirmados} de ${invitadoActual.pasesMax}`;
    window.open(`https://api.whatsapp.com/send?phone=${BODA.whatsappTel}&text=${encodeURIComponent(msg)}`, "_blank");
  };

  const irAInvitacion = () => {
    const nuevaUrl = window.location.pathname.replace(/\/admin\/?$/, "") || "/";
    window.history.pushState({}, "", nuevaUrl);
    setEsRutaAdmin(false);
  };

  
  useEffect(() => {
    if (!dentro || esRutaAdmin) return;

    const onWheel = (e) => {
      if (indiceActivo === -1) return;

      // Si el usuario está scrolleando dentro de una tarjeta con contenido largo, respetar su scroll interno primero
      const card = e.target.closest(".p3d-card");
      if (card && card.scrollHeight > card.clientHeight + 4) {
        const atTop = card.scrollTop <= 2;
        const atBottom = card.scrollTop + card.clientHeight >= card.scrollHeight - 2;
        if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) {
          return;
        }
      }

      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 18) return;

      const ahora = Date.now();
      if (ahora - ultimoScroll.current < 750) return;
      ultimoScroll.current = ahora;

      if (delta > 0) {
        setIndiceActivo((i) => (i + 1) % NODOS_PREZI.length);
      } else {
        setIndiceActivo((i) => (i <= 0 ? NODOS_PREZI.length - 1 : i - 1));
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [dentro, esRutaAdmin, indiceActivo]);

  const onTouchStart = (e) => {
    setInteraccionHecha(true);
    setMostrarGesto(false);
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const onTouchEnd = (e) => {
    if (indiceActivo === -1) return;
    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    const diffY = touchStartY.current - e.changedTouches[0].clientY;

    const esHorizontal = Math.abs(diffX) > Math.abs(diffY);

    if (esHorizontal && Math.abs(diffX) > 45) {
      if (diffX > 0) setIndiceActivo((i) => (i + 1) % NODOS_PREZI.length);
      else setIndiceActivo((i) => (i <= 0 ? NODOS_PREZI.length - 1 : i - 1));
      return;
    }

    if (!esHorizontal && Math.abs(diffY) > 55) {
      const card = e.target.closest(".p3d-card");
      if (card && card.scrollHeight > card.clientHeight + 4) {
        const atTop = card.scrollTop <= 2;
        const atBottom = card.scrollTop + card.clientHeight >= card.scrollHeight - 2;
        if ((diffY > 0 && !atBottom) || (diffY < 0 && !atTop)) return;
      }
      if (diffY > 0) setIndiceActivo((i) => (i + 1) % NODOS_PREZI.length);
      else setIndiceActivo((i) => (i <= 0 ? NODOS_PREZI.length - 1 : i - 1));
    }
  };

  if (esRutaAdmin) {
    return (
      <AdminPanel
        invitados={invitados}
        setInvitados={setInvitados}
        setInvitadoActual={setInvitadoActual}
        volverAInvitacion={irAInvitacion}
      />
    );
  }

  const urlQrReal = `https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(invitadoActual.id)}`;

  // Cálculo de la transformación de cámara 3D (vuelo real hacia el nodo activo o vista general)
  const esOverview = indiceActivo === -1;
  const nodoActual = esOverview ? null : NODOS_PREZI[indiceActivo];
  const escalaOverview = typeof window !== "undefined" && window.innerWidth < 640 ? 0.22 : 0.34;

  const escalaNodo = esOverview ? 1 : ((nodoActual?.scale ?? 1) || 1);
  const zoomVuelo = volando ? 0.78 : 1;
  const worldTransform = esOverview
    ? `translate3d(0px, 60px, -240px) scale(${escalaOverview}) rotateX(14deg)`
    : `scale(${(zoomVuelo / escalaNodo).toFixed(4)}) rotateZ(${-(nodoActual?.rot ?? 0)}deg) translate3d(${-(nodoActual?.x ?? 0)}px, ${-(nodoActual?.y ?? 0)}px, ${-((nodoActual?.z ?? 0) || 0)}px)`;

  const renderNodo = (id) => {
    switch (id) {
      case "portada":
        return (
          <div className="text-center">
            <FotoRasgada src="/fotos/foto1.png" posicion="center 30%" variante="abajo">
              <div className="hero-memories-texto" style={{ padding: "1.5rem 1rem 2rem" }}>
                <span className="hero-memories-sub">NOS CASAMOS</span>
                <h1 className="hero-memories-nombres" style={{ fontSize: "clamp(2.3rem, 8vw, 3.2rem)" , color: "#FFFFFF"}}>
                  {BODA.novia} &amp; {BODA.novio}
                </h1>
                <p className="hero-memories-fecha">23 · 04 · 2027</p>
              </div>
            </FotoRasgada>
            <p className="hero-fecha" style={{ marginTop: "0.9rem" }}>{fechaLarga}</p>
            <p className="hero-ciudad">✦ {BODA.ciudad} ✦</p>
            <div className="countdown-box" role="timer" style={{ margin: "1rem 0 1.2rem" }}>
              {cuenta.map(([label, val]) => (
                <div key={label} className="countdown-item">
                  <span className="countdown-val">{String(val).padStart(2, "0")}</span>
                  <span className="countdown-lbl">{label}</span>
                </div>
              ))}
            </div>
            <a
              className="btn-action btn-coral btn-small"
              href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=Boda+${BODA.novia}+y+${BODA.novio}&dates=20270423T220000Z/20270424T060000Z&location=${encodeURIComponent(BODA.ciudad)}`}
              target="_blank"
              rel="noreferrer"
            >
              Agendar en Google Calendar
            </a>
          </div>
        );

      case "pase":
        return (
          <div className="text-center">
            <p className="text-suave" style={{ marginTop: "0.4rem" }}>Tenemos el honor de invitar a:</p>
            <h3 className="pase-nombre">{invitadoActual.nombre}</h3>
            <p className="pase-cupo">
              Reserva válida para {invitadoActual.pasesMax} {invitadoActual.pasesMax === 1 ? "persona" : "personas"}
            </p>
            <div className="qr-container">
              <img src={urlQrReal} alt="Código QR" className="qr-img-real" />
              <span className="qr-code-text">ID: {invitadoActual.id}</span>
            </div>
          </div>
        );

      case "itinerario":
        return (
          <div>
            <div className="timeline">
              {BODA.itinerario.map((e) => (
                <div key={e.titulo} className="timeline-item">
                  <div className="timeline-dot" />
                  <div className="timeline-mini-card">
                    <span className="timeline-time">{hora(e.min)}</span>
                    <h4>{e.titulo}</h4>
                    <p className="text-suave">{e.lugar}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case "ubicacion":
        return (
          <div className="text-center">
            {BODA.lugares.map((l) => (
              <div key={l.nombre}>
                <h3 style={{ fontFamily: "Bodoni Moda, serif", fontSize: "1.65rem", margin: "0.3rem 0" }}>{l.sitio}</h3>
                <p className="text-suave" style={{ margin: "0 0 0.3rem" }}>{l.dir}</p>
                <p className="pase-cupo" style={{ margin: "0 0 0.9rem" }}>Horario: {hora(l.min)} hrs</p>
                <FotoRasgada src="/fotos/foto3.png" posicion="center 35%" variante="ambos" />
                <div className="gps-btn-group" style={{ marginTop: "1rem" }}>
                  <a className="btn-action btn-coral btn-small" href={l.mapa} target="_blank" rel="noreferrer">
                    Abrir en GPS (Maps)
                  </a>
                  {l.waze && (
                    <a className="btn-action btn-outline btn-small" href={l.waze} target="_blank" rel="noreferrer">
                      Ir con Waze
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        );

      case "momentos":
        return (
          <div className="text-center">
            <p className="text-suave" style={{ fontStyle: "italic", marginBottom: "0.9rem" }}>
              "{BODA.frase.texto}" — {BODA.frase.autor}
            </p>
            <CarruselMomentos fotos={GALERIA_FOTOS} />
          </div>
        );

      case "regalos":
        return (
          <div className="text-center">
            <h3 style={{ fontFamily: "Bodoni Moda, serif", fontSize: "1.6rem", margin: "0.4rem 0 0.2rem" }}>{BODA.regalos.tienda}</h3>
            <p className="text-suave">Evento N° {BODA.regalos.mesaEvento}</p>
            <div className="datos-bancarios">
              <p><b>Banco:</b> {BODA.regalos.banco}</p>
              <p><b>CLABE:</b> {BODA.regalos.clabe}</p>
              <p><b>Titular:</b> {BODA.regalos.titular}</p>
            </div>
            <button className="btn-action btn-coral btn-small" onClick={() => copiarTexto(BODA.regalos.clabe, "clabe")} type="button">
              {copiado === "clabe" ? "✓ CLABE Copiada" : "Copiar CLABE"}
            </button>
          </div>
        );

      case "vestimenta":
        return (
          <div className="text-center">
            <h3 style={{ fontFamily: "Bodoni Moda, serif", fontSize: "1.7rem", margin: "0.4rem 0 0.7rem" }}>{BODA.vestimenta.etiqueta}</h3>
            <p className="text-suave"><b>Damas:</b> {BODA.vestimenta.mujeres}</p>
            <p className="text-suave"><b>Caballeros:</b> {BODA.vestimenta.hombres}</p>
            <div className="paleta-swatches">
              {BODA.vestimenta.paleta.map((c) => (
                <span key={c} className="swatch" style={{ backgroundColor: c }} />
              ))}
            </div>
            <p className="vestimenta-nota">{BODA.vestimenta.nota}</p>
          </div>
        );

      case "rsvp":
        return (
          <div>
            <form onSubmit={enviarWhatsApp} className="rsvp-form">
              <input type="text" className="form-input" value={invitadoActual.nombre} readOnly />
              <div className="radio-options">
                <label className={`radio-btn ${rsvp.asistira === "si" ? "radio-btn--selected" : ""}`}>
                  <input type="radio" name="asistira" value="si" checked={rsvp.asistira === "si"} onChange={(e) => setRsvp({ ...rsvp, asistira: e.target.value })} />
                  ¡Sí, ahí estaré!
                </label>
                <label className={`radio-btn ${rsvp.asistira === "no" ? "radio-btn--selected" : ""}`}>
                  <input type="radio" name="asistira" value="no" checked={rsvp.asistira === "no"} onChange={(e) => setRsvp({ ...rsvp, asistira: e.target.value })} />
                  No podré asistir
                </label>
              </div>
              {rsvp.asistira === "si" && (
                <select className="form-input" value={rsvp.pasesConfirmados} onChange={(e) => setRsvp({ ...rsvp, pasesConfirmados: Number(e.target.value) })}>
                  {Array.from({ length: invitadoActual.pasesMax }, (_, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1} {i + 1 === 1 ? "Pase" : "Pases"}</option>
                  ))}
                </select>
              )}
              <button type="submit" className="btn-action btn-coral btn-block">Confirmar por WhatsApp</button>
            </form>
          </div>
        );

            case "jardin3d": {
        const esJardinActivo = NODOS_PREZI[indiceActivo]?.id === "jardin3d";
        return (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.8rem", textAlign: "center" }}>
            <h2 style={{ margin: 0, fontSize: "1.5rem", color: "#3A271B" }}>
              ¡Te esperamos!
            </h2>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "#4D392C", lineHeight: 1.45 }}>
              Será un honor celebrar este día tan especial contigo.
            </p>
            <div
              style={{
                width: "100%",
                height: "340px",
                borderRadius: "24px",
                overflow: "hidden",
                position: "relative",
                border: "1px solid rgba(255, 250, 242, 0.55)",
                boxShadow: "0 12px 26px rgba(46, 28, 16, 0.2)",
              }}
            >
              <IntroJardin3D activo={esJardinActivo} />
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="invitacion-root prezi-root">
      <EscenaFondo3D />

      {!dentro && <Sobre3D fase={fase} onAbrir={abrirSobre} invitado={invitadoActual} />}

      {dentro && (
        <>
          <ReproductorMusica
            reproduciendo={reproduciendo}
            setReproduciendo={setReproduciendo}
            cancionActual={cancionActual}
            setCancionActual={setCancionActual}
          />

          {/* Botón superior para alejar la cámara y ver todo el mapa 3D */}
          <div className="p3d-topbar">
            <button
              type="button"
              className="p3d-overview-btn"
              onClick={() => setIndiceActivo(esOverview ? 0 : -1)}
            >
              {esOverview ? "Acercar" : "Vista General 3D"}
            </button>
          </div>
        </>
      )}

      {/* CÁMARA PREZI 3D */}
      <main
        className={`p3d-camera ${dentro ? "p3d-camera--visible" : ""} ${volando ? "p3d-camera--flying" : ""}`}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="p3d-world" style={{ transform: worldTransform }}>
          {/* Líneas doradas de ruta entre cada sección */}
          <svg className="p3d-lines" viewBox="-1200 -1200 2400 2400">
            <polyline
              points={NODOS_PREZI.map((n) => `${n.x},${n.y}`).join(" ")}
              fill="none"
              stroke="rgba(229, 193, 104, 0.35)"
              strokeWidth="3"
              strokeDasharray="10 12"
            />
          </svg>

          {/* Todas las secciones colocadas físicamente en el espacio 3D */}
          {NODOS_PREZI.map((nodo, idx) => {
            const esActivo = idx === indiceActivo;
            const claseEstado = esOverview
              ? "p3d-node--overview"
              : esActivo
              ? "p3d-node--active"
              : "p3d-node--dimmed";

            return (
              <section
                key={nodo.id}
                className={`p3d-node ${claseEstado}`}
                style={{
                    width: `min(90vw, ${nodo.width || 430}px)`,
                    transform: `translate(-50%, -50%) translate3d(${nodo.x}px, ${nodo.y}px, ${nodo.z || 0}px) rotateZ(${nodo.rot}deg) scale(${nodo.scale || 1})`,
                  }}
                onClick={() => {
                  if (!esActivo) setIndiceActivo(idx);
                }}
              >
                <span className="p3d-node-badge">{nodo.titulo}</span>
                <div className="p3d-card">{renderNodo(nodo.id)}</div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Indicador minimalista de progreso (sin botones Anterior/Siguiente) */}
      {dentro && (
        <div className="p3d-progress-wrap" aria-label="Progreso de la invitación">
          <div className="p3d-dots">
            {NODOS_PREZI.map((n, i) => (
              <button
                key={n.id}
                type="button"
                className={`p3d-dot ${i === indiceActivo ? "p3d-dot--active" : ""}`}
                onClick={() => setIndiceActivo(i)}
                aria-label={n.titulo}
              />
            ))}
          </div>
          {mostrarGesto && !interaccionHecha && (
            <div className="p3d-finger-toast" aria-hidden="true">
              <div className="p3d-finger-anim">
                <svg className="p3d-finger-icon" viewBox="0 0 24 24" width="24" height="24" fill="none">
                  <path
                    d="M12 4.5a1.5 1.5 0 0 1 1.5 1.5V12l3.8 1.6a1.5 1.5 0 0 1 .8 2l-.9 2.2a2 2 0 0 1-1.9 1.2H10.5a2 2 0 0 1-1.8-1.1L7.3 16a1.4 1.4 0 0 1 1.9-1.9l1.3.7V6A1.5 1.5 0 0 1 12 4.5Z"
                    stroke="rgba(240, 210, 133, 0.85)"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          )}
        </div>
      )}
      {dentro && (
        <aside className="p3d-scrub-rail p3d-scrub-rail--left" aria-label="Barra de posición de la invitación">
          {(mostrarBurbuja || indiceActivo <= 0) && !interaccionHecha && (
            <div className="p3d-scrub-bubble" role="status" style={{ top: `calc(${Math.max(0, Math.min(100, (indiceActivo / Math.max(1, NODOS_PREZI.length - 1)) * 100))}% + 10px)` }}>
              Desliza hacia abajo
            </div>
          )}
          <div
            ref={scrubTrackRef}
            className={`p3d-scrub-track ${arrastrandoRiel ? "is-dragging" : ""}`}
            onPointerDown={(e) => {
              setInteraccionHecha(true);
              setMostrarBurbuja(false);
              setArrastrandoRiel(true);
              saltarDesdeRiel(e.clientY);
            }}
            onTouchStart={(e) => {
              setInteraccionHecha(true);
              setMostrarBurbuja(false);
              setArrastrandoRiel(true);
              saltarDesdeRiel(e.touches[0].clientY);
            }}
          >
            <div
              className="p3d-scrub-fill"
              style={{ height: `${Math.max(0, Math.min(100, (indiceActivo / Math.max(1, NODOS_PREZI.length - 1)) * 100))}%` }}
            />
            <div
              className="p3d-scrub-thumb"
              style={{ top: `${Math.max(0, Math.min(100, (indiceActivo / Math.max(1, NODOS_PREZI.length - 1)) * 100))}%` }}
            />
          </div>
          <span className="p3d-scrub-label">
            {indiceActivo < 0 ? "MAPA" : NODOS_PREZI[indiceActivo].titulo.split("·")[1]?.trim() || ""}
          </span>
        </aside>
      )}
    </div>
  );
}
