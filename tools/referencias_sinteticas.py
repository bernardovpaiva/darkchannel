"""Cria vozes de referencia sinteticas para o Chatterbox clonar o timbre.
Rodada 3: so vozes nativas pt-BR do Piper treinadas com dados CC0 (cadu, jeff)."""
import subprocess
import tempfile
import wave
from pathlib import Path

import soundfile as sf

try:
    from piper_tts import PiperVoice
except ImportError:
    from piper import PiperVoice

from audio_doc import FFMPEG

RAIZ = Path(__file__).resolve().parent.parent
MODELOS = RAIZ / "voz" / "modelos"
SAIDA = RAIZ / "voz" / "referencias"
SAIDA.mkdir(parents=True, exist_ok=True)

TXT_PT = ("A investigação levou dois anos. As caixas-pretas estavam no fundo do oceano, "
          "a quase quatro mil metros de profundidade. E quando finalmente foram encontradas, "
          "contaram uma história que ninguém esperava.")

# nome: (modelo piper, tom aplicado na referencia)
REFS = {
    "R5": ("pt_BR-cadu-medium", 0.94),
    "R6": ("pt_BR-jeff-medium", 0.94),
    "R7": ("pt_BR-cadu-medium", 0.88),
    "R8": ("pt_BR-jeff-medium", 0.88),
}

if __name__ == "__main__":
    for nome, (modelo, tom) in REFS.items():
        voz = PiperVoice.load(str(MODELOS / f"{modelo}.onnx"))
        with tempfile.TemporaryDirectory() as tmp:
            cru = Path(tmp) / "cru.wav"
            with wave.open(str(cru), "wb") as wf:
                voz.synthesize_wav(TXT_PT, wf)
            sr = sf.info(str(cru)).samplerate
            # So abaixa o tom (sem eco/compressao) para a referencia ficar limpa.
            subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(cru), "-af",
                            f"asetrate={sr}*{tom},aresample={sr},atempo=1/{tom}",
                            str(SAIDA / f"{nome}.wav")], check=True)
        print("ok", nome, f"{sf.info(str(SAIDA / f'{nome}.wav')).duration:.1f}s")
