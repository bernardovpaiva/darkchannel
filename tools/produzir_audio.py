"""Produz a narracao de um caso a partir do roteiro.json e gera a linha do tempo para o video.

Uso (no ambiente .venv-cb):  python produzir_audio.py <caso>
Saidas:
  casos/<caso>/audio/            trechos gerados (cache: so refaz o que mudou)
  video/public/casos/<caso>/audio.wav       trilha final (narracao + fundo)
  video/public/casos/<caso>/timeline.json   blocos, falas e palavras com tempos em frames
"""
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import time
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
os.environ.setdefault("HF_HOME", str(RAIZ / "voz" / "hf_cache"))

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
import torch  # noqa: E402

from audio_doc import FFMPEG  # noqa: E402
from pronuncia import aplicar  # noqa: E402
from vozes_canal import VOZES  # noqa: E402

FPS = 30
SR = 24000
REFS = RAIZ / "voz" / "referencias"
# caracteres falados por segundo (calibrado nas amostras) — usado para detectar "soluços" do modelo
RITMO = {"narrador": 15.0, "cabine": 16.5}
LIMITES = (0.55, 1.7)
TENTATIVAS = 3
VELOCIDADE = 1.08  # acelera a narracao sem mudar o tom (aplicado na montagem; o cache fica intacto)
FATOR_PAUSA = 0.8


def acelerar(audio: np.ndarray, pasta: Path, velocidade: float = VELOCIDADE) -> np.ndarray:
    if abs(velocidade - 1) < 1e-3:
        return audio
    a, b = pasta / "_vel_in.wav", pasta / "_vel_out.wav"
    sf.write(str(a), audio, SR)
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(a), "-af", f"atempo={velocidade}", str(b)], check=True)
    saida, _ = sf.read(str(b), dtype="float32")
    a.unlink()
    b.unlink()
    return saida

# Tratamento por trecho (sem normalizacao; a trilha final e normalizada no fim).
FILTRO_BASE = (
    "asetrate={sr}*{tom},aresample={sr},atempo=1/{tom},highpass=f=60,"
    "equalizer=f=110:t=q:w=0.9:g=4,equalizer=f=320:t=q:w=1.2:g=-2.5,equalizer=f=4200:t=q:w=1:g=2,"
    "acompressor=threshold=-20dB:ratio=3.5:attack=4:release=90:makeup=2,aecho=0.85:0.3:28:0.05"
)


def frases(texto: str) -> list[str]:
    partes = re.split(r"(?<=[.!?…])\s+", texto.strip())
    return [p for p in partes if p]


def aparar(audio: np.ndarray, sr: int, margem: float = 0.04) -> np.ndarray:
    """Remove silencio do inicio e do fim (janelas de 10 ms abaixo de -42 dB do pico)."""
    jan = int(sr * 0.01)
    n = len(audio) // jan
    if n == 0:
        return audio
    rms = np.sqrt(np.mean(audio[: n * jan].reshape(n, jan) ** 2, axis=1) + 1e-12)
    limiar = rms.max() * 10 ** (-42 / 20)
    ativos = np.where(rms > limiar)[0]
    if len(ativos) == 0:
        return audio
    ini = max(0, ativos[0] * jan - int(sr * margem))
    fim = min(len(audio), (ativos[-1] + 1) * jan + int(sr * margem))
    return audio[ini:fim]


def tratar(audio: np.ndarray, sr: int, voz: dict, destino: Path) -> np.ndarray:
    bruto = destino.with_suffix(".bruto.wav")
    sf.write(str(bruto), audio, sr)
    filtro = FILTRO_BASE.format(sr=sr, tom=voz["tom"])
    if voz["filtro_extra"]:
        filtro += "," + voz["filtro_extra"]
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(bruto), "-af", filtro, "-ar", str(SR), str(destino)],
                   check=True)
    bruto.unlink()
    tratado, _ = sf.read(str(destino), dtype="float32")
    return tratado


def gerar_fala(modelo, texto_falado: str, papel: str, semente: int) -> tuple[np.ndarray, list[tuple[int, int]]]:
    """Gera a fala frase a frase, com checagem de duracao. Retorna audio e os limites (amostras) de cada frase."""
    voz = VOZES[papel]
    pedacos, limites, pos = [], [], 0
    for k, frase in enumerate(frases(texto_falado)):
        esperado = len(frase) / RITMO[papel]
        melhor = None
        for t in range(TENTATIVAS):
            torch.manual_seed(semente + 1000 * t + k)
            wav = modelo.generate(frase, language_id="pt", audio_prompt_path=str(REFS / f"{voz['ref']}.wav"),
                                  exaggeration=voz["exaggeration"], cfg_weight=voz["cfg_weight"], temperature=0.7)
            audio = aparar(wav.squeeze(0).cpu().numpy().astype(np.float32), modelo.sr)
            razao = (len(audio) / modelo.sr) / esperado
            if melhor is None or abs(math.log(razao)) < abs(math.log(melhor[1])):
                melhor = (audio, razao)
            if LIMITES[0] <= razao <= LIMITES[1]:
                break
            print(f"    ! duracao fora do esperado ({razao:.2f}x) em '{frase[:40]}...' — tentativa {t + 2}", flush=True)
        audio = melhor[0]
        if pedacos:
            pausa = np.zeros(int(modelo.sr * 0.12), dtype=np.float32)
            pedacos.append(pausa)
            pos += len(pausa)
        pedacos.append(audio)
        limites.append((pos, pos + len(audio)))
        pos += len(audio)
    return np.concatenate(pedacos), limites


