"""Vozes do projeto (aprovadas em 04/12/2026).

narrador: C7 -> referencia R7 (Piper cadu, dados CC0, tom 0.88), mais grave e dramatica.
cabine:   C6 -> referencia R6 (Piper jeff, dados CC0, tom 0.94) + filtro de radio,
          para falas da cabine / trechos de gravacao.
"""

VOZES = {
    "narrador": {"ref": "R7", "exaggeration": 0.6, "cfg_weight": 0.5, "tom": 0.98, "filtro_extra": ""},
    "cabine": {
        "ref": "R6", "exaggeration": 0.5, "cfg_weight": 0.5, "tom": 0.98,
        # Faixa de frequencia de radio/gravador + leve saturacao.
        "filtro_extra": "highpass=f=350,lowpass=f=3200,acrusher=bits=10:mix=0.25,volume=1.4",
    },
}
