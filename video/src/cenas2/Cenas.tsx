import React from "react";
import { AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { COR, FONTE } from "../marca";
import { Aviao } from "../bonecos/Aviao";
import { Emocao, Personagem, QuemPersonagem } from "../bonecos/Personagem";
import { Camera, CeuNoite, Etiqueta } from "./comum";

// 1) Aviao cruzando a tempestade a noite.
export const CenaAviaoNoite: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, dur], [-120, 120]);
  const bob = Math.sin(frame / 12) * 10;
  return (
    <Camera dur={dur} zoom={[1.05, 1.18]}>
      <CeuNoite relampagos={[2, Math.round(dur * 0.62)]} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ transform: `translate(${x}px, ${bob - 120}px) rotate(-2deg)` }}>
          <Aviao largura={980} />
        </div>
      </AbsoluteFill>
    </Camera>
  );
};

// 2) O aviao empina e despenca; nuvens sobem, tela treme e fica vermelha.
export const CenaQueda: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], { extrapolateRight: "clamp" });
  const empina = interpolate(p, [0, 0.25], [0, -16], { extrapolateRight: "clamp" });
  const cai = interpolate(p, [0.2, 1], [0, 520], { easing: Easing.in(Easing.quad), extrapolateLeft: "clamp" });
  const vermelho = interpolate(p, [0.3, 1], [0, 0.35], { extrapolateLeft: "clamp" });
  return (
    <Camera dur={dur} zoom={[1.1, 1.25]} tremor={interpolate(p, [0.2, 1], [0, 14], { extrapolateLeft: "clamp" })}>
      <CeuNoite subindo={interpolate(p, [0, 1], [2, 26])} velocidade={2} relampagos={[Math.round(dur * 0.4)]} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ transform: `translate(0px, ${cai - 200}px) rotate(${empina}deg)` }}>
          <Aviao largura={900} />
        </div>
      </AbsoluteFill>
      {/* linhas de velocidade */}
      <AbsoluteFill style={{ opacity: interpolate(p, [0.3, 1], [0, 0.6], { extrapolateLeft: "clamp" }) }}>
        {Array.from({ length: 26 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: random(`lv${i}`) * 1080, top: ((random(`lt${i}`) * 2200 - frame * 60) % 2200 + 2200) % 2200 - 200,
            width: 3, height: 220, background: "linear-gradient(transparent, #fff)" }} />
        ))}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(229,50,45,0) 30%, rgba(229,50,45,${vermelho}) 100%)` }} />
    </Camera>
  );
};

// 3) Cabine vista de frente: pilotos nos assentos, comandante de pe ao fundo.
const POS: Record<QuemPersonagem, { x: number; y: number; tam: number }> = {
  copiloto1: { x: 285, y: 640, tam: 400 },
  copiloto2: { x: 795, y: 640, tam: 400 },
  comandante: { x: 540, y: 470, tam: 330 },
};

export type CabineProps = {
  dur: number;
  presentes: QuemPersonagem[];
  emocao?: Emocao;
  interrogacao?: boolean;
  alarme?: boolean | "estol";
  acao?: "comandante_sai" | "comandante_volta";
  contador?: { ate: number; sufixo?: string };
  baloes?: { quem: QuemPersonagem; texto: string; ini: number }[];
  foco?: QuemPersonagem;
  etiqueta?: { quem: QuemPersonagem; texto: string };
  continua?: boolean; // camera continua do bloco anterior: sem animacao de entrada
  alarmeEm?: number; // quadro em que o alarme dispara (sincronizado com a palavra); antes disso, cabine normal
};

export const CenaCabine: React.FC<CabineProps> = ({ dur, presentes, emocao = "neutro", interrogacao, alarme, acao, foco, etiqueta, contador, baloes = [], continua, alarmeEm }) => {
  const frame = useCurrentFrame();
  if (alarmeEm !== undefined && frame < alarmeEm) alarme = false;
  const { fps } = useVideoConfig();
  const pulso = alarme ? (Math.sin(frame / 3) + 1) / 2 : 0;
  const saida = acao === "comandante_sai" ? interpolate(frame, [dur * 0.45, dur * 0.95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : acao === "comandante_volta" ? interpolate(frame, [0, dur * 0.4], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) }) : 0;
  const estol = alarme === "estol";
  const zoomFoco: [number, number] = foco ? [1.0, 1.22] : alarme ? [1.08, 1.16] : [1.0, 1.07];
  const origem = foco ? `${POS[foco].x / 10.8}% 48%` : "50% 45%";

  const ordem: QuemPersonagem[] = ["comandante", "copiloto1", "copiloto2"];
  return (
    <Camera dur={dur} zoom={zoomFoco} origem={origem} tremor={alarme ? 6 : 0}>
      <AbsoluteFill style={{ background: "linear-gradient(#0C1018 0%, #151B26 60%, #0B0E14 100%)" }}>
        {/* painel de teto com luzes */}
        <div style={{ position: "absolute", top: 300, left: 140, right: 140, height: 110, borderRadius: 24, background: "#1C2330",
          border: "3px solid #2A3342", display: "grid", gridTemplateColumns: "repeat(14, 1fr)", gap: 10, padding: 22 }}>
          {Array.from({ length: 42 }).map((_, i) => {
            const cor = ["#FFB020", "#35E07A", "#8FD3FF", "#F2EFEA"][Math.floor(random(`pl${i}`) * 4)];
            const aceso = alarme ? (i % 3 === 0 ? pulso > 0.5 : true) : random(`pa${i}`) > 0.3;
            return <div key={i} style={{ borderRadius: 4, background: alarme && i % 3 === 0 ? COR.vermelho : cor, opacity: aceso ? 0.9 : 0.15 }} />;
          })}
        </div>
        {/* porta ao fundo */}
        <div style={{ position: "absolute", left: 420, top: 360, width: 240, height: 560, borderRadius: "16px 16px 0 0", background: "#0A0D13",
          border: "4px solid #262E3B", opacity: 0.9 }} />
        {/* encostos dos assentos */}
        {[POS.copiloto1.x, POS.copiloto2.x].map((x, i) => (
          <div key={i} style={{ position: "absolute", left: x - 190, top: 560, width: 380, height: 620, borderRadius: "90px 90px 30px 30px",
            background: "linear-gradient(#2A3140, #1A1F29)", border: "4px solid #333B4B" }} />
        ))}
        {/* personagens */}
        {ordem.filter((q) => presentes.includes(q)).map((q) => {
          const pos = POS[q];
          const ehComandante = q === "comandante";
          const dx = ehComandante ? saida * 760 : 0;
          const passo = ehComandante && saida > 0 && saida < 1 ? Math.abs(Math.sin(frame / 4)) * -14 : 0;
          const emo: Emocao = ehComandante && acao === "comandante_sai" ? (frame < dur * 0.45 ? "sono" : "neutro")
            : q === foco && !baloes.length && emocao === "neutro" ? "focado" : emocao;
          const falandoAgora = baloes.some((bl) => bl.quem === q && frame >= bl.ini && frame < bl.ini + 45);
          const apagado = foco && q !== foco ? 0.35 : 1;
          const entra = continua ? 1 : spring({ frame: frame - (q === "copiloto2" ? 3 : 0), fps, config: { damping: 200 } });
          return (
            <div key={q} style={{ position: "absolute", left: pos.x + dx, top: pos.y + passo, transform: `translate(-50%,0) scale(${0.96 + entra * 0.04})`,
              opacity: apagado * (ehComandante ? 1 - Math.max(0, saida - 0.85) * 6 : 1), filter: apagado < 1 ? "saturate(0.4)" : "none" }}>
              <Personagem quem={q} emocao={emo} tamanho={pos.tam} olhar={q === "copiloto1" ? 0.6 : q === "copiloto2" ? -0.6 : 0}
                falando={falandoAgora} suor={estol || emocao === "assustado"} />
              {interrogacao && (
                <Interrogacao atraso={q === "copiloto1" ? 4 : q === "copiloto2" ? 10 : 16} />
              )}
            </div>
          );
        })}
        {/* console em primeiro plano com telas */}
        <div style={{ position: "absolute", left: -40, right: -40, top: 1120, height: 300, background: "linear-gradient(#202734, #0D1117)",
          borderTop: "6px solid #2E3746", borderRadius: "60px 60px 0 0" }}>
          {[120, 330, 640, 850].map((x, i) => (
            <div key={i} style={{ position: "absolute", left: x, top: 40, width: 150, height: 110, borderRadius: 10, border: "3px solid #3A4456",
              background: alarme && i % 2 === 0 ? `rgba(229,50,45,${0.4 + pulso * 0.5})` : "#0B2A3A",
              boxShadow: alarme && i % 2 === 0 ? `0 0 40px rgba(229,50,45,${pulso})` : "0 0 24px rgba(80,180,255,0.25)" }} />
          ))}
        </div>
        {etiqueta && presentes.includes(etiqueta.quem) && (
          <Etiqueta texto={etiqueta.texto}
            x={Math.min(760, Math.max(320, POS[etiqueta.quem].x + (etiqueta.quem === "comandante" ? saida * 760 : 0)))}
            y={POS[etiqueta.quem].y - 10} />
        )}
        {alarme && (
          <>
            <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(229,50,45,${0.05 + pulso * 0.1}) 20%, rgba(229,50,45,${0.25 + pulso * 0.35}) 100%)` }} />
            <div style={{ position: "absolute", top: 380, left: 0, right: 0, textAlign: "center", opacity: pulso > 0.35 ? 1 : 0.25 }}>
              <span style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: estol ? 76 : 52, color: "#fff", background: COR.vermelho, padding: "12px 26px",
                borderRadius: 10, letterSpacing: 3 }}>{estol ? "STALL · STALL" : "PILOTO AUTOMÁTICO: OFF"}</span>
              {estol && <div style={{ marginTop: 14, fontFamily: FONTE.dados, fontWeight: 700, fontSize: 30, color: "#fff", letterSpacing: 3 }}>ALARME DE ESTOL</div>}
            </div>
          </>
        )}
        {contador && <Contador ate={contador.ate} sufixo={contador.sufixo ?? ""} dur={dur} />}
        {baloes.map((bl, i) => presentes.includes(bl.quem) && (
          <Balao key={i} texto={bl.texto} ini={bl.ini} x={Math.min(700, Math.max(380, POS[bl.quem].x))} y={POS[bl.quem].y - 40} />
        ))}
      </AbsoluteFill>
    </Camera>
  );
};

