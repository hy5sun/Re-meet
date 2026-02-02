package com.comment.webcut.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class WebClientConfig {

	@Value("${fastapi.base-url}")
	private String fastApiBaseUrl;

	@Primary
	@Bean("fastApiWebClient")
	public WebClient fastApiWebClient() {
		return WebClient.builder()
			.baseUrl(fastApiBaseUrl)
			.build();
	}
}
