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

	public SessionInfo(String userId, String sessionId, String nickname, SocketIOClient client,
		Boolean ready, Double x, Double y) {
		this.userId = userId;
		this.sessionId = sessionId;
		this.nickname = nickname;
		this.client = client;
		this.ready = ready != null ? ready : false;
		this.x = x != null ? x : 0.0;
		this.y = y != null ? y : 0.0;
	}
}
