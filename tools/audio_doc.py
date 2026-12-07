"""Utilitarios de audio do projeto: montagem com pausas e tratamento 'documentario'."""
import subprocess
from pathlib import Path

import imageio_ffmpeg
import numpy as np
import soundfile as sf

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# Texto de teste, quebrado em frases para controlar as pausas (segundos depois de cada frase).
FRASES = [
    ("Primeiro de junho de 2009.", 0.25),
    ("Um Airbus com duzentas e vinte e oito pessoas a bordo desaparece sobre o oceano Atlântico.", 0.35),
    ("Não houve explosão.", 0.15),
    ("Nem falha de motor.", 0.35),
    ("Tudo começou com cristais de gelo, dentro de um pequeno sensor de velocidade.", 0.30),
    ("E o que aconteceu na cabine nos minutos seguintes...", 0.20),
    ("mudou a aviação para sempre.", 0.0),
]

# Tratamento documentario v2: mais grave, corpo nos graves, menos "lama" nos medios,
# presenca na voz, compressao firme e ambiente bem sutil. Duracao preservada.
FILTRO_DOC = (
    "asetrate={sr}*{tom},aresample={sr},atempo=1/{tom},"
    "highpass=f=60,"
    "equalizer=f=110:t=q:w=0.9:g=4,"
    "equalizer=f=320:t=q:w=1.2:g=-2.5,"
    "equalizer=f=4200:t=q:w=1:g=2,"
    "acompressor=threshold=-20dB:ratio=3.5:attack=4:release=90:makeup=2,"
    "aecho=0.85:0.3:28:0.05,"
    "loudnorm=I=-15:TP=-1.5:LRA=7"
)


def montar(trechos: list[tuple[np.ndarray, float]], sr: int, destino: Path) -> None:
    """Concatena trechos de audio inserindo silencio depois de cada um."""
    partes = []
    for audio, pausa in trechos:
        partes.append(audio.astype(np.float32))
        partes.append(np.zeros(int(sr * pausa), dtype=np.float32))
    partes.append(np.zeros(int(sr * 0.3), dtype=np.float32))
    sf.write(str(destino), np.concatenate(partes), sr)


def tratar(entrada: Path, destino: Path, tom: float = 0.91) -> None:
    sr = sf.info(str(entrada)).samplerate
    subprocess.run(
        [FFMPEG, "-y", "-loglevel", "error", "-i", str(entrada),
         "-af", FILTRO_DOC.format(sr=sr, tom=tom), "-ar", "24000", str(destino)],
        check=True,
    )
