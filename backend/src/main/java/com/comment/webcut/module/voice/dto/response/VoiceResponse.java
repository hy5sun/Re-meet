package com.comment.webcut.module.voice.dto.response;

import com.comment.webcut.module.voice.domain.value.VoiceType;

public record VoiceResponse(
	VoiceType voiceType,
	String voiceUrl) {
	public static VoiceResponse of(VoiceType voiceType, String voiceUrl) {
		return new VoiceResponse(voiceType, voiceUrl);
	}
}
