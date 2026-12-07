# Residencial In-House — Portal de Transparência

Portal estático (HTML5 + CSS3 + JavaScript + Chart.js) alimentado pela aba **"Gestão de custos"** do Google Planilhas, por meio de um endpoint **somente leitura** em Google Apps Script.

## Estrutura

```
index.html              Casca da aplicação (navegação + 7 módulos)
css/styles.css          Identidade visual (paleta #00133E, Inter/Roboto), responsivo
js/config.js            PARÂMETROS (arrecadação, lotes, textos, regras DER/materiais/frentes, URL do endpoint)
js/datasource.js        Integração: online → última versão válida (cache) → snapshot de contingência
js/engine.js            Motor de dados e cálculos (normalização, datas, evidências, KPIs) — sem DOM
js/ui.js                Componentes: KPIs, gráficos, tabela (busca/ordenação/paginação/exportação), painel de detalhe
js/pages.js             Os 7 módulos (cada um com filtros próprios e isolados)
js/app.js               Navegação, sincronização, indicador de conexão, pontos de atenção
js/vendor-chart.min.js  Chart.js 3.9.1 (MIT) embarcado — não depende de CDN
data/snapshot.js        Cópia de contingência da aba (06/12/2026), usada só se a fonte e o cache falharem
apps-script/Code.gs     Endpoint de leitura (publicar como App da Web)
docs/MANUTENCAO.md      Implantação, hospedagem e manutenção
docs/RELATORIO_TESTES.md Testes executados
```

Comece por **docs/MANUTENCAO.md**.
