package com.comment.webcut.module.member.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * 회원가입 요청 DTO
 */
public record JoinRequest(
	@NotBlank(message = "이메일은 필수 입력 항목입니다.") @Email(message = "유효한 이메일 형식이 아닙니다.")
	String email,

	@NotBlank(message = "비밀번호는 필수 입력 항목입니다.") @Size(min = 8, max = 20, message = "비밀번호는 8자 이상 20자 이하이어야 합니다.") @Pattern(regexp = "^(?=.*[a-zA-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,20}$", message = "비밀번호는 영문, 숫자, 특수문자를 포함해야 합니다.")
	String password,

	@NotBlank(message = "닉네임은 필수 입력 항목입니다.") @Size(min = 2, max = 10, message = "닉네임은 2자 이상 10자 이하이어야 합니다.")
	String nickname) {
}
