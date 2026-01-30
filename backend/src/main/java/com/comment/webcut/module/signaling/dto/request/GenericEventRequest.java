package com.comment.webcut.module.signaling.dto.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class GenericEventRequest {
	private String roomCode;
	private String senderId;
	private String targetId;
	private String eventType;
	private Object payload;
}
