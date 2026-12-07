import React from "react";
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COR, FONTE, MARCA } from "../marca";
import { Aviao } from "../bonecos/Aviao";
import { Personagem } from "../bonecos/Personagem";
import { Simbolo } from "../componentes/Logo";
import { Camera, CeuNoite, Etiqueta } from "./comum";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const fmt = (n: number) => Math.round(n).toLocaleString("pt-BR");

// Mostrador de dado (altitude, velocidade...) no estilo do painel.
const Mostrador: React.FC<{ rotulo: string; valor: string; unidade?: string; cor?: string; x: number; y: number; pisca?: boolean; nota?: string }> = ({
  rotulo, valor, unidade, cor = "#35E07A", x, y, pisca, nota,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: x, top: y, padding: "18px 26px", borderRadius: 16, background: "rgba(10,10,11,0.88)",
      border: `4px solid ${cor === "#35E07A" ? "#3A4456" : cor}` }}>
      <div style={{ fontFamily: FONTE.dados, fontSize: 26, color: COR.cinza, letterSpacing: 3 }}>{rotulo}</div>
      <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 112, lineHeight: 1, color: cor, opacity: pisca && frame % 10 >= 6 ? 0.35 : 1 }}>
        {valor}{unidade && <span style={{ fontSize: 44 }}> {unidade}</span>}
      </div>
      {nota && <div style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: 26, color: cor, letterSpacing: 2 }}>{nota}</div>}
    </div>
  );
};

const FundoCabine: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #1A2230 0%, #0B0E14 75%)" }} />
);

// Close do manche lateral sendo puxado + indicador de atitude com o nariz subindo.
export const CenaManche: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const puxa = interpolate(frame, [dur * 0.12, dur * 0.45], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) });
  const ang = -24 * puxa;
  const pitch = interpolate(frame, [dur * 0.35, dur * 0.95], [0, 1], cl);
  return (
    <Camera dur={dur} zoom={[1.0, 1.1]} origem="50% 60%">
      <FundoCabine />
      {/* indicador de atitude */}
      <div style={{ position: "absolute", left: 540 - 210, top: 250, width: 420, height: 420, borderRadius: "50%", overflow: "hidden",
        border: "10px solid #2E3746", boxShadow: "0 0 50px rgba(0,0,0,0.6)" }}>
        <div style={{ position: "absolute", left: -200, right: -200, top: -400 + pitch * 150, height: 1220,
          background: "linear-gradient(#2F7BD6 0%, #4F9BEA 50%, #8A5A2B 50%, #6B4320 100%)" }} />
        <div style={{ position: "absolute", left: 210 - 120, top: 200, width: 240, height: 12, background: COR.ambar, borderRadius: 6 }} />
        <div style={{ position: "absolute", left: 210 - 10, top: 196, width: 20, height: 20, borderRadius: 10, background: "#FFB020" }} />
      </div>
      <div style={{ position: "absolute", top: 690, left: 0, right: 0, textAlign: "center", fontFamily: FONTE.dados, fontWeight: 700, fontSize: 36,
        color: "#fff", letterSpacing: 4, opacity: pitch > 0.05 ? 1 : 0 }}>
        NARIZ <span style={{ color: COR.laranja }}>▲ SUBINDO</span>
      </div>
      {/* manche (vista lateral) */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <rect x={340} y={1150} width={400} height={90} rx={20} fill="#1C2330" stroke="#2E3746" strokeWidth={6} />
        <g transform={`rotate(${ang} 540 1160)`}>
          <rect x={522} y={900} width={36} height={270} rx={14} fill="#3A4250" />
          <path d="M490 820 Q540 770 600 812 L612 930 Q560 960 500 930 Z" fill="#20262F" stroke="#3A4456" strokeWidth={5} />
          <circle cx={572} cy={812} r={12} fill={COR.vermelho} />
          {/* mao */}
          <path d="M478 860 Q470 820 520 828 L600 846 Q626 856 618 884 L610 930 Q560 950 498 928 Q470 900 478 860 Z" fill="#F1C7A3" stroke="#D9A47C" strokeWidth={4} />
          <path d="M470 900 L380 1010 L440 1040 L510 930 Z" fill="#2B3A55" />
        </g>
      </svg>
      {/* seta "puxa" */}
      <div style={{ position: "absolute", left: 160, top: 860, opacity: puxa, transform: `translateX(${(1 - puxa) * 60}px)`,
        fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 96, color: COR.laranja, WebkitTextStroke: "8px #000", paintOrder: "stroke fill" }}>
        ◀ PUXA
      </div>
    </Camera>
  );
};

