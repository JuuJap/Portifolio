# JuuJ — Portfólio Crimson

Site pessoal responsivo, desenvolvido em HTML, CSS e JavaScript puro, sem build ou frameworks. Inclui vídeo de fundo, áudio opcional, presença do Discord via Lanyard e repositórios públicos do GitHub.

## Estrutura

```text
.
├── index.html                 # Página única
├── assets/
│   ├── images/                # Avatar, poster, cursor e placeholder
│   ├── audio/                 # Trilha sonora
│   └── video/                 # Vídeo de fundo
├── css/
│   ├── style.css              # Layout, tema, animações e responsividade
│   └── discord.css            # Card de presença
├── js/
│   ├── config.js              # Configuração do perfil
│   ├── main.js                # Player, fundo e repositórios GitHub
│   └── integrations/
│       └── discord.js         # Lanyard: REST e WebSocket
├── tools/
│   └── generate_audio.py      # Geração opcional da trilha
├── docs/
│   └── github-profile/        # README e banner opcionais do perfil GitHub
├── .gitignore
├── .nojekyll
└── README.md
```

## Executar localmente

Abra `index.html` no navegador ou, na raiz desta pasta, execute:

```bash
python -m http.server 8000
```

Acesse `http://localhost:8000`. O VS Code com Live Server também funciona. As integrações externas exigem internet. A música começa pelo botão de reprodução, respeitando as restrições de autoplay do navegador.

## Publicar no GitHub Pages

1. Na conta `JuuJap`, crie ou utilize o repositório público `juujap.github.io`. Se já existir, preserve e revise o conteúdo antes de substituir arquivos.
2. Envie o **conteúdo da raiz deste projeto**, com `index.html` e `.nojekyll` diretamente na raiz do repositório. Não envie uma pasta extra envolvendo todos os arquivos.
3. Em **Settings → Pages**, selecione **Deploy from a branch**, branch `main`, pasta `/ (root)` e salve.
4. O endereço previsto é https://juujap.github.io/.

As pastas `tools/` e `docs/` são opcionais para a hospedagem. O README e o banner em `docs/github-profile/` são materiais para o repositório público separado `JuuJap/JuuJap`, somente se desejar personalizar o perfil do GitHub. Não são uma segunda versão do site.

## Personalização e manutenção

- `js/config.js`: conta GitHub, ID público do Discord, nome alternativo, biografia, redes sociais, volume e repositórios fixados.
- `index.html`: apresentação, textos, links e metadados.
- `css/style.css`: identidade visual, layout, controles, animações e responsividade.
- `css/discord.css`: aparência do card Discord.
- `js/main.js`: controles de áudio e vídeo, lista de repositórios públicos e estados de erro.
- `js/integrations/discord.js`: presença, avatar, atividades, Spotify quando disponível, reconexão e fallback REST.

A presença Discord depende da Lanyard e da permanência no servidor do serviço. Não exige token nem backend. As atividades compartilhadas poderão ficar públicas; ajuste a privacidade no Discord. A lista de repositórios depende da API pública do GitHub, sujeita a limites e indisponibilidade.

## Mídia e direitos de uso

O avatar, cursor e vídeo foram fornecidos pelo titular do projeto. O vídeo contém marca de origem MoeWalls; a licença de redistribuição não foi verificada. Confirme as permissões dos arquivos antes de publicar, ou utilize alternativas próprias/licenciadas.

A faixa `assets/audio/crimson-nights.mp3` foi sintetizada sem samples de terceiros. O script opcional `tools/generate_audio.py` requer NumPy, SciPy e FFmpeg e recria o MP3 na pasta correta. Não é necessário executá-lo para usar o site.

O projeto não utiliza tokens de acesso nem cookies de rastreamento próprios. O GitHub e a Lanyard são serviços externos.
