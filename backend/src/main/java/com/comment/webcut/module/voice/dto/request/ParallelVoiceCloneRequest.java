package com.comment.webcut.module.voice.dto.request;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record ParallelVoiceCloneRequest(
	@NotEmpty(message = "텍스트 목록은 비어있을 수 없습니다.") @Size(max = 5, message = "한 번에 최대 5개까지 처리할 수 있습니다.")
	List<String> texts) {
}
