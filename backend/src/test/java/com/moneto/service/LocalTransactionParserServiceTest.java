package com.moneto.service;

import com.moneto.dto.ParsedTransactionDTO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class LocalTransactionParserServiceTest {

    private final LocalTransactionParserService parser = new LocalTransactionParserService();

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "gastei 50 no mercado       | 50      | DESPESA | Alimentação | Mercado",
            "paguei 30,90 no uber       | 30.90   | DESPESA | Transporte  | Uber",
            "recebi 3000 de salário     | 3000    | RECEITA | Salário     | Salário",
            "recebi R$ 1.500,00 de freela | 1500.00 | RECEITA | Freelance | Freela",
            "paguei 1.200 de aluguel    | 1200    | DESPESA | Moradia     | Aluguel",
            "gastei 20 no 99            | 20      | DESPESA | Transporte  | 99",
            "comprei notebook 2500      | 2500    | DESPESA | Outros      | Notebook",
    })
    void entendeFrasesComuns(String mensagem, BigDecimal valor, String tipo, String categoria, String descricao) {
        ParsedTransactionDTO result = parser.parseMessage(mensagem);

        assertThat(result.getParsed()).isTrue();
        assertThat(result.getValor()).isEqualByComparingTo(valor);
        assertThat(result.getTipo()).isEqualTo(tipo);
        assertThat(result.getCategoria()).isEqualTo(categoria);
        assertThat(result.getDescricao()).isEqualTo(descricao);
    }

    @ParameterizedTest
    @CsvSource({"oi tudo bem", "gastei 0 no mercado", "''"})
    void recusaMensagemSemValor(String mensagem) {
        assertThat(parser.parseMessage(mensagem).getParsed()).isFalse();
    }

    @Test
    void recusaMensagemNula() {
        assertThat(parser.parseMessage(null).getParsed()).isFalse();
    }
}
