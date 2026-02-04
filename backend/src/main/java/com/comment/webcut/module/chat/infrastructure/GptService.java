package com.comment.webcut.module.chat.infrastructure;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class GptService {

	private final RestTemplate restTemplate = new RestTemplate();

	@Value("${openai.api.key}")
	private String apiKey;

	@Value("${openai.model}")
	private String model;

	@Value("${openai.api.url}")
	private String apiUrl;

	/**
	 * @param messages : 시스템 프롬프트 + 과거 대화 내역 + 현재 질문이 담긴 리스트
	 * @return GPT의 응답 메시지 (String)
	 */
	public String callGpt(List<Map<String, Object>> messages) {

		log.info("[GPT 요청] 모델: {}, 메시지 개수: {}", model, messages.size());

		HttpHeaders headers = new HttpHeaders();
		headers.setContentType(MediaType.APPLICATION_JSON);
		headers.setBearerAuth(apiKey);

		Map<String, Object> requestBody = new HashMap<>();
		requestBody.put("model", model);
		requestBody.put("messages", messages);
		requestBody.put("temperature", 0.7); // 창의성
		requestBody.put("max_tokens", 500);

		HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

		try {
			ResponseEntity<Map> response = restTemplate.postForEntity(apiUrl, entity, Map.class);

			Map<String, Object> body = response.getBody();

			if (body == null || !body.containsKey("choices")) {
				log.error("GPT 응답 형식이 올바르지 않습니다: {}", body);
				return "죄송해요, 지금은 대화하기가 조금 어려워요.";
			}

			List<Map<String, Object>> choices = (List<Map<String, Object>>)body.get("choices");
			if (choices.isEmpty()) {
				return "대답을 생각하지 못했어요.";
			}

			Map<String, Object> message = (Map<String, Object>)choices.get(0).get("message");
			return (String)message.get("content");

		} catch (Exception e) {
			log.error("GPT API 호출 실패: ", e);
			return "잠시 연결 상태가 좋지 않아요. 다시 말해줄래?";
		}
	}
}
