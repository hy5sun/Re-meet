package com.comment.webcut.module.background.dto.request;

import jakarta.validation.constraints.NotBlank;

public record BackgroundColorRequest(
	@NotBlank(message = "색상 코드는 필수입니다.")
	String colorCode) {
}
