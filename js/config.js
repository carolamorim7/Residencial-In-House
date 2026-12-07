/* =========================================================================
 * CONFIGURAÇÃO — PARÂMETROS INSTITUCIONAIS (não são lançamentos financeiros)
 * Os lançamentos vêm exclusivamente da aba "Gestão de custos".
 * ========================================================================= */
window.IH_CONFIG = {
  // URL do App da Web do Google Apps Script (ver docs/MANUTENCAO.md).
  // Enquanto vazio, o portal usa cache local ou o snapshot de contingência, sinalizando isso na tela.
  ENDPOINT_URL: 'https://script.google.com/macros/s/AKfycbyTnMO8mh17gaOgbULE0NR7rdGtLZx9lBX51VrKphMkIZQmTMSPlPyhdp-6wFa6eIHTEg/exec',

  REFRESH_MINUTES: 5,
  CACHE_KEY: 'ih_portal_cache_v1',

  // Pasta pública de evidências (Google Drive)
  EVIDENCE_FOLDER_URL: 'https://drive.google.com/drive/folders/1KyhIKdRy_Y7T-QKEd73oTrGJPFK7DYKe',

  // ---- Participação dos terrenos (parâmetros aprovados) ----
  LOTES_PRINCIPAIS: 24,
  ARRECADACAO: [
    { fase: '1ª fase de arrecadação', porLote: 2700 },
    { fase: '2ª fase de arrecadação', porLote: 470 }
  ],
  ARRECADACAO_RECEBIDA_PCT: 100, // 100% recebido dos 24 lotes (informado e validado)

  TERRENOS_ADICIONAIS: {
    quantidade: 2,
    texto: 'Os valores de participação serão definidos posteriormente, proporcionalmente à área dos terrenos e sujeitos à validação dos responsáveis.'
  },

  SITUACOES_ESPECIFICAS: [
    { titulo: 'Terreno principal vago', texto: 'Um terreno principal está vago e em processo de conclusão de venda.' },
    { titulo: 'Terreno vendido com financiamento', texto: 'Um terreno foi vendido mediante financiamento e possui saldo pendente de quitação, cuja regularização ainda está em avaliação com o comprador.' }
  ],

  // ---- Regras de classificação (documentadas em docs/MANUTENCAO.md) ----
  // DER: todos os lançamentos da categoria "Documentação" (validado em 06/12/2026).
  DER_RULE: { categoria: 'Documentação' },

  // Materiais adquiridos: lançamentos "Produto" cuja descrição contém um dos termos do grupo.
  MATERIAIS: [
    { grupo: 'Tanque e biodigestor', termos: ['tanque', 'biodigestor'] },
    { grupo: 'Hidráulica e elétrica', termos: ['materiais hidráulicos', 'tubos', 'curvas', 'conexões'] },
    { grupo: 'Cercamento', termos: ['mourão', 'arame', 'fio eletroplástico'] },
    { grupo: 'Equipamentos', termos: ['perfurador', 'roçadeira a gasolina', 'bomba de abastecimento'] }
  ],

  // Marcos de execução (agrupamento por termos da descrição; valores sempre calculados da planilha)
  MARCOS: [
    { nome: 'Cercamento e demarcação', termos: ['cercamento', 'mourão', 'arame', 'fio eletro', 'demarcação'] },
    { nome: 'Liberação da ponte junto ao DER', termos: ['der', 'planialtimetrico', 'art ponte'] },
    { nome: 'Movimentação de terra e acessos', termos: ['retroescavadeira', 'diesel', 'pó de pedra'] },
    { nome: 'Construção da ponte', termos: ['ponte'] },
    { nome: 'Rede de água e esgoto', termos: ['hidráulicos', 'tanque', 'biodigestor', 'esgoto', 'tubos', 'curvas', 'padrão de água'] },
    { nome: 'Energia, sinalização e portão', termos: ['padrão de energia', 'placas', 'portão'] },
    { nome: 'Paisagismo e área comum', termos: ['mudas', 'adubo', 'sementes', 'plantação', 'jabuticab', 'redário', 'formigas', 'projeto 3d', 'limpeza'] }
  ],

  TEXTOS: {
    destaque: 'Cada contribuição representa uma parte importante deste projeto. Nosso compromisso é transformar esses recursos em melhorias concretas, buscando eficiência, organização e transparência em cada etapa.',
    institucional: [
      'Mais do que construir infraestrutura, estamos construindo um projeto coletivo.',
      'A Lauzer coloca à disposição sua experiência em engenharia, estrutura operacional e capacidade de gestão para transformar recursos em melhorias concretas.',
      'Nosso objetivo é buscar soluções eficientes, negociar melhor, planejar cada etapa e fazer com que cada contribuição seja aproveitada da melhor maneira possível.',
      'Sabemos que um projeto dessa dimensão exige muito mais do que recursos financeiros. Exige dedicação, conhecimento, organização e pessoas dispostas a fazer acontecer.',
      'Por isso, nosso compromisso é continuar trabalhando, registrando e compartilhando cada evolução, para que todos possam acompanhar de perto o que está sendo construído e como cada recurso está sendo aplicado.'
    ],
    alemPlanilha: [
      'Nem todo esforço necessário para transformar um projeto em realidade aparece integralmente em uma planilha financeira.',
      'Além dos investimentos documentados, existem atividades de gestão, mobilização, negociação, acompanhamento técnico e apoio operacional que demandam tempo, conhecimento e dedicação.',
      'Durante a execução, parte dos recursos operacionais e materiais utilizados não teve seu registro financeiro integralmente consolidado — como parcelas adicionais de combustível para operação de equipamentos, apoio de mão de obra e outras necessidades de campo.',
      'Essas informações são reconhecidas como parte do esforço envolvido no projeto, mas não são incorporadas aos indicadores financeiros sem documentação e validação.',
      'Nosso compromisso é continuar registrando e compartilhando as despesas documentadas, mantendo a transparência sobre os recursos aplicados.'
    ],
    der: 'Durante o processo de liberação da ponte, o empreendimento enfrentou exigências adicionais e procedimentos burocráticos por parte do DER, que demandaram a elaboração de projetos específicos e a contratação de mão de obra técnica indicada. Essas solicitações geraram custos adicionais que não estavam contemplados integralmente no orçamento inicial, impactando o investimento total realizado. Os valores correspondentes estão discriminados nas atividades relacionadas, permitindo a identificação e a rastreabilidade dos gastos.',
    adicionais: 'Os valores que vierem a ser arrecadados dos terrenos adicionais serão registrados individualmente e terão sua destinação documentada. Esses recursos poderão ser direcionados às necessidades complementares do empreendimento, especialmente despesas não previstas e demandas futuras, mantendo o registro e a prestação de contas compartilhados com todos os participantes.',
    lauzerAporte: 'Valor aplicado com recursos próprios da Lauzer Construtora para viabilizar a continuidade das etapas. A forma de recomposição será definida em conjunto com os participantes e apresentada em reunião.',
    encerramento: [
      'Um empreendimento construído coletivamente exige mais do que recursos financeiros.',
      'Exige planejamento, conhecimento, dedicação e pessoas dispostas a fazer acontecer.',
      'A Lauzer coloca sua experiência em engenharia, sua estrutura operacional e sua capacidade de gestão a serviço desse objetivo, buscando soluções eficientes e economicamente viáveis.',
      'Cada material adquirido, cada profissional mobilizado e cada etapa executada representam um avanço na construção desse sonho.',
      'Nosso compromisso é continuar trabalhando, registrando e compartilhando cada evolução, para que todos possam acompanhar de perto o que está sendo construído e como cada recurso está sendo aplicado.',
      'Porque, no final, o que estamos construindo vai muito além da infraestrutura: estamos realizando um projeto que nasceu da vontade de todos.'
    ]
  }
};

