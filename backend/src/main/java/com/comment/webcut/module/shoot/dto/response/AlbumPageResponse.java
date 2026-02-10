package com.comment.webcut.module.shoot.dto.response;

import java.util.List;

public record AlbumPageResponse(
	int totalCount,
	List<ShootResultResponse> results) {
}
