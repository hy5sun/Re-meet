package com.comment.webcut.module.chat.dto.request;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Schema(description = "채팅 세션 생성(입장) 요청")
public class CreateChatSessionRequest {

	@Schema(description = "대화할 페르소나(아바타) ID", example = "550e8400-e29b-41d4-a716-446655440000")
	@NotNull(message = "대화할 아바타 ID는 필수입니다.")
	private UUID avatarId;

	public CreateChatSessionRequest(UUID avatarId) {
		this.avatarId = avatarId;
	}
}
