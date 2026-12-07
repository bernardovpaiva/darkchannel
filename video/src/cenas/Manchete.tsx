import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE } from "../marca";
import { Fundo } from "../componentes/Fundo";
import { LegendaFluxo } from "../componentes/LegendaFluxo";
import { Palavra } from "../componentes/Legenda";

// Abertura: a frase de impacto em letras grandes, sincronizada com a narracao desde o primeiro quadro.
export const Manchete: React.FC<{ caso: string; palavras: Palavra[]; previa?: boolean; zonas?: boolean }> = ({
  caso,
  palavras,
  previa,
  zonas,
}) => {
  const frame = useCurrentFrame();
  const barra = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  return (
    <Fundo rotulo="ARQUIVO" previa={previa} zonas={zonas}>
      <div style={{ position: "absolute", top: 380, left: 70, right: 150 }}>
        <div style={{ fontFamily: FONTE.dados, fontSize: 32, letterSpacing: 5, color: COR.laranja }}>{caso}</div>
        <div style={{ height: 6, width: `${barra * 100}%`, background: COR.laranja, marginTop: 18 }} />
      </div>
      <LegendaFluxo palavras={palavras} topo={520} tamanho={124} max={7} />
    </Fundo>
  );
};
