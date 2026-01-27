package com.comment.webcut.module.signaling.dto.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class MoveCoordinateRequest {
	private String roomCode;
	private String userId;
	private Double x;
	private Double y;
	private Double z;
}
