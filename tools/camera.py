"""Diretor de camera (versao hibrida: nosso estilo v2 + gramatica de camera do Animated Shorts Kit).

Le video/public/casos/<caso>/timeline.json (gerado por produzir_audio.py) e escreve em cada bloco
uma lista de posicoes-chave de camera ("cam"). O Remotion so executa essas chaves; o checar.py
refaz as mesmas contas para validar o enquadramento antes do render.

Regras (adaptadas de 03_CAMERA_GRAMMAR do kit):
  - a camera empurra (push-in) na palavra-chave da narracao (*destaque*), com pico de velocidade
    em ~40% do movimento, que dura 0,6-1,0 s;
  - entre um movimento e outro a camera nunca para: deriva lenta de aproximacao;
  - quando o bloco seguinte e no mesmo lugar (ex.: cabine -> cabine), nao ha corte: a camera
    continua de onde parou e viaja ate o proximo sujeito;
  - o roteiro pode mandar explicitamente: "camera": [{"na": "experiente", "sujeito": "comandante", "plano": "proximo"}].

Uso: python tools/camera.py <caso>
"""
from __future__ import annotations

import json
import math
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FPS = 30
W, H = 1080, 1920
DRIFT = 0.008          # aproximacao lenta por segundo entre movimentos
S_MAX = 1.8
PUNCH = 1.07           # quanto cada palavra-chave aproxima (sem trocar de sujeito)
PUNCH_TETO = 1.22      # limite acumulado de punches sobre a escala de partida do bloco
DUR_PUNCH, DUR_VIAGEM = 0.8, 0.9
PICO = 0.4             # fracao do movimento onde a velocidade e maxima (ease = Beta(3,4))
MIN_ESPACO = 1.0       # s entre dois movimentos

SUJ = json.loads((RAIZ / "video" / "src" / "cenas2" / "sujeitos.json").read_text(encoding="utf-8"))
AREA = SUJ["_area"]
AX, AY = AREA["ancora"]


def ease(u: float) -> float:
    """Funcao de distribuicao Beta(3,4): comeca e termina suave, velocidade maxima em u = 0,4."""
    u = min(1.0, max(0.0, u))
    return sum(math.comb(6, j) * u ** j * (1 - u) ** (6 - j) for j in range(3, 7))


def limitar(s: float, x: float, y: float) -> tuple[float, float, float]:
    """Garante que a cena cubra a tela inteira (nunca aparece borda): A - s*F <= 0 e A + s*(L - F) >= L."""
    s = min(S_MAX, max(1.0, s))
    x = min(W - (W - AX) / s, max(AX / s, x))
    y = min(H - (H - AY) / s, max(AY / s, y))
    return s, x, y


def estado(cam: dict, f: float) -> tuple[float, float, float]:
    """Escala e ponto focal da camera no quadro f (relativo ao bloco). Mesma conta do VideoCaso.tsx."""
    s, x, y = cam["s0"], cam["x0"], cam["y0"]
    for k in cam["keys"]:
        if f < k["f"]:
            break
        u = ease((f - k["f"]) / max(1, k["d"]))
        s, x, y = s + (k["s"] - s) * u, x + (k["x"] - x) * u, y + (k["y"] - y) * u
    s *= 1 + cam.get("drift", 0) * f / FPS
    return s, x, y


def na_tela(caixa, s, x, y):
    bx, by, bw, bh = caixa[:4]
    return AX + s * (bx - x), AY + s * (by - y), bw * s, bh * s


def tipo_spec(tipo: str) -> dict:
    spec = SUJ["_tipos"].get(tipo, SUJ["_tipos"]["_outros"])
    return {"padrao": spec.get("padrao", "cena"), "continua": spec.get("continua", False),
            "sujeitos": spec.get("sujeitos") or SUJ["_tipos"]["_outros"]["sujeitos"],
            "protegidos": spec.get("protegidos", []), "protegidos_se": spec.get("protegidos_se", {})}


def protegidos(b: dict) -> list:
    """Caixas que precisam ficar inteiras na area segura durante o bloco (paineis, baloes, alarme)."""
    spec = tipo_spec(b["cena"]["tipo"])
    out = list(spec["protegidos"])
    se = spec["protegidos_se"]
    if b["cena"].get("alarme") and "alarme" in se:
        out.append(se["alarme"])
    for f in b["falas"]:
        quem = (f.get("tela") or {}).get("quem")
        if f["voz"] == "cabine" and quem and f"balao_{quem}" in se:
            out.append(se[f"balao_{quem}"])
    return out


