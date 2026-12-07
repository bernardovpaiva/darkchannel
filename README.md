# darkchannel — vídeos curtos explicativos feitos com IA, de ponta a ponta

Pipeline local e gratuito para produzir vídeos verticais (TikTok, Reels, Shorts) no formato "caso explicado":
roteiro baseado em fonte oficial → voz sintética → animação com bonequinhos vetoriais → legenda sincronizada palavra a
palavra → câmera que se aproxima na palavra-chave → checagens automáticas → vídeo final + texto do post.

O repositório traz um **exemplo completo** (`exemplo_af447`, o voo Air France 447, com base no relatório final do BEA)
para você rodar e entender o formato antes de fazer o seu.

> Projeto de referência. Troque nome, cores e símbolo em `video/src/marca.ts` e `video/src/componentes/Logo.tsx`.

## Como funciona

```mermaid
flowchart LR
  A[Relatório oficial] --> B[ficha_fatos.md]
  B --> C[roteiro.json]
  C --> D[produzir_audio.py<br/>voz Chatterbox + mixagem]
  D --> E[alinhar.py<br/>Whisper: tempo de cada palavra]
  E --> F[camera.py<br/>diretor de câmera]
  F --> G[checar.py<br/>checagens]
  G --> H[folha.mjs<br/>folha de contato]
  H --> I[Remotion render<br/>.mp4 1080x1920]
```

| Etapa | Arquivo | O que faz |
|---|---|---|
| Roteiro | `casos/<id>/roteiro.json` | blocos com cena, falas, efeitos sonoros, marcos e câmera |
| Voz | `tools/produzir_audio.py` | gera cada fala com Chatterbox (cache por fala), acelera, mixa trilha e SFX em −14 LUFS |
| Sincronia | `tools/alinhar.py` | Whisper local transcreve cada fala e casa com o texto do roteiro (tempo real de cada palavra); acusa repetições da voz |
| Câmera | `tools/camera.py` | aproxima na `*palavra-chave*`, viaja entre personagens sem cortar quando a cena é a mesma, respeita painéis e balões protegidos |
| Checagens | `tools/checar.py` | volume, distância voz × trilha, gancho, final em loop, legenda, sincronia, efeitos, enquadramento |
| Revisão visual | `video/tools/folha.mjs` + `tools/grade.py` | um quadro no fim de cada movimento de câmera, numa grade para olhar |
| Vídeo | `video/src/VideoCaso.tsx` | composição Remotion: cenas, legenda pop, câmera, SFX |

## Requisitos
- Windows, macOS ou Linux com **Python 3.11** e **Node.js 20+**.
- ~10 GB livres (modelos de voz e Whisper são baixados na primeira vez).
- CPU dá conta: cada fala nova leva ~1–2 min; o render de 1min45 leva ~3 min.

## Instalação

```bash
# 1) Voz + ferramentas
python -m venv .venv-cb
.venv-cb/Scripts/python -m pip install -r requirements-voz.txt        # Linux/macOS: .venv-cb/bin/python

# 2) Whisper (ambiente separado para não conflitar com o Chatterbox)
python -m venv .venv-whisper
.venv-whisper/Scripts/python -m pip install -r requirements-whisper.txt

# 3) Vídeo
cd video && npm ci && cd ..
```

### Vozes de referência (uma vez)
O Chatterbox clona o timbre de uma gravação de referência. Aqui as referências são **sintéticas**, geradas com vozes
pt-BR do Piper (cadu e jeff, treinadas com dados de licença livre), para não depender da voz de ninguém:

1. Baixe `pt_BR-cadu-medium.onnx` e `pt_BR-jeff-medium.onnx` (com os `.onnx.json`) do repositório
   [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices) para `voz/modelos/`.
2. `python -m venv .venv-ref && .venv-ref/Scripts/python -m pip install -r requirements-referencias.txt`
3. `.venv-ref/Scripts/python tools/referencias_sinteticas.py` → gera `voz/referencias/R*.wav`.
   As vozes usadas pelo pipeline estão em `tools/vozes_canal.py` (narrador = R7, cabine = R6 + filtro de rádio).

