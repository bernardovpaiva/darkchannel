// Identidade visual (tema padrao: troque a vontade) — tokens unicos usados por todas as cenas.
import { loadFont as carregarBarlow } from "@remotion/google-fonts/BarlowCondensed";
import { loadFont as carregarMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as carregarInter } from "@remotion/google-fonts/Inter";

const barlow = carregarBarlow("normal", { weights: ["600", "800"], subsets: ["latin", "latin-ext"] });
const mono = carregarMono("normal", { weights: ["400", "700"], subsets: ["latin", "latin-ext"] });
const inter = carregarInter("normal", { weights: ["400", "600"], subsets: ["latin", "latin-ext"] });

export const FONTE = {
  titulo: barlow.fontFamily, // manchetes, numeros grandes, legendas
  dados: mono.fontFamily, // rotulos tecnicos, horarios, transcricoes
  texto: inter.fontFamily, // textos de apoio
};

export const COR = {
  preto: "#0A0A0B", // fundo
  grafite: "#141518", // cartoes
  grafite2: "#1E2024", // cartoes elevados
  linha: "#33363C", // bordas
  grade: "rgba(255,255,255,0.045)", // grade do fundo
  laranja: "#FF5A1F", // cor da marca (laranja de sinalizacao das caixas-pretas)
  laranjaEscuro: "#B93A0B",
  ambar: "#FFB020", // alertas de cautela (como no painel)
  vermelho: "#E5322D", // momento do acidente / alarmes
  branco: "#F2EFEA", // texto principal
  cinza: "#9A9EA6", // texto secundario
};

// Nome e assinatura do perfil: o motor so le daqui (troque para o seu perfil).
export const MARCA = {
  nome: "SEU PERFIL",
  slogan: "SEU SLOGAN AQUI",
  handle: "@seu.perfil",
};

export const VIDEO = { largura: 1080, altura: 1920, fps: 30 };

// Zonas que a interface do TikTok cobre (aprox.). Conteudo importante fica fora delas.
export const ZONA_SEGURA = { topo: 150, base: 1480, esquerda: 60, direita: 940 };
