package com.comment.webcut.module.avatar.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AvatarRequest(
	@NotBlank(message = "아바타 이름은 필수입니다.") @Size(min = 2, max = 20, message = "아바타 이름은 2자 이상 20자 이하로 입력해주세요.")
	String name,

	@NotBlank(message = "아바타 이름은 필수입니다.") @Size(max = 200, message = "설명은 200자를 초과할 수 없습니다.")
	String description,

	@NotBlank(message = "아바타 역할은 필수입니다.")
	String avatarRole,

	@NotBlank(message = "멤버 역할은 필수입니다.")
	String memberRole,

	@NotNull(message = "생존 여부는 필수입니다.")
	Boolean dead) {
}
