"""Sincronia palavra a palavra com Whisper (faster-whisper, local e gratuito).

Roda no ambiente separado .venv-whisper (para nao mexer nas dependencias do Chatterbox).
Chamado pelo produzir_audio.py quando o roteiro tem "sincronia": "whisper".

Entrada: JSON com [{"id", "wav", "texto", "falado"}]  (wav = trecho ja acelerado, como vai no video)
Saida:   JSON {id: {"palavras": [{"t", "ini", "fim"}], "ancoradas": 0..1}}  (tempos em s, relativos ao trecho)

Como casa o texto: o Whisper transcreve o que ouviu, com o tempo de cada palavra; o texto exibido no
video (roteiro) e casado com essa transcricao (difflib). Palavras que nao batem (numeros escritos de outro
jeito, nomes) recebem tempo interpolado entre as vizinhas que bateram.

Uso: .venv-whisper/Scripts/python.exe tools/alinhar.py entrada.json saida.json [modelo=base]
"""
from __future__ import annotations

import difflib
import json
import os
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
os.environ.setdefault("HF_HOME", str(RAIZ / "voz" / "hf_cache"))


def norm(t: str) -> str:
    t = unicodedata.normalize("NFD", t.lower())
    return "".join(c for c in t if c.isalnum())


def transcrever(modelo, wav: Path, prompt: str) -> list[dict]:
    cache = wav.with_suffix(f".{modelo.nome}.json")
    if cache.exists():
        return json.loads(cache.read_text(encoding="utf-8"))
    segs, _ = modelo.transcribe(str(wav), language="pt", word_timestamps=True, beam_size=5,
                                initial_prompt=None, condition_on_previous_text=False, vad_filter=False)  # prompt com o texto fazia o Whisper pular frases
    ws = [{"w": w.word.strip(), "ini": round(w.start, 3), "fim": round(w.end, 3)} for s in segs for w in (s.words or [])]
    cache.write_text(json.dumps(ws, ensure_ascii=False), encoding="utf-8")
    return ws


def casar(texto: str, ws: list[dict], dur: float) -> tuple[list[dict], float]:
    exib = texto.split()
    a = [norm(p) for p in exib]
    b = [norm(w["w"]) for w in ws]
    par: dict[int, int] = {}
    extras: list[str] = []  # trechos que o Whisper ouviu e que nao estao no roteiro (repeticao/ruido do TTS)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if (tag == "insert" and j2 - j1 >= 2) or (tag == "replace" and (j2 - j1) - (i2 - i1) >= 3):
            extras.append(" ".join(w["w"] for w in ws[j1:j2]))
        if tag == "equal":
            for k in range(i2 - i1):
                par[i1 + k] = j1 + k
        elif tag == "replace" and i2 - i1 == j2 - j1:  # mesma quantidade: aceita se parecidas
            for k in range(i2 - i1):
                if a[i1 + k] and difflib.SequenceMatcher(None, a[i1 + k], b[j1 + k]).ratio() >= 0.6:
                    par[i1 + k] = j1 + k
    tempos: list[list[float] | None] = [[ws[par[i]]["ini"], ws[par[i]]["fim"]] if i in par else None for i in range(len(exib))]
    # monotonia: descarta ancoras que andam para tras
    ultimo = -1.0
    for i, t in enumerate(tempos):
        if t is not None:
            if t[0] < ultimo - 0.02:
                tempos[i] = None
            else:
                ultimo = t[0]
    # interpola os buracos proporcionalmente ao tamanho das palavras
    i = 0
    while i < len(exib):
        if tempos[i] is not None:
            i += 1
            continue
        j = i
        while j < len(exib) and tempos[j] is None:
            j += 1
        ini = tempos[i - 1][1] if i > 0 else 0.0
        fim = tempos[j][0] if j < len(exib) else dur
        if fim < ini:
            fim = ini
        pesos = [len(a[k]) + 1.5 for k in range(i, j)]
        tot, t = sum(pesos), ini
        for k, w in zip(range(i, j), pesos):
            d = (fim - ini) * w / tot
            tempos[k] = [t, t + d]
            t += d
        i = j
    # fim de cada palavra nao invade a seguinte (Whisper costuma esticar o fim para dentro da pausa)
    for k in range(len(tempos) - 1):
        tempos[k][1] = min(tempos[k][1], tempos[k + 1][0])
    out = [{"t": p, "ini": round(t[0], 3), "fim": round(max(t[1], t[0] + 0.05), 3)} for p, t in zip(exib, tempos)]
    return out, (len(par) / len(exib) if exib else 1.0), extras


def main(entrada: str, saida: str, nome_modelo: str = "base") -> None:
    from faster_whisper import WhisperModel
    import wave

    itens = json.loads(Path(entrada).read_text(encoding="utf-8"))
    modelo = None
    res = {}
    for it in itens:
        wav = Path(it["wav"])
        cache = wav.with_suffix(f".{nome_modelo}.json")
        if not cache.exists() and modelo is None:
            modelo = WhisperModel(nome_modelo, device="cpu", compute_type="int8")
            modelo.nome = nome_modelo
        ws = json.loads(cache.read_text(encoding="utf-8")) if cache.exists() else transcrever(modelo, wav, it["falado"])
        with wave.open(str(wav)) as w:
            dur = w.getnframes() / w.getframerate()
        palavras, ancoradas, extras = casar(it["texto"], ws, dur)
        res[it["id"]] = {"palavras": palavras, "ancoradas": round(ancoradas, 3), "extras": extras}
        print(f"  {it['id']:<22} {ancoradas:>5.0%} ancoradas" + (f"  EXTRAS: {extras}" if extras else ""), flush=True)
    Path(saida).write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main(*sys.argv[1:4])
