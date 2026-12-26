package com.moneto;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.time.ZoneId;
import java.util.TimeZone;

@SpringBootApplication
public class MonetoApplication {

    public static void main(String[] args) {
        // Servidores costumam rodar em UTC. Sem isto, o dia viraria às 21h de Brasília.
        String zone = System.getenv().getOrDefault("APP_TIMEZONE", "America/Sao_Paulo");
        TimeZone.setDefault(TimeZone.getTimeZone(ZoneId.of(zone)));

        SpringApplication.run(MonetoApplication.class, args);
    }
}