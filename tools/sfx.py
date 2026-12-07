"""Gera a biblioteca de efeitos sonoros do projeto, 100% sintetizada (sem direitos autorais).
Saida: video/public/sfx/*.wav"""
import subprocess
from pathlib import Path

import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
SAIDA = Path(__file__).resolve().parent.parent / "video" / "public" / "sfx"
SAIDA.mkdir(parents=True, exist_ok=True)
SR = 48000

# nome: (entradas lavfi, filtro_complex que termina em [s])
SONS = {
    # trovao: estalo agudo + ronco grave longo
    "trovao": (
        [f"anoisesrc=color=white:amplitude=1:d=0.25:sample_rate={SR}", f"anoisesrc=color=brown:amplitude=1:d=3.5:sample_rate={SR}"],
        "[0]highpass=f=1800,afade=t=out:d=0.25,volume=0.5[a];"
        "[1]lowpass=f=260,afade=t=in:d=0.05,afade=t=out:st=0.4:d=3.1,volume=4[b];"
        "[a][b]amix=inputs=2:normalize=0[s]",
    ),
    # whoosh: ruido rosa filtrado com envelope triangular
    "whoosh": (
        [f"anoisesrc=color=pink:amplitude=1:d=0.7:sample_rate={SR}"],
        "[0]highpass=f=350,lowpass=f=3200,afade=t=in:d=0.35:curve=exp,afade=t=out:st=0.35:d=0.35:curve=exp,volume=1.6[s]",
    ),
    # impacto: grave com decaimento + rajada de ruido
    "impacto": (
        [f"aevalsrc='sin(2*PI*(70-40*t)*t)*exp(-3*t)':d=1.6:s={SR}", f"anoisesrc=color=brown:amplitude=1:d=0.5:sample_rate={SR}"],
        "[0]volume=1.2[a];[1]lowpass=f=400,afade=t=out:d=0.5,volume=2.5[b];[a][b]amix=inputs=2:normalize=0[s]",
    ),
    # alarme de cabine generico (tres tons repetidos)
    "alarme": (
        [f"aevalsrc='0.5*tanh(3*sin(2*PI*if(lt(mod(t\\,0.45)\\,0.15)\\,988\\,if(lt(mod(t\\,0.45)\\,0.3)\\,784\\,659))*t))':d=1.8:s={SR}"],
        "[0]afade=t=out:st=1.5:d=0.3,volume=0.6[s]",
    ),
    # bip curto (texto aparecendo, etiquetas)
    "bip": (
        [f"aevalsrc='0.4*sin(2*PI*1320*t)*exp(-18*t)':d=0.18:s={SR}"],
        "[0]volume=0.9[s]",
    ),
    # subida de tensao antes de uma revelacao
    "riser": (
        [f"aevalsrc='0.35*sin(2*PI*(180*t+140*t*t))':d=1.6:s={SR}", f"anoisesrc=color=white:amplitude=0.6:d=1.6:sample_rate={SR}"],
        "[0]afade=t=in:d=1.4:curve=exp[a];[1]highpass=f=2500,afade=t=in:d=1.5:curve=exp,volume=0.5[b];"
        "[a][b]amix=inputs=2:normalize=0,afade=t=out:st=1.5:d=0.1[s]",
    ),
    # alarme de estol: "grilo" agudo em rajadas rapidas (generico, sintetizado)
    "estol": (
        [f"aevalsrc='0.45*sin(2*PI*3400*t)*sin(2*PI*28*t)*gte(sin(2*PI*28*t)\\,0)*lt(mod(t\\,0.5)\\,0.3)':d=3.0:s={SR}"],
        "[0]highpass=f=1500,afade=t=out:st=2.6:d=0.4,volume=0.8[s]",
    ),
    # corte seco entre cenas
    "corte": (
        [f"anoisesrc=color=white:amplitude=1:d=0.07:sample_rate={SR}"],
        "[0]highpass=f=3000,afade=t=out:d=0.07,volume=0.5[s]",
    ),
}


def gerar(nome: str, entradas: list[str], filtro: str) -> None:
    cmd = [FFMPEG, "-y", "-loglevel", "error"]
    for e in entradas:
        cmd += ["-f", "lavfi", "-i", e]
    cmd += ["-filter_complex", filtro, "-map", "[s]", "-ac", "2", "-ar", str(SR), str(SAIDA / f"{nome}.wav")]
    subprocess.run(cmd, check=True)
    print("ok", nome)


if __name__ == "__main__":
    for nome, (entradas, filtro) in SONS.items():
        gerar(nome, entradas, filtro)