def distribuir_palavras(texto: str, ini_s: float, fim_s: float) -> list[dict]:
    """Distribui as palavras exibidas no intervalo, proporcional ao tamanho de cada uma."""
    palavras = texto.split()
    pesos = [len(re.sub(r"[^\wÀ-ÿ]", "", p)) + 1.5 for p in palavras]
    total = sum(pesos)
    saida, t = [], ini_s
    for p, w in zip(palavras, pesos):
        d = (fim_s - ini_s) * w / total
        saida.append({"t": p, "ini": round(t * FPS), "fim": round((t + d) * FPS)})
        t += d
    return saida


def chave(*partes) -> str:
    return hashlib.sha1("|".join(map(str, partes)).encode("utf-8")).hexdigest()[:10]


def main(caso: str) -> None:
    pasta = RAIZ / "casos" / caso
    roteiro = json.loads((pasta / "roteiro.json").read_text(encoding="utf-8"))
    cfg = roteiro.get("config", {})
    velocidade = cfg.get("velocidade", VELOCIDADE)
    fator_pausa = cfg.get("fator_pausa", FATOR_PAUSA)
    trilha_tipo = cfg.get("trilha", "drone")
    for papel, extra in cfg.get("vozes", {}).items():
        VOZES[papel] = {**VOZES[papel], **extra}
    cache = pasta / "audio"
    cache.mkdir(parents=True, exist_ok=True)
    publico = RAIZ / "video" / "public" / "casos" / caso
    publico.mkdir(parents=True, exist_ok=True)

    modelo = None
    sincronia = cfg.get("sincronia")  # "whisper" = tempo real de cada palavra (tools/alinhar.py)
    para_alinhar, falas_por_id = [], {}
    if sincronia == "whisper":
        (cache / "sinc").mkdir(exist_ok=True)
    trilha, cursor = [], 0.0
    blocos_tl = []
    t0 = time.time()
    for b in roteiro["blocos"]:
        bloco_ini = cursor
        falas_tl = []
        for i, f in enumerate(b["falas"]):
            papel = f["voz"]
            falado = aplicar(f.get("falado", f["texto"]).replace("*", ""))  # *palavra* = destaque so na tela
            voz = VOZES[papel]
            # "semente" no roteiro forca outra tomada da voz (ex.: quando o Whisper acusa repeticao)
            k = chave(falado, papel, json.dumps(voz, sort_keys=True), *([str(f["semente"])] if "semente" in f else []))
            arq = cache / f"{b['id']}_{i}_{k}.wav"
            meta = arq.with_suffix(".json")
            if arq.exists() and meta.exists():
                audio, _ = sf.read(str(arq), dtype="float32")
                limites = json.loads(meta.read_text())["limites"]
                print(f"  = {b['id']}[{i}] (cache)", flush=True)
            else:
                if modelo is None:
                    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
                    modelo = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
                ts = time.time()
                bruto, lim_brutos = gerar_fala(modelo, falado, papel, semente=int(k, 16) % 100000)
                audio = tratar(bruto, modelo.sr, voz, arq)
                escala = len(audio) / len(bruto)
                limites = [(round(a * escala), round(z * escala)) for a, z in lim_brutos]
                meta.write_text(json.dumps({"limites": limites, "falado": falado}))
                print(f"  + {b['id']}[{i}] {len(audio) / SR:.1f}s em {time.time() - ts:.0f}s", flush=True)

            antes = len(audio)
            audio = acelerar(audio, cache, velocidade)
            limites = [(round(a * len(audio) / antes), round(z * len(audio) / antes)) for a, z in limites]

            ini = cursor
            trilha.append(audio)
            cursor += len(audio) / SR
            # palavras exibidas: ancoradas por frase quando o numero de frases bate; senao, na fala toda
            exib = frases(f["texto"])
            palavras = []
            if len(exib) == len(limites):
                for fr, (a, z) in zip(exib, limites):
                    palavras += distribuir_palavras(fr, ini + a / SR, ini + z / SR)
            else:
                palavras = distribuir_palavras(f["texto"], ini, cursor)
            falas_tl.append({"voz": papel, "texto": f["texto"], "ini": round(ini * FPS), "fim": round(cursor * FPS),
                             "palavras": palavras, "tela": f.get("tela")})
            if sincronia == "whisper":
                clip = cache / "sinc" / f"{arq.stem}_v{velocidade}.wav"
                if not clip.exists():
                    sf.write(str(clip), audio, SR)
                fid = f"{b['id']}_{i}"
                para_alinhar.append({"id": fid, "wav": str(clip), "texto": f["texto"], "falado": falado})
                falas_por_id[fid] = (falas_tl[-1], ini)
            pausa = f.get("pausa", 0.3) * fator_pausa
            trilha.append(np.zeros(int(SR * pausa), dtype=np.float32))
            cursor += pausa
        blocos_tl.append({"id": b["id"], "cena": b["cena"], "cta": b.get("cta"), "legenda": b.get("legenda", True),
                          "sfx": b.get("sfx", []), "camera": b.get("camera"),
                          "ini": round(bloco_ini * FPS), "fim": round(cursor * FPS), "falas": falas_tl})

    if para_alinhar:
        entrada, saida = cache / "sinc" / "_entrada.json", cache / "sinc" / "_saida.json"
        entrada.write_text(json.dumps(para_alinhar, ensure_ascii=False), encoding="utf-8")
        py = RAIZ / ".venv-whisper" / "Scripts" / "python.exe"
        subprocess.run([str(py), str(RAIZ / "tools" / "alinhar.py"), str(entrada), str(saida), cfg.get("whisper_modelo", "base")],
                       check=True)
        for fid, r in json.loads(saida.read_text(encoding="utf-8")).items():
            fala, ini_s = falas_por_id[fid]
            fala["palavras"] = [{"t": w["t"], "ini": round((ini_s + w["ini"]) * FPS), "fim": round((ini_s + w["fim"]) * FPS)}
                                for w in r["palavras"]]
            fala["ancoradas"] = r["ancoradas"]
            fala["extras"] = r.get("extras", [])

    cauda = 0.6
    trilha.append(np.zeros(int(SR * cauda), dtype=np.float32))
    cursor += cauda
    narracao = cache / "narracao.wav"
    sf.write(str(narracao), np.concatenate(trilha), SR)

    # Fundo sonoro sintetizado, bem baixo, com fade.
    dur = cursor
    if trilha_tipo == "tensao":
        # pulso grave a ~120 bpm + "batida" de coracao + brilho agudo tenso
        fontes = [
            f"aevalsrc='0.6*sin(2*PI*55*t)*pow(max(0\\,sin(2*PI*2*t))\\,6)':d={dur:.2f}:s={SR}",
            f"aevalsrc='0.5*sin(2*PI*48*t)*exp(-14*mod(t\\,1))+0.35*sin(2*PI*48*t)*exp(-14*mod(t-0.22\\,1))*gte(mod(t\\,1)\\,0.22)':d={dur:.2f}:s={SR}",
            # brilho agudo bem discreto (o usuario achou a "sirene" alta demais em 04/12/2026)
            f"aevalsrc='0.02*sin(2*PI*(1046+6*sin(2*PI*0.3*t))*t)+0.015*sin(2*PI*1108*t)':d={dur:.2f}:s={SR}",
        ]
        mistura = f"lowpass=f=2500,volume={cfg.get('trilha_volume', 0.13)}"
    else:
        fontes = [f"sine=f=55:d={dur:.2f}:sample_rate={SR}", f"sine=f=82.41:d={dur:.2f}:sample_rate={SR}",
                  f"anoisesrc=color=brown:amplitude=0.4:d={dur:.2f}:sample_rate={SR}"]
        mistura = "lowpass=f=420,tremolo=f=0.15:d=0.35,volume=0.05"
    filtro = (
        f"[1:a][2:a][3:a]amix=inputs=3:normalize=0,{mistura},"
        f"afade=t=in:d=1,afade=t=out:st={max(0, dur - 2.5):.2f}:d=2.5,asplit[fundo][stem];"
        f"[0:a][fundo]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[saida]"
    )
    cmd = [FFMPEG, "-y", "-loglevel", "error", "-i", str(narracao)]
    for fonte in fontes:
        cmd += ["-f", "lavfi", "-i", fonte]
    # fundo.wav (trilha sozinha) fica no cache para o checar.py medir a distancia voz x trilha
    cmd += ["-filter_complex", filtro, "-map", "[saida]", "-ar", "48000", str(publico / "audio.wav"),
            "-map", "[stem]", str(cache / "fundo.wav")]
    subprocess.run(cmd, check=True)

    timeline = {
        "estilo": cfg.get("estilo", "v1"),
        "caso": roteiro["caso"], "numero": roteiro["numero"], "titulo": roteiro["titulo"], "fonte": roteiro["fonte"],
        "fps": FPS, "duracao": math.ceil(cursor * FPS), "audio": f"casos/{caso}/audio.wav", "blocos": blocos_tl,
        "sincronia": "whisper" if para_alinhar else "proporcional",
    }
    (publico / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"ok: {cursor:.1f}s de video, {len(blocos_tl)} blocos, em {time.time() - t0:.0f}s", flush=True)
    if cfg.get("camera") == "hibrida":
        import camera
        camera.main(caso)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "af447")
