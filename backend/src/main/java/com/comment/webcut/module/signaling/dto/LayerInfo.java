package com.comment.webcut.module.signaling.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class LayerInfo {
	private String userId;
	private String type;
	private String nickname;
	private Integer zIndex;
}
