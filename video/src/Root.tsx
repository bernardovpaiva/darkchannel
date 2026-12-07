import React from "react";
import { Composition, Still } from "remotion";
import { VIDEO } from "./marca";
import { distribuir } from "./componentes/Legenda";
import { Gancho } from "./cenas/Gancho";
import { CadeiaFalhas } from "./cenas/CadeiaFalhas";
import { Cabine } from "./cenas/Cabine";
import { Grafico } from "./cenas/Grafico";
import { Encerramento } from "./cenas/Encerramento";
import { Montagem } from "./cenas/Montagem";
import { VideoCaso, Timeline } from "./VideoCaso";

const TIMELINE_VAZIA: Timeline = {
  caso: "", numero: "000", titulo: "", fonte: "", fps: 30, duracao: 300, audio: "", blocos: [],
};

const base = { width: VIDEO.largura, height: VIDEO.altura, fps: VIDEO.fps, durationInFrames: 150 };

// Conteudo das previas: SO para avaliar layout. Fatos e textos definitivos vem da etapa de pesquisa.
const CENAS = {
  gancho: {
    previa: true,
    caso: "CASO 001 · VOO AF447",
    data: "01.06.2009",
    fichas: ["RIO → PARIS", "AIRBUS A330", "228 A BORDO"],
    legenda: distribuir("Não houve explosão. Nem falha de motor.", 40, 9),
  },
  cadeia: {
    previa: true,
    atual: 2,
    elos: [
      { titulo: "Gelo nos sensores", detalhe: "Medição de velocidade falha" },
      { titulo: "Piloto automático desliga", detalhe: "Tripulação assume no manual" },
      { titulo: "Nariz para cima", detalhe: "O avião perde sustentação" },
      { titulo: "Alarme sem resposta", detalhe: "A situação não é reconhecida" },
      { titulo: "Queda no oceano", detalhe: "Sem chance de recuperação" },
    ],
  },
  cabine: {
    previa: true,
    falas: [
      { quem: "ALARME", texto: "[piloto automático desligado]", tipo: "alarme" as const, ini: 5 },
      { quem: "PILOTO 1", texto: "Estou com os comandos.", tipo: "piloto" as const, ini: 45 },
      { quem: "PILOTO 2", texto: "Perdemos as velocidades.", tipo: "piloto" as const, ini: 80 },
      { quem: "ALARME", texto: "STALL · STALL", tipo: "alarme" as const, ini: 115 },
    ],
  },
  grafico: {
    previa: true,
    titulo: "ALTITUDE",
    unidade: "PÉS · CURVA ILUSTRATIVA",
    destaque: "IMPACTO",
    formatoX: "tempo" as const,
    pontos: [
      { x: 0, y: 35000 }, { x: 30, y: 36500 }, { x: 60, y: 38000 }, { x: 90, y: 37000 },
      { x: 130, y: 30000 }, { x: 180, y: 19000 }, { x: 230, y: 8000 }, { x: 265, y: 0 },
    ],
  },
  encerramento: { previa: true, licao: "UM SENSOR FALHOU. MAS FOI A CONFUSÃO QUE DERRUBOU O AVIÃO." },
};

export const RemotionRoot: React.FC = () => (
  <>

    <Composition id="Gancho" component={Gancho} {...base} defaultProps={CENAS.gancho} />
    <Composition id="CadeiaFalhas" component={CadeiaFalhas} {...base} defaultProps={CENAS.cadeia} />
    <Composition id="Cabine" component={Cabine} {...base} defaultProps={CENAS.cabine} />
    <Composition id="Grafico" component={Grafico} {...base} defaultProps={CENAS.grafico} />
    <Composition id="Encerramento" component={Encerramento} {...base} defaultProps={CENAS.encerramento} />
    <Composition id="Montagem" component={Montagem} {...base} durationInFrames={750} defaultProps={{ cenas: CENAS }} />

    {/* Video final de um caso: renderize com --props=public/casos/<caso>/timeline.json */}
    <Composition
      id="VideoCaso"
      component={VideoCaso}
      width={VIDEO.largura}
      height={VIDEO.altura}
      fps={VIDEO.fps}
      durationInFrames={300}
      defaultProps={TIMELINE_VAZIA}
      calculateMetadata={({ props }) => ({ durationInFrames: props.duracao, fps: props.fps })}
    />
  </>
);
