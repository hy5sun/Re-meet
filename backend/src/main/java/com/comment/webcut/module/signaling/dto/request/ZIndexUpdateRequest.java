package com.comment.webcut.module.signaling.dto.request;

import java.util.List;

import com.comment.webcut.module.signaling.dto.LayerInfo;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ZIndexUpdateRequest {
	private String roomCode;
	private String userId;
	private List<LayerInfo> layers;
}
