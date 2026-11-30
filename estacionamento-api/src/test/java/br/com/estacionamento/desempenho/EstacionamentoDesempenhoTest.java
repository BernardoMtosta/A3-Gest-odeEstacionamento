package br.com.estacionamento.desempenho;

import br.com.estacionamento.config.EstacionamentoProperties;
import br.com.estacionamento.dto.EntradaRequest;
import br.com.estacionamento.dto.EntradaResponse;
import br.com.estacionamento.dto.RelatorioResponse;
import br.com.estacionamento.dto.VeiculoEstacionadoResponse;
import br.com.estacionamento.service.EstacionamentoService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

/** Experimento didatico: mede lotes de operacoes, sem servidor e sem limite de tempo. */
class EstacionamentoDesempenhoTest {

    private static final int BUSCAS = 1_000;
    private static final int RELATORIOS = 100;
    private static final int REPETICOES = 3;
    private static final String ENTRADA = "2026-11-03T08:00:00";

    @Test
    @DisplayName("compara entradas, buscas e relatorios com 100, 500 e 1000 veiculos")
    void compararQuantidadesDeDados() throws IOException {
        List<String> medicoes = new ArrayList<>();
        List<String> medias = new ArrayList<>();
        medicoes.add("veiculos;repeticao;entradas_ms;1000_buscas_ms;100_relatorios_ms");
        medias.add("veiculos;media_entradas_ms;media_1000_buscas_ms;media_100_relatorios_ms");

        for (int quantidade : new int[]{100, 500, 1_000}) {
            // Aquecimento: os tempos desta execucao sao descartados.
            executarCenario(quantidade);
            double somaEntradas = 0;
            double somaBuscas = 0;
            double somaRelatorios = 0;

            for (int repeticao = 1; repeticao <= REPETICOES; repeticao++) {
                Medicao medicao = executarCenario(quantidade);
                medicoes.add(String.format(Locale.US, "%d;%d;%.6f;%.6f;%.6f",
                        quantidade, repeticao, medicao.entradasMs(),
                        medicao.buscasMs(), medicao.relatoriosMs()));
                somaEntradas += medicao.entradasMs();
                somaBuscas += medicao.buscasMs();
                somaRelatorios += medicao.relatoriosMs();
            }
            medias.add(String.format(Locale.US, "%d;%.6f;%.6f;%.6f", quantidade,
                    somaEntradas / REPETICOES, somaBuscas / REPETICOES,
                    somaRelatorios / REPETICOES));
        }

        Path pasta = Path.of("target", "resultados-testes");
        Files.createDirectories(pasta);
        Files.write(pasta.resolve("medicoes.csv"), medicoes, StandardCharsets.UTF_8);
        Files.write(pasta.resolve("medias.csv"), medias, StandardCharsets.UTF_8);
        Files.writeString(pasta.resolve("ambiente.txt"),
                "Execucao: " + java.time.ZonedDateTime.now() + System.lineSeparator()
                + "Java: " + System.getProperty("java.version") + System.lineSeparator()
                + "Sistema: " + System.getProperty("os.name") + " "
                + System.getProperty("os.arch") + System.lineSeparator()
                + "Aquecimentos por cenario: 1; repeticoes medidas: " + REPETICOES
                + System.lineSeparator(), StandardCharsets.UTF_8);

        System.out.println("\nMEDICOES (milissegundos; separador de colunas: ponto e virgula)");
        medicoes.forEach(System.out::println);
        System.out.println("\nMEDIAS (milissegundos)");
        medias.forEach(System.out::println);
        System.out.println("Arquivos salvos em: " + pasta.toAbsolutePath());
    }

    private Medicao executarCenario(int quantidade) {
        // Dez filas evitam identificadores de fila alem das letras A a Z.
        EstacionamentoService servico = new EstacionamentoService(
                new EstacionamentoProperties(10, quantidade / 10, 5.00, 3.00));
        EntradaRequest[] requisicoes = new EntradaRequest[quantidade];
        EntradaResponse[] entradas = new EntradaResponse[quantidade];
        String[] placasBuscadas = new String[BUSCAS];
        VeiculoEstacionadoResponse[] encontrados = new VeiculoEstacionadoResponse[BUSCAS];
        RelatorioResponse[] relatorios = new RelatorioResponse[RELATORIOS];

        // Dados e vetores sao preparados antes do cronometro.
        for (int i = 0; i < quantidade; i++) {
            requisicoes[i] = new EntradaRequest(String.format(Locale.US, "TST%04d", i), ENTRADA);
        }
        for (int i = 0; i < BUSCAS; i++) {
            placasBuscadas[i] = requisicoes[i % quantidade].placa();
        }

        long inicio = System.nanoTime();
        for (int i = 0; i < quantidade; i++) {
            entradas[i] = servico.registrarEntrada(requisicoes[i]);
        }
        long entradasNs = System.nanoTime() - inicio;

        // Validacao fora da medicao, incluindo a ocupacao depois das entradas.
        for (int i = 0; i < quantidade; i++) {
            assertEquals(requisicoes[i].placa(), entradas[i].placa());
            assertEquals(java.time.LocalDateTime.parse(ENTRADA), entradas[i].horaEntrada());
        }
        validarRelatorio(servico.gerarRelatorio(), quantidade);

        inicio = System.nanoTime();
        for (int i = 0; i < BUSCAS; i++) {
            encontrados[i] = servico.buscarVeiculo(placasBuscadas[i]);
        }
        long buscasNs = System.nanoTime() - inicio;

        for (int i = 0; i < BUSCAS; i++) {
            assertEquals(placasBuscadas[i], encontrados[i].placa());
            assertEquals(entradas[i % quantidade].idVaga(), encontrados[i].idVaga());
        }

        inicio = System.nanoTime();
        for (int i = 0; i < RELATORIOS; i++) {
            relatorios[i] = servico.gerarRelatorio();
        }
        long relatoriosNs = System.nanoTime() - inicio;

        for (RelatorioResponse relatorio : relatorios) {
            validarRelatorio(relatorio, quantidade);
            int indice = 0;
            for (var fila : relatorio.grade()) {
                assertEquals(quantidade / 10, fila.size());
                for (var vaga : fila) {
                    assertEquals("OCUPADA", vaga.status());
                    assertNotNull(vaga.veiculo());
                    assertEquals(requisicoes[indice].placa(), vaga.veiculo().placa());
                    assertEquals(entradas[indice].idVaga(), vaga.id());
                    indice++;
                }
            }
            assertEquals(quantidade, indice);
        }
        return new Medicao(entradasNs / 1_000_000.0,
                buscasNs / 1_000_000.0, relatoriosNs / 1_000_000.0);
    }

    private void validarRelatorio(RelatorioResponse relatorio, int quantidade) {
        assertEquals(quantidade, relatorio.totalVagas());
        assertEquals(quantidade, relatorio.ocupadas());
        assertEquals(0, relatorio.livres());
        assertEquals(0, relatorio.emManutencao());
        assertEquals(quantidade, relatorio.disponiveis());
        assertEquals(100.0, relatorio.taxaOcupacao());
        assertEquals(10, relatorio.filas());
        assertEquals(quantidade / 10, relatorio.vagasPorFila());
        assertEquals(10, relatorio.grade().size());
    }

    private record Medicao(double entradasMs, double buscasMs, double relatoriosMs) { }
}
