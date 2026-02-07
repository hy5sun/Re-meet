package com.comment.webcut.module.shoot.dto.response;

import java.util.List;
import java.util.UUID;

public record RoomShootResultResponse(
	UUID roomId,
	String timelapseUrl,
	List<ShootResultResponse> participants) {
}
