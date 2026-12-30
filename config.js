/* =====================================================================
   CONFIGURAÇÃO DO CONVITE  —  este é o ÚNICO arquivo que você precisa editar.
   Troque apenas o que está entre aspas e salve como texto (UTF-8).
   ===================================================================== */
window.CONFIG = {
  // >>> DADOS DO ANIVERSÁRIO
  nome: "Benicio Oliveira Rocha",
  idade: "1 aninho ",            // ex.: "2"

  // >>> DATA E HORA (usadas na tela e no botão de calendário)
  data: "2027-05-01",                    // formato AAAA-MM-DD, ex.: "2027-03-14"
  horario: "16:30",                 // formato HH:MM, ex.: "15:00"
  duracaoHoras: 4,

  // >>> LOCAL
  local: "casa da vovó",
  endereco: "Rua Esmeralda 115aA",

  // >>> WHATSAPP DE QUEM RECEBE AS CONFIRMAÇÕES
  // Só números: 55 + DDD + número. Ex.: "5511912345678"
  whatsapp: "553198491965",

  // >>> TEXTOS
  tituloPrincipal: "pensa em algo ",
  textoConvite: "pensa em algo",

  // >>> FOTOGRAFIAS DA CRIANÇA
  // Substitua os arquivos em assets/fotos/ mantendo o mesmo nome,
  // ou acrescente novas linhas aqui.
  fotos: [
    { arquivo: "assets/fotos/foto-crianca-01.jpg", legenda: "" },
    { arquivo: "assets/fotos/foto-crianca-02.jpg", legenda: "" },
    { arquivo: "assets/fotos/foto-crianca-03.jpg", legenda: "" }
  ],

  // >>> IMAGENS DECORATIVAS (substitua o arquivo mantendo o nome)
  imagens: {
    principal:    "assets/pooh/pooh.png",
    informacoes:  "assets/pooh/pooh-em-pe.png",
    galeria:      "assets/pooh/pooh-sentado.png",
    confirmacao:  "assets/pooh/pooh-pensativo.png",
    enviado:      "assets/pooh/pooh-com-abelhas.png",
    despedida:    "assets/pooh/pooh-comemorando.png",
    fundo:        "assets/cenario/fundo-bosque.png",
    caixa:        "assets/cenario/caixa-presente.png"   // textura da caixa
  },

  // >>> MÚSICA (só toca depois de um toque do convidado). Deixe "" para remover.
  musica: "assets/audio/musica.mp3"
};
