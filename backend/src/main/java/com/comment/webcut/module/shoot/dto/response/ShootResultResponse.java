package com.comment.webcut.module.shoot.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import com.comment.webcut.module.shoot.domain.ShootResult;

public record ShootResultResponse(
	UUID resultId,
	UUID roomId,
	String finalImageUrl,
	String timelapseUrl,
	LocalDateTime createdAt) {
	public static ShootResultResponse from(ShootResult result) {
		return new ShootResultResponse(
			result.getId(),
			result.getRoomId(),
			result.getFinalImageUrl(),
			result.getTimelapseUrl(),
			result.getCreatedAt());
	}
}
