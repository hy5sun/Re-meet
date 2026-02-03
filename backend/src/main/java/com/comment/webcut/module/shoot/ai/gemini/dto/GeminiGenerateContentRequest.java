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
		List<String> responseModalities) {
	}

	public static GeminiGenerateContentRequest of(String prompt, String imageMimeType, String imageBase64) {
		return new GeminiGenerateContentRequest(
			List.of(
				new Content(
					List.of(
						Part.text(prompt),
						Part.image(imageMimeType, imageBase64)))),
			new GenerationConfig(List.of("IMAGE")));
	}
}
