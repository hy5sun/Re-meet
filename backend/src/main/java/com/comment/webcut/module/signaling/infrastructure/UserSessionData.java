package com.comment.webcut.module.signaling.infrastructure;

import java.io.Serializable;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSessionData implements Serializable {
	private static final long serialVersionUID = 1L;

	private String userId;
	private String sessionId;
	private String nickname;
	private Boolean ready;
	private Double x;
	private Double y;
	private Double width;
	private Double height;

	public static UserSessionData create(String userId, String sessionId, String nickname) {
		return UserSessionData.builder()
			.userId(userId)
			.sessionId(sessionId)
			.nickname(nickname)
			.ready(false)
			.x(0.0)
			.y(0.0)
			.width(1.0)
			.height(1.0)
			.build();
	}
}
