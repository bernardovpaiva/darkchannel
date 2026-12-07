import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE } from "../marca";
import { Fundo } from "../componentes/Fundo";
import { Logo } from "../componentes/Logo";

// Fecho: a licao, a pergunta para os comentarios e a marca.
export const Encerramento: React.FC<{
  licao: string;
  pergunta?: string;
  chamada?: string;
  previa?: boolean;
  zonas?: boolean;
}> = ({ licao, pergunta, chamada = "COMENTA AQUI", previa, zonas }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  const s2 = spring({ frame: frame - 14, fps, config: { damping: 11, stiffness: 160 } });
  const s3 = spring({ frame: frame - 30, fps, config: { damping: 200 } });
  const traco = interpolate(frame, [30, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pisca = Math.floor(frame / 12) % 2 === 0;

  return (
    <Fundo rotulo="FIM DA GRAVAÇÃO" previa={previa} zonas={zonas}>
      <div style={{ position: "absolute", top: 300, left: 70, right: 150 }}>
        <div style={{ fontFamily: FONTE.dados, fontSize: 30, letterSpacing: 4, color: COR.laranja, opacity: s }}>A LIÇÃO</div>
        <div
          style={{
            fontFamily: FONTE.titulo,
            fontWeight: 800,
            fontSize: 84,
            lineHeight: 1.02,
            color: COR.branco,
            marginTop: 14,
            opacity: s,
            transform: `translateY(${interpolate(s, [0, 1], [40, 0])}px)`,
          }}
        >
          {licao}
        </div>
        {pergunta && (
          <div style={{ marginTop: 70, opacity: s2, transform: `scale(${interpolate(s2, [0, 1], [0.8, 1])})`, transformOrigin: "left center" }}>
            <div style={{ fontFamily: FONTE.dados, fontSize: 30, letterSpacing: 4, color: COR.cinza }}>E VOCÊ?</div>
            <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 128, lineHeight: 0.98, color: COR.laranja, marginTop: 8 }}>
              {pergunta}
            </div>
            <div
              style={{
                marginTop: 28,
                display: "inline-flex",
                alignItems: "center",
                gap: 14,
                background: COR.branco,
                color: COR.preto,
                fontFamily: FONTE.titulo,
                fontWeight: 800,
                fontSize: 50,
                padding: "12px 26px",
                borderRadius: 10,
              }}
            >
              <span style={{ opacity: pisca ? 1 : 0.3 }}>●</span> {chamada} ↓
            </div>
          </div>
        )}
      </div>
      <div style={{ position: "absolute", top: 1250, left: 70, opacity: s3 }}>
        <Logo altura={84} progresso={traco} comSlogan />
      </div>
    </Fundo>
  );
};
