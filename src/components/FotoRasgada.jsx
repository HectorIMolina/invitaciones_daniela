import React from "react";

export default function FotoRasgada({ src, alt = "Daniela y Jeshua", posicion = "center", variante = "ambos", children }) {
  return (
    <div className={`foto-rasgada-wrap foto-rasgada--${variante}`}>
      <img
        src={src}
        alt={alt}
        className="foto-rasgada-img"
        style={{ objectPosition: posicion }}
        loading="lazy"
      />
      {children && <div className="foto-rasgada-overlay">{children}</div>}
    </div>
  );
}