### Efeitos sonoros (uma vez)
`.venv-cb/Scripts/python tools/sfx.py` → sintetiza os SFX em `video/public/sfx/` (só FFmpeg, sem arquivos de terceiros).

## Rodar o exemplo

```bash
# voz, sincronia e câmera (a 1ª vez baixa os modelos; rode e vá tomar um café)
PYTHONIOENCODING=utf-8 .venv-cb/Scripts/python tools/produzir_audio.py exemplo_af447

# checagens: precisa dar 0 FALHA
PYTHONIOENCODING=utf-8 .venv-cb/Scripts/python tools/checar.py exemplo_af447

# folha de contato (opcional, recomendado)
cd video && node tools/folha.mjs exemplo_af447 0.3 && cd .. && .venv-cb/Scripts/python tools/grade.py exemplo_af447 8

# render
cd video && npx remotion render src/index.ts VideoCaso ../saida/exemplo_af447.mp4 --props=public/casos/exemplo_af447/timeline.json
```

Para mexer nas cenas com pré-visualização ao vivo: `cd video && npx remotion studio`.

## Formato do roteiro (`casos/<id>/roteiro.json`)

```jsonc
{
  "caso": "exemplo_af447", "numero": "001", "titulo": "Voo AF447", "fonte": "BEA, relatório final (julho de 2012)",
  "config": { "estilo": "v2", "velocidade": 1.38, "fator_pausa": 0.45, "trilha": "tensao", "trilha_volume": 0.08,
              "camera": "hibrida", "sincronia": "whisper", "vozes": { "narrador": { "exaggeration": 0.72 } } },
  "blocos": [
    {
      "id": "gelo",
      "cena": { "tipo": "gelo_sensor", "velocidade_ini": 275, "velocidade_fim": 60,
                "marcos": { "normal": "normal", "queda": "despenca" } },      // efeitos da cena presos a palavras
      "sfx": [ { "som": "whoosh", "em": 0.0 }, { "som": "impacto", "na": "despenca", "vol": 0.55 } ],
      "falas": [ { "voz": "narrador",
                   "texto": "O avião voava normal... mas no painel, a velocidade *despenca*.",  // *destaque*
                   "pausa": 0.2 } ]
      // opcional: "camera": [{ "na": "palavra", "sujeito": "copiloto2", "plano": "proximo" }]
      // opcional na fala: "falado" (como a voz deve ler), "tela" (balão), "semente" (outra tomada da voz)
    }
  ]
}
```

Cenas disponíveis no exemplo: `aviao_noite`, `aviao_queda`, `cabine`, `gelo_sensor`, `manche`, `altitude`, `estol`, `cta`,
`paradoxo`, `despenca`, `impacto`, `silencio`, `busca`, `calendario`, `sondas`, `pergunta`. Para criar outras, veja
`video/src/cenas2/` e cadastre sujeitos/painéis protegidos em `video/src/cenas2/sujeitos.json`.

## Usando com o Claude Code
`.claude/skills/video/SKILL.md` descreve o processo inteiro como um comando `/video <id>`: pesquisa, ficha de fatos,
roteiro, cenas, áudio, checagens, folha de contato, render e post.

## Boas práticas que o pipeline assume
- **Fonte oficial sempre** (BEA, NTSB, CENIPA, AAIB...). Cada fato do vídeo tem seção/página na ficha.
- **Causa → consequência explícita** em cada elo da história, para o público não precisar deduzir.
- **Rotule como conteúdo gerado por IA** nas plataformas (voz sintética realista).
- Sem imagens reais de vítimas ou destroços; foco na cadeia de falhas, não em culpar pessoas.

## Licenças
- Código deste repositório: **MIT** (ver `LICENSE`).
- [Remotion](https://www.remotion.dev/license): licença própria — gratuita para pessoas físicas e equipes pequenas;
  empresas maiores precisam de licença comercial. Confira antes de usar profissionalmente.
- [Chatterbox](https://github.com/resemble-ai/chatterbox) (voz): MIT. [faster-whisper](https://github.com/SYSTRAN/faster-whisper): MIT.
- Vozes [Piper](https://huggingface.co/rhasspy/piper-voices) usadas como referência: confira o cartão de cada modelo.
- O relatório do BEA não é redistribuído aqui; a ficha de fatos aponta o link oficial.
