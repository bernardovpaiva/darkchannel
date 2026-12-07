import React from "react";
import { useCurrentFrame } from "remotion";
import { Legenda, Palavra } from "./Legenda";

// Quebra as palavras em blocos curtos (ate N palavras, cortando no fim de frase) e mostra o bloco da vez.
export const agrupar = (palavras: Palavra[], max = 6): Palavra[][] => {
  const grupos: Palavra[][] = [];
  let atual: Palavra[] = [];
  for (const p of palavras) {
    atual.push(p);
    const fimFrase = /[.!?…:]$/.test(p.t);
    const virgula = /,$/.test(p.t) && atual.length >= 3;
    if (atual.length >= max || fimFrase || virgula) {
      grupos.push(atual);
      atual = [];
    }
  }
  if (atual.length) grupos.push(atual);
  return grupos;
};

export const LegendaFluxo: React.FC<{ palavras: Palavra[]; topo?: number; tamanho?: number; max?: number }> = ({
  palavras,
  topo,
  tamanho,
  max = 6,
}) => {
  const frame = useCurrentFrame();
  const grupos = agrupar(palavras, max);
  if (!grupos.length || frame < grupos[0][0].ini) return null;
  let ativo = grupos[0];
  for (const g of grupos) if (frame >= g[0].ini) ativo = g;
  return <Legenda palavras={ativo} topo={topo} tamanho={tamanho} />;
};