const Interrogacao: React.FC<{ atraso: number }> = ({ atraso }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - atraso, fps, config: { damping: 9, stiffness: 220 } });
  const flutua = Math.sin((frame + atraso * 5) / 8) * 8;
  return (
    <div style={{ position: "absolute", top: -70 + flutua, right: 10, transform: `scale(${s}) rotate(12deg)`, fontFamily: FONTE.titulo,
      fontWeight: 800, fontSize: 130, color: COR.laranja, WebkitTextStroke: "8px #000", paintOrder: "stroke fill" }}>?</div>
  );
};

// 4) Close no nariz do aviao: cristais de gelo atingem a sonda pitot e a velocidade mostrada despenca.
// marcos (quadros do bloco, vindos das palavras da narracao): gelo = gelo comeca a crescer, queda = velocidade do painel despenca.
type Marcos = Record<string, number>;
const quedaGelo = (dur: number, m: Marcos = {}) => m.queda ?? Math.round(dur * 0.55);
export const CenaGelo: React.FC<{ dur: number; velocidade_ini: number; velocidade_fim: number; marcos?: Marcos }> = ({ dur, marcos }) => {
  const frame = useCurrentFrame();
  const g0 = marcos?.gelo ?? Math.round(dur * 0.15);
  const gelo = interpolate(frame, [g0, Math.max(g0 + 1, quedaGelo(dur, marcos))], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const erro = frame > quedaGelo(dur, marcos) + 6;
  return (
    <Camera dur={dur} zoom={[1.0, 1.15]} origem="62% 42%" tremor={erro ? 4 : 1}>
      <CeuNoite chuva relampagos={[Math.round(dur * 0.3)]} velocidade={14} />
      {/* fuselagem (nariz) em close */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d="M-50 280 L760 280 Q1150 300 1180 640 Q1150 900 760 900 L-50 900 Z" fill="#B9C3D0" />
        <path d="M-50 760 L760 760 Q1080 760 1150 700 Q1120 880 760 900 L-50 900 Z" fill="#8E99A8" />
        <path d="M820 330 L990 380 L1040 470 L860 460 Z" fill="#1E2632" />
        {/* sonda pitot: haste + tubo apontado para a frente (direita) */}
        <rect x={560} y={900} width={34} height={120} rx={8} fill="#7F8896" />
        <rect x={520} y={1000} width={250} height={34} rx={14} fill="#A7B0BC" />
        <rect x={760} y={1006} width={16} height={22} rx={4} fill="#2A303A" />
        {/* gelo crescendo na ponta */}
        <g transform={`translate(770,1017) scale(${0.2 + gelo * 1.4})`} opacity={0.4 + gelo * 0.6}>
          <path d="M-20 -30 L10 -42 L30 -18 L46 -26 L40 6 L60 18 L28 30 L14 48 L-6 30 L-26 34 L-18 8 L-34 -6 Z" fill="#E6F6FF" stroke="#9FD8FF" strokeWidth={4} />
        </g>
        <line x1={600} y1={1110} x2={600} y2={1170} stroke={COR.laranja} strokeWidth={4} />
      </svg>
      <div style={{ position: "absolute", left: 470, top: 1170, fontFamily: FONTE.dados, fontWeight: 700, fontSize: 30, color: COR.laranja,
        letterSpacing: 2 }}>SONDA PITOT</div>
      {/* cristais de gelo vindo de frente */}
      <AbsoluteFill>
        {Array.from({ length: 70 }).map((_, i) => {
          const y = 920 + (random(`gy${i}`) - 0.5) * 260;
          const x = ((random(`gx${i}`) * 1400 - frame * (28 + random(`gv${i}`) * 20)) % 1400 + 1400) % 1400 - 100;
          const t = 10 + random(`gs${i}`) * 14;
          return <div key={i} style={{ position: "absolute", left: x, top: y, width: t, height: t, background: "#EAF8FF",
            transform: "rotate(45deg)", boxShadow: "0 0 12px #9FD8FF", opacity: 0.85 }} />;
        })}
      </AbsoluteFill>
    </Camera>
  );
};

// Painel de velocidade fora da camera (nao sofre zoom nem tremor).
export const CenaGeloCompleta: React.FC<{ dur: number; velocidade_ini: number; velocidade_fim: number; marcos?: Marcos }> = (props) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, props.dur], [0, 1], { extrapolateRight: "clamp" });
  const { fps } = useVideoConfig();
  const q = quedaGelo(props.dur, props.marcos);
  const vel = Math.round(interpolate(frame, [q, q + 24], [props.velocidade_ini, props.velocidade_fim], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const erro = frame > q + 6;
  // contraste causa x efeito: o aviao segue normal enquanto o painel mostra a queda
  const real = props.marcos?.normal;
  const sReal = real === undefined ? 0 : spring({ frame: frame - real, fps, config: { damping: 13, stiffness: 200 } });
  void p;
  return (
    <AbsoluteFill>
      <CenaGelo {...props} />
      <div style={{ position: "absolute", left: 70, top: 240, padding: "20px 28px", borderRadius: 16, background: "rgba(10,10,11,0.88)",
        border: `4px solid ${erro ? COR.vermelho : "#3A4456"}` }}>
        <div style={{ fontFamily: FONTE.dados, fontSize: 28, color: COR.cinza, letterSpacing: 3 }}>VELOCIDADE NO PAINEL</div>
        <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 150, lineHeight: 1, color: erro ? COR.vermelho : "#35E07A" }}>
          {vel}<span style={{ fontSize: 56 }}> NÓS</span>
        </div>
        {erro && frame % 10 < 6 && (
          <div style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: 30, color: COR.vermelho, letterSpacing: 3 }}>LEITURA INVÁLIDA</div>
        )}
      </div>
      {real !== undefined && (
        <div style={{ position: "absolute", left: 640, top: 240, padding: "20px 26px", borderRadius: 16, background: "rgba(10,10,11,0.88)",
          border: "4px solid #35E07A", transform: `scale(${sReal})`, transformOrigin: "50% 0%" }}>
          <div style={{ fontFamily: FONTE.dados, fontSize: 28, color: COR.cinza, letterSpacing: 3 }}>VELOCIDADE REAL</div>
          <div style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 84, lineHeight: 1.1, color: "#35E07A" }}>NORMAL ✓</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// Contador grande (ex.: segundos de alarme) que corre ate o valor final durante a cena.
