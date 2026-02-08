package com.comment.webcut.module.shoot.ai.gemini.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

public record GeminiGenerateContentRequest(
	List<Content> contents,
	@JsonProperty("generation_config")
	GenerationConfig generationConfig) {
	public record Content(
		List<Part> parts) {
	}

	public record Part(
		String text,
		@JsonProperty("inline_data")
		InlineData inlineData) {
		public static Part text(String text) {
			return new Part(text, null);
		}

		public static Part image(String mimeType, String base64Data) {
			return new Part(null, new InlineData(mimeType, base64Data));
		}
	}

	public record InlineData(
		@JsonProperty("mime_type")
		String mimeType,
		String data) {
	}

	public record GenerationConfig(
		@JsonProperty("response_modalities")
		List<String> responseModalities,
		Double temperature,
		@JsonProperty("top_p")
		Double topP,
		@JsonProperty("top_k")
		Integer topK,
		@JsonProperty("candidate_count")
		Integer candidateCount,
		@JsonProperty("response_mime_type")
		String responseMimeType,
		@JsonProperty("image_config")
		ImageConfig imageConfig) {
	}

	public record ImageConfig(
		@JsonProperty("aspect_ratio")
		String aspectRatio,
		@JsonProperty("image_size")
		String imageSize) {
	}

	public static GeminiGenerateContentRequest of(String prompt, String imageMimeType, String imageBase64) {
		return new GeminiGenerateContentRequest(
			List.of(
				new Content(
					List.of(
						Part.text(prompt),
						Part.image(imageMimeType, imageBase64)))),
			new GenerationConfig(
				List.of("IMAGE"),
				0.2, // temperature - 낮춰서 프롬프트 테스트 안정화
				null, // topP - 기본값 사용
				null, // topK - 기본값 사용
				null, // candidateCount - 기본값 사용
				null, // responseMimeType - 기본값 사용
				new ImageConfig("4:3", null) // aspectRatio: 3:4 (600x800 입력에 맞춤)
			));
	}
}
