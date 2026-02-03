package com.comment.webcut.module.shoot.ai.gemini.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record GeminiGenerateContentResponse(
	List<Candidate> candidates,
	Error error) {

	public record Error(
		Integer code,
		String message,
		String status) {
	}

	public record Candidate(
		Content content,
		String finishReason,
		Integer index,
		List<SafetyRating> safetyRatings) {
	}

	public record SafetyRating(
		String category,
		String probability) {
	}

	public record Content(
		List<Part> parts,
		String role) {
	}

	public record Part(
		String text,
		InlineData inlineData) {
	}

	public record InlineData(
		String mimeType,
		String data) {
	}

	/**
	 * 응답에서 첫 번째 이미지 데이터를 추출합니다.
	 * @return InlineData 또는 null
	 */
	public InlineData extractFirstImage() {
		if (candidates == null || candidates.isEmpty()) {
			return null;
		}

		return candidates.get(0).content().parts().stream()
			.map(Part::inlineData)
			.filter(inlineData -> inlineData != null && inlineData.data() != null)
			.findFirst()
			.orElse(null);
	}
}
