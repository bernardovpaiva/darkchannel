// Folha de contato: um quadro no fim de cada movimento de camera (e um no meio dos blocos sem movimento).
// Uso (dentro de video/): node tools/folha.mjs <caso> [escala=0.3]
// Saida: out/folha_<caso>/NN_bloco_quadro.png + lista.json (o Python monta a grade com rotulos).
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";

const caso = process.argv[2] ?? "af447v3";
const escala = Number(process.argv[3] ?? 0.3);
const tl = JSON.parse(fs.readFileSync(`public/casos/${caso}/timeline.json`, "utf8"));
const saida = path.resolve(`out/folha_${caso}`);
fs.rmSync(saida, { recursive: true, force: true });
fs.mkdirSync(saida, { recursive: true });

const alvos = [];
tl.blocos.forEach((b, i) => {
  const fim = i === tl.blocos.length - 1 ? tl.duracao : tl.blocos[i + 1].ini;
  const keys = b.cam?.keys ?? [];
  if (!keys.length) alvos.push({ bloco: b.id, f: b.ini + Math.floor((fim - b.ini) / 2), rot: "meio" });
  for (const k of keys) alvos.push({ bloco: b.id, f: b.ini + Math.min(k.f + k.d, fim - b.ini - 1), rot: `${k.plano}:${k.sujeito}` });
});

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "VideoCaso", inputProps: tl });
let n = 0;
for (const a of alvos) {
  const arq = path.join(saida, `${String(n++).padStart(2, "0")}_${a.bloco}_${a.f}.png`);
  await renderStill({ composition, serveUrl, output: arq, frame: a.f, inputProps: tl, scale: escala });
  a.arq = arq;
  process.stdout.write(".");
}
fs.writeFileSync(path.join(saida, "lista.json"), JSON.stringify(alvos, null, 1));
console.log(`\n${alvos.length} quadros em ${saida}`);
