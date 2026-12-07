import React from "react";
import { useCurrentFrame } from "remotion";

// Bonequinhos do canal: personagens genericos (nao retratam pessoas reais), mesmo traco em todos os videos.
export type QuemPersonagem = "comandante" | "copiloto1" | "copiloto2";
export type Emocao = "neutro" | "confuso" | "assustado" | "sono" | "focado" | "tenso";

const ESTILO: Record<QuemPersonagem, { pele: string; sombra: string; cabelo: string; listras: number; semente: number }> = {
  comandante: { pele: "#E8B996", sombra: "#C9946F", cabelo: "#C3C7CE", listras: 4, semente: 0 },
  copiloto1: { pele: "#C68B5E", sombra: "#A56F46", cabelo: "#2B211C", listras: 3, semente: 37 },
  copiloto2: { pele: "#F1C7A3", sombra: "#D9A47C", cabelo: "#7A4A2A", listras: 3, semente: 71 },
};

const Cabelo: React.FC<{ quem: QuemPersonagem; cor: string }> = ({ quem, cor }) => {
  if (quem === "comandante")
    // grisalho, entradas na testa, laterais curtas
    return (
      <g fill={cor}>
        <path d="M60 118 C56 70 80 48 104 46 C96 60 92 70 92 78 C80 82 70 96 68 120 Z" />
        <path d="M180 118 C184 70 160 48 136 46 C144 60 148 70 148 78 C160 82 170 96 172 120 Z" />
        <path d="M100 52 C112 44 128 44 140 52 C132 56 108 56 100 52 Z" opacity={0.8} />
      </g>
    );
  if (quem === "copiloto1")
    // cabelo escuro penteado de lado
    return (
      <path
        fill={cor}
        d="M58 120 C50 66 84 40 124 42 C162 44 188 68 182 118 C176 96 168 84 150 78 C128 92 96 92 72 84 C64 94 60 106 58 120 Z"
      />
    );
  // copiloto2: cabelo castanho bagunçado, mais jovem
  return (
    <path
      fill={cor}
      d="M58 118 C52 70 76 38 112 36 L106 22 L124 34 L132 18 L140 36 L158 26 L156 44 C178 54 190 80 182 118 C176 92 160 80 146 80 C128 88 104 90 84 80 C70 88 62 100 58 118 Z"
    />
  );
};

const Sobrancelhas: React.FC<{ emocao: Emocao; cor: string }> = ({ emocao, cor }) => {
  // [x1,y1,x2,y2] esquerda e direita
  const pos: Record<Emocao, [number, number, number, number][]> = {
    neutro: [[86, 102, 110, 100], [130, 100, 154, 102]],
    confuso: [[86, 96, 110, 104], [130, 94, 154, 88]],
    assustado: [[86, 92, 110, 86], [130, 86, 154, 92]],
    sono: [[86, 106, 110, 106], [130, 106, 154, 106]],
    focado: [[86, 98, 110, 106], [130, 106, 154, 98]],
    tenso: [[86, 96, 110, 104], [130, 104, 154, 96]],
  };
  return (
    <g stroke={cor} strokeWidth={6} strokeLinecap="round">
      {pos[emocao].map(([a, b, c, d], i) => (
        <line key={i} x1={a} y1={b} x2={c} y2={d} />
      ))}
    </g>
  );
};

const Boca: React.FC<{ emocao: Emocao; falando: number }> = ({ emocao, falando }) => {
  const cor = "#5A2A22";
  if (emocao === "assustado") return <ellipse cx={120} cy={164} rx={13} ry={16 + falando * 3} fill={cor} />;
  if (emocao === "sono") return <ellipse cx={120} cy={162} rx={12} ry={14} fill={cor} />;
  if (emocao === "confuso")
    return <path d="M104 164 Q110 158 116 164 T128 164 T138 162" fill="none" stroke={cor} strokeWidth={5} strokeLinecap="round" />;
  if (emocao === "tenso") return <rect x={104} y={158} width={32} height={10} rx={4} fill="#F7F3EE" stroke={cor} strokeWidth={3} />;
  if (falando > 0.05) return <ellipse cx={120} cy={162} rx={12} ry={3 + falando * 9} fill={cor} />;
  if (emocao === "focado") return <line x1={108} y1={162} x2={132} y2={162} stroke={cor} strokeWidth={5} strokeLinecap="round" />;
  return <path d="M106 158 Q120 168 134 158" fill="none" stroke={cor} strokeWidth={5} strokeLinecap="round" />;
};

