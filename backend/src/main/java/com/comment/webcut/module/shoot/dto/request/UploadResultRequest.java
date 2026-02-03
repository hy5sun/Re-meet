package com.comment.webcut.module.shoot.dto.request;

import jakarta.validation.constraints.NotNull;

import org.springframework.web.multipart.MultipartFile;

public record UploadResultRequest(
	@NotNull(message = "최종 이미지 파일은 필수입니다.")
	MultipartFile finalImage,

	MultipartFile timelapse) {
}
