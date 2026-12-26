package com.moneto.service;

import com.moneto.dto.ParsedTransactionDTO;
import com.moneto.entity.Transaction;
import com.moneto.entity.User;
import com.moneto.exception.BusinessException;
import com.moneto.repository.TransactionRepository;
import com.moneto.repository.UserRepository;
import com.moneto.util.PhoneUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.util.Locale;
import java.util.Optional;

/** Transforma uma mensagem do WhatsApp em transação: confere a conta, entende o texto e salva. */
@Service
public class TransactionParserService {

    private static final Logger log = LoggerFactory.getLogger(TransactionParserService.class);

    private static final String EXEMPLOS = """
            Exemplos:
            • gastei 50 no mercado
            • paguei 30 no uber
            • recebi 3000 de salário""";

    private final OpenAIService openAIService;
    private final LocalTransactionParserService localParser;
    private final WhatsAppService whatsAppService;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final PlanAccessService planAccessService;
    private final CategoryService categoryService;

    public TransactionParserService(
            OpenAIService openAIService,
            LocalTransactionParserService localParser,
            WhatsAppService whatsAppService,
            TransactionRepository transactionRepository,
            UserRepository userRepository,
            PlanAccessService planAccessService,
            CategoryService categoryService
    ) {
        this.openAIService = openAIService;
        this.localParser = localParser;
        this.whatsAppService = whatsAppService;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.planAccessService = planAccessService;
        this.categoryService = categoryService;
    }

    @Async
    public void processWhatsAppMessage(String from, String messageText) {
        try {
            whatsAppService.sendMessage(from, process(from, messageText));
        } catch (BusinessException e) {
            whatsAppService.sendMessage(from, e.getMessage());
        } catch (Exception e) {
            log.error("Erro ao processar mensagem de {}", PhoneUtils.mask(from), e);
        }
    }

    /** Devolve o texto da resposta. */
    String process(String from, String messageText) {
        Optional<User> found = userRepository.findByTelefone(PhoneUtils.normalize(from));

        if (found.isEmpty()) {
            return "Não encontrei uma conta no Moneto com este número.";
        }

        User user = found.get();

        if (!Boolean.TRUE.equals(user.getTelefoneVerificado())) {
            return "Seu número ainda não foi verificado. Use o código enviado no cadastro.";
        }
        if (planAccessService.atingiuLimiteWhatsappStart(user)) {
            return "Você chegou ao limite de 10 lançamentos por WhatsApp do plano Start neste mês.";
        }

        // O limite geral do plano também vale aqui.
        planAccessService.validarLimiteLancamentosStart(user);

        ParsedTransactionDTO parsed = localParser.parseMessage(messageText);

        if (!Boolean.TRUE.equals(parsed.getParsed()) && planAccessService.isProOrBusiness(user)) {
            parsed = openAIService.parseMessage(messageText);
        }
        if (!Boolean.TRUE.equals(parsed.getParsed())) {
            return "Não entendi sua mensagem.\n\n" + EXEMPLOS;
        }

        return salvar(user, parsed);
    }

    private String salvar(User user, ParsedTransactionDTO parsed) {
        Transaction tx = new Transaction();
        tx.setDescricao(parsed.getDescricao());
        tx.setValor(parsed.getValor());
        tx.setTipo(parsed.getTipo());
        tx.setCategoria(categoryService.getCanonicalCategoryName(user, parsed.getCategoria(), parsed.getTipo()));
        tx.setData(parsed.getData() != null ? parsed.getData() : LocalDate.now());
        tx.setOrigem("whatsapp");
        tx.setUser(user);
        transactionRepository.save(tx);

        BigDecimal saldo = transactionRepository.sumByUserIdAndTipo(user.getId(), "RECEITA")
                .subtract(transactionRepository.sumByUserIdAndTipo(user.getId(), "DESPESA"));

        return """
                Registrado no Moneto!

                Descrição: %s
                Categoria: %s
                Valor: %s%s
                Saldo atual: %s""".formatted(
                tx.getDescricao(),
                tx.getCategoria(),
                "RECEITA".equals(tx.getTipo()) ? "+" : "-",
                dinheiro(tx.getValor()),
                dinheiro(saldo)
        );
    }

    private String dinheiro(BigDecimal value) {
        return NumberFormat.getCurrencyInstance(new Locale("pt", "BR")).format(value);
    }
}
