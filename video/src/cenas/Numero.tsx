import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE } from "../marca";
import { Fundo } from "../componentes/Fundo";

// Destaque de um numero ou palavra-chave do caso (ex.: "54 s", "4:23", "GELO").
export const Numero: React.FC<{ rotulo: string; valor: string; detalhe?: string; previa?: boolean; zonas?: boolean }> = ({
  rotulo,
  valor,
  detalhe,
  previa,
  zonas,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14, stiffness: 140 } });
  const s2 = spring({ frame: frame - 10, fps, config: { damping: 200 } });
  const tremor = frame < 12 ? Math.sin(frame * 2.3) * (12 - frame) * 0.8 : 0;
  const tamanho = valor.length <= 4 ? 300 : valor.length <= 6 ? 230 : 170;
  return (
    <Fundo rotulo={rotulo} previa={previa} zonas={zonas}>
      <div style={{ position: "absolute", top: 300, left: 70, right: 150 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: FONTE.dados, fontSize: 32, letterSpacing: 5, color: COR.cinza }}>
          <span style={{ width: 20, height: 20, background: COR.laranja, display: "inline-block" }} />
          {rotulo}
        </div>
        <div
          style={{
            fontFamily: FONTE.titulo,
            fontWeight: 800,
            fontSize: tamanho,
            lineHeight: 0.95,
            color: COR.laranja,
            marginTop: 20,
            transform: `scale(${interpolate(s, [0, 1], [1.25, 1])}) translateX(${tremor}px)`,
            transformOrigin: "left center",
            opacity: Math.min(1, s * 1.5),
            textShadow: `0 0 60px ${COR.laranja}55`,
          }}
        >
          {valor}
        </div>
        {detalhe && (
          <div
            style={{
              fontFamily: FONTE.texto,
              fontWeight: 600,
              fontSize: 42,
              lineHeight: 1.25,
              color: COR.branco,
              marginTop: 30,
              maxWidth: 800,
              borderLeft: `5px solid ${COR.laranja}`,
              paddingLeft: 24,
              opacity: s2,
              transform: `translateY(${interpolate(s2, [0, 1], [20, 0])}px)`,
            }}
          >
            {detalhe}
          </div>
        )}
      </div>
    </Fundo>
  );
};
