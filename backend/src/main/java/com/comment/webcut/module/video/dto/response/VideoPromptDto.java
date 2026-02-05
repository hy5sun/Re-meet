package com.comment.webcut.module.video.dto.response;

public record VideoPromptDto(
	String fullPrompt,
	String idlePoseName,
	String actionPoseName) {
}
