# Implantação, hospedagem e manutenção

## 1. Preparar a planilha (uma vez)
1. Na aba **Gestão de custos**, crie a coluna **`Link da evidência`** (coluna I), logo após "Evidências referência".
2. Para cada comprovante na pasta do Drive: clique com o botão direito → *Compartilhar* → *Copiar link* e cole na linha correspondente.
   - Alternativa: inserir o hiperlink diretamente no texto da coluna "Evidências referência" (Inserir → Link). O endpoint também reconhece.
3. A pasta deve estar como **"Qualquer pessoa com o link – Leitor"**. Não coloque documentos pessoais ou bancários dos participantes nessa pasta.
4. A planilha **não** precisa ser pública.

## 2. Publicar o endpoint (Google Apps Script)
1. Na planilha: *Extensões → Apps Script*.
2. Apague o conteúdo e cole `apps-script/Code.gs`. Salve.
3. Selecione a função `testarLeitura` → *Executar* → autorize. Veja no log: quantidade de linhas e colunas.
4. *Implantar → Nova implantação → Tipo: App da Web*
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
5. Copie a URL terminada em `/exec`.
6. Em `js/config.js`, preencha `ENDPOINT_URL: 'https://script.google.com/macros/s/…/exec'`.

Segurança: o endpoint lê **apenas** a aba "Gestão de custos", devolve apenas as 9 colunas da lista branca e não aceita escrita (não existe `doPost`). Nenhuma credencial fica no código do portal.
Ao alterar o Code.gs depois: *Implantar → Gerenciar implantações → Editar → Nova versão* (a URL permanece).

## 3. Hospedar (GitHub Pages — recomendado)
1. Crie um repositório público no GitHub e envie o conteúdo desta pasta (index.html na raiz).
2. *Settings → Pages → Source: Deploy from a branch → main / root*.
3. Em ~1 min o portal estará em `https://<usuario>.github.io/<repositorio>/` com HTTPS.

Alternativa: **Cloudflare Pages** → *Create project → Direct upload* → arraste a pasta. Também gera HTTPS.
Não abra o `index.html` com duplo clique para uso real: a política de segurança exige servidor HTTPS.

## 4. Rotina de atualização
Basta lançar ou editar na aba **Gestão de custos**. O portal consulta a fonte a cada 5 min (e ao clicar em *Atualizar*). Não é preciso mexer no código.

| Ação na planilha | Efeito no portal |
|---|---|
| Nova linha com `Despesa = Realizada` | Entra em Prestação de Contas, KPIs, gráficos, evidências |
| `Prevista` → `Realizada` | Sai de Planejamento e entra em Realizado (mesma linha, sem duplicidade) |
| Preencher "Link da evidência" | Status muda para "Evidência disponível" com botão de acesso |
| Nova categoria/destino | Aparecem automaticamente nos filtros e gráficos |

Boas práticas: não use linhas de subtotal dentro da tabela (a linha de total no fim é ignorada automaticamente); mantenha `Despesa` como "Realizada" ou "Prevista"; nomeie a evidência começando pela data `dd.mm.aaaa_` — **essa data prevalece** sobre a coluna Data (regra aprovada).

## 5. Regras de negócio configuráveis (`js/config.js`)
| Parâmetro | Valor atual | Observação |
|---|---|---|
| `LOTES_PRINCIPAIS` | 24 | Base dos cálculos por lote |
| `ARRECADACAO` | R$ 2.700 + R$ 470 por lote | 100% recebido |
| `DER_RULE` | categoria = Documentação | Validado em 06/12/2026. Se surgir Documentação não ligada ao DER, ajustar a regra |
| `MATERIAIS` | 4 grupos por termos | Apenas lançamentos "Produto" realizados |
| `MARCOS` | 7 frentes por termos | Lançamentos sem termo vão para "Outras atividades" |
| Textos institucionais | `TEXTOS` | Editáveis sem tocar no restante do código |

Recursos próprios da Lauzer = investimento realizado − arrecadação (validado). O portal informa que a forma de recomposição será definida com os participantes e **não** exibe valor por lote como cobrança.

## 6. Comportamento em falhas
- Fonte fora do ar: mantém a última versão válida e exibe aviso com o horário da sincronização.
- Primeiro acesso sem fonte e sem cache: usa o snapshot de 06/12/2026, sinalizado como "Dados de contingência".
- O link "pontos de atenção" (menu lateral) lista inconsistências detectadas a cada carga.

## 7. Dependências externas
- Google Apps Script (dados) — requer internet.
- Fonte Inter (Google Fonts) — opcional; sem internet usa a fonte do sistema.
- Chart.js está embarcado.
