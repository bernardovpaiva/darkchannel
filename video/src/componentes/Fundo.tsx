import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE, MARCA, ZONA_SEGURA } from "../marca";

const Canto: React.FC<{ estilo: React.CSSProperties }> = ({ estilo }) => (
  <div style={{ position: "absolute", width: 44, height: 44, borderColor: COR.laranja, borderStyle: "solid", ...estilo }} />
);

// Deslocamento do bloco atual no video inteiro, para o relogio do canto correr continuo.
export const InicioBloco = React.createContext(0);

const relogio = (frame: number, fps: number) => {
  const s = Math.floor(frame / fps);
  const f = frame % fps;
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
};

export const Fundo: React.FC<{
  children?: React.ReactNode;
  rotulo?: string;
  previa?: boolean;
  zonas?: boolean;
}> = ({ children, rotulo = MARCA.nome, previa = false, zonas = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const global = frame + React.useContext(InicioBloco);
  const piscando = Math.floor(global / 15) % 2 === 0;

  return (
    <AbsoluteFill style={{ backgroundColor: COR.preto, overflow: "hidden" }}>
      {/* grade tecnica */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${COR.grade} 1px, transparent 1px), linear-gradient(90deg, ${COR.grade} 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />
      {/* brilho laranja sutil + vinheta */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 38%, rgba(255,90,31,0.10) 0%, rgba(0,0,0,0) 55%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.8) 100%)" }} />

      {children}

      {/* granulado de filme */}
      <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "screen", pointerEvents: "none" }}>
        <svg width="100%" height="100%">
          <filter id="granulado">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 24} />
          </filter>
          <rect width="100%" height="100%" filter="url(#granulado)" />
        </svg>
      </AbsoluteFill>

      {/* moldura HUD */}
      <Canto estilo={{ top: 40, left: 40, borderWidth: "4px 0 0 4px" }} />
      <Canto estilo={{ top: 40, right: 40, borderWidth: "4px 4px 0 0" }} />
      <Canto estilo={{ bottom: 40, left: 40, borderWidth: "0 0 4px 4px" }} />
      <Canto estilo={{ bottom: 40, right: 40, borderWidth: "0 4px 4px 0" }} />
      <div
        style={{
          position: "absolute",
          top: ZONA_SEGURA.topo - 30,
          left: ZONA_SEGURA.esquerda,
          right: 1080 - ZONA_SEGURA.direita,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: FONTE.dados,
          fontSize: 26,
          letterSpacing: 3,
          color: COR.cinza,
        }}
      >
        <span>
          <span style={{ color: COR.vermelho, opacity: piscando ? 1 : 0.25 }}>●</span> REC · {rotulo}
        </span>
        <span>{relogio(global, fps)}</span>
      </div>

      {previa && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            padding: "10px 0",
            background: COR.ambar,
            color: COR.preto,
            textAlign: "center",
            fontFamily: FONTE.dados,
            fontWeight: 700,
            fontSize: 24,
            letterSpacing: 2,
          }}
        >
          PRÉVIA DE LAYOUT · DADOS ILUSTRATIVOS
        </div>
      )}

      {zonas && <ZonasTikTok />}
    </AbsoluteFill>
  );
};

// Sobreposicao para conferir o que a interface do TikTok cobre (so para revisao).
const ZonasTikTok: React.FC = () => {
  const hachura = "repeating-linear-gradient(45deg, rgba(229,50,45,0.35) 0 12px, rgba(229,50,45,0.12) 12px 24px)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 130, background: hachura }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 1920 - ZONA_SEGURA.base, background: hachura }} />
      <div style={{ position: "absolute", top: 780, bottom: 1920 - ZONA_SEGURA.base, right: 0, width: 1080 - ZONA_SEGURA.direita, background: hachura }} />
    </AbsoluteFill>
  );
};
