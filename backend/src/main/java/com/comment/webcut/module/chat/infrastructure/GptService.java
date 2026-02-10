package com.comment.webcut.module.chat.infrastructure;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class GptService {

	@Value("${openai.model}")
	private String model;

	private final WebClient gptWebClient;

	public GptService(@Qualifier("gptWebClient")
	WebClient gptWebClient) {
		this.gptWebClient = gptWebClient;
	}

	/**
	 * @param messages : 시스템 프롬프트 + 과거 대화 내역 + 현재 질문이 담긴 리스트
	 * @return GPT의 응답 메시지 (String)
	 */
	public String callGpt(List<Map<String, Object>> messages) {
		log.info("[GPT 요청] 모델: {}, 메시지 개수: {}", model, messages.size());

		Map<String, Object> requestBody = new HashMap<>();
		requestBody.put("model", model);
		requestBody.put("messages", messages);
		// requestBody.put("temperature", 0.7); // o1/gpt-5 계열 모델은 temperature 설정 불가 도는
		// 제한될 수 있음
		requestBody.put("max_completion_tokens", 2000); // 추론형 모델은 max_tokens 대신 max_completion_tokens 사용 권장

		try {
			Map response = gptWebClient.post()
				.uri("")
				.bodyValue(requestBody)
				.retrieve()
				.bodyToMono(Map.class)
				.block();

			if (response == null || !response.containsKey("choices")) {
				log.error("GPT 응답 형식이 올바르지 않습니다: {}", response);
				return "죄송해요, 지금은 대화하기가 조금 어려워요.";
			}

			List<Map<String, Object>> choices = (List<Map<String, Object>>)response.get("choices");

			if (choices == null || choices.isEmpty()) {
				log.warn("GPT 응답의 choices가 비어있습니다.");
				return "대답을 생각하지 못했어요.";
			}

			Map<String, Object> message = (Map<String, Object>)choices.get(0).get("message");
			String content = (String)message.get("content");
			// \n 과 같은 개행문자가 포함되지 않도록 제거
			return content != null ? content.replace("\n", " ").replace("\r", " ").trim() : "";

		} catch (Exception e) {
			log.error("GPT API 호출 실패 상세 원인: ", e);
			return "잠시 연결 상태가 좋지 않아요. 다시 말해줄래?";
		}
	}
}
