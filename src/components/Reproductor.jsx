import React, { useState } from "react";
import { BODA } from "../config";

const COLORES_BURBUJA = [
  "linear-gradient(135deg, #e5c168, #b38632)",
  "linear-gradient(135deg, #e07a82, #a8424d)",
  "linear-gradient(135deg, #8ba8c7, #4f6d8c)",
  "linear-gradient(135deg, #98b892, #5b7c54)",
  "linear-gradient(135deg, #c996b8, #8c527a)",
];

export default function ReproductorMusica({
  reproduciendo,
  setReproduciendo,
  cancionActual,
  setCancionActual,
}) {
  const [abierto, setAbierto] = useState(false);
  const canciones = BODA.canciones || [];
  const song = canciones[cancionActual] || canciones[0];

  const toggleAudio = () => setReproduciendo(!reproduciendo);
  const elegirCancion = (idx) => {
    setCancionActual(idx);
    setReproduciendo(true);
  };

  // Posiciones en panal (hexágono alrededor de la burbuja central)
  const radio = 108;
  const totalOuter = canciones.length + 1; // 5 canciones + 1 botón cerrar

  return (
    <>
      {/* Audio oculto de YouTube */}
      <div style={{ display: "none" }}>
        {reproduciendo && song && (
          <iframe
            width="100"
            height="100"
            src={`https://www.youtube.com/embed/${song.youtubeId}?autoplay=1&enablejsapi=1`}
            title="Música de boda"
            allow="autoplay"
          />
        )}
      </div>

      {/* Orbe flotante minimalista (arriba a la derecha, sin estorbar botones de abajo) */}
      <button
        type="button"
        className={`aw-orb-trigger ${reproduciendo ? "aw-orb-trigger--playing" : ""}`}
        onClick={() => setAbierto(true)}
        aria-label="Abrir reproductor de música"
      >
        <span className="aw-orb-ring" />
        {reproduciendo ? (
          <span className="aw-eq" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        ) : (
          <span className="aw-orb-icon">♪</span>
        )}
      </button>

      {/* Menú expandido tipo Apple Watch (Panal de burbujas) */}
      {abierto && (
        <div className="aw-overlay" onClick={() => setAbierto(false)}>
          <div className="aw-stage" onClick={(e) => e.stopPropagation()}>
            <div className="aw-now-playing">
              <span className="aw-badge">
                {reproduciendo ? "Reproduciendo" : "En pausa"}
              </span>
              <h3 className="aw-song-title">{song?.titulo}</h3>
              <p className="aw-song-artist">{song?.artista}</p>
            </div>

            <div className="aw-honeycomb">
              {/* Burbuja central: Play / Pausa */}
              <button
                type="button"
                className={`aw-bubble aw-bubble--center ${reproduciendo ? "aw-bubble--active" : ""}`}
                onClick={toggleAudio}
                aria-label={reproduciendo ? "Pausar" : "Reproducir"}
              >
                {reproduciendo ? (
                  <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
                    <rect x="6" y="4" width="4.5" height="16" rx="1.5" />
                    <rect x="13.5" y="4" width="4.5" height="16" rx="1.5" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
              </button>

              {/* Burbujas satélite: Canciones */}
              {canciones.map((s, idx) => {
                const angulo = (idx * (360 / totalOuter) - 90) * (Math.PI / 180);
                const x = Math.cos(angulo) * radio;
                const y = Math.sin(angulo) * radio;
                const activa = idx === cancionActual;

                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`aw-bubble aw-bubble--song ${activa ? "aw-bubble--selected" : ""}`}
                    style={{
                      "--tx": `${x}px`,
                      "--ty": `${y}px`,
                      "--bg": COLORES_BURBUJA[idx % COLORES_BURBUJA.length],
                      "--delay": `${idx * 45}ms`,
                    }}
                    onClick={() => elegirCancion(idx)}
                  >
                    <span className="aw-bubble-num">0{idx + 1}</span>
                    <span className="aw-bubble-label">
                      {s.artista.split(" ")[0]}
                    </span>
                  </button>
                );
              })}

              {/* Sexta burbuja satélite: Cerrar */}
              {(() => {
                const angulo = ((totalOuter - 1) * (360 / totalOuter) - 90) * (Math.PI / 180);
                const x = Math.cos(angulo) * radio;
                const y = Math.sin(angulo) * radio;
                return (
                  <button
                    type="button"
                    className="aw-bubble aw-bubble--close"
                    style={{
                      "--tx": `${x}px`,
                      "--ty": `${y}px`,
                      "--delay": "240ms",
                    }}
                    onClick={() => setAbierto(false)}
                    aria-label="Cerrar reproductor"
                  >
                    ✕
                  </button>
                );
              })()}
            </div>

            <p className="aw-hint">Toca una burbuja para cambiar de canción</p>
          </div>
        </div>
      )}
    </>
  );
}