export const Personagem: React.FC<{
  quem: QuemPersonagem;
  emocao?: Emocao;
  olhar?: number; // -1 esquerda .. 1 direita
  falando?: boolean;
  suor?: boolean;
  tamanho?: number; // largura em px
}> = ({ quem, emocao = "neutro", olhar = 0, falando = false, suor, tamanho = 380 }) => {
  const frame = useCurrentFrame();
  const e = ESTILO[quem];
  const t = frame + e.semente;
  const respira = Math.sin(t / 22) * 2.5;
  const ciclo = t % 95;
  const piscando = ciclo < 4 ? 0.12 : 1;
  const abertura = emocao === "sono" ? 0.35 : emocao === "assustado" ? 1.25 : 1;
  const boca = falando ? Math.abs(Math.sin(t * 0.9)) : 0;
  const tremor = emocao === "assustado" ? Math.sin(t * 2.7) * 1.5 : 0;
  const ox = olhar * 4;
  const mostraSuor = suor ?? (emocao === "assustado" || emocao === "tenso");

  return (
    <svg width={tamanho} height={tamanho * 1.25} viewBox="0 0 240 300" style={{ overflow: "visible" }}>
      <g transform={`translate(${tremor},${respira})`}>
        {/* tronco: camisa, gravata, dragonas */}
        <path d="M18 300 C18 238 58 212 120 212 C182 212 222 238 222 300 Z" fill="#F2F1EC" />
        <path d="M18 300 C18 260 30 240 50 228 L60 300 Z" fill="#D8D7D0" />
        <path d="M104 214 L120 240 L136 214 Z" fill="#E4E3DC" />
        <path d="M114 226 L126 226 L130 290 L120 300 L110 290 Z" fill="#1F2A44" />
        {[44, 168].map((x, i) => (
          <g key={i} transform={`translate(${x},228) rotate(${i ? 12 : -12})`}>
            <rect x={0} y={0} width={30} height={16} rx={3} fill="#1F2A44" />
            {Array.from({ length: e.listras }).map((_, k) => (
              <rect key={k} x={3 + k * 6.5} y={2} width={3.5} height={12} fill="#E7B84A" />
            ))}
          </g>
        ))}
        {/* pescoco e cabeca */}
        <rect x={102} y={170} width={36} height={50} rx={10} fill={e.sombra} />
        <circle cx={58} cy={126} r={12} fill={e.sombra} />
        <circle cx={182} cy={126} r={12} fill={e.sombra} />
        <ellipse cx={120} cy={120} rx={62} ry={68} fill={e.pele} />
        <path d="M120 52 C160 54 182 84 182 120 C182 160 158 186 120 188 C150 176 166 150 166 120 C166 88 150 64 120 52 Z" fill={e.sombra} opacity={0.35} />
        <Cabelo quem={quem} cor={e.cabelo} />
        {quem === "comandante" && (
          <g stroke={e.sombra} strokeWidth={2.5} fill="none" opacity={0.8}>
            <path d="M74 132 l-6 4" />
            <path d="M166 132 l6 4" />
            <path d="M100 150 Q120 158 140 150" />
          </g>
        )}
        {/* olhos */}
        {[98, 142].map((x) => (
          <g key={x} transform={`translate(${x},124) scale(1,${piscando * abertura}) translate(${-x},-124)`}>
            <ellipse cx={x} cy={124} rx={11} ry={12} fill="#FFFFFF" />
            <circle cx={x + ox} cy={125} r={6.5} fill="#1B1B1F" />
            <circle cx={x + ox + 2} cy={122} r={2} fill="#FFFFFF" />
          </g>
        ))}
        <Sobrancelhas emocao={emocao} cor={quem === "comandante" ? "#9EA3AB" : e.cabelo} />
        <path d="M120 128 Q114 144 122 146" fill="none" stroke={e.sombra} strokeWidth={4} strokeLinecap="round" />
        {quem === "comandante" && <path d="M100 152 Q120 144 140 152 Q130 158 120 154 Q110 158 100 152 Z" fill="#C3C7CE" />}
        <Boca emocao={emocao} falando={boca} />
        {/* headset */}
        <path d="M54 124 C52 44 188 44 186 124" fill="none" stroke="#17181C" strokeWidth={9} />
        <rect x={42} y={106} width={24} height={40} rx={10} fill="#17181C" />
        <rect x={174} y={106} width={24} height={40} rx={10} fill="#17181C" />
        <path d="M54 144 Q64 178 100 172" fill="none" stroke="#17181C" strokeWidth={4.5} />
        <circle cx={102} cy={171} r={5} fill="#2B2D33" />
        {mostraSuor && (
          <path d="M176 84 C172 94 170 100 176 104 C182 100 180 94 176 84 Z" fill="#8FD3FF" opacity={0.9}
            transform={`translate(0,${(t % 40) * 0.6})`} />
        )}
      </g>
    </svg>
  );
};
