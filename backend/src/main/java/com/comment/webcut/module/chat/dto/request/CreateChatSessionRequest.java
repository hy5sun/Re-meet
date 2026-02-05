package com.comment.webcut.module.chat.dto.request;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "채팅 세션 생성(입장) 요청")
public record CreateChatSessionRequest(
	@Schema(description = "대화할 아바타 ID", example = "550e8400-e29b-41d4-a716-446655440000") @NotNull(message = "대화할 아바타 ID는 필수입니다.")
	UUID avatarId) {
}
