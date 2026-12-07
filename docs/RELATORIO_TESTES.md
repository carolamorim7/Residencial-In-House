# Relatório de testes — 06/12/2026

## Conciliação (motor de cálculo, Node.js, base: aba "Gestão de custos")
| Verificação | Resultado | Esperado |
|---|---|---|
| Lançamentos válidos / linha de total ignorada | 112 / 1 (L114) | 112 / 1 |
| Realizados / previstos | 55 / 57 | 55 / 57 |
| Investimento realizado | R$ 139.227,64 | R$ 139.227,64 (aprovado) |
| Investimento previsto | R$ 298.000,00 | R$ 298.000,00 |
| Realizado + previsto = E114 | R$ 437.227,64 | ✔ |
| Arrecadação | R$ 76.080,00 | ✔ |
| Recursos próprios Lauzer | R$ 63.147,64 (45,36%) | ✔ |
| Coberto pela arrecadação | 54,64% | ✔ |
| Realizado / previsto por lote | R$ 5.801,15 / R$ 12.416,67 | ✔ |
| Categorias (Produto/Serviço ext./Documentação/MO) | 64.870,69 / 52.894,00 / 13.272,95 / 8.190,00 | ✔ |
| Destinos (Infra/Doc-Projetos/Área Comum) | 122.163,51 / 13.272,95 / 3.791,18 | ✔ |
| Soma mensal (data da evidência) = realizado | ✔ | ✔ |
| DER (7 lançamentos, incl. L56) | R$ 13.272,95 (9,53%) | ✔ |
| Materiais adquiridos (12 lançamentos) | R$ 39.189,09 | ✔ |
| Números BR ("R$ 1.234,56", "10.606") | Convertidos corretamente | ✔ |
| Prevista → Realizada (L86 Pergolado) | Realizado +8.600, previsto −8.600, 112 linhas | Sem duplicidade ✔ |
**37/37 verificações aprovadas.**

## Integração e atualização (Chromium headless, endpoint simulado)
| Cenário | Resultado |
|---|---|
| Carga online | "Conectado à planilha", 112 registros |
| Alteração na fonte + botão Atualizar (1 linha mudou de situação + 1 nova linha com valor "1.234,56") | Investido R$ 149.062,20; previsto R$ 289.400,00; 113 registros ✔ |
| Fonte indisponível após carga | Mantém última versão válida + aviso com horário ✔ |
| Recarregar página sem fonte | Usa cache local ("Exibindo última versão válida") ✔ |
| Sem endpoint e sem cache | Snapshot com aviso "Dados de contingência" ✔ |
| Atualização automática | `setInterval` de 5 min + nova tentativa ao voltar à aba |

## Interface
| Teste | Resultado |
|---|---|
| 7 módulos, desktop 1440px e celular 390px | Renderizam sem erros de JavaScript ✔ |
| Filtro de categoria → tabela | 7 lançamentos (Documentação) ✔ |
| Clique em linha → painel de detalhe | ✔ |
| Abas DER e Materiais (totais) | R$ 13.272,95 / R$ 39.189,09 ✔ |
| Simulador +20% sobre previsto | R$ 357.600,00 (base não alterada) ✔ |

## Pendente de validação no ambiente real (dependem da publicação)
- Chamada ao endpoint Apps Script real (o ambiente de teste não tem acesso ao Google).
- Links individuais de evidência: dependem da coluna "Link da evidência". Hoje: 51 com referência e link pendente, 3 a disponibilizar (08/12/2026), 1 sem comprovante (L42).
