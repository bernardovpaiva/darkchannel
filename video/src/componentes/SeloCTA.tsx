import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE } from "../marca";
import { Simbolo } from "./Logo";

const TEXTOS: Record<string, [string, string]> = {
  seguir: ["SEGUE O PERFIL", "o próximo detalhe muda tudo"],
  enviar: ["ENVIA PRA ALGUÉM", "que precisa conhecer esse caso"],
};

// Selo animado do CTA do meio do video. Aparece por cima da cena.
export const SeloCTA: React.FC<{ tipo: string; duracao: number; topo?: number }> = ({ tipo, duracao, topo = 960 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame, fps, config: { damping: 12, stiffness: 180 } });
  const sai = interpolate(frame, [duracao - 8, duracao], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pulso = 1 + Math.sin(frame / 4) * 0.025;
  const [titulo, sub] = TEXTOS[tipo] ?? TEXTOS.seguir;
  if (frame > duracao) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: topo,
        left: 70,
        display: "flex",
        alignItems: "center",
        gap: 24,
        background: COR.laranja,
        borderRadius: 18,
        padding: "20px 30px 20px 20px",
        boxShadow: `0 20px 60px rgba(0,0,0,0.6), 0 0 50px ${COR.laranja}66`,
        opacity: sai,
        transform: `translateX(${interpolate(entra, [0, 1], [-700, 0])}px) scale(${pulso})`,
        transformOrigin: "left center",
      }}
    >
      <div style={{ background: COR.preto, borderRadius: 14, padding: 6 }}>
        <Simbolo tamanho={96} />
      </div>
      <div>
        <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 64, color: COR.preto, lineHeight: 1 }}>{titulo} +</div>
        <div style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: 24, color: COR.preto, marginTop: 6, letterSpacing: 1 }}>
          {sub}
        </div>
      </div>
    </div>
  );
};
