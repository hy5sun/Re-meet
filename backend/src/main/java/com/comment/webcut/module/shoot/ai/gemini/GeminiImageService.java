package com.comment.webcut.module.shoot.ai.gemini;

import java.io.IOException;
import java.util.Base64;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.client.WebClient;

import com.comment.webcut.module.shoot.ai.gemini.dto.GeminiGenerateContentRequest;
import com.comment.webcut.module.shoot.ai.gemini.dto.GeminiGenerateContentResponse;

import lombok.extern.slf4j.Slf4j;
import reactor.core.publisher.Mono;

@Slf4j
@Service
public class GeminiImageService {

	private final WebClient geminiWebClient;

	public GeminiImageService(@Qualifier("geminiWebClient")
	WebClient geminiWebClient) {
		this.geminiWebClient = geminiWebClient;
	}

	private static final String GENERATE_CONTENT_ENDPOINT = "/v1beta/models/gemini-2.5-flash-image:generateContent";
	private static final String DEFAULT_UPSCALE_PROMPT = "High-resolution restoration, preserve original features, 100% faithful to source image, clean edges, subtle texture enhancement, no stylistic changes.";

	/**
	 * 이미지를 업스케일링합니다.
	 *
	 * @param image 업스케일링할 원본 이미지
	 * @param customPrompt 커스텀 프롬프트 (null이면 기본 프롬프트 사용)
	 * @return 업스케일링된 이미지 데이터 (byte[])
	 */
	public byte[] upscaleImage(MultipartFile image, String customPrompt) {
		try {
			String prompt = (customPrompt != null && !customPrompt.isBlank())
				? customPrompt
				: DEFAULT_UPSCALE_PROMPT;

			String base64Image = encodeImageToBase64(image);
			String mimeType = image.getContentType();

			GeminiGenerateContentRequest request = GeminiGenerateContentRequest.of(
				prompt,
				mimeType,
				base64Image);

			log.info("Calling Gemini API for image upscaling. Image size: {} bytes, MIME type: {}",
				image.getSize(), mimeType);

			GeminiGenerateContentResponse response = callGeminiApi(request).block();

			if (response == null) {
				throw new IllegalStateException("Gemini API returned null response");
			}

			// Check for API error
			if (response.error() != null) {
				log.error("Gemini API returned error: code={}, message={}, status={}",
					response.error().code(), response.error().message(), response.error().status());
				throw new IllegalStateException("Gemini API error: " + response.error().message());
			}

			log.info("Gemini API response received successfully. Candidates count: {}",
				response.candidates() != null ? response.candidates().size() : 0);

			GeminiGenerateContentResponse.InlineData imageData = response.extractFirstImage();
			if (imageData == null || imageData.data() == null) {
				log.error("Failed to extract image from response. Candidates: {}, Error: {}",
					response.candidates() != null ? response.candidates().size() : 0,
					response.error());
				throw new IllegalStateException("No image data found in Gemini API response");
			}

			byte[] upscaledImageBytes = Base64.getDecoder().decode(imageData.data());
			log.info("Image upscaling completed. Output size: {} bytes, MIME type: {}",
				upscaledImageBytes.length, imageData.mimeType());

			return upscaledImageBytes;

		} catch (IOException e) {
			log.error("Failed to encode image to base64", e);
			throw new RuntimeException("Failed to process image for upscaling", e);
		}
	}

	/**
	 * Gemini API를 호출하여 콘텐츠를 생성합니다.
	 *
	 * @param request Gemini API 요청 객체
	 * @return Gemini API 응답 Mono
	 */
	private Mono<GeminiGenerateContentResponse> callGeminiApi(GeminiGenerateContentRequest request) {
		log.debug("Sending request to Gemini API: endpoint={}", GENERATE_CONTENT_ENDPOINT);

		return geminiWebClient.post()
			.uri(GENERATE_CONTENT_ENDPOINT)
			.bodyValue(request)
			.retrieve()
			.onStatus(status -> !status.is2xxSuccessful(),
				clientResponse -> {
					log.error("Gemini API returned error status: {}", clientResponse.statusCode());
					return clientResponse.bodyToMono(String.class)
						.flatMap(errorBody -> {
							log.error("Error response body: {}", errorBody);
							return Mono.error(new RuntimeException(
								"Gemini API error: " + clientResponse.statusCode() + " - " + errorBody));
						});
				})
			.bodyToMono(String.class)
			.doOnNext(rawJson -> log.debug("Raw JSON response received. Length: {} characters", rawJson.length()))
			.flatMap(rawJson -> {
				try {
					return Mono.just(new com.fasterxml.jackson.databind.ObjectMapper()
						.readValue(rawJson, GeminiGenerateContentResponse.class));
				} catch (Exception e) {
					log.error("Failed to parse response", e);
					return Mono.error(e);
				}
			})
			.doOnError(error -> log.error("Gemini API call failed", error));
	}

	/**
	 * MultipartFile을 Base64 문자열로 인코딩합니다.
	 *
	 * @param file 인코딩할 파일
	 * @return Base64 인코딩된 문자열
	 * @throws IOException 파일 읽기 실패 시
	 */
	private String encodeImageToBase64(MultipartFile file) throws IOException {
		byte[] bytes = file.getBytes();
		return Base64.getEncoder().encodeToString(bytes);
	}
}