/* =====================================================================
 * PALETA DOS GRÁFICOS — para mudar cores, altere apenas os códigos HEX
 * ===================================================================== */
window.IH_PALETA = {
  branco: '#FFFFFF',   // Realizado, arrecadação, categoria Produto
  marfim: '#EFE9DD',   // Marfim Pérola: Previsto, categoria Serviço externo
  ouro:   '#B8904A',   // Ouro Envelhecido (destaque): Lauzer, DER, Documentação
  nudes: ['#D8C3A5', '#C9A882', '#E6D5C3', '#A88B6E', '#CDB89A', '#8E7B69', '#E9DCCB', '#BFA58A']
};

(function () {
  if (!window.Chart) return;
  const P = window.IH_PALETA;
  const MAPA = {
    '#2ED3C6': P.branco,   // antigo turquesa
    '#7FB6FF': P.marfim,   // antigo azul claro
    '#FFA24C': P.ouro,     // antigo laranja
    '#FFFFFF': P.nudes[0], // categoria Mão de obra e linha "Acumulado"
    '#3DDC84': P.nudes[1], // antigo verde
    '#B49CFF': P.nudes[2], '#FF8FB1': P.nudes[3], '#CBCBCB': P.nudes[4],
    '#5EE6FF': P.nudes[5], '#FFD66B': P.nudes[6], '#8FA3C7': P.nudes[7],
    '#FF5C6C': P.nudes[3], '#A7F3D0': P.nudes[2]
  };
  const troca = c => (typeof c === 'string' && MAPA[c.toUpperCase()]) || c;
  Chart.register({
    id: 'ihPaleta',
    beforeUpdate(chart) {
      chart.data.datasets.forEach(ds => {
        if (ds._ihPaleta) return; // evita trocar a cor duas vezes
        ['backgroundColor', 'borderColor', 'pointBackgroundColor'].forEach(k => {
          if (Array.isArray(ds[k])) ds[k] = ds[k].map(troca);
          else if (ds[k]) ds[k] = troca(ds[k]);
        });
        ds._ihPaleta = true;
      });
    }
  });
})();
