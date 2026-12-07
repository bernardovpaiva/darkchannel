import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE } from "../marca";
import { Fundo } from "../componentes/Fundo";

export type Elo = { titulo: string; detalhe: string };

// Assinatura do canal: os elos da cadeia de falhas aparecem um a um; o ultimo e o acidente.
export const CadeiaFalhas: React.FC<{ elos: Elo[]; atual: number; intervalo?: number; previa?: boolean; zonas?: boolean }> = ({
  elos,
  atual,
  intervalo = 18,
  previa,
  zonas,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ALTURA = 166;

  return (
    <Fundo rotulo="CADEIA DE FALHAS" previa={previa} zonas={zonas}>
      <div style={{ position: "absolute", top: 230, left: 70, right: 150 }}>
        <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 92, color: COR.branco, lineHeight: 1 }}>
          CADEIA DE <span style={{ color: COR.laranja }}>FALHAS</span>
        </div>
        <div style={{ position: "relative", marginTop: 40 }}>
          {/* linha que conecta os elos */}
          <div
            style={{
              position: "absolute",
              left: 37,
              top: 40,
              width: 4,
              height: interpolate(frame, [0, intervalo * elos.length], [0, ALTURA * (elos.length - 1)], {
                extrapolateRight: "clamp",
              }),
              background: `linear-gradient(${COR.laranja}, ${COR.vermelho})`,
            }}
          />
          {elos.map((e, i) => {
            const s = spring({ frame: frame - i * intervalo, fps, config: { damping: 18, stiffness: 160 } });
            const ultimo = i === elos.length - 1;
            const destaque = i === atual;
            const cor = ultimo ? COR.vermelho : COR.laranja;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  top: i * ALTURA,
                  left: 0,
                  right: 0,
                  display: "flex",
                  gap: 28,
                  opacity: s,
                  transform: `translateX(${interpolate(s, [0, 1], [-60, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: 78,
                    height: 78,
                    flexShrink: 0,
                    borderRadius: 10,
                    background: destaque ? cor : COR.grafite2,
                    border: `3px solid ${cor}`,
                    color: destaque ? COR.preto : cor,
                    fontFamily: FONTE.dados,
                    fontWeight: 700,
                    fontSize: 32,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div
                  style={{
                    flex: 1,
                    background: destaque ? COR.grafite2 : COR.grafite,
                    border: `2px solid ${destaque ? cor : COR.linha}`,
                    borderRadius: 10,
                    padding: "14px 24px",
                    boxShadow: destaque ? `0 0 40px ${cor}55` : "none",
                  }}
                >
                  <div style={{ fontFamily: FONTE.titulo, fontWeight: 600, fontSize: 50, color: COR.branco, lineHeight: 1.05 }}>
                    {e.titulo}
                  </div>
                  <div style={{ fontFamily: FONTE.texto, fontSize: 28, color: COR.cinza, marginTop: 6 }}>{e.detalhe}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Fundo>
  );
};