const Contador: React.FC<{ ate: number; sufixo: string; dur: number }> = ({ ate, sufixo, dur }) => {
  const frame = useCurrentFrame();
  const v = Math.round(interpolate(frame, [4, dur * 0.85], [0, ate], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return (
    <div style={{ position: "absolute", top: 880, left: 0, right: 0, textAlign: "center", fontFamily: FONTE.titulo, fontWeight: 800,
      fontSize: 260, lineHeight: 1, color: "#fff", WebkitTextStroke: "14px #000", paintOrder: "stroke fill",
      textShadow: `0 0 60px rgba(229,50,45,0.9)` }}>
      {v}<span style={{ fontSize: 130, color: COR.vermelho }}>{sufixo}</span>
    </div>
  );
};

// Balao de fala de um piloto (frase da cabine, traducao livre do relatorio).
const Balao: React.FC<{ texto: string; ini: number; x: number; y: number }> = ({ texto, ini, x, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - ini, fps, config: { damping: 12, stiffness: 220 } });
  if (frame < ini) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-100%) scale(${s})`, transformOrigin: "50% 100%", width: 620 }}>
      <div style={{ background: "#fff", color: COR.preto, fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 64, lineHeight: 1.05,
        textTransform: "uppercase", padding: "24px 30px", borderRadius: 28, textAlign: "center", border: "6px solid #000",
        boxShadow: "0 14px 40px rgba(0,0,0,0.6)" }}>
        "{texto}"
        <div style={{ fontFamily: FONTE.dados, fontWeight: 700, fontSize: 22, color: COR.cinza, letterSpacing: 2, marginTop: 8,
          textTransform: "none" }}>tradução livre · relatório BEA</div>
      </div>
      <div style={{ width: 0, height: 0, margin: "0 auto", borderLeft: "26px solid transparent", borderRight: "26px solid transparent",
        borderTop: "34px solid #000" }} />
    </div>
  );
};
