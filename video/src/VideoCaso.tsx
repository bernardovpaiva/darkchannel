import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import SUJEITOS from "./cenas2/sujeitos.json";
import { Palavra } from "./componentes/Legenda";
import { LegendaFluxo } from "./componentes/LegendaFluxo";
import { SeloCTA } from "./componentes/SeloCTA";
import { Manchete } from "./cenas/Manchete";
import { Gancho } from "./cenas/Gancho";
import { Numero } from "./cenas/Numero";
import { Cabine, Fala } from "./cenas/Cabine";
import { Grafico } from "./cenas/Grafico";
import { CadeiaFalhas } from "./cenas/CadeiaFalhas";
import { Encerramento } from "./cenas/Encerramento";
import { InicioBloco } from "./componentes/Fundo";
import { CenaAviaoNoite, CenaCabine, CenaGeloCompleta, CenaQueda } from "./cenas2/Cenas";
import { CameraExterna, LegendaPop } from "./cenas2/comum";
import { CenaAltitude, CenaBusca, CenaCTA, CenaCalendario, CenaDespenca, CenaEstol, CenaImpacto, CenaManche, CenaParadoxo, CenaPergunta,
  CenaSilencio, CenaSondas } from "./cenas2/Cenas3";
import { Simbolo } from "./componentes/Logo";
import { FONTE, MARCA } from "./marca";

type FalaTL = {
  voz: "narrador" | "cabine";
  texto: string;
  ini: number;
  fim: number;
  palavras: Palavra[];
  tela?: { quem?: string; texto?: string; tipo?: "piloto" | "alarme" } | null;
};
type Sfx = { som: string; em?: number; na?: string; vol?: number; dur?: number };
type CamKey = { f: number; d: number; s: number; x: number; y: number };
type Cam = { s0: number; x0: number; y0: number; drift: number; keys: CamKey[]; continua: boolean };
type BlocoTL = { id: string; cena: any; cta?: string | null; ini: number; fim: number; falas: FalaTL[]; sfx?: Sfx[]; cam?: Cam;
  marcos_q?: Record<string, number> };
export type Timeline = {
  estilo?: "v1" | "v2";
  caso: string;
  numero: string;
  titulo: string;
  fonte: string;
  fps: number;
  duracao: number;
  audio: string;
  blocos: BlocoTL[];
  zonas?: boolean;
  camera?: "hibrida";
};

