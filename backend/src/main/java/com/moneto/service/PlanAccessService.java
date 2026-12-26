package com.moneto.service;

import com.moneto.exception.BusinessException;
import com.moneto.exception.PlanRestrictionException;
import com.moneto.entity.User;
import com.moneto.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Locale;
import java.util.Set;

@Service
public class PlanAccessService {

    public static final int LIMITE_LANCAMENTOS_START = 30;
    public static final int LIMITE_WHATSAPP_START = 10;

    private static final Set<String> PLANOS = Set.of("start", "essencial", "pro", "business");

    private final TransactionRepository transactionRepository;
    private final boolean selfService;

    public PlanAccessService(
            TransactionRepository transactionRepository,
            @Value("${moneto.plans.self-service}") boolean selfService
    ) {
        this.transactionRepository = transactionRepository;
        this.selfService = selfService;
    }

    /** Único caminho para mudar o plano, usado no cadastro e nas configurações. */
    public void alterarPlano(User user, String novoPlano) {
        String plano = novoPlano == null || novoPlano.isBlank()
                ? "start"
                : novoPlano.trim().toLowerCase(Locale.ROOT);

        if (!PLANOS.contains(plano)) {
            throw new BusinessException("Plano inválido.");
        }

        if (plano.equals(user.getPlano())) {
            return;
        }

        if (!selfService && !"start".equals(plano)) {
            throw new PlanRestrictionException("A troca de plano depende de confirmação do pagamento.");
        }

        user.setPlano(plano);
    }

    public boolean isStart(User user) {
        return user.getPlano() == null || "start".equalsIgnoreCase(user.getPlano());
    }

    public boolean isEssencialOrHigher(User user) {
        if (user.getPlano() == null) return false;

        String plano = user.getPlano().toLowerCase();

        return plano.equals("essencial")
                || plano.equals("pro")
                || plano.equals("business");
    }

    public boolean isProOrBusiness(User user) {
        if (user.getPlano() == null) return false;

        String plano = user.getPlano().toLowerCase();

        return plano.equals("pro")
                || plano.equals("business");
    }

    public boolean isBusiness(User user) {
        return user.getPlano() != null && "business".equalsIgnoreCase(user.getPlano());
    }

    public void validarLimiteLancamentosStart(User user) {
        if (!isStart(user)) {
            return;
        }

        LocalDate inicioMes = LocalDate.now().withDayOfMonth(1);
        LocalDate fimMes = LocalDate.now().withDayOfMonth(LocalDate.now().lengthOfMonth());

        long totalLancamentos = transactionRepository.countByUserIdAndDataBetween(
                user.getId(),
                inicioMes,
                fimMes
        );

        if (totalLancamentos >= LIMITE_LANCAMENTOS_START) {
            throw new PlanRestrictionException("Seu plano Start permite até 30 lançamentos por mês.");
        }
    }

    public boolean atingiuLimiteWhatsappStart(User user) {
        if (!isStart(user)) {
            return false;
        }

        LocalDate inicioMes = LocalDate.now().withDayOfMonth(1);
        LocalDate fimMes = LocalDate.now().withDayOfMonth(LocalDate.now().lengthOfMonth());

        long whatsappUsado = transactionRepository.countByUserIdAndOrigemAndDataBetween(
                user.getId(),
                "whatsapp",
                inicioMes,
                fimMes
        );

        return whatsappUsado >= LIMITE_WHATSAPP_START;
    }

    public void validarIA(User user) {
        if (!isProOrBusiness(user)) {
            throw new PlanRestrictionException("A IA do MONETO está disponível apenas no plano Pro ou Business.");
        }
    }

    public void validarRelatoriosBasicos(User user) {
        if (!isEssencialOrHigher(user)) {
            throw new PlanRestrictionException("Relatórios estão disponíveis apenas no plano Essencial ou superior.");
        }
    }

    public void validarRelatoriosAvancados(User user) {
        if (!isProOrBusiness(user)) {
            throw new PlanRestrictionException("Relatórios avançados estão disponíveis apenas no plano Pro ou Business.");
        }
    }

    public void validarModoDividas(User user) {
        if (!isProOrBusiness(user)) {
            throw new PlanRestrictionException("Modo sair das dívidas está disponível apenas no plano Pro ou Business.");
        }
    }

    public void validarModoEmpresa(User user) {
        if (!isBusiness(user)) {
            throw new PlanRestrictionException("Modo empresa está disponível apenas no plano Business.");
        }
    }
}