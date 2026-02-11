package com.comment.webcut.module.voice.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.voice.domain.Voice;
import com.comment.webcut.module.voice.domain.value.VoiceType;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class VoiceRepositoryImpl implements VoiceRepository {

	private final VoiceJpaRepository voiceJpaRepository;
	private final VoiceDslRepository voiceDslRepository;

	@Override
	public Voice save(Voice voice) {
		return voiceJpaRepository.save(voice);
	}

	@Override
	public Optional<Voice> findByAvatarIdAndVoiceType(UUID avatarId, VoiceType voiceType) {
		return voiceJpaRepository.findByAvatarIdAndVoiceType(avatarId, voiceType);
	}

	@Override
	public Optional<String> findVoiceUrlByAvatarIdAndVoiceType(UUID avatarId, VoiceType voiceType) {
		return voiceDslRepository.findVoiceUrlByAvatarIdAndVoiceType(avatarId, voiceType);
	}

	@Override
	public void deleteAllByAvatarId(UUID avatarId) {
		voiceJpaRepository.deleteAllByAvatarId(avatarId);
	}
}
