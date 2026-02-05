package com.comment.webcut.module.video.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

public record CreateVideoResponse(
	UUID avatarId,
	LocalDateTime createdAt) {
}
