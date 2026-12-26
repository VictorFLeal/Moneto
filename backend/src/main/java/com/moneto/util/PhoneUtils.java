package com.moneto.util;

public final class PhoneUtils {

    private PhoneUtils() {
    }

    /** Deixa só números e coloca o 55 do Brasil quando vier apenas DDD + número. */
    public static String normalize(String phone) {
        if (phone == null) return "";

        String digits = phone.replaceAll("\\D", "");
        return digits.length() == 10 || digits.length() == 11 ? "55" + digits : digits;
    }

    public static boolean isValid(String normalized) {
        return normalized != null && normalized.matches("\\d{12,15}");
    }

    /** Mostra só o final do número, para os logs não guardarem dados pessoais. */
    public static String mask(String phone) {
        String digits = phone == null ? "" : phone.replaceAll("\\D", "");
        return digits.length() < 4 ? "****" : "****" + digits.substring(digits.length() - 4);
    }
}
