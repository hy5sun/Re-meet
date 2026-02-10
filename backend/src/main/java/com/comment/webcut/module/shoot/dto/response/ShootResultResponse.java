package com.comment.webcut.module.shoot.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import com.comment.webcut.module.shoot.domain.ShootResult;

public record ShootResultResponse(
	UUID resultId,
	UUID roomId,
	UUID memberId,
	String finalImageUrl,
	String thumbnailImageUrl,
	String timelapseUrl,
	LocalDateTime createdAt) {
	public static ShootResultResponse from(ShootResult result) {
		return new ShootResultResponse(
			result.getId(),
			result.getRoomId(),
			result.getMemberId(),
			result.getFinalImageUrl(),
			result.getThumbnailImageUrl(),
			result.getTimelapseUrl(),
			result.getCreatedAt());
	}
}
