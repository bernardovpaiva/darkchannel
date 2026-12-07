---
name: video
description: Produz um vídeo curto vertical de "caso explicado" de ponta a ponta — pesquisa na fonte oficial, ficha de fatos, roteiro, voz sintética, sincronia Whisper, câmera, checagens, render e texto do post. Use quando o usuário digitar /video (opcionalmente com o id do caso, ex.: /video exemplo_af447).
---

# /video — produzir um caso

Não invente fatos: tudo que o vídeo afirma precisa estar na ficha de fatos, com seção/página da fonte oficial.
Ferramentas: só as locais e gratuitas que já estão no projeto.

Ambientes (ver README):
- `.venv-cb/Scripts/python.exe` → voz (Chatterbox) e scripts em `tools/`
- `.venv-whisper/` → usado automaticamente pelo `produzir_audio.py`
- `video/` → Remotion (`npx remotion ...`)

## 0. Caso
- Use o id passado no comando. Pastas: `pesquisa/<id>/`, `casos/<id>/`, `saida/<id>/`.

## 1. Pesquisa
- Baixe o relatório oficial para `pesquisa/<id>/fontes/`, extraia o texto (`pdftotext -layout`).
- Monte `pesquisa/<id>/ficha_fatos.md` como em `pesquisa/exemplo_af447/ficha_fatos.md`: fato usado | valor na fonte |
  onde (§/página) + cuidados editoriais (provável × confirmado, o que é ilustrativo, tom).
- "Provavelmente" na fonte = "tudo indica" no vídeo. Falas reais só se citadas na fonte, como tradução livre.

## 2. Roteiro (`casos/<id>/roteiro.json`)
Copie `casos/exemplo_af447/roteiro.json`. Config padrão:
```json
"config": {"estilo": "v2", "velocidade": 1.38, "fator_pausa": 0.45, "trilha": "tensao", "trilha_volume": 0.08,
           "camera": "hibrida", "sincronia": "whisper", "vozes": {"narrador": {"exaggeration": 0.72}}}
```
Estrutura:
1. **Gancho** no 1º bloco (1,7–5 s), frase de impacto específica.
2. Contexto rápido → o detalhe pequeno → a cadeia de falhas, bloco a bloco.
3. **CTA no meio** (uma ação só), antes da revelação mais forte.
4. Desfecho / o detalhe que dói.
5. **Pergunta final** que gera comentário e emenda no gancho (loop).

Regras de texto:
- **Causa → consequência explícita, de forma sutil**: para cada elo, uma ponte curta ("mas no painel...", "agora sim, de
  verdade") e, se possível, um elemento visual sincronizado com a palavra (`marcos`).
- Duração 70–105 s. Se passar, corte detalhes secundários; se não couber, divida em partes.
- `*palavra*` = destaque na legenda e ponto de aproximação da câmera (1–2 por bloco).
- Números: `texto` com algarismos, `falado` por extenso. Pronúncias em `tools/pronuncia.py`.
- `marcos` na cena (`{"queda": "despenca"}`) e `sfx` com `"na": "palavra"` sincronizam efeitos com a fala.
- `camera` por bloco só quando o automático não serve: `[{"na": "palavra" | segundos, "sujeito": "...", "plano": "geral|medio|proximo|close"}]`.

## 3. Cenas
- Reaproveite as cenas de `video/src/cenas2/` (tipos mapeados em `video/src/VideoCaso.tsx`).
- Cena nova: `video/src/cenas2/Cenas<Nome>.tsx`, mapeie o `tipo` no `VideoCaso.tsx` e cadastre em
  `video/src/cenas2/sujeitos.json` os sujeitos (com fração de rosto) e os protegidos (painéis, textos, balões).
- Rode `npx tsc --noEmit -p .` em `video/`.

## 4. Áudio + sincronia + câmera
`PYTHONIOENCODING=utf-8 .venv-cb/Scripts/python.exe tools/produzir_audio.py <id>` (rode em segundo plano; ~1–2 min por fala nova na CPU).

## 5. Checagens (zero FALHA antes do render)
`PYTHONIOENCODING=utf-8 .venv-cb/Scripts/python.exe tools/checar.py <id>`
- `VOZ` (repetição do TTS) → `"semente": <n>` na fala e gere de novo.
- `CAMERA` → ajuste `sujeitos.json` ou mande a câmera no roteiro.

## 6. Folha de contato (as checagens não veem tudo)
`cd video && node tools/folha.mjs <id> 0.3 && cd .. && .venv-cb/Scripts/python.exe tools/grade.py <id> 8` →
olhe `video/out/folha_<id>/folha.png`: texto cortado, painel sob o logo, efeito fora de hora, personagem tapado.

## 7. Render
`cd video && npx remotion render src/index.ts VideoCaso ../saida/<id>/<id>.mp4 --props=public/casos/<id>/timeline.json`

## 8. Post
`casos/<id>/post.md`: legenda curta com a cadeia causa → consequência, pergunta final, fonte, aviso de conteúdo feito com
IA, 5 hashtags, comentário para fixar, checklist (marcar "conteúdo gerado por IA" na plataforma) e notas de checagem.
