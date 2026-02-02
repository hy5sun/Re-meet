package com.comment.webcut.module.signaling.domain;

import com.corundumstudio.socketio.SocketIOClient;

import lombok.Getter;
import lombok.Setter;

@Getter
public class SessionInfo {

	private final String userId;
	private final String sessionId;
	private final String nickname;
	private final SocketIOClient client;

	@Setter
	private Boolean ready = false;

	@Setter
	private Double x = 0.0;

	@Setter
	private Double y = 0.0;

	public SessionInfo(String userId, String sessionId, String nickname, SocketIOClient client) {
		this.userId = userId;
		this.sessionId = sessionId;
		this.nickname = nickname;
		this.client = client;
	}
}
