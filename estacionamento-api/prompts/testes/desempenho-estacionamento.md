# Testes automatizados de desempenho

## Objetivo

Criar um teste simples para comparar o desempenho do sistema de estacionamento com 100, 500 e 1.000 veículos. O código deve ser fácil de entender, pois estou aprendendo Java.

## Organização no projeto

- Este arquivo registra as instruções para a implementação futura.
- Crie o código dos testes em `src/test/java/br/com/estacionamento/`, seguindo os pacotes e as convenções dos testes existentes.
- Se necessário, crie um subpacote `desempenho` dentro dessa estrutura.
- Não coloque classes de teste em `src/main/java` nem na pasta `prompts`.
- Execute os testes pelo Maven, a partir da raiz do projeto, onde está o `pom.xml`. O Maven compila e executa as classes localizadas em `src/test/java`.
- Salve os resultados gerados em `target/resultados-testes/`, sem misturá-los com o código-fonte. Essa pasta é ignorada pelo Git; os resultados escolhidos poderão ser incorporados ao relatório posteriormente.

## Preparação

- Examine o código e os testes existentes antes de implementar.
- Use Java, JUnit e Maven, já utilizados no projeto.
- Teste diretamente as regras do estacionamento, sem navegador e sem requisições HTTP.
- Não altere as regras de negócio para facilitar os testes.
- Não utilize ferramentas complexas de benchmark.

## Cenários

| Cenário | Filas | Vagas por fila | Veículos cadastrados |
|---------|-------|----------------|----------------------|
| Pequeno | 10 | 10 | 100 |
| Médio | 50 | 10 | 500 |
| Grande | 100 | 10 | 1.000 |

Confira se essas dimensões são aceitas pelo código. Se houver limitações, ajuste as dimensões mantendo a capacidade total.

Utilize placas diferentes e uma data de entrada fixa.

## Operações medidas

### 1 Entrada de veículos

- Comece com um estacionamento vazio.
- Meça o tempo total para cadastrar todos os veículos do cenário.
- Confira se todos foram cadastrados e se a ocupação está correta.
- Prepare as placas antes de iniciar a medição.

### 2 Busca por placa

- Utilize o estacionamento já preenchido.
- Execute 1.000 buscas em cada cenário.
- Distribua as buscas entre os veículos cadastrados.
- Prepare a sequência de placas antes de medir.
- Confira se as buscas retornam os veículos esperados.
- Meça o tempo total das 1.000 buscas.

### 3 Relatório de ocupação

- Utilize o estacionamento já preenchido.
- Execute 100 consultas ao relatório em cada cenário.
- Meça o tempo total dessas consultas.
- Confira se os dados retornados correspondem à ocupação.
- Se o relatório for montado no serviço, utilize esse serviço diretamente, sem iniciar o servidor web.

## Medição

- Use `System.nanoTime()` para medir os intervalos.
- Apresente os resultados em milissegundos.
- Faça uma execução inicial de aquecimento para cada cenário.
- Não inclua o aquecimento nos resultados.
- Depois, execute cada cenário três vezes.
- Crie um estacionamento novo para cada repetição.
- Calcule a média das três medições de cada operação.
- Deixe preparações, validações e impressões fora do intervalo medido.
- Não estabeleça um tempo máximo para aprovar o teste.

## Resultados

Mostre no terminal e salve em CSV:

- Quantidade de veículos.
- Número da repetição.
- Tempo total das entradas em milissegundos.
- Tempo total de 1.000 buscas em milissegundos.
- Tempo total de 100 relatórios em milissegundos.

Apresente também uma tabela com as médias por cenário.

Não invente resultados: preencha os valores somente após executar os testes.

## Explicação para o relatório

Explique de maneira simples:

- Como executar apenas esse teste pelo Maven.
- O que cada tempo representa.
- Que as entradas envolvem quantidades diferentes de operações.
- Que buscas e relatórios usam quantidades fixas de operações.
- Que tempos pequenos podem variar entre execuções.
- Que a medição cobre o código Java, sem rede e navegador.
- Como as estruturas de dados e os laços do código ajudam a explicar os resultados.

Não conclua a complexidade apenas pelos tempos medidos. Relacione as observações com a implementação.

## Entrega

- Código do teste com comentários simples, dentro de `src/test/java`.
- Comando para execução a partir da raiz do projeto.
- Arquivo CSV com as medições e médias em `target/resultados-testes/`.
- Explicação curta dos resultados e das limitações.

Não adicione esses resultados ao relatório Word ainda. Primeiro, quero executar e entender o teste.