// Aviao subindo com nariz alto: altitude aumenta, velocidade cai.
export const CenaAltitude: React.FC<{ dur: number; de: number; ate: number }> = ({ dur, de, ate }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], cl);
  const alt = interpolate(p, [0.05, 0.75], [de, ate], cl);
  const bob = Math.sin(frame / 10) * 8;
  return (
    <AbsoluteFill>
      <Camera dur={dur} zoom={[1.05, 1.15]} tremor={interpolate(p, [0.5, 1], [0, 5], cl)}>
        <CeuNoite subindo={-5} velocidade={3} chuva={false} />
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <div style={{ transform: `translate(0px, ${80 + bob - p * 120}px) rotate(${-14 - p * 4}deg)` }}>
            <Aviao largura={900} />
          </div>
        </AbsoluteFill>
      </Camera>
      <Mostrador rotulo="ALTITUDE" valor={fmt(alt)} unidade="PÉS" x={60} y={240} cor={p > 0.6 ? COR.ambar : "#35E07A"} />
      <Mostrador rotulo="VELOCIDADE REAL" valor="▼" x={640} y={240} cor={p > 0.45 ? COR.vermelho : COR.ambar} pisca={p > 0.45} nota="CAINDO" />
    </AbsoluteFill>
  );
};

// Perfil da asa: com angulo alto o ar descola do extradorso e a sustentacao some.
export const CenaEstol: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], cl);
  const ang = interpolate(p, [0, 0.5], [-4, -20], { ...cl, easing: Easing.inOut(Easing.quad) });
  const descola = interpolate(p, [0.3, 0.6], [0, 1], cl);
  const sust = interpolate(p, [0.2, 0.65], [1, 0.12], cl);
  const estol = p > 0.85;
  const s = spring({ frame: frame - Math.round(dur * 0.85), fps: 30, config: { damping: 10, stiffness: 200 } });
  const cx = 540, cy = 860;
  return (
    <Camera dur={dur} zoom={[1, 1.06]} tremor={estol ? 7 : 0}>
      <AbsoluteFill style={{ background: "linear-gradient(#0E1626, #0A0D14)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {/* linhas de ar */}
        {Array.from({ length: 9 }).map((_, i) => {
          const y = cy - 260 + i * 65;
          const acima = y < cy;
          const dx = (frame * 18) % 80;
          const turbul = acima ? descola : 0;
          const pts = Array.from({ length: 24 }).map((_, k) => {
            const x = -40 + k * 50;
            const atras = x > cx - 60;
            const onda = atras ? Math.sin((k + frame / 3 + i) * 1.3) * 40 * turbul + (acima ? (x - cx) * 0.25 * turbul : 0) : 0;
            const desvio = !atras && Math.abs(y - cy) < 200 ? (acima ? -1 : 1) * (200 - Math.abs(y - cy)) * 0.25 * Math.max(0, 1 - Math.abs(x - cx) / 400) : 0;
            return `${x},${y + onda + desvio}`;
          });
          return <polyline key={i} points={pts.join(" ")} fill="none" stroke={acima && descola > 0.4 ? "#FF8A5B" : "#8FD3FF"} strokeWidth={5}
            strokeDasharray="40 40" strokeDashoffset={-dx} opacity={0.75} />;
        })}
        {/* redemoinhos atras da asa */}
        {descola > 0.2 && Array.from({ length: 6 }).map((_, i) => {
          const x = cx + 80 + ((i * 90 + frame * 6) % 520);
          const y = cy - 120 - random(`v${i}`) * 140;
          return <circle key={i} cx={x} cy={y} r={24 + random(`r${i}`) * 26} fill="none" stroke="#FF8A5B" strokeWidth={5}
            strokeDasharray="60 30" transform={`rotate(${frame * 14} ${x} ${y})`} opacity={descola} />;
        })}
        {/* perfil da asa */}
        <g transform={`rotate(${ang} ${cx} ${cy})`}>
          <path d={`M${cx - 330} ${cy} Q${cx - 320} ${cy - 90} ${cx - 120} ${cy - 92} Q${cx + 160} ${cy - 80} ${cx + 340} ${cy + 6} Q${cx + 100} ${cy + 30} ${cx - 200} ${cy + 36} Q${cx - 330} ${cy + 34} ${cx - 330} ${cy} Z`}
            fill="#C9D1DC" stroke="#F2EFEA" strokeWidth={6} />
        </g>
        {/* seta de sustentacao */}
        <g opacity={0.95}>
          <line x1={cx - 60} y1={cy - 120} x2={cx - 60} y2={cy - 120 - 300 * sust} stroke={sust > 0.5 ? "#35E07A" : COR.vermelho} strokeWidth={22} />
          <path d={`M${cx - 100} ${cy - 110 - 300 * sust} L${cx - 60} ${cy - 170 - 300 * sust} L${cx - 20} ${cy - 110 - 300 * sust} Z`}
            fill={sust > 0.5 ? "#35E07A" : COR.vermelho} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 600, top: cy - 160 - 300 * sust, fontFamily: FONTE.dados, fontWeight: 700, fontSize: 32,
        color: sust > 0.5 ? "#35E07A" : COR.vermelho, letterSpacing: 3 }}>SUSTENTAÇÃO</div>
      <div style={{ position: "absolute", top: 1060, left: 0, right: 0, textAlign: "center", fontFamily: FONTE.dados, fontSize: 30, color: COR.cinza,
        letterSpacing: 3 }}>PERFIL DA ASA · AR PASSANDO</div>
      {estol && (
        <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", transform: `scale(${s}) rotate(-6deg)` }}>
          <span style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 170, color: "#fff", background: COR.vermelho, padding: "0 40px",
            borderRadius: 18, border: "8px solid #000" }}>ESTOL</span>
        </div>
      )}
    </Camera>
  );
};

