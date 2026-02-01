package com.comment.webcut.module.background.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import com.comment.webcut.module.background.domain.BackgroundPreview;
import com.comment.webcut.module.background.domain.value.BackgroundType;

public record BackgroundPreviewResponse(
	UUID id,
	UUID roomId,
	BackgroundType backgroundType,
	Object detail,
	LocalDateTime createdAt) {

	public static BackgroundPreviewResponse of(BackgroundPreview preview, Object detail) {
		return new BackgroundPreviewResponse(
			preview.getId(),
			preview.getRoomId(),
			preview.getBackgroundType(),
			detail,
			preview.getCreatedAt());
	}
}
