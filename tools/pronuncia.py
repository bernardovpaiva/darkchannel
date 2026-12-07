"""Dicionario de pronuncia.

A narracao usa a grafia adaptada; legendas e textos na tela mantem a grafia original.
Chave = palavra como aparece no roteiro (sem diferenciar maiusculas); valor = como a voz deve ler.
Ajuste os valores conforme o resultado de ouvido.
"""
import re

PRONUNCIA = {
    "Airbus": "Érbas",  # aprovado de ouvido (variante C) em 04/12/2026
    "Air France": "Ér Frânce",
    "Boeing": "Bôing",
    "cockpit": "cóquipit",
    "autopilot": "ôto-páilot",
    "stall": "stól",
}


def aplicar(texto: str, dicionario: dict[str, str] | None = None) -> str:
    """Troca as palavras do dicionario pela grafia de pronuncia (palavra inteira, ignora caixa)."""
    dicionario = PRONUNCIA if dicionario is None else dicionario
    # Expressoes mais longas primeiro (ex.: "Air France" antes de "Air").
    for original in sorted(dicionario, key=len, reverse=True):
        texto = re.sub(rf"\b{re.escape(original)}\b", dicionario[original], texto, flags=re.IGNORECASE)
    return texto
