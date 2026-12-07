"""Monta a folha de contato (grade com rotulos) a partir de video/out/folha_<caso>/lista.json."""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

pasta = Path(__file__).resolve().parent.parent / "video" / "out" / f"folha_{sys.argv[1]}"
lista = json.loads((pasta / "lista.json").read_text(encoding="utf-8"))
ims = [Image.open(a["arq"]) for a in lista]
w, h = ims[0].size
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 8
linhas = (len(ims) + cols - 1) // cols
grade = Image.new("RGB", (cols * w, linhas * (h + 28)), "#222")
d = ImageDraw.Draw(grade)
try:
    fonte = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 15)
except OSError:
    fonte = ImageFont.load_default()
for i, (a, im) in enumerate(zip(lista, ims)):
    x, y = (i % cols) * w, (i // cols) * (h + 28)
    grade.paste(im, (x, y + 28))
    d.text((x + 4, y + 5), f"{i:02d} {a['bloco']} · {a['rot']}", fill="#FFB020", font=fonte)
grade.save(pasta / "folha.png")
print(pasta / "folha.png", grade.size)
