package com.comment.webcut.module.chat.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import com.comment.webcut.module.chat.domain.ChatSession;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@Schema(description = "채팅 세션 정보 응답")
public class ChatSessionResponse {

	@Schema(description = "채팅 세션 ID", example = "10")
	private UUID sessionId;

	@Schema(description = "페르소나 이름", example = "AI 영희")
	private String avatarName;

	@Schema(description = "세션 생성 일시")
	private LocalDateTime createdAt;

	public static ChatSessionResponse from(ChatSession session) {
		return ChatSessionResponse.builder()
			.sessionId(session.getId())
			.avatarName(session.getAvatar().getName()) // Avatar 엔티티에 getName()이 있다고 가정
			.createdAt(session.getCreatedAt())
			.build();
	}
}
