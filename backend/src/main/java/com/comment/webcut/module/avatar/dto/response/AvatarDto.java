package com.comment.webcut.module.avatar.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

import com.comment.webcut.module.avatar.domain.Avatar;

public record AvatarDto(
	UUID avatarId,
	String name,
	String description,
	String imageUrl,
	LocalDateTime createdAt) {
	public static AvatarDto from(Avatar avatar, String fullImageUrl) {
		return new AvatarDto(
			avatar.getId(),
			avatar.getName(),
			avatar.getDescription(),
			fullImageUrl,
			avatar.getCreatedAt());
	}
}
