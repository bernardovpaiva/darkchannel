import React from "react";
import { COR, FONTE, MARCA } from "../marca";

// Simbolo generico do perfil: troque pelo seu. Quadrado na cor da marca com um "play" — funciona em tamanho pequeno.
export const Simbolo: React.FC<{ tamanho: number; progresso?: number }> = ({ tamanho, progresso = 1 }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 100 100">
    <rect x="2" y="2" width="96" height="96" rx="14" fill={COR.laranja} />
    <path d="M38 28 L74 50 L38 72 Z" fill={COR.preto} opacity={0.2 + 0.8 * progresso} />
  </svg>
);

export const Logo: React.FC<{ altura?: number; progresso?: number; comSlogan?: boolean }> = ({
  altura = 120,
  progresso = 1,
  comSlogan = false,
}) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: altura * 0.18 }}>
    <div style={{ display: "flex", alignItems: "center", gap: altura * 0.22 }}>
      <Simbolo tamanho={altura} progresso={progresso} />
      <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: altura * 0.82, color: COR.branco, lineHeight: 1 }}>{MARCA.nome}</div>
    </div>
    {comSlogan && (
      <div style={{ fontFamily: FONTE.dados, fontSize: altura * 0.2, color: COR.cinza, letterSpacing: altura * 0.03, textTransform: "uppercase" }}>
        {MARCA.slogan}
      </div>
    )}
  </div>
);
