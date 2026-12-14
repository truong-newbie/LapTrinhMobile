package com.vocabverse.config;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.beans.factory.config.ConfigurableListableBeanFactory;
import org.springframework.context.EnvironmentAware;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.web.client.RestClient;

@Configuration
public class SqliteBootstrapConfig implements BeanFactoryPostProcessor, EnvironmentAware {

    private Environment environment;

    @Override
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void postProcessBeanFactory(ConfigurableListableBeanFactory beanFactory) throws BeansException {
        String dataDir = environment != null
                ? environment.getProperty("app.sqlite.data-dir", "./data")
                : "./data";
        Path path = Paths.get(dataDir);
        try {
            Files.createDirectories(path);
        } catch (IOException ex) {
            throw new IllegalStateException("Cannot create SQLite data directory: " + path.toAbsolutePath(), ex);
        }
    }

    @Bean
    public RestClient dictionaryRestClient(
            @org.springframework.beans.factory.annotation.Value(
                    "${dictionary.api.base-url:https://api.dictionaryapi.dev/api/v2/entries/en}"
            ) String baseUrl
    ) {
        return RestClient.builder()
                .baseUrl(baseUrl)
                .build();
    }
}
