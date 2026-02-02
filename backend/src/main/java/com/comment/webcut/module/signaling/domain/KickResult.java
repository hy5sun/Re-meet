package com.comment.webcut.module.signaling.domain;

import com.corundumstudio.socketio.SocketIOClient;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class KickResult {

	public enum Status {
		SUCCESS,
		ROOM_NOT_FOUND,
		NOT_HOST,
		TARGET_NOT_FOUND
	}

	private final Status status;
	private final String message;
	private final String targetUserId;
	private final String targetNickname;
	private final SocketIOClient targetClient;
}
