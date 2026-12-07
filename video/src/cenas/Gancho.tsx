import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE } from "../marca";
import { Fundo } from "../componentes/Fundo";
import { Legenda, Palavra } from "../componentes/Legenda";

export type GanchoProps = {
  caso: string; // ex.: "CASO 001 · VOO AF447"
  data: string; // ex.: "01.06.2009"
  fichas: string[]; // dados curtos: rota, aeronave, pessoas a bordo
  legenda: Palavra[];
  previa?: boolean;
  zonas?: boolean;
};

export const Gancho: React.FC<GanchoProps> = ({ caso, data, fichas, legenda, previa, zonas }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrada = spring({ frame, fps, config: { damping: 200 } });
  const subida = interpolate(entrada, [0, 1], [80, 0]);

  return (
    <Fundo rotulo="RELATÓRIO" previa={previa} zonas={zonas}>
      <div style={{ position: "absolute", top: 330, left: 70, right: 150 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontFamily: FONTE.dados,
            fontSize: 34,
            letterSpacing: 4,
            color: COR.laranja,
            opacity: entrada,
          }}
        >
          <span style={{ width: 22, height: 22, background: COR.laranja, display: "inline-block" }} />
          {caso}
        </div>
        <div
          style={{
            fontFamily: FONTE.titulo,
            fontWeight: 800,
            fontSize: 210,
            lineHeight: 1,
            color: COR.branco,
            marginTop: 18,
            transform: `translateY(${subida}px)`,
            opacity: entrada,
            letterSpacing: 2,
          }}
        >
          {data}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 34 }}>
          {fichas.map((f, i) => {
            const s = spring({ frame: frame - 12 - i * 6, fps, config: { damping: 200 } });
            return (
              <div
                key={f}
                style={{
                  fontFamily: FONTE.dados,
                  fontSize: 30,
                  color: COR.branco,
                  border: `2px solid ${COR.linha}`,
                  background: COR.grafite,
                  padding: "12px 20px",
                  borderRadius: 6,
                  opacity: s,
                  transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px)`,
                }}
              >
                {f}
              </div>
            );
          })}
        </div>
      </div>
      <Legenda palavras={legenda} />
    </Fundo>
  );
};
