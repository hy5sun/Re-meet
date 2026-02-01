package com.comment.webcut.module.avatar.dto.response;

import java.util.List;

public record AvatarListResponse(
	List<AvatarDto> avatars,
	int page,
	int size,
	long total) {
	public static AvatarListResponse of(List<AvatarDto> avatars, int page, int size, long total) {
		return new AvatarListResponse(avatars, page, size, total);
	}
}
