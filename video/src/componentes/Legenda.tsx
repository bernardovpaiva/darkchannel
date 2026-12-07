import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE } from "../marca";

export type Palavra = { t: string; ini: number; fim: number }; // ini/fim em frames

// Legenda estilo karaoke: palavra falada ganha destaque laranja.
export const Legenda: React.FC<{ palavras: Palavra[]; topo?: number; tamanho?: number }> = ({
  palavras,
  topo = 1180,
  tamanho = 82,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top: topo,
        left: 70,
        right: 150,
        display: "flex",
        flexWrap: "wrap",
        gap: `${tamanho * 0.12}px ${tamanho * 0.22}px`,
        fontFamily: FONTE.titulo,
        fontWeight: 800,
        fontSize: tamanho,
        lineHeight: 1.05,
        textTransform: "uppercase",
      }}
    >
      {palavras.map((p, i) => {
        const ativa = frame >= p.ini && frame < p.fim;
        const dita = frame >= p.fim;
        const pulo = spring({ frame: frame - p.ini, fps, config: { damping: 14, stiffness: 220 } });
        const escala = ativa ? interpolate(pulo, [0, 1], [0.85, 1.06]) : 1;
        return (
          <span
            key={i}
            style={{
              padding: `0 ${tamanho * 0.1}px`,
              borderRadius: 8,
              background: ativa ? COR.laranja : "transparent",
              color: ativa ? COR.preto : COR.branco,
              opacity: ativa || dita ? 1 : 0.28,
              transform: `scale(${escala})`,
              textShadow: ativa ? "none" : "0 4px 18px rgba(0,0,0,0.9)",
            }}
          >
            {p.t}
          </span>
        );
      })}
    </div>
  );
};

// Ajuda para prévias: distribui palavras igualmente num intervalo de frames.
export const distribuir = (texto: string, ini: number, porPalavra: number): Palavra[] =>
  texto.split(" ").map((t, i) => ({ t, ini: ini + i * porPalavra, fim: ini + (i + 1) * porPalavra }));
