package com.comment.webcut.module.voice.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.comment.webcut.module.voice.domain.Voice;
import com.comment.webcut.module.voice.domain.value.VoiceType;

@Repository
public interface VoiceJpaRepository extends JpaRepository<Voice, UUID> {
	Optional<Voice> findByAvatarIdAndVoiceType(UUID avatarId, VoiceType voiceType);

	void deleteAllByAvatarId(UUID avatarId);
}
