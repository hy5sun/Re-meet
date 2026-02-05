package com.comment.webcut.module.chat.domain.value;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum MessageRole {

	USER("사용자"),
	ASSISTANT("AI 페르소나");

	private final String description;
}
