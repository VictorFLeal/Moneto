package com.moneto.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/** Liga o @Async. O tamanho da fila fica em application.properties (spring.task.execution). */
@Configuration
@EnableAsync
public class AsyncConfig {
}