// Chamada para seguir o perfil (unica acao).
export const CenaCTA: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame, fps, config: { damping: 12, stiffness: 160 } });
  const toque = Math.round(dur * 0.42);
  const seguindo = frame >= toque;
  const t = spring({ frame: frame - toque, fps, config: { damping: 9, stiffness: 260 } });
  const dedoY = interpolate(frame, [toque - 14, toque, toque + 8], [180, 0, 30], cl);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #3A1A0C 0%, #0A0A0B 70%)" }}>
      <AbsoluteFill style={{ opacity: 0.25 }}>
        <CeuNoite chuva={false} velocidade={2} />
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 26,
        transform: `scale(${entra})` }}>
        <Simbolo tamanho={260} />
        <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 100, color: "#fff", letterSpacing: 2 }}>{MARCA.nome}</div>
        <div style={{ fontFamily: FONTE.dados, fontSize: 30, color: COR.cinza, letterSpacing: 3 }}>{MARCA.slogan}</div>
      </div>
      <div style={{ position: "absolute", top: 960, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ transform: `scale(${seguindo ? 1 + (1 - t) * 0.25 : entra})`, background: seguindo ? "#2A2F38" : COR.laranja,
          color: seguindo ? "#fff" : COR.preto, fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 78, padding: "18px 70px", borderRadius: 100,
          border: "6px solid #000", boxShadow: seguindo ? "none" : `0 0 ${40 + Math.sin(frame / 4) * 20}px rgba(255,90,31,0.7)` }}>
          {seguindo ? "SEGUINDO ✓" : "+ SEGUIR"}
        </div>
      </div>
      {/* dedo tocando */}
      <div style={{ position: "absolute", left: 600, top: 1010 + dedoY, opacity: frame > toque - 16 && frame < toque + 30 ? 1 : 0 }}>
        <svg width={120} height={160} viewBox="0 0 120 160">
          <path d="M40 10 Q52 0 62 10 L64 70 L96 74 Q114 78 110 100 L100 150 L36 150 L20 96 Q16 80 34 84 L40 90 Z" fill="#F2EFEA" stroke="#000" strokeWidth={6} />
        </svg>
      </div>
      {seguindo && (
        <div style={{ position: "absolute", left: 540 - 160 * t, top: 1010 - 160 * t, width: 320 * t, height: 320 * t, borderRadius: "50%",
          border: `6px solid ${COR.laranja}`, opacity: 1 - t }} />
      )}
    </AbsoluteFill>
  );
};

