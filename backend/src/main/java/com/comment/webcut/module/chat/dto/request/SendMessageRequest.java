package com.comment.webcut.module.chat.dto.request;

import jakarta.validation.constraints.NotNull;

import com.comment.webcut.module.chat.domain.value.MessagePurpose;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "메시지 전송 요청")
public record SendMessageRequest(
	@Schema(description = "전송할 메시지 내용 (START일 경우 null 가능)", example = "안녕, 오늘 어땠어?")
	String content,

	@Schema(description = "대화 목적 (START: 시작/선톡 유도, TALK: 일반 대화)", example = "TALK") @NotNull(message = "대화 목적(purpose)은 필수 값입니다. (START 또는 TALK)")
	MessagePurpose purpose) {
}