// Camera hibrida: mesma conta de tools/camera.py (estado). Ease = Beta(3,4), pico de velocidade em 40%.
const ease = (u: number) => {
  u = Math.min(1, Math.max(0, u));
  const c = [1, 6, 15, 20, 15, 6, 1];
  let r = 0;
  for (let j = 3; j <= 6; j++) r += c[j] * Math.pow(u, j) * Math.pow(1 - u, 6 - j);
  return r;
};
const estadoCam = (cam: Cam, f: number) => {
  let s = cam.s0, x = cam.x0, y = cam.y0;
  for (const k of cam.keys) {
    if (f < k.f) break;
    const u = ease((f - k.f) / Math.max(1, k.d));
    s += (k.s - s) * u; x += (k.x - x) * u; y += (k.y - y) * u;
  }
  return { s: s * (1 + (cam.drift * f) / 30), x, y };
};
const [AX, AY] = SUJEITOS._area.ancora;
const CameraHibrida: React.FC<{ cam: Cam; children: React.ReactNode }> = ({ cam, children }) => {
  const frame = useCurrentFrame();
  const { s, x, y } = estadoCam(cam, frame);
  return (
    <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${AX - s * x}px, ${AY - s * y}px) scale(${s})` }}>
      <CameraExterna.Provider value={true}>{children}</CameraExterna.Provider>
    </AbsoluteFill>
  );
};

const relativas = (palavras: Palavra[], base: number) => palavras.map((p) => ({ ...p, ini: p.ini - base, fim: p.fim - base }));

const CenaBloco: React.FC<{ b: BlocoTL; tl: Timeline; dur: number }> = ({ b, tl, dur }) => {
  const frame = useCurrentFrame();
  const zonas = tl.zonas;
  const c = b.cena;
  // legenda: so a narracao que nao esta escrita na propria cena
  const narracao = b.falas.filter((f) => f.voz === "narrador" && !f.tela).flatMap((f) => relativas(f.palavras, b.ini));

  if (tl.estilo === "v2") return <CenaBlocoV2 b={b} dur={dur} />;

  let cena: React.ReactNode = null;
  let legenda = true;
  switch (c.tipo) {
    case "manchete":
      legenda = false;
      cena = <Manchete caso={`CASO ${tl.numero} · ${tl.titulo.toUpperCase()}`} palavras={narracao} zonas={zonas} />;
      break;
    case "gancho":
      cena = <Gancho caso={c.caso} data={c.data} fichas={c.fichas} legenda={[]} zonas={zonas} />;
      break;
    case "numero":
      cena = <Numero rotulo={c.rotulo} valor={c.valor} detalhe={c.detalhe} zonas={zonas} />;
      break;
    case "cabine": {
      const falas: Fala[] = b.falas
        .filter((f) => f.tela)
        .map((f) => ({
          quem: f.tela?.quem ?? "CABINE",
          texto: f.tela?.texto ?? f.texto,
          tipo: f.tela?.tipo ?? "piloto",
          ini: f.ini - b.ini,
        }));
      cena = <Cabine falas={falas} aviso="TRADUÇÃO LIVRE · RELATÓRIO BEA" zonas={zonas} />;
      break;
    }
    case "grafico":
      cena = (
        <Grafico titulo={c.titulo} unidade={c.unidade} pontos={c.pontos} formatoX={c.formatoX} destaque={c.destaque}
          duracao={Math.round(dur * 0.8)} zonas={zonas} />
      );
      break;
    case "cadeia": {
      const intervalo = Math.max(8, Math.round((dur * 0.55) / c.elos.length));
      const atual = Math.min(c.elos.length - 1, Math.floor(frame / intervalo));
      cena = <CadeiaFalhas elos={c.elos} atual={atual} intervalo={intervalo} zonas={zonas} />;
      break;
    }
    case "encerramento":
      legenda = false;
      cena = <Encerramento licao={c.licao} pergunta={c.pergunta} zonas={zonas} />;
      break;
  }

  // corte de entrada: flash curto + leve zoom
  const entrada = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  const flash = interpolate(frame, [0, 2, 7], [0.55, 0.25, 0], { extrapolateRight: "clamp" });
  const ctaDur = b.cta && b.falas.length ? b.falas[0].fim - b.ini + 12 : 0;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: entrada, transform: `scale(${interpolate(entrada, [0, 1], [1.035, 1])})` }}>
        {cena}
        {legenda && narracao.length > 0 && <LegendaFluxo palavras={narracao} topo={c.tipo === "cadeia" ? 1215 : 1180} />}
        {b.cta && <SeloCTA tipo={b.cta} duracao={ctaDur} />}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#FF5A1F", opacity: flash, mixBlendMode: "screen", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

// Estilo v2: cenas animadas com bonequinhos, legenda pop e efeitos sonoros.
const CenaBlocoV2: React.FC<{ b: BlocoTL; dur: number }> = ({ b, dur }) => {
  const frame = useCurrentFrame();
  const c = b.cena;
  // narrador vira legenda pop; fala da cabine vira balao sobre o personagem
  const palavras = b.falas.filter((f) => f.voz === "narrador").flatMap((f) => relativas(f.palavras, b.ini));
  const baloes = b.falas.filter((f) => f.voz === "cabine" && f.tela?.quem)
    .map((f) => ({ quem: f.tela!.quem as any, texto: f.texto.replace(/\*/g, ""), ini: f.ini - b.ini }));
  // marcos: {"nome": "palavra"} no roteiro -> quadro (no bloco) em que a palavra comeca; a cena sincroniza efeitos com a fala
  const limpa = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
  const naPalavra = (alvo: string) => {
    const w = b.falas.flatMap((f) => f.palavras).find((p) => limpa(p.t).startsWith(limpa(alvo)));
    return w ? w.ini - b.ini : undefined;
  };
  // tools/camera.py ja resolve palavra -> quadro (marcos_q e sfx.em); o calculo aqui e so reserva
  const marcos: Record<string, number> = { ...(b.marcos_q ?? {}) };
  for (const [nome, alvo] of Object.entries((c.marcos ?? {}) as Record<string, string>)) {
    const f = naPalavra(alvo);
    if (f !== undefined && marcos[nome] === undefined) marcos[nome] = f;
  }
  let cena: React.ReactNode = null;
  switch (c.tipo) {
    case "aviao_noite":
      cena = <CenaAviaoNoite dur={dur} />;
      break;
    case "aviao_queda":
      cena = <CenaQueda dur={dur} />;
      break;
    case "cabine":
      cena = <CenaCabine dur={dur} presentes={c.presentes} emocao={c.emocao} interrogacao={c.interrogacao} alarme={c.alarme}
        acao={c.acao} foco={c.foco} etiqueta={c.etiqueta} contador={c.contador} baloes={baloes} continua={b.cam?.continua} alarmeEm={marcos.alarme} />;
      break;
    case "manche": cena = <CenaManche dur={dur} />; break;
    case "altitude": cena = <CenaAltitude dur={dur} de={c.de} ate={c.ate} />; break;
    case "estol": cena = <CenaEstol dur={dur} />; break;
    case "cta": cena = <CenaCTA dur={dur} />; break;
    case "paradoxo": cena = <CenaParadoxo dur={dur} fase={c.fase} />; break;
    case "despenca": cena = <CenaDespenca dur={dur} />; break;
    case "impacto": cena = <CenaImpacto dur={dur} />; break;
    case "silencio": cena = <CenaSilencio dur={dur} texto={c.texto} />; break;
    case "busca": cena = <CenaBusca dur={dur} />; break;
    case "calendario": cena = <CenaCalendario dur={dur} />; break;
    case "sondas": cena = <CenaSondas dur={dur} />; break;
    case "pergunta": cena = <CenaPergunta dur={dur} />; break;
    case "gelo_sensor":
      cena = <CenaGeloCompleta dur={dur} velocidade_ini={c.velocidade_ini} velocidade_fim={c.velocidade_fim} marcos={marcos} />;
      break;
  }
  // corte de entrada: chicote lateral rapido
  // camera hibrida no mesmo lugar: sem corte, a camera so continua viajando
  const e = b.cam?.continua ? 0 : interpolate(frame, [0, 5], [1, 0], { extrapolateRight: "clamp" });
  if (b.cam) cena = <CameraHibrida cam={b.cam}>{cena}</CameraHibrida>;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateX(${e * 140}px) scale(${1 + e * 0.06})`, filter: e > 0.05 ? `blur(${e * 10}px)` : "none" }}>
        {cena}
      </AbsoluteFill>
      <LegendaPop palavras={palavras} />
      <div style={{ position: "absolute", top: 150, left: 60, display: "flex", alignItems: "center", gap: 12, opacity: 0.85 }}>
        <Simbolo tamanho={44} />
        <span style={{ fontFamily: FONTE.titulo, fontWeight: 800, fontSize: 34, color: "#fff", letterSpacing: 1 }}>{MARCA.nome}</span>
      </div>
      {(b.sfx ?? []).map((s, i) => (
        <Sequence key={i} from={s.em !== undefined ? Math.round(s.em * 30) : s.na ? naPalavra(s.na) ?? 0 : 0} durationInFrames={s.dur ? Math.round(s.dur * 30) : undefined}>
          <Audio src={staticFile(`sfx/${s.som}.wav`)} volume={s.vol ?? 0.8} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

export const VideoCaso: React.FC<Timeline> = (tl) => (
  <AbsoluteFill style={{ background: "#0A0A0B" }}>
    {tl.audio && <Audio src={staticFile(tl.audio)} />}
    {tl.blocos.map((b, i) => {
      const fim = i === tl.blocos.length - 1 ? tl.duracao : tl.blocos[i + 1].ini;
      const dur = Math.max(1, fim - b.ini);
      return (
        <Sequence key={b.id} from={b.ini} durationInFrames={dur}>
          <InicioBloco.Provider value={b.ini}>
            <CenaBloco b={b} tl={tl} dur={dur} />
          </InicioBloco.Provider>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);
