package com.comment.webcut.module.avatar.dto.request;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AnswerRequest(
	@NotNull(message = "질문 ID는 필수입니다.")
	UUID questionId,

	UUID optionId,

	@Size(max = 1000, message = "답변은 1000자를 넘을 수 없습니다.")
	String subjectiveContent) {
}