def cabe(caixas, s, x, y) -> bool:
    x0, y0, x1, y1 = AREA["seguro"]
    for c in caixas:
        sx, sy, sw, sh = na_tela(c, s, x, y)
        lim_dir = c[4] if len(c) > 4 else x1  # 5o valor opcional: limite direito proprio (rosto x botoes)
        if sx + sw > lim_dir + 0.5:
            return False
        if sx < x0 - 0.5 or sy < y0 - 0.5 or sx + sw > x1 + 0.5 or sy + sh > y1 + 0.5:
            return False
    return True


def ajustar(s, x, y, caixas, s_min=1.0):
    """Maior escala <= s (e foco mais perto do pedido) em que todas as caixas protegidas cabem. None se nao houver."""
    if not caixas:
        return limitar(s, x, y)
    while s >= s_min - 1e-9:
        s, _, _ = limitar(s, x, y)
        xs = [AX / s + (W - W / s) * i / 24 for i in range(25)]
        ys = [AY / s + (H - H / s) * i / 24 for i in range(25)]
        cands = sorted(((cx - x) ** 2 + (cy - y) ** 2, cx, cy) for cx in xs for cy in ys)
        for _, cx, cy in cands:
            if cabe(caixas, s, cx, cy):
                return s, cx, cy
        s -= 0.005
    return None


def enquadrar(caixa, plano: str | None) -> tuple[float, float, float]:
    """Escala e foco para um plano: geral (cena inteira), medio (sujeito inteiro), proximo (parte de cima), close."""
    bx, by, bw, bh = caixa[:4]
    rosto = caixa[4] if len(caixa) > 4 else 1.0
    _, _, aw, ah = AREA["historia"]
    if plano in (None, "geral"):
        return limitar(1.0, AX, AY)
    if plano == "medio":
        s, cy = min(aw * 0.95 / bw, ah * 0.95 / bh), by + bh / 2
    elif plano == "proximo":
        hh = bh * max(rosto, 0.6)
        s, cy = min(aw * 0.85 / bw, ah * 0.8 / hh), by + hh / 2
    else:  # close
        hh = bh * rosto
        s, cy = min(aw * 0.95 / bw, ah * 0.9 / hh) * 1.12, by + hh / 2
    return limitar(s, bx + bw / 2, cy)


def palavras_bloco(b: dict) -> list[dict]:
    out = []
    for f in b["falas"]:
        for p in f["palavras"]:
            out.append({**p, "voz": f["voz"], "ini": p["ini"] - b["ini"], "fala_ini": f["ini"] - b["ini"]})
    return out


def palavras_chave(pal: list[dict]) -> list[dict]:
    """Primeira palavra de cada trecho *destacado* da narracao."""
    return [p for p in pal if p["voz"] == "narrador" and p["t"].startswith("*")]


def limpo(t: str) -> str:
    return re.sub(r"[^\wà-úÀ-Ú]", "", t.replace("*", "")).lower()


