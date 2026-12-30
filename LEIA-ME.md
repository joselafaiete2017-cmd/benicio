# Convite de aniversário interativo

## Onde alterar
- **Dados da festa, textos e WhatsApp:** `config.js` (único arquivo que precisa editar).
  - WhatsApp: campo `whatsapp`, só números, com 55 + DDD. Ex.: `5511912345678`.
  - Data `AAAA-MM-DD` e horário `HH:MM` liberam o botão de calendário.
- **Fotos da criança:** substitua, mantendo o nome:
  - `assets/fotos/foto-crianca-01.jpg`
  - `assets/fotos/foto-crianca-02.jpg`
  - `assets/fotos/foto-crianca-03.jpg`
  Formato ideal: retrato 4:5 (ex.: 900 x 1125), menos de 300 KB.
  Para mais fotos, acrescente linhas em `fotos` no `config.js`.
- **Música:** substitua `assets/audio/musica.mp3`.

## Imagens (troque o arquivo mantendo o nome)
| Arquivo | Onde aparece |
|---|---|
| assets/pooh/pooh.png | Destaque da tela principal |
| assets/pooh/pooh-em-pe.png | Informações da festa |
| assets/pooh/pooh-sentado.png | Galeria |
| assets/pooh/pooh-pensativo.png | Formulário de confirmação |
| assets/pooh/pooh-com-abelhas.png | Depois de confirmar |
| assets/pooh/pooh-comemorando.png | Final do convite |
| assets/cenario/fundo-bosque.png | Cenário de fundo |
| assets/cenario/caixa-presente.png | Textura da caixa |

As demais poses ficam guardadas em `assets/pooh/` e `assets/pooh/extras/`.
Para usar outra, mude o caminho em `imagens` no `config.js`.
As imagens mantêm sempre a proporção original.

A abertura é feita com o ursinho original "Bento" em 3D. O código-fonte está em `js/bento-fonte.js`;
`js/bento.js` é a versão compilada (com Three.js, licença em `js/LICENCA-three.txt`).

## Como executar
Extraia o ZIP e abra `index.html` no navegador.

## Como publicar e gerar o link
**Netlify Drop (mais simples):** acesse https://app.netlify.com/drop, arraste a pasta
`convite` e copie o link. Crie a conta gratuita para o site não expirar.

**GitHub Pages:** crie um repositório, envie o conteúdo da pasta (com `index.html` na raiz),
vá em Settings > Pages > Deploy from a branch > main > /(root) e aguarde o link.

Atenção: quem tiver o link verá as fotos e o endereço. Envie só para os convidados.

## Antes de enviar
1. Preencha o `config.js`.
2. Abra o link publicado no celular e faça uma confirmação de teste.
