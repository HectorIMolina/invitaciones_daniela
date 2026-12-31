import React from "react";
import * as ConfigModule from "../config";
import "./Sobre3D.css";

const BODA = ConfigModule.BODA || ConfigModule.default || {};

function obtenerDatosBoda() {
  const titulo =
    BODA.novios ||
    BODA.pareja ||
    (BODA.novia && BODA.novio ? `${BODA.novia} & ${BODA.novio}` : null) ||
    BODA.titulo ||
    "Nuestra Boda";

  const iniciales =
    BODA.iniciales ||
    BODA.monograma ||
    titulo
      .split(/&|\by\b|\+/i)
      .map((parte) => parte.trim()[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() ||
    "NB";

  return { titulo, iniciales };
}

export default function Sobre3D({ fase = 0, onAbrir, invitado }) {
  const { titulo, iniciales } = obtenerDatosBoda();
  const abriendo = fase >= 1;
  const mostrarCarta = fase >= 2;

  const linea1 = invitado?.nombre ? `PARA ${invitado.nombre}` : "TE INVITAMOS A CELEBRAR";
  const linea2 = "TOCA PARA ABRIR";

  const manejarClick = () => {
    if (fase === 0 && onAbrir) onAbrir();
  };

  return (
    <div className={`sobre-seda-root ${fase >= 3 ? "sobre-seda-root--salir" : ""}`}>
      <div
        className="sobre-seda-escena"
        onClick={manejarClick}
        role="button"
        tabIndex={0}
        aria-label="Abrir invitación de boda"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            manejarClick();
          }
        }}
      >
        <div className={`sobre-seda-envelope ${abriendo ? "sobre-seda-envelope--abriendo" : ""}`}>
          <div className="sobre-seda-interior" />

          {/* Hoja interior: aparece adentro al abrir (fase 1) y sube desde el bolsillo (fase 2) */}
          <div
            className={`sobre-seda-carta ${
              mostrarCarta
                ? "sobre-seda-carta--subir"
                : abriendo
                ? "sobre-seda-carta--lista"
                : ""
            }`}
          >
            <span className="sobre-seda-carta-eyebrow">Nuestra Boda</span>
            <h2 className="sobre-seda-carta-titulo">{titulo}</h2>
            {invitado?.nombre && (
              <p className="sobre-seda-carta-invitado">{invitado.nombre}</p>
            )}
          </div>

          {/* Bolsillo frontal: solapas laterales e inferior */}
          <svg
            className="sobre-seda-cuerpo-svg"
            viewBox="0 0 500 348"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="papelIzq" x1="0%" y1="15%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#F5F2EA" />
                <stop offset="100%" stopColor="#EAE4D7" />
              </linearGradient>
              <linearGradient id="papelDer" x1="100%" y1="15%" x2="0%" y2="85%">
                <stop offset="0%" stopColor="#FAF8F2" />
                <stop offset="100%" stopColor="#EDE7DB" />
              </linearGradient>
              <linearGradient id="papelInf" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#F8F5EE" />
                <stop offset="55%" stopColor="#F3EFE6" />
                <stop offset="100%" stopColor="#E6E0D3" />
              </linearGradient>
              <filter id="sombraPliegueInf" x="-20%" y="-35%" width="140%" height="170%">
                <feDropShadow dx="0" dy="-2.2" stdDeviation="2.6" floodColor="#5B4631" floodOpacity="0.14" />
              </filter>
            </defs>

            <polygon points="0,0 245,176 0,348" fill="url(#papelIzq)" />
            <polygon points="500,0 255,176 500,348" fill="url(#papelDer)" />
            <path
              d="M 0,348 L 220,164 Q 250,144 280,164 L 500,348 Z"
              fill="url(#papelInf)"
              filter="url(#sombraPliegueInf)"
            />
          </svg>

          {/* Texto dorado inferior */}
          <div className="sobre-seda-texto-inferior">
            <span className="sobre-seda-sub">{linea1}</span>
            <span className="sobre-seda-sub sobre-seda-sub--chico">{linea2}</span>
          </div>

          <div className="sobre-seda-grano" />

          {/* Solapa superior con sombra dentro del SVG (evita bugs 3D en Safari/Firefox) */}
          <div className={`sobre-seda-solapa-top ${abriendo ? "sobre-seda-solapa-top--abierta" : ""}`}>
            <svg
              className="sobre-seda-solapa-svg"
              viewBox="0 0 500 222"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="papelTop" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#FCFBF7" />
                  <stop offset="58%" stopColor="#F4F0E7" />
                  <stop offset="100%" stopColor="#EAE3D6" />
                </linearGradient>
                <filter id="sombraSolapaTop" x="-15%" y="-15%" width="130%" height="145%">
                  <feDropShadow dx="-2" dy="6" stdDeviation="6.5" floodColor="#483624" floodOpacity="0.2" />
                </filter>
              </defs>
              <path
                d="M 0,0 L 500,0 L 500,18 Q 498,42 472,62 L 266,194 Q 250,204 234,194 L 28,62 Q 2,42 0,18 Z"
                fill="url(#papelTop)"
                filter={abriendo ? undefined : "url(#sombraSolapaTop)"}
              />
            </svg>
            <div className="sobre-seda-script">{titulo}</div>
          </div>

          {/* Sello de lacre de oro pulido */}
          <button
            type="button"
            className={`sobre-seda-sello-btn ${abriendo ? "sobre-seda-sello-btn--abierto" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              manejarClick();
            }}
            aria-label="Romper sello y abrir invitación"
          >
            <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
              <defs>
                <clipPath id="lacreClip">
                  <path d="M 61,11 C 79,10 95,18 103,33 C 111,47 112,67 104,83 C 96,99 79,110 60,109 C 42,108 26,102 18,88 C 9,73 10,51 18,35 C 26,20 42,12 61,11 Z" />
                </clipPath>
                <radialGradient id="lacreBase" cx="30%" cy="24%" r="76%">
                  <stop offset="0%" stopColor="#FFF7D6" />
                  <stop offset="18%" stopColor="#F1CE76" />
                  <stop offset="46%" stopColor="#C89639" />
                  <stop offset="76%" stopColor="#855B16" />
                  <stop offset="92%" stopColor="#5D3B09" />
                  <stop offset="100%" stopColor="#B8872F" />
                </radialGradient>
                <linearGradient id="lacreBisel" x1="12%" y1="8%" x2="88%" y2="92%">
                  <stop offset="0%" stopColor="#FFFBE8" />
                  <stop offset="22%" stopColor="#EBC56B" />
                  <stop offset="52%" stopColor="#8D6118" />
                  <stop offset="78%" stopColor="#5A3A09" />
                  <stop offset="100%" stopColor="#F5D98E" />
                </linearGradient>
                <radialGradient id="lacreCentro" cx="62%" cy="66%" r="68%">
                  <stop offset="0%" stopColor="#F3D27E" />
                  <stop offset="45%" stopColor="#C69438" />
                  <stop offset="82%" stopColor="#8A5E18" />
                  <stop offset="100%" stopColor="#65410B" />
                </radialGradient>
                <linearGradient id="oroTexto" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#FFF8DC" />
                  <stop offset="42%" stopColor="#ECC56C" />
                  <stop offset="75%" stopColor="#B5832B" />
                  <stop offset="100%" stopColor="#FCE6A6" />
                </linearGradient>
                <linearGradient id="lacreBrillo" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
                  <stop offset="42%" stopColor="#FFF3C4" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="oroBarridoGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                  <stop offset="35%" stopColor="#FFF4C8" stopOpacity="0.28" />
                  <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.88" />
                  <stop offset="65%" stopColor="#FFE9A3" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
              </defs>

              <path
                d="M 61,11 C 79,10 95,18 103,33 C 111,47 112,67 104,83 C 96,99 79,110 60,109 C 42,108 26,102 18,88 C 9,73 10,51 18,35 C 26,20 42,12 61,11 Z"
                fill="url(#lacreBase)"
                stroke="url(#lacreBisel)"
                strokeWidth="3.6"
              />
              <circle
                cx="60"
                cy="60"
                r="35.5"
                fill="url(#lacreCentro)"
                stroke="#583909"
                strokeWidth="2.4"
                strokeOpacity="0.65"
              />
              <circle
                cx="60"
                cy="60"
                r="33.2"
                fill="none"
                stroke="#FFF0BC"
                strokeWidth="1.4"
                strokeOpacity="0.68"
              />
              <path
                d="M 24,45 C 31,23 51,14 76,18 C 57,23 37,34 27,54 Z"
                fill="url(#lacreBrillo)"
              />
              <text
                x="60"
                y="69"
                textAnchor="middle"
                fontFamily="'Cormorant Garamond', Georgia, serif"
                fontWeight="600"
                fontSize="28"
                letterSpacing="1"
                fill="#4D3106"
                opacity="0.68"
                transform="translate(1.2, 1.6)"
              >
                {iniciales}
              </text>
              <text
                x="60"
                y="69"
                textAnchor="middle"
                fontFamily="'Cormorant Garamond', Georgia, serif"
                fontWeight="600"
                fontSize="28"
                letterSpacing="1"
                fill="url(#oroTexto)"
              >
                {iniciales}
              </text>

              <g clipPath="url(#lacreClip)">
                <g className="sello-oro-barrido">
                  <rect
                    x="32"
                    y="-25"
                    width="46"
                    height="170"
                    fill="url(#oroBarridoGrad)"
                    transform="rotate(26 60 60)"
                  />
                </g>
              </g>

              <g className="sello-oro-estrella">
                <path
                  d="M 33,21 L 35,29 L 43,31 L 35,33 L 33,41 L 31,33 L 23,31 L 31,29 Z"
                  fill="#FFFDF2"
                />
              </g>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