def dirigir(b: dict, dur: int, ini: tuple[float, float, float] | None) -> dict:
    c = b["cena"]
    spec = tipo_spec(c["tipo"])
    sujeitos = spec["sujeitos"]
    prot = protegidos(b)
    s0, x0, y0 = ini if ini else (ajustar(1.02, AX, AY, prot) or limitar(1.0, AX, AY))
    cam = {"s0": round(s0, 4), "x0": round(x0, 1), "y0": round(y0, 1), "drift": DRIFT, "keys": [], "continua": ini is not None}
    pal = palavras_bloco(b)
    pedidos = []
    if b.get("camera"):
        for d in b["camera"]:
            if isinstance(d["na"], (int, float)):
                f = round(d["na"] * FPS)
                palavra = None
            else:
                alvo = limpo(d["na"])
                p = next((p for p in pal if limpo(p["t"]).startswith(alvo)), None)
                if p is None:
                    raise SystemExit(f"[camera] bloco {b['id']}: palavra '{d['na']}' nao encontrada")
                f, palavra = p["ini"], p["t"]
            pedidos.append({"f": f, "sujeito": d.get("sujeito", spec["padrao"]), "plano": d.get("plano"), "palavra": palavra})
    else:
        foco = c.get("foco")
        chaves = palavras_chave(pal)
        if not chaves and foco:  # sem destaque: viaja quando a fala comeca
            primeira = pal[0] if pal else {"ini": 6, "t": None}
            chaves = [{"ini": primeira["ini"] + 6, "t": None}]  # momento, nao palavra
        for i, p in enumerate(chaves):
            if foco and i == 0:
                pedidos.append({"f": p["ini"], "sujeito": foco, "plano": "proximo", "palavra": p["t"]})
            else:
                pedidos.append({"f": p["ini"], "sujeito": foco or spec["padrao"], "plano": "punch", "palavra": p["t"]})

    base = s0
    fim_ultimo = -999
    s, x, y = s0, x0, y0
    for p in pedidos:
        viagem = p["plano"] != "punch"
        d = round((DUR_VIAGEM if viagem else DUR_PUNCH) * FPS)
        f = p["f"] - round(PICO * d)
        if f < 0 and not viagem:
            continue  # palavra colada no corte: o proprio corte ja marca a palavra
        f = max(0, f)
        if f < fim_ultimo + MIN_ESPACO * FPS * 0.5 or f + d > dur - 3:
            continue  # sem espaco: pula este movimento
        caixa = sujeitos.get(p["sujeito"])
        if caixa is None:
            raise SystemExit(f"[camera] bloco {b['id']}: sujeito '{p['sujeito']}' nao existe para a cena '{c['tipo']}'")
        sa = estado(cam, f)[0] / (1 + DRIFT * f / FPS)  # escala sem a deriva, no inicio do movimento
        # o sujeito tambem e protegido (so o rosto, quando e personagem)
        rosto_cx = caixa[:3] + [caixa[3] * caixa[4], AREA["botoes_x"] + 60] if len(caixa) > 4 else None
        if viagem:
            alvo = enquadrar(caixa, p["plano"])
            r = ajustar(*alvo, prot + ([rosto_cx] if rosto_cx else []))
            if r is None:
                continue
            s, x, y = r
            base = s
        else:
            if sa * PUNCH > base * PUNCH_TETO:
                continue
            bx, by, bw, bh = caixa[:4]
            rosto = caixa[4] if len(caixa) > 4 else 1.0
            r = ajustar(sa * PUNCH, bx + bw / 2, by + bh * rosto / 2 if rosto < 1 else by + bh / 2,
                        prot + ([rosto_cx] if rosto_cx else []), s_min=sa * 1.025)
            if r is None:
                continue  # aproximar cortaria um painel/balao: deixa so a deriva
            s, x, y = r
        cam["keys"].append({"f": f, "d": d, "s": round(s, 4), "x": round(x, 1), "y": round(y, 1),
                            "sujeito": p["sujeito"], "plano": p["plano"], "palavra": p["palavra"]})
        fim_ultimo = f + d
    # deriva: a maior (<= DRIFT) que ainda deixa os protegidos na area segura ate o fim do bloco
    if prot:
        momentos = [k["f"] + k["d"] for k in cam["keys"]] + [dur]
        for dr in [DRIFT * (1 - i / 8) for i in range(9)]:
            cam["drift"] = dr
            if all(cabe(prot, *estado(cam, m)) for m in momentos):
                break
    cam["drift"] = round(cam["drift"], 5)
    return cam


def main(caso: str) -> None:
    arq = RAIZ / "video" / "public" / "casos" / caso / "timeline.json"
    tl = json.loads(arq.read_text(encoding="utf-8"))
    anterior = None
    for i, b in enumerate(tl["blocos"]):
        fim = tl["duracao"] if i == len(tl["blocos"]) - 1 else tl["blocos"][i + 1]["ini"]
        dur = fim - b["ini"]
        tipo = b["cena"]["tipo"]
        continua = anterior is not None and anterior[0] == tipo and tipo_spec(tipo)["continua"]
        # marcos e efeitos ancorados em palavra -> quadro (uma implementacao so; o Remotion so le os numeros)
        pal = palavras_bloco(b)
        def quadro(alvo):
            w = next((w for w in pal if limpo(w["t"]).startswith(limpo(alvo))), None)
            if w is None:
                raise SystemExit(f"[marcos] bloco {b['id']}: palavra '{alvo}' nao encontrada na fala")
            return w["ini"]
        b["marcos_q"] = {nome: quadro(alvo) for nome, alvo in (b["cena"].get("marcos") or {}).items()}
        for sx in b.get("sfx", []):
            if "na" in sx:
                sx["em"] = round(quadro(sx["na"]) / FPS, 3)
        cam = dirigir(b, dur, anterior[1] if continua else None)
        b["cam"] = cam
        s, x, y = estado(cam, dur)
        anterior = (tipo, limitar(s, x, y))
        movs = ", ".join(f"{k['plano']}->{k['sujeito']}@{k['palavra'] or k['f']}" for k in cam["keys"]) or "so deriva"
        print(f"  {b['id']:<15} {'(continua) ' if continua else ''}{movs}")
    tl["camera"] = "hibrida"
    arq.write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"ok: camera escrita em {arq.relative_to(RAIZ)}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "af447v3")
