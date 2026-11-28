# 💬 Chat Overlay para OBS — Twitch

Overlay de chat da Twitch para o OBS Studio, com foto de perfil, nome em destaque e balão
de mensagem. Funciona direto do **GitHub Pages**, sem servidor, sem login e sem depender
do Social Stream Ninja.

- ✅ Mensagens empilhadas com animação suave
- ✅ Foto de perfil, insígnias (streamer, mod, VIP, sub) e cor de cada usuário
- ✅ Emotes da Twitch (inclusive animados) + 7TV, BTTV e FFZ
- ✅ Texto grande encolhe sozinho para caber
- ✅ Subs, raids e presentes destacados
- ✅ Mensagens apagadas por moderadores somem do overlay
- ✅ Página de configuração com prévia ao vivo e 7 temas prontos

## Como usar

1. Abra a página de configuração: `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`
2. Ajuste o visual (tema, tamanhos, cores, tempo para sumir...) vendo a prévia.
3. Clique em **Copiar link**.
4. No OBS: **Fontes → + → Navegador**. Cole o link em **URL**, com largura **660** e altura **700**
   (ou o tamanho que você usou na prévia), e **apague o CSS personalizado**.
5. Posicione a fonte na área preta da cena.

O link do OBS é **fixo e curto** (`.../overlay.html`) e nunca precisa ser trocado. As configurações
ficam em dois arquivos deste repositório, e o overlay os relê sozinho a cada minuto:

- **`config.json`**: aparência e opções. Na página de configuração, clique em **Salvar aparência no GitHub**.
- **`palavroes.txt`**: lista de palavrões, uma por linha. Pode ser editada direto no GitHub (ícone de lápis)
  ou pelo botão **Salvar palavrões no GitHub**.

Depois de salvar (**Commit changes**), o overlay do OBS se atualiza em 1 a 2 minutos.

## Configurações disponíveis

| Grupo | Opções |
|---|---|
| Layout | direção (novas embaixo/em cima), alinhamento, mensagens na tela, sumir depois de X s (ou nunca), espaçamento, margem, animação |
| Texto | fonte (15 do Google Fonts), espessura, tamanho, tamanho mínimo, linhas antes de encolher, cor, contorno, sombra, máximo de letras, máximo de palavras |
| Nome | tamanho, fundo, cor, cor do usuário da Twitch, maiúsculas, insígnias |
| Avatar | mostrar/ocultar, tamanho, cor e espessura da moldura, moldura na cor do usuário |
| Caixa | cor, opacidade, borda, arredondamento, sombra, barra na cor do usuário |
| Emotes e filtros | tamanho dos emotes, 7TV/BTTV/FFZ, esconder `!comandos`, mostrar subs/raids, ignorar bots |
| Filtro de palavrões | liga/desliga, lista editável, bloqueio de nomes, campo para testar uma mensagem |

## Filtro de palavrões

Se a mensagem tiver uma palavra da lista **em qualquer lugar** (começo, meio ou fim), ela
inteira não aparece no overlay. O filtro reconhece:

- acentos e MAIÚSCULAS (`MÉRDA`)
- letras repetidas (`porraaaa`, `caaaralho`)
- números e símbolos no lugar de letras (`p0rr4`, `m3rd@`)
- plural (`merdas`)
- palavra separada (`c a r a l h o`, `c.a.r.a.l.h.o`)
- frases (`filho da puta`, `vai tomar no cu`)

Palavras inocentes parecidas, como "cuidado", "computador" e "notário", **não** são bloqueadas.
Na lista, `*` no fim significa "começa com" (`merd*` bloqueia merda, merdinha...).

## Estrutura

```
index.html              página de configuração
overlay.html            o overlay (é este link que vai no OBS)
assets/js/settings.js   padrões, temas e conversão para o link
assets/js/twitch-chat.js  conexão com o chat (WebSocket anônimo)
assets/js/assets.js     fotos, insígnias e emotes
assets/js/overlay.js    montagem e animação das mensagens
assets/js/config.js     página de configuração
assets/css/             estilos
```

## Testar localmente

Os arquivos usam módulos JavaScript, então precisam de um servidor (não funcionam com
duplo clique no arquivo). Na pasta do projeto, rode:

```
npx serve .
```

Adicione `?demo=1` ao `overlay.html` para ver mensagens de exemplo.

## Serviços usados (gratuitos, sem chave)

- Chat: `irc-ws.chat.twitch.tv` (oficial da Twitch, somente leitura)
- Emotes: `static-cdn.jtvnw.net` (Twitch), 7tv.io, betterttv.net, frankerfacez.com
- Fotos de perfil e insígnias: api.ivr.fi (reserva: decapi.me)
