package com.comment.webcut.module.shoot.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import com.comment.webcut.module.shoot.domain.CaptureCut;

public record CaptureCutResponse(
	UUID cutId,
	Integer cutIndex,
	String imageUrl,
	LocalDateTime createdAt) {
	public static CaptureCutResponse from(CaptureCut cut) {
		return new CaptureCutResponse(
			cut.getId(),
			cut.getCutIndex(),
			cut.getCutImageUrl(),
			cut.getCreatedAt());
	}
}
