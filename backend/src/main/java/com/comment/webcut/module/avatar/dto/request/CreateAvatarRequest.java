package com.comment.webcut.module.avatar.dto.request;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record CreateAvatarRequest(

	@Valid @NotNull(message = "아바타 정보는 필수값입니다.")
	AvatarRequest avatarInfo,

	@Valid @NotEmpty(message = "답변 목록은 필수값입니다.")
	List<AnswerRequest> answers) {
}
