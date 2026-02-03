package com.comment.webcut.module.signaling.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LayerInfo {
	private String userId;
	private String type;
	private String nickname;

	@Getter(lombok.AccessLevel.NONE)
	private Integer zIndex;

	@JsonProperty("zIndex")
	public Integer getZIndex() {
		return zIndex;
	}
}
