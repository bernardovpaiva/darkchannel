import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE } from "../marca";
import { Fundo } from "../componentes/Fundo";

export type Ponto = { x: number; y: number }; // x = tempo (rotulo livre), y = valor

// Grafico de dados de voo desenhado progressivamente (ex.: altitude x tempo).
export const Grafico: React.FC<{
  titulo: string;
  unidade: string;
  pontos: Ponto[];
  formatoX?: "tempo" | "numero"; // "tempo": x em segundos -> +m:ss
  destaque?: string; // texto do ponto final
  duracao?: number; // frames para desenhar a linha
  previa?: boolean;
  zonas?: boolean;
}> = ({ titulo, unidade, pontos, formatoX = "tempo", destaque, duracao = 110, previa, zonas }) => {
  const frame = useCurrentFrame();
  const rotuloX = (x: number) =>
    formatoX === "tempo" ? `+${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, "0")}` : String(x);
  const L = 800;
  const A = 580;
  const xs = pontos.map((p) => p.x);
  const ys = pontos.map((p) => p.y);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  // Escala "redonda": passo de 1, 2, 5 x 10^n, com 4 divisoes.
  const bruto = (Math.max(...ys) * 1.05) / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= bruto) ?? bruto;
  const yMax = passo * 4;
  const px = (x: number) => ((x - x0) / (x1 - x0)) * L;
  const py = (y: number) => A - (y / yMax) * A;
  const d = pontos.map((p, i) => `${i ? "L" : "M"}${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`).join(" ");
  const progresso = interpolate(frame, [10, duracao], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ultimo = pontos[pontos.length - 1];
  const marcas = 4;

  return (
    <Fundo rotulo="DADOS DE VOO" previa={previa} zonas={zonas}>
      <div style={{ position: "absolute", top: 250, left: 70, right: 150 }}>
        <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 84, color: COR.branco, lineHeight: 1 }}>{titulo}</div>
        <div style={{ fontFamily: FONTE.dados, fontSize: 28, color: COR.cinza, letterSpacing: 3, marginTop: 10 }}>{unidade}</div>
        <svg width={L + 60} height={A + 90} style={{ marginTop: 40, overflow: "visible" }}>
          <g transform="translate(0,10)">
            {Array.from({ length: marcas + 1 }).map((_, i) => {
              const y = (yMax / marcas) * i;
              return (
                <g key={i}>
                  <line x1={0} x2={L} y1={py(y)} y2={py(y)} stroke={COR.linha} strokeWidth={2} strokeDasharray="6 8" />
                  {i > 0 && (
                    <text x={L + 12} y={py(y) + 9} fill={COR.cinza} fontFamily={FONTE.dados} fontSize={24}>
                      {y >= 1000 ? `${Math.round(y / 1000)}k` : Math.round(y)}
                    </text>
                  )}
                </g>
              );
            })}
            {[x0, (x0 + x1) / 2, x1].map((x) => (
              <text key={x} x={px(x)} y={A + 50} fill={COR.cinza} fontFamily={FONTE.dados} fontSize={24} textAnchor="middle">
                {rotuloX(x)}
              </text>
            ))}
            <path d={d} fill="none" stroke={COR.laranja} strokeWidth={8} strokeLinejoin="round" pathLength={1}
              strokeDasharray={1} strokeDashoffset={1 - progresso} />
            {progresso >= 1 && (
              <g>
                <circle cx={px(ultimo.x)} cy={py(ultimo.y)} r={16 + (frame % 20)} fill="none" stroke={COR.vermelho} strokeWidth={3}
                  opacity={1 - (frame % 20) / 20} />
                <circle cx={px(ultimo.x)} cy={py(ultimo.y)} r={13} fill={COR.vermelho} />
                {destaque && (
                  <text x={px(ultimo.x) - 30} y={py(ultimo.y) - 48} fill={COR.vermelho} fontFamily={FONTE.dados} fontWeight={700}
                    fontSize={30} textAnchor="end">
                    {destaque}
                  </text>
                )}
              </g>
            )}
          </g>
        </svg>
      </div>
    </Fundo>
  );
};
