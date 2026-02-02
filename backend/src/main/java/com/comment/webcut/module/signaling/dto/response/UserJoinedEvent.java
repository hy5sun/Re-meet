package com.comment.webcut.module.signaling.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class UserJoinedEvent {

	private String userId;
	private String nickname;
}
