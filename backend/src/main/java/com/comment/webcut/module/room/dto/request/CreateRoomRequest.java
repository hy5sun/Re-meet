package com.comment.webcut.module.room.dto.request;

import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateRoomRequest(
	UUID avatarVideoId,
	UUID backgroundPreviewId,
	@NotNull(message = "촬영 컷 수는 필수입니다.") @Min(value = 1, message = "촬영 컷 수는 최소 1 이상이어야 합니다.") @Max(value = 4, message = "촬영 컷 수는 최대 4까지 가능합니다.")
	Integer totalCuts) {
}
