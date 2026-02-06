package com.comment.webcut.module.voice.dto.response;

import java.util.UUID;

public record VoiceCloneResult(
	UUID voiceId,
	String demoAudioUrl) {
}
