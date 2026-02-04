package com.comment.webcut.module.chat.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import com.comment.webcut.module.chat.domain.ChatMessage;
import com.comment.webcut.module.chat.domain.value.MessageRole;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@Schema(description = "채팅 메시지 응답")
public class ChatMessageResponse {

	@Schema(description = "메시지 ID", example = "150")
	private UUID messageId;

	@Schema(description = "화자 (USER / ASSISTANT)", example = "ASSISTANT")
	private MessageRole role;

	@Schema(description = "메시지 내용", example = "반가워요! 무엇을 도와드릴까요?")
	private String content;

	@Schema(description = "발화 일시")
	private LocalDateTime sentAt;

	public static ChatMessageResponse from(ChatMessage message) {
		return ChatMessageResponse.builder()
			.messageId(message.getId())
			.role(message.getRole())
			.content(message.getContent())
			.sentAt(message.getCreatedAt())
			.build();
	}
}
