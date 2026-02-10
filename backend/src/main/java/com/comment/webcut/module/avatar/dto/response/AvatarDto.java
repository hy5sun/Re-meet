package com.comment.webcut.module.avatar.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import com.comment.webcut.module.avatar.domain.Avatar;

public record AvatarDto(
	UUID avatarId,
	String name,
	String description,
	String imageUrl,
	String thumbnailImageUrl,
	LocalDateTime createdAt) {
	public static AvatarDto from(Avatar avatar, String fullImageUrl, String fullThumbnailUrl) {
		return new AvatarDto(
			avatar.getId(),
			avatar.getName(),
			avatar.getDescription(),
			fullImageUrl,
			fullThumbnailUrl,
			avatar.getCreatedAt());
	}
}
