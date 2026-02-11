package com.comment.webcut.module.voice.infrastructure;

import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.voice.domain.Voice;
import com.comment.webcut.module.voice.domain.value.VoiceType;

public interface VoiceRepository {
	Voice save(Voice voice);

	Optional<Voice> findByAvatarIdAndVoiceType(UUID avatarId, VoiceType voiceType);

	Optional<String> findVoiceUrlByAvatarIdAndVoiceType(UUID avatarId, VoiceType voiceType);

	void deleteAllByAvatarId(UUID avatarId);
}
