package com.comment.webcut.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpHeaders;
import org.springframework.web.reactive.function.client.ExchangeStrategies;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class WebClientConfig {

	@Value("${fastapi.base-url}")
	private String fastApiBaseUrl;

	@Value("${gemini.base-url}")
	private String geminiBaseUrl;

	@Value("${gemini.api-key}")
	private String geminiApiKey;

	@Value("${minimax.base-url:https://api.minimax.chat}")
	private String minimaxBaseUrl;

	@Value("${MINIMAX_API_KEY:}")
	private String minimaxApiKey;

	@Primary
	@Bean("fastApiWebClient")
	public WebClient fastApiWebClient() {
		return WebClient.builder()
			.baseUrl(fastApiBaseUrl)
			.build();
	}

	@Bean("geminiWebClient")
	public WebClient geminiWebClient() {
		// Gemini API 응답이 클 수 있으므로 버퍼 크기를 10MB로 증가
		ExchangeStrategies strategies = ExchangeStrategies.builder()
			.codecs(configurer -> configurer.defaultCodecs().maxInMemorySize(10 * 1024 * 1024))
			.build();

		return WebClient.builder()
			.baseUrl(geminiBaseUrl)
			.defaultHeader("x-goog-api-key", geminiApiKey)
			.defaultHeader(HttpHeaders.CONTENT_TYPE, "application/json")
			.exchangeStrategies(strategies)
			.build();
	}

	@Bean("minimaxWebClient")
	public WebClient minimaxWebClient() {
		// Minimax API 응답이 클 수 있으므로 버퍼 크기를 10MB로 증가
		ExchangeStrategies strategies = ExchangeStrategies.builder()
			.codecs(configurer -> configurer.defaultCodecs().maxInMemorySize(10 * 1024 * 1024))
			.build();

		return WebClient.builder()
			.baseUrl(minimaxBaseUrl)
			.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + minimaxApiKey)
			.exchangeStrategies(strategies)
			.build();
	}

	@Bean(name = "gptWebClient")
	public WebClient gptWebClient(
		@Value("${openai.api.url}")
		String baseUrl,
		@Value("${openai.api.key}")
		String apiKey) {

		return WebClient.builder()
			.baseUrl(baseUrl)
			.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
			.defaultHeader(HttpHeaders.CONTENT_TYPE, "application/json")
			.build();
	}
}
