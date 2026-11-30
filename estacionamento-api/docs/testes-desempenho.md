# Testes de desempenho

## Executar

Abra o terminal na raiz do projeto, onde esta o `pom.xml`, e execute:

```powershell
mvn -Dtest=EstacionamentoDesempenhoTest test
```

O codigo esta em `src/test/java/br/com/estacionamento/desempenho/EstacionamentoDesempenhoTest.java`. Nao precisa iniciar o servidor ou abrir a tela. O teste cria suas proprias instancias em memoria, sem interferir no estacionamento aberto no navegador.

Para executar todos os testes do projeto:

```powershell
mvn test
```

## Procedimento

Sao utilizados 100, 500 e 1.000 veiculos, sempre com o patio completamente ocupado. As dimensoes sao 10 filas com 10, 50 e 100 vagas por fila. Essa adaptacao do prompt evita filas com identificadores alem das letras A a Z.

Para cada tamanho, o teste faz um aquecimento descartado e depois tres repeticoes medidas. Cada repeticao comeca com um estacionamento novo e utiliza placas diferentes, com entrada fixa em 03/11/2026 as 08:00.

As tres operacoes usam diretamente o `EstacionamentoService`, sem Spring, rede ou navegador:

1. Cadastrar todos os veiculos: o numero de entradas depende do tamanho do cenario.
2. Fazer 1.000 buscas por placa: a quantidade de consultas e igual nos tres cenarios e percorre as placas cadastradas de forma circular.
3. Gerar 100 relatorios de ocupacao: a quantidade de relatorios e igual nos tres cenarios.

O cronometro usa `System.nanoTime()`. A conversao para milissegundos ocorre depois da medicao. Preparacao de dados, verificacoes e impressao ficam fora dos intervalos medidos. Os retornos ficam guardados em vetores e sao conferidos depois, incluindo as placas, vagas e ocupacao de todos os relatorios.

## Arquivos gerados

Em `target/resultados-testes/`:

- `medicoes.csv`: nove linhas de resultados, uma por repeticao e tamanho.
- `medias.csv`: tres linhas com as medias aritmeticas.
- `ambiente.txt`: data da execucao, versao do Java e sistema operacional.

Os CSVs usam ponto e virgula para separar colunas e ponto como separador decimal. Os mesmos resultados aparecem no terminal. Cada execucao substitui os arquivos anteriores; copie os resultados que quiser guardar antes de repetir ou executar `mvn clean`. A pasta `target` nao entra no Git.

## Como interpretar

Os tempos correspondem ao lote inteiro: todas as entradas, 1.000 buscas ou 100 relatorios. Nao sao tempos de uma unica operacao. Para obter uma media por operacao, divida o tempo do lote pela quantidade de operacoes daquele lote.

O servico inclui normalizacao, criacao de respostas e formatacao de datas. Portanto, as medicoes nao isolam apenas o acesso ao `HashMap` ou a matriz. Os relatorios incluem calculos de permanencia com a hora atual, embora as entradas tenham uma data fixa.

Pelo codigo, a busca por placa utiliza `HashMap`, com custo medio esperado O(1) por consulta. Cada entrada procura a primeira vaga livre percorrendo a matriz; preencher um patio de n vagas envolve, ao todo, aproximadamente n(n+1)/2 visitas, com custo O(n²). Cada relatorio percorre as vagas algumas vezes, mantendo custo O(n), pois o numero de passagens e fixo. Essas conclusoes vem da implementacao, e os tempos servem apenas como observacao pratica.

Este e um experimento didatico. Compilacao JIT, coleta de lixo, outras tarefas do computador e a ordem dos cenarios podem alterar os resultados. Um cenario maior pode apresentar tempo menor em uma execucao, principalmente nas operacoes muito curtas. Um aquecimento e tres repeticoes nao eliminam essas variacoes. Nao ha limite de tempo para aprovar: o teste passa quando os dados retornados estao corretos.

Os resultados foram incorporados ao relatorio Word em `docs/relatorio-funcional/Relatorio_Testes_Funcionais.docx`, junto com o procedimento, a explicacao dos tempos e a analise de complexidade.

## Resultados da execucao de 05 de novembro de 2026

Medias de tres repeticoes, em milissegundos:

| Veiculos | Todas as entradas | 1.000 buscas | 100 relatorios |
|----------|-------------------|--------------|----------------|
| 100 | 16,097300 | 21,712033 | 116,303933 |
| 500 | 29,444000 | 7,475300 | 202,396167 |
| 1.000 | 20,865800 | 3,103533 | 257,908700 |

Nesta execucao, o tempo dos relatorios aumentou conforme cresceu a quantidade de vagas. As entradas nao apresentaram crescimento regular e as buscas ficaram mais rapidas nos cenarios posteriores. Esses resultados mostram a influencia do aquecimento e da variacao dos tempos; nao demonstram que cadastrar mais veiculos seja mais barato ou que a busca tenha complexidade decrescente. A analise dos lacos e estruturas continua necessaria.

Esta tabela registra a primeira execucao bem-sucedida. Novas execucoes substituem os CSVs, mas nao atualizam automaticamente esta secao.

Uma copia dos CSVs e dos dados do ambiente dessa execucao esta registrada em [resultados-testes/2026-11-05](resultados-testes/2026-11-05/). Essa copia preserva as medicoes usadas no relatorio mesmo depois de novas execucoes ou de `mvn clean`.

O relatorio completo esta disponivel em [Word](relatorio-funcional/Relatorio_Testes_Funcionais.docx) e [PDF](relatorio-funcional/Relatorio_Testes_Funcionais.pdf), com os prints dos testes funcionais e a analise dos testes automatizados. O prompt de implementacao esta em [prompts/testes/desempenho-estacionamento.md](../prompts/testes/desempenho-estacionamento.md).