// Alto-falante (desenhado) com ou sem ondas.
const AltoFalante: React.FC<{ mudo: boolean; tam?: number }> = ({ mudo, tam = 300 }) => {
  const frame = useCurrentFrame();
  return (
    <svg width={tam} height={tam} viewBox="0 0 200 200">
      <path d="M30 75 L70 75 L115 35 L115 165 L70 125 L30 125 Z" fill={mudo ? "#5A606B" : "#F2EFEA"} stroke="#000" strokeWidth={6} />
      {!mudo && [0, 1, 2].map((i) => (
        <path key={i} d={`M${135 + i * 18} ${70 - i * 14} Q${160 + i * 22} 100 ${135 + i * 18} ${130 + i * 14}`} fill="none" stroke={COR.vermelho}
          strokeWidth={10} strokeLinecap="round" opacity={(frame / 4 + i) % 3 < 2 ? 1 : 0.3} />
      ))}
      {mudo && <line x1={20} y1={180} x2={180} y2={20} stroke={COR.vermelho} strokeWidth={14} strokeLinecap="round" />}
    </svg>
  );
};

// O paradoxo do alarme: fase 1 o alarme se cala com a velocidade baixa; fase 2 volta quando o nariz baixa.
export const CenaParadoxo: React.FC<{ dur: number; fase: 1 | 2 }> = ({ dur, fase }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], cl);
  const corte = fase === 1 ? 0.88 : 0.77;
  const mudo = fase === 1 ? p >= corte : p < corte;
  const pitch = fase === 1 ? -16 : interpolate(p, [0.05, 0.4], [-16, -3], { ...cl, easing: Easing.inOut(Easing.quad) });
  const vel = fase === 1 ? interpolate(p, [0.05, 0.8], [180, 60], cl) : interpolate(p, [0.4, 0.75], [60, 140], cl);
  const valida = fase === 1 ? p < 0.82 : p >= 0.7;
  const pulso = !mudo ? (Math.sin(frame / 3) + 1) / 2 : 0;
  return (
    <Camera dur={dur} zoom={[1.0, 1.06]} tremor={!mudo ? 4 : 0}>
      <AbsoluteFill style={{ background: mudo ? "#07090D" : `radial-gradient(ellipse at center, #1A0C0C 30%, rgba(229,50,45,${0.25 + pulso * 0.3}) 100%)` }} />
      {/* aviao pequeno mostrando a atitude */}
      <div style={{ position: "absolute", left: 90, top: 300, transform: `rotate(${pitch}deg)` }}>
        <Aviao largura={460} />
      </div>
      <div style={{ position: "absolute", left: 90, top: 470, fontFamily: FONTE.dados, fontWeight: 700, fontSize: 30, letterSpacing: 3,
        color: fase === 2 && p > 0.3 ? "#35E07A" : COR.ambar }}>
        {fase === 2 && p > 0.3 ? "NARIZ ▼ ABAIXA" : "NARIZ ▲ PRA CIMA"}
      </div>
      <Mostrador rotulo="VELOCIDADE" valor={valida ? fmt(vel) : "---"} unidade={valida ? "NÓS" : undefined} x={620} y={290}
        cor={valida ? (fase === 2 ? "#35E07A" : COR.ambar) : COR.vermelho} pisca={!valida} nota={valida ? "VÁLIDA" : "DESCARTADA"} />
      {/* alarme */}
      <div style={{ position: "absolute", top: 640, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <AltoFalante mudo={mudo} tam={340} />
        <div style={{ marginTop: 10, fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 110, color: mudo ? "#5A606B" : "#fff",
          WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>
          {mudo ? "SILÊNCIO" : "STALL · STALL"}
        </div>
        {fase === 1 && mudo && (
          <div style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: 32, color: COR.vermelho, letterSpacing: 3 }}>MAS O ESTOL CONTINUA</div>
        )}
      </div>
    </Camera>
  );
};

// Queda de barriga: nariz para cima, altimetro despencando.
export const CenaDespenca: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], cl);
  const alt = interpolate(p, [0, 1], [35000, 4000], { easing: Easing.in(Easing.quad) });
  const vermelho = interpolate(p, [0, 1], [0.15, 0.45]);
  return (
    <AbsoluteFill>
      <Camera dur={dur} zoom={[1.1, 1.22]} tremor={interpolate(p, [0, 1], [6, 14])}>
        <CeuNoite subindo={30} velocidade={1} relampagos={[Math.round(dur * 0.3)]} />
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <div style={{ transform: `translate(${Math.sin(frame / 6) * 20}px, 60px) rotate(${-16 + Math.sin(frame / 5) * 3}deg)` }}>
            <Aviao largura={880} />
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ opacity: 0.6 }}>
          {Array.from({ length: 30 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: random(`dv${i}`) * 1080, top: ((random(`dt${i}`) * 2200 - frame * 90) % 2200 + 2200) % 2200 - 200,
              width: 3, height: 260, background: "linear-gradient(transparent, #fff)" }} />
          ))}
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(229,50,45,0) 30%, rgba(229,50,45,${vermelho}) 100%)` }} />
      </Camera>
      <Mostrador rotulo="ALTITUDE" valor={fmt(alt)} unidade="PÉS" x={60} y={240} cor={COR.vermelho} />
      <Mostrador rotulo="DESCIDA" valor="−10.912" unidade="PÉS/MIN" x={60} y={460} cor={COR.vermelho} pisca nota="ÚLTIMO VALOR REGISTRADO" />
      <Etiqueta texto="NARIZ PRA CIMA ▲" x={700} y={800} atraso={Math.round(dur * 0.45)} />
    </AbsoluteFill>
  );
};

// Mar a noite.
const Mar: React.FC<{ nivel: number }> = ({ nivel }) => {
  const frame = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <rect x={0} y={nivel} width={1080} height={1920 - nivel} fill="#06182A" />
      {Array.from({ length: 8 }).map((_, i) => {
        const y = nivel + i * (40 + i * 18);
        const d = Array.from({ length: 28 }).map((_, k) => `${k * 40 - 20},${y + Math.sin(k * 0.8 + frame / 6 + i) * (6 + i * 2)}`).join(" ");
        return <polyline key={i} points={d} fill="none" stroke="#1E4D7A" strokeWidth={4 + i} opacity={0.7 - i * 0.06} />;
      })}
    </svg>
  );
};

// Impacto no oceano: aviao cai de barriga, flash, espuma, escuridao + tempo total.
export const CenaImpacto: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hit = Math.round(Math.min(dur * 0.22, 24));
  const y = interpolate(frame, [0, hit], [-500, 640], { ...cl, easing: Easing.in(Easing.quad) });
  const pos = frame - hit;
  const flash = pos >= 0 ? interpolate(pos, [0, 3, 14], [1, 0.9, 0], cl) : 0;
  const escuro = interpolate(pos, [10, 40], [0, 0.82], cl);
  const s = spring({ frame: pos - 12, fps, config: { damping: 12, stiffness: 180 } });
  return (
    <Camera dur={dur} zoom={[1.08, 1.0]} tremor={pos >= 0 && pos < 20 ? 22 : 0}>
      <CeuNoite chuva relampagos={[]} velocidade={2} />
      <Mar nivel={1000} />
      {pos < 4 && (
        <div style={{ position: "absolute", left: 100, top: y, transform: "rotate(-16deg)" }}>
          <Aviao largura={880} />
        </div>
      )}
      {pos >= 0 && Array.from({ length: 50 }).map((_, i) => {
        const a = -Math.PI * (0.1 + random(`ea${i}`) * 0.8);
        const v = 20 + random(`ev${i}`) * 40;
        const x = 540 + Math.cos(a) * v * pos;
        const yy = 1000 + Math.sin(a) * v * pos + 1.2 * pos * pos;
        return <div key={i} style={{ position: "absolute", left: x, top: yy, width: 16, height: 16, borderRadius: 8, background: "#DCEBFF",
          opacity: interpolate(pos, [0, 30], [1, 0], cl) }} />;
      })}
      <AbsoluteFill style={{ background: "#000", opacity: escuro }} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      {pos > 12 && (
        <div style={{ position: "absolute", top: 520, left: 0, right: 0, textAlign: "center", transform: `scale(${s})` }}>
          <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 230, lineHeight: 1, color: "#fff" }}>
            4<span style={{ fontSize: 110, color: COR.laranja }}>MIN</span> 23<span style={{ fontSize: 110, color: COR.laranja }}>S</span>
          </div>
          <div style={{ fontFamily: FONTE.dados, fontSize: 32, color: COR.cinza, letterSpacing: 3, marginTop: 10 }}>DO PILOTO AUTOMÁTICO AO IMPACTO</div>
        </div>
      )}
    </Camera>
  );
};

// Silencio no radio: frequencia reta, nenhuma mensagem.
export const CenaSilencio: React.FC<{ dur: number; texto?: string }> = ({ dur, texto = "NENHUM PEDIDO DE SOCORRO" }) => {
  const frame = useCurrentFrame();
  const letras = Math.floor(interpolate(frame, [6, Math.max(8, dur * 0.6)], [0, texto.length], cl));
  return (
    <AbsoluteFill style={{ background: "#050607" }}>
      <div style={{ position: "absolute", top: 420, left: 90, right: 90, height: 360, borderRadius: 20, border: "4px solid #262C36", background: "#0A0E12",
        overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 20, left: 26, fontFamily: FONTE.dados, fontSize: 26, color: COR.cinza, letterSpacing: 3 }}>RÁDIO · MENSAGENS DE EMERGÊNCIA</div>
        <svg width={900} height={360} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 10 }).map((_, i) => <line key={i} x1={i * 100} y1={60} x2={i * 100} y2={360} stroke="#141A22" strokeWidth={2} />)}
          <polyline fill="none" stroke="#35E07A" strokeWidth={5}
            points={Array.from({ length: 91 }).map((_, k) => `${k * 10},${210 + (random(`ru${k}-${Math.floor(frame / 2)}`) - 0.5) * 6}`).join(" ")} />
        </svg>
        <div style={{ position: "absolute", right: 30, bottom: 20, fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 90, color: COR.vermelho }}>0</div>
      </div>
      <div style={{ position: "absolute", top: 860, left: 60, right: 60, textAlign: "center", fontFamily: FONTE.dados, fontWeight: 700, fontSize: 48,
        color: "#fff", letterSpacing: 4 }}>
        {texto.slice(0, letras)}<span style={{ opacity: frame % 16 < 8 ? 1 : 0 }}>▌</span>
      </div>
    </AbsoluteFill>
  );
};

// Busca no fundo do mar: robo submarino ilumina a caixa-preta.
export const CenaBusca: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [0, dur], [0, 1], cl);
  const rx = interpolate(p, [0, 0.45], [-300, 330], { ...cl, easing: Easing.out(Easing.quad) });
  const acha = p > 0.42;
  const s = spring({ frame: frame - Math.round(dur * 0.42), fps, config: { damping: 12 } });
  const prof = Math.round(interpolate(p, [0, 0.4], [3700, 3900], cl) / 10) * 10;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#03121E 0%, #010508 100%)", overflow: "hidden" }}>
      {Array.from({ length: 70 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: (random(`ms${i}`) * 1080 + Math.sin(frame / 20 + i) * 10),
          top: ((random(`mt${i}`) * 2000 + frame * (1 + random(`mv${i}`) * 2)) % 2000) - 40, width: 4, height: 4, borderRadius: 2,
          background: "#9FB7C9", opacity: 0.35 }} />
      ))}
      {/* fundo do mar */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d="M0 1130 Q200 1090 420 1120 Q700 1160 1080 1100 L1080 1920 L0 1920 Z" fill="#141A1F" />
        <path d="M0 1160 Q300 1130 560 1170 Q800 1200 1080 1150" fill="none" stroke="#20282F" strokeWidth={8} />
      </svg>
      {/* cone de luz */}
      <div style={{ position: "absolute", left: rx + 120, top: 760, width: 520, height: 420, background: "linear-gradient(160deg, rgba(255,240,190,0.35), rgba(255,240,190,0))",
        clipPath: "polygon(0 0, 30% 0, 100% 100%, 20% 100%)" }} />
      {/* caixa-preta (laranja) */}
      <div style={{ position: "absolute", left: 640, top: 1080, width: 170, height: 90, borderRadius: 12, background: COR.laranja, border: "5px solid #000",
        transform: "rotate(-8deg)", boxShadow: acha ? `0 0 ${50 + Math.sin(frame / 4) * 20}px rgba(255,90,31,0.9)` : "none", opacity: acha ? 1 : 0.35 }}>
        <div style={{ position: "absolute", inset: 14, borderTop: "6px solid #000", borderBottom: "6px solid #000" }} />
      </div>
      {acha && <Etiqueta texto="CAIXA-PRETA" x={725} y={1060} atraso={Math.round(dur * 0.45)} />}
      {/* robo submarino */}
      <svg width={300} height={200} viewBox="0 0 300 200" style={{ position: "absolute", left: rx, top: 660 + Math.sin(frame / 12) * 10 }}>
        <rect x={40} y={40} width={200} height={110} rx={18} fill="#F2C230" stroke="#000" strokeWidth={6} />
        <rect x={60} y={150} width={160} height={20} rx={6} fill="#3A4250" />
        <circle cx={240} cy={110} r={22} fill="#FFF3C4" stroke="#000" strokeWidth={5} />
        <rect x={10} y={70} width={34} height={50} rx={8} fill="#3A4250" />
        <path d="M200 160 L230 190 M215 160 L260 185" stroke="#3A4250" strokeWidth={8} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", top: 260, left: 60, background: COR.laranja, color: COR.preto, fontFamily: FONTE.titulo, fontWeight: 800,
        fontSize: 64, padding: "6px 24px", borderRadius: 12 }}>23 MESES DEPOIS</div>
      <div style={{ position: "absolute", top: 380, left: 60, fontFamily: FONTE.dados, fontSize: 26, color: COR.cinza, letterSpacing: 3 }}>PROFUNDIDADE</div>
      <div style={{ position: "absolute", top: 410, left: 60, fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 120, color: "#8FD3FF",
        transform: `scale(${acha ? 1 + (1 - s) * 0.2 : 1})`, transformOrigin: "0 50%" }}>{fmt(prof)} M</div>
    </AbsoluteFill>
  );
};

// Calendario: 30/05 primeiro aviao modificado -> 01/06 acidente.
const Folha: React.FC<{ dia: string; mes: string; rotulo: string; cor: string; escala: number }> = ({ dia, mes, rotulo, cor, escala }) => (
  <div style={{ width: 380, transform: `scale(${escala})`, transformOrigin: "50% 100%" }}>
    <div style={{ background: cor, borderRadius: "22px 22px 0 0", padding: "14px 0", textAlign: "center", fontFamily: FONTE.titulo, fontWeight: 800,
      fontSize: 56, color: "#fff", border: "6px solid #000", borderBottom: "none" }}>{mes}</div>
    <div style={{ background: "#F2EFEA", borderRadius: "0 0 22px 22px", textAlign: "center", border: "6px solid #000", paddingBottom: 20 }}>
      <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 230, lineHeight: 1.05, color: COR.preto }}>{dia}</div>
      <div style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: 26, color: COR.preto, letterSpacing: 1, padding: "0 16px" }}>{rotulo}</div>
    </div>
  </div>
);

export const CenaCalendario: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame: frame - 4, fps, config: { damping: 12, stiffness: 180 } });
  const t2 = Math.round(dur * 0.83);
  const b = spring({ frame: frame - t2, fps, config: { damping: 8, stiffness: 260 } });
  const seta = interpolate(frame, [t2 - 18, t2 - 4], [0, 1], cl);
  return (
    <Camera dur={dur} zoom={[1, 1.08]} tremor={frame >= t2 && frame < t2 + 10 ? 12 : 0}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #1C2330 0%, #0A0A0B 75%)" }} />
      <div style={{ position: "absolute", top: 275, left: 0, right: 0, textAlign: "center", fontFamily: FONTE.dados, fontWeight: 700, fontSize: 32,
        color: COR.cinza, letterSpacing: 3 }}>TROCA DOS SENSORES DE VELOCIDADE</div>
      <div style={{ position: "absolute", top: 330, left: 70 }}>
        <Folha dia="30" mes="MAI 2009" rotulo="1º AVIÃO COM SENSOR NOVO" cor="#1F8F4E" escala={a} />
      </div>
      <div style={{ position: "absolute", top: 830, left: 400, width: 280, textAlign: "center", opacity: seta }}>
        <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 70, color: COR.laranja }}>2 DIAS ▶</div>
      </div>
      <div style={{ position: "absolute", top: 380, left: 630, transform: "rotate(4deg)" }}>
        {frame >= t2 && <Folha dia="01" mes="JUN 2009" rotulo="O ACIDENTE" cor={COR.vermelho} escala={b} />}
      </div>
    </Camera>
  );
};

// Sonda nova x sonda antiga; o aviao do acidente ainda tinha a antiga.
const Sonda: React.FC<{ cor: string }> = ({ cor }) => (
  <svg width={360} height={160} viewBox="0 0 360 160">
    <rect x={60} y={20} width={40} height={110} rx={10} fill="#7F8896" />
    <rect x={20} y={110} width={320} height={40} rx={18} fill="#A7B0BC" stroke={cor} strokeWidth={6} />
    <rect x={330} y={116} width={18} height={28} rx={5} fill="#2A303A" />
  </svg>
);

export const CenaSondas: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame, fps, config: { damping: 14 } });
  const marca = spring({ frame: frame - Math.round(dur * 0.4), fps, config: { damping: 10, stiffness: 220 } });
  const coluna = (titulo: string, codigo: string, cor: string, x: number, apagada: boolean) => (
    <div style={{ position: "absolute", left: x, top: 420, width: 440, display: "flex", flexDirection: "column", alignItems: "center", gap: 18,
      opacity: apagada ? 0.4 + 0.6 * (1 - marca) : 1, transform: `translateY(${(1 - a) * 80}px)` }}>
      <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 80, color: cor }}>{titulo}</div>
      <Sonda cor={cor} />
      <div style={{ fontFamily: FONTE.dados, fontSize: 28, color: COR.cinza, letterSpacing: 2 }}>{codigo}</div>
    </div>
  );
  return (
    <Camera dur={dur} zoom={[1, 1.08]} origem="72% 45%">
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #1C2330 0%, #0A0A0B 75%)" }} />
      {coluna("NOVA", "MODELO C16195BA", "#35E07A", 40, true)}
      {coluna("ANTIGA", "MODELO C16195AA", COR.vermelho, 600, false)}
      <div style={{ position: "absolute", left: 590, top: 380, width: 460, height: 420, borderRadius: "50%", border: `10px solid ${COR.vermelho}`,
        transform: `scale(${marca}) rotate(-8deg)`, opacity: marca }} />
      <div style={{ position: "absolute", left: 600, top: 860, width: 440, display: "flex", flexDirection: "column", alignItems: "center", opacity: marca }}>
        <Aviao largura={400} />
        <div style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: 30, color: "#fff", letterSpacing: 3, marginTop: 14 }}>O AVIÃO DO ACIDENTE</div>
      </div>
    </Camera>
  );
};

// Pergunta final: humano x maquina, e volta para a abertura (loop).
export const CenaPergunta: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame, fps, config: { damping: 12 } });
  const b = spring({ frame: frame - 10, fps, config: { damping: 12 } });
  const vs = spring({ frame: frame - 18, fps, config: { damping: 8, stiffness: 240 } });
  const loop = interpolate(frame, [dur - 12, dur], [0, 1], cl);
  const pulso = (Math.sin(frame / 5) + 1) / 2;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(90deg, #13202E 0%, #13202E 50%, #2A1210 50%, #2A1210 100%)" }} />
      <div style={{ position: "absolute", left: 0, width: 540, top: 330, display: "flex", flexDirection: "column", alignItems: "center",
        transform: `translateX(${(1 - a) * -300}px)` }}>
        <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 96, color: "#8FD3FF" }}>HUMANO</div>
        <Personagem quem="copiloto2" emocao="confuso" tamanho={380} />
      </div>
      <div style={{ position: "absolute", left: 540, width: 540, top: 330, display: "flex", flexDirection: "column", alignItems: "center",
        transform: `translateX(${(1 - b) * 300}px)` }}>
        <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 96, color: "#FF8A5B" }}>MÁQUINA</div>
        {/* tela de cabine com alerta */}
        <svg width={360} height={420} viewBox="0 0 360 420" style={{ marginTop: 20 }}>
          <rect x={20} y={20} width={320} height={300} rx={24} fill="#0B2A3A" stroke="#3A4456" strokeWidth={10} />
          <path d="M180 80 L270 250 L90 250 Z" fill="none" stroke={COR.ambar} strokeWidth={14} strokeLinejoin="round" opacity={0.5 + pulso * 0.5} />
          <rect x={172} y={140} width={16} height={60} rx={6} fill={COR.ambar} />
          <circle cx={180} cy={224} r={9} fill={COR.ambar} />
          <rect x={120} y={320} width={120} height={60} fill="#2A3140" />
          <rect x={70} y={370} width={220} height={30} rx={10} fill="#2A3140" />
        </svg>
      </div>
      <div style={{ position: "absolute", top: 640, left: 0, right: 0, textAlign: "center", transform: `scale(${vs})` }}>
        <span style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 120, color: COR.preto, background: COR.laranja, padding: "0 30px",
          borderRadius: 20, border: "8px solid #000" }}>?</span>
      </div>
      <div style={{ position: "absolute", top: 1120, left: 0, right: 0, textAlign: "center", fontFamily: FONTE.dados, fontWeight: 700, fontSize: 40,
        color: "#fff", letterSpacing: 4, opacity: 0.6 + pulso * 0.4 }}>COMENTA AQUI ▼</div>
      {/* ponte para o inicio do video (loop) */}
      {loop > 0 && (
        <AbsoluteFill style={{ opacity: loop }}>
          <CeuNoite relampagos={[]} />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
            <div style={{ transform: "translate(-120px, -120px) rotate(-2deg) scale(1.05)" }}><Aviao largura={980} /></div>
          </AbsoluteFill>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
