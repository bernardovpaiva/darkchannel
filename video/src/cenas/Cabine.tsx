import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE } from "../marca";
import { Fundo } from "../componentes/Fundo";

export type Fala = { quem: string; texto: string; tipo?: "piloto" | "alarme"; ini: number };

const corDe = (f: Fala) => (f.tipo === "alarme" ? COR.vermelho : f.quem.endsWith("1") ? COR.laranja : COR.ambar);

// Transcricao do gravador de voz da cabine: as falas sao "digitadas" no tempo em que sao narradas.
export const Cabine: React.FC<{ falas: Fala[]; aviso?: string; previa?: boolean; zonas?: boolean }> = ({
  falas,
  aviso = "TRADUÇÃO LIVRE",
  previa,
  zonas,
}) => {
  const frame = useCurrentFrame();

  return (
    <Fundo rotulo="GRAVADOR DE VOZ" previa={previa} zonas={zonas}>
      <div style={{ position: "absolute", top: 250, left: 70, right: 150 }}>
        <div style={{ fontFamily: FONTE.dados, fontSize: 30, letterSpacing: 4, color: COR.cinza }}>
          TRANSCRIÇÃO · CABINE
        </div>
        {/* forma de onda animada */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, height: 110, marginTop: 18 }}>
          {Array.from({ length: 52 }).map((_, i) => {
            const h = 12 + Math.abs(Math.sin(frame * 0.35 + i * 0.7) * Math.cos(frame * 0.11 + i * 0.3)) * 90;
            return <div key={i} style={{ width: 9, height: h, background: COR.laranja, opacity: 0.85, borderRadius: 3 }} />;
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 30, marginTop: 40 }}>
          {falas.map((f, i) => {
            const visiveis = Math.floor(interpolate(frame - f.ini, [0, f.texto.length * 1.2], [0, f.texto.length], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }));
            if (frame < f.ini) return null;
            const cor = corDe(f);
            return (
              <div key={i} style={{ borderLeft: `5px solid ${cor}`, paddingLeft: 24 }}>
                <div style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: 28, color: cor, letterSpacing: 3 }}>{f.quem}</div>
                <div
                  style={{
                    fontFamily: f.tipo === "alarme" ? FONTE.dados : FONTE.texto,
                    fontWeight: f.tipo === "alarme" ? 700 : 600,
                    fontSize: f.tipo === "alarme" ? 50 : 46,
                    color: f.tipo === "alarme" ? COR.vermelho : COR.branco,
                    marginTop: 6,
                    lineHeight: 1.2,
                  }}
                >
                  {f.texto.slice(0, visiveis)}
                  {visiveis < f.texto.length && <span style={{ color: COR.laranja }}>▌</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ fontFamily: FONTE.dados, fontSize: 24, color: COR.cinza, marginTop: 40, letterSpacing: 2 }}>{aviso}</div>
      </div>
    </Fundo>
  );
};
