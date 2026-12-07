"""Checagens automaticas antes do render (inspirado nos "gates" do Animated Shorts Kit).

Le a timeline do caso e o audio, e reprova o que da para medir:
  AUDIO     master ~ -14 LUFS; trilha 10-15 dB abaixo da voz; ritmo da narracao; pausas longas
  GANCHO    primeira frase do narrador termina entre 1,7 e 5 s
  FINAL     o video acaba logo depois da ultima palavra (bom para o loop)
  LEGENDA   cada grupo de 1-3 palavras fica na tela tempo suficiente para ler
  SFX       nenhum efeito comeca depois do fim do proprio bloco
  CAMERA    movimentos de 0,5-1,1 s sem sobreposicao, terminam antes do corte, pico perto da palavra;
            o sujeito enquadrado fica na tela, com o rosto acima da legenda e fora da coluna de botoes do TikTok;
            nunca aparece borda da cena.
O que a checagem NAO ve (estetica, coisa tapando coisa dentro da cena) vai para a folha de contato (tools/folha.mjs).

Uso: python tools/checar.py <caso>      (sai com codigo 1 se houver FALHA)
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg

sys.path.insert(0, str(Path(__file__).parent))
import camera as C  # noqa: E402

RAIZ = C.RAIZ
FF = imageio_ffmpeg.get_ffmpeg_exe()
FPS = 30
res: list[tuple[str, str, str]] = []


def ok(g, msg): res.append(("ok", g, msg))
def aviso(g, msg): res.append(("AVISO", g, msg))
def falha(g, msg): res.append(("FALHA", g, msg))


def lufs(arq: Path) -> float:
    r = subprocess.run([FF, "-hide_banner", "-nostats", "-i", str(arq), "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])


def grupos_legenda(palavras):
    """Mesmo agrupamento da LegendaPop (comum.tsx): ate 3 palavras, quebra em pontuacao."""
    gs, atual = [], []
    for p in palavras:
        atual.append(p)
        if len(atual) >= 3 or re.search(r"[.!?…,:]\*?$", p["t"]):
            gs.append(atual)
            atual = []
    if atual:
        gs.append(atual)
    return gs


def main(caso: str) -> None:
    tl = json.loads((RAIZ / "video" / "public" / "casos" / caso / "timeline.json").read_text(encoding="utf-8"))
    blocos = tl["blocos"]
    narr = [(p, f) for b in blocos for f in b["falas"] if f["voz"] == "narrador" for p in f["palavras"]]
    todas = [p for b in blocos for f in b["falas"] for p in f["palavras"]]

    # AUDIO
    master = lufs(RAIZ / "video" / "public" / tl["audio"])
    (ok if abs(master + 14) <= 1 else falha)("AUDIO", f"master {master:.1f} LUFS (alvo -14 +-1)")
    voz_arq, fundo_arq = RAIZ / "casos" / caso / "audio" / "narracao.wav", RAIZ / "casos" / caso / "audio" / "fundo.wav"
    if voz_arq.exists() and fundo_arq.exists():
        dif = lufs(voz_arq) - lufs(fundo_arq)
        (ok if 10 <= dif <= 15 else aviso)("AUDIO", f"trilha {dif:.1f} dB abaixo da voz (kit: 10-15 dB)")
    else:
        aviso("AUDIO", "sem narracao.wav/fundo.wav no cache: rode produzir_audio.py de novo para medir a trilha")
    dur_fala = (todas[-1]["fim"] - todas[0]["ini"]) / FPS
    pps = len(todas) / dur_fala
    (ok if 3.3 <= pps <= 3.8 else aviso)("AUDIO", f"ritmo {pps:.2f} palavras/s (kit, em ingles: 3,3-3,8)")
    gaps = [(todas[i + 1]["ini"] - todas[i]["fim"]) / FPS for i in range(len(todas) - 1)]
    (ok if max(gaps) <= 0.6 else aviso)("AUDIO", f"maior pausa entre palavras {max(gaps):.2f} s (alvo <= 0,6)")

    # GANCHO e FINAL
    # gancho = fala do 1o bloco (no nosso formato pode ser uma dupla de frases curtas: "Os motores... Os comandos...")
    fim_frase = max(p["fim"] for f in blocos[0]["falas"] if f["voz"] == "narrador" for p in f["palavras"]) / FPS
    (ok if 1.7 <= fim_frase <= 5 else falha)("GANCHO", f"gancho (1o bloco) termina em {fim_frase:.2f} s (alvo 1,7-5)")
    sobra = tl["duracao"] / FPS - todas[-1]["fim"] / FPS
    (ok if sobra <= 0.8 else aviso)("FINAL", f"video acaba {sobra:.2f} s depois da ultima palavra (loop: <= 0,8)")

    # LEGENDA
    curtos = []
    for b in blocos:
        pal = [p for f in b["falas"] if f["voz"] == "narrador" for p in f["palavras"]]
        gs = grupos_legenda(pal)
        for i, g in enumerate(gs):
            fim = gs[i + 1][0]["ini"] if i + 1 < len(gs) else max(p["fim"] for p in g) + 6
            if fim - g[0]["ini"] < 8:
                curtos.append(f"{b['id']}:'{' '.join(p['t'] for p in g)}' {(fim - g[0]['ini']) / FPS:.2f}s")
    (ok if not curtos else aviso)("LEGENDA", "todos os grupos ficam >= 0,27 s na tela" if not curtos
                                  else f"{len(curtos)} grupos rapidos demais: " + "; ".join(curtos[:4]))

    # SINCRONIA (Whisper): fracao das palavras exibidas que bateram com a transcricao; o resto e interpolado
    if tl.get("sincronia") == "whisper":
        falas = [(b["id"], f) for b in blocos for f in b["falas"]]
        fracas = [f"{bid}:{f.get('ancoradas', 0):.0%}" for bid, f in falas if f.get("ancoradas", 0) < 0.6]
        media = sum(f.get("ancoradas", 0) * len(f["palavras"]) for _, f in falas) / max(1, sum(len(f["palavras"]) for _, f in falas))
        (ok if not fracas else aviso)("SINCRONIA", f"Whisper ancorou {media:.0%} das palavras"
                                      + (f"; falas fracas (confira a legenda): {', '.join(fracas)}" if fracas else ""))
        for bid, f in falas:
            if f.get("extras"):
                falha("VOZ", f"{bid}: o Whisper ouviu palavras que nao estao no roteiro {f['extras']} "
                             "(repeticao do TTS?) -> ponha \"semente\" nessa fala e gere de novo")
        invertidas = [b["id"] for b in blocos for f in b["falas"] for p, q in zip(f["palavras"], f["palavras"][1:]) if q["ini"] < p["ini"]]
        if invertidas:
            falha("SINCRONIA", f"palavras fora de ordem em: {', '.join(dict.fromkeys(invertidas))}")
    else:
        aviso("SINCRONIA", "tempos das palavras estimados (proporcionais); use \"sincronia\": \"whisper\" no roteiro")

    # SFX
    for i, b in enumerate(blocos):
        fim = tl["duracao"] if i == len(blocos) - 1 else blocos[i + 1]["ini"]
        for s in b.get("sfx", []):
            if "em" in s and s["em"] * FPS >= fim - b["ini"]:
                falha("SFX", f"{b['id']}: '{s['som']}' em {s['em']} s, depois do fim do bloco ({(fim - b['ini']) / FPS:.2f} s)")

    # CAMERA
    if tl.get("camera") != "hibrida":
        aviso("CAMERA", "timeline sem camera hibrida (rode tools/camera.py)")
    else:
        a = C.AREA
        n_movs, n_falhas = 0, 0
        for i, b in enumerate(blocos):
            fim = tl["duracao"] if i == len(blocos) - 1 else blocos[i + 1]["ini"]
            dur = fim - b["ini"]
            cam, keys = b["cam"], b["cam"]["keys"]
            sujeitos = C.tipo_spec(b["cena"]["tipo"])["sujeitos"]
            problemas = []
            for j, k in enumerate(keys):
                n_movs += 1
                if not 15 <= k["d"] <= 33:
                    problemas.append(f"movimento de {k['d'] / FPS:.2f} s")
                if j + 1 < len(keys) and k["f"] + k["d"] > keys[j + 1]["f"]:
                    problemas.append("movimentos sobrepostos")
                if k["f"] + k["d"] > dur - 3:
                    problemas.append(f"movimento '{k['palavra']}' termina depois do corte")
                if k["palavra"]:
                    pico = (k["f"] + C.PICO * k["d"]) / FPS
                    w = next((p for f in b["falas"] for p in f["palavras"] if p["t"] == k["palavra"]), None)
                    if w and abs(pico - (w["ini"] - b["ini"]) / FPS) > 0.15:
                        problemas.append(f"pico longe da palavra '{k['palavra']}'")
            # enquadramento: no fim de cada movimento e no fim do bloco
            momentos = [(k["f"] + k["d"], k["sujeito"]) for k in keys] + [(dur - 1, keys[-1]["sujeito"] if keys else None)]
            prot = C.protegidos(b)
            for f, suj in momentos:
                s, x, y = C.estado(cam, f)
                for cx in prot:
                    if not C.cabe([cx], s, x, y):
                        problemas.append(f"painel/balao protegido {cx[:4]} sai da area segura no quadro {f}")
                if x < C.AX / s - 0.5 or x > C.W - (C.W - C.AX) / s + 0.5 or y < C.AY / s - 0.5 or y > C.H - (C.H - C.AY) / s + 0.5:
                    problemas.append(f"borda da cena aparece no quadro {f}")
                if not suj:
                    continue
                cx = sujeitos[suj]
                rosto = cx[4] if len(cx) > 4 else None
                sx, sy, sw, sh = C.na_tela(cx, s, x, y)
                vis_w = max(0, min(sx + sw, C.W) - max(sx, 0))
                vis_h = max(0, min(sy + sh, C.H) - max(sy, 0))
                if rosto:  # personagem: rosto inteiro na tela, acima da legenda, fora dos botoes
                    topo, base = sy, sy + sh * rosto
                    if topo < 0 or sx < 0 or sx + sw > C.W:
                        problemas.append(f"'{suj}' cortado ({sx:.0f},{sy:.0f},{sw:.0f}x{sh:.0f}) no quadro {f}")
                    if base > a["legenda_topo"]:
                        problemas.append(f"rosto de '{suj}' embaixo da legenda no quadro {f}")
                    if sx + sw > a["botoes_x"] + 60 and base > a["botoes_y"][0] and topo < a["botoes_y"][1]:
                        problemas.append(f"'{suj}' sob os botoes do TikTok no quadro {f}")
                elif vis_w * vis_h < 0.8 * sw * sh and s > 1.15:
                    problemas.append(f"'{suj}' so {vis_w * vis_h / (sw * sh):.0%} visivel no quadro {f}")
            for p in dict.fromkeys(problemas):
                falha("CAMERA", f"{b['id']}: {p}")
                n_falhas += 1
        if not n_falhas:
            ok("CAMERA", f"{n_movs} movimentos, todos dentro das regras")

    for nivel, g, msg in res:
        print(f"[{nivel:>5}] {g:<8} {msg}")
    falhas = sum(1 for r in res if r[0] == "FALHA")
    print(f"\n{falhas} falha(s), {sum(1 for r in res if r[0] == 'AVISO')} aviso(s)")
    sys.exit(1 if falhas else 0)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "af447v3")
