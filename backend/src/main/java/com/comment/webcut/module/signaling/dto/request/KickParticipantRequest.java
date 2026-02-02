package com.comment.webcut.module.signaling.dto.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class KickParticipantRequest {
	private String roomCode;
	private String requesterId;
	private String targetUserId;
}
