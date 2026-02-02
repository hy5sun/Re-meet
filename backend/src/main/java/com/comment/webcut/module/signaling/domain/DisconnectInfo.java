package com.comment.webcut.module.signaling.domain;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class DisconnectInfo {

	private final String roomCode;
	private final String userId;
	private final String nickname;
}
