import React from "react";

const FOTOS_DEFAULT = [
  { src: "/fotos/foto5.png", pos: "center 30%" },
  { src: "/fotos/foto6.png", pos: "center 35%" },
  { src: "/fotos/foto7.png", pos: "center 25%" },
  { src: "/fotos/foto8.png", pos: "center 30%" },
  { src: "/fotos/foto9.png", pos: "center 25%" },
];

export default function CarruselMomentos({ fotos }) {
  const base = fotos && fotos.length ? fotos : FOTOS_DEFAULT;
  const lista = [...base, ...base];

  return (
    <div className="cm-viewport" aria-label="Carrusel de nuestros momentos">
      <div className="cm-track">
        {lista.map((f, idx) => (
          <div key={idx} className="cm-card">
            <img
              src={f.src}
              alt={`Momento ${(idx % base.length) + 1}`}
              style={{ objectPosition: f.pos || "center" }}
              draggable="false"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
