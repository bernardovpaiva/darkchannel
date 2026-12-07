import React from "react";
import { AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE } from "../marca";

// Quando a camera hibrida (VideoCaso) esta no comando, a camera interna da cena so treme:
// o zoom fica fixo no minimo para o tremor nunca mostrar borda.
export const CameraExterna = React.createContext(false);

// Camera: zoom lento continuo + tremor opcional (intensidade em px).
export const Camera: React.FC<{ children: React.ReactNode; zoom?: [number, number]; dur: number; tremor?: number; origem?: string }> = ({
  children,
  zoom = [1, 1.08],
  dur,
  tremor = 0,
  origem = "50% 45%",
}) => {
  const frame = useCurrentFrame();
  const externa = React.useContext(CameraExterna);
  const z = externa ? 1 + (2.2 * tremor) / 1080 : interpolate(frame, [0, dur], zoom, { extrapolateRight: "clamp" });
  if (externa) origem = "50% 50%";
  const dx = tremor ? (random(`x${frame}`) - 0.5) * tremor * 2 : 0;
  const dy = tremor ? (random(`y${frame}`) - 0.5) * tremor * 2 : 0;
  return (
    <AbsoluteFill style={{ transform: `translate(${dx}px,${dy}px) scale(${z})`, transformOrigin: origem }}>{children}</AbsoluteFill>
  );
};

// Ceu noturno com nuvens em camadas, chuva e relampagos.
export const CeuNoite: React.FC<{ velocidade?: number; relampagos?: number[]; chuva?: boolean; subindo?: number }> = ({
  velocidade = 6,
  relampagos = [],
  chuva = true,
  subindo = 0,
}) => {
  const frame = useCurrentFrame();
  const flash = Math.max(0, ...relampagos.map((r) => (frame >= r && frame < r + 10 ? [1, 0.2, 0.9, 0.5, 0.3, 0.2, 0.1, 0.05, 0, 0][frame - r] : 0)));
  const nuvens = (camada: number, n: number, cor: string, tam: number, vel: number, yBase: number) =>
    Array.from({ length: n }).map((_, i) => {
      const x = ((random(`nx${camada}${i}`) * 1800 - frame * vel) % 1800 + 1800) % 1800 - 400;
      // subindo > 0: nuvens passam de baixo para cima (sensacao de queda)
      const y0 = yBase + random(`ny${camada}${i}`) * 2200 - frame * subindo * (camada + 1);
      const y = subindo ? ((y0 % 2200) + 2200) % 2200 - 300 : yBase + random(`ny${camada}${i}`) * 1500;
      return (
        <div key={`${camada}-${i}`} style={{ position: "absolute", left: x, top: y, width: tam, height: tam * 0.45, borderRadius: "50%",
          background: cor, filter: `blur(${18 + camada * 6}px)` }} />
      );
    });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#04060C 0%, #0B1220 55%, #121B2C 100%)", overflow: "hidden" }}>
      {Array.from({ length: 60 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: random(`sx${i}`) * 1080, top: random(`sy${i}`) * 700, width: 3, height: 3,
          borderRadius: 2, background: "#fff", opacity: 0.25 + 0.5 * Math.abs(Math.sin(frame / 20 + i)) }} />
      ))}
      {nuvens(0, 7, "#1B2638", 620, velocidade * 0.4, 100)}
      {nuvens(1, 6, "#233149", 520, velocidade * 0.8, 300)}
      {chuva && (
        <AbsoluteFill style={{ opacity: 0.35 }}>
          {Array.from({ length: 90 }).map((_, i) => {
            const x = random(`rx${i}`) * 1300 - 100;
            const y = ((random(`ry${i}`) * 2000 + frame * 55) % 2100) - 100;
            return <div key={i} style={{ position: "absolute", left: x - (y * 0.25), top: y, width: 2, height: 46, background: "#9DB4D6",
              transform: "rotate(14deg)" }} />;
          })}
        </AbsoluteFill>
      )}
      {flash > 0 && <AbsoluteFill style={{ background: "#DCE8FF", opacity: flash * 0.85 }} />}
    </AbsoluteFill>
  );
};

// Legenda "pop": ate 3 palavras por vez, grandes e centralizadas; *palavra* fica laranja.
export type PalavraTL = { t: string; ini: number; fim: number };
export const LegendaPop: React.FC<{ palavras: PalavraTL[]; topo?: number; max?: number }> = ({ palavras, topo = 1290, max = 3 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // marca destaques: tudo entre *...* (pode atravessar varias palavras)
  let ligado = false;
  const marcadas = palavras.map((p) => {
    if (p.t.startsWith("*")) ligado = true;
    const destaque = ligado;
    if (/\*[.,:!?…]*$/.test(p.t)) ligado = false;
    return { ...p, destaque, limpo: p.t.replace(/\*/g, "").replace(/[,.:…]+$/, "") };
  });
  // agrupa respeitando fim de frase
  const grupos: (typeof marcadas)[] = [];
  let atual: typeof marcadas = [];
  for (const p of marcadas) {
    atual.push(p);
    if (atual.length >= max || /[.!?…,:]\*?$/.test(p.t)) {
      grupos.push(atual);
      atual = [];
    }
  }
  if (atual.length) grupos.push(atual);
  if (!grupos.length || frame < grupos[0][0].ini) return null;
  let g = grupos[0];
  for (const x of grupos) if (frame >= x[0].ini) g = x;
  const s = spring({ frame: frame - g[0].ini, fps, config: { damping: 11, stiffness: 260 } });
  return (
    <div style={{ position: "absolute", top: topo, left: 50, right: 50, display: "flex", flexWrap: "wrap", justifyContent: "center",
      gap: "0 26px", transform: `scale(${interpolate(s, [0, 1], [0.55, 1])}) rotate(${interpolate(s, [0, 1], [-4, 0])}deg)` }}>
      {g.map((p, i) => (
        <span key={i} style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 124, lineHeight: 1.02, textTransform: "uppercase",
          color: p.destaque ? COR.laranja : "#FFFFFF", opacity: frame >= p.ini ? 1 : 0.35,
          WebkitTextStroke: "12px #000", paintOrder: "stroke fill", textShadow: "0 10px 30px rgba(0,0,0,0.7)" }}>
          {p.limpo}
        </span>
      ))}
    </div>
  );
};

// Etiqueta apontando para um personagem (ex.: "58 ANOS · 11 MIL HORAS").
export const Etiqueta: React.FC<{ texto: string; x: number; y: number; atraso?: number }> = ({ texto, x, y, atraso = 6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - atraso, fps, config: { damping: 13, stiffness: 200 } });
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-100%) scale(${s})`, transformOrigin: "50% 100%" }}>
      <div style={{ background: COR.laranja, color: COR.preto, fontFamily: FONTE.dados, fontWeight: 700, fontSize: 30, padding: "12px 20px",
        borderRadius: 10, whiteSpace: "nowrap", boxShadow: "0 12px 30px rgba(0,0,0,0.5)" }}>{texto}</div>
      <div style={{ width: 0, height: 0, margin: "0 auto", borderLeft: "14px solid transparent", borderRight: "14px solid transparent",
        borderTop: `16px solid ${COR.laranja}` }} />
    </div>
  );
};
