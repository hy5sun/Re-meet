package com.comment.webcut.module.avatar.event;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.comment.webcut.module.voice.application.VoiceService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class AvatarEventListener {

	private final VoiceService voiceService;

	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void handleAvatarCreated(AvatarCreatedEvent event) {
		log.info("AvatarCreatedEvent 수신 - 트랜잭션 커밋 완료, 음성 클로닝 시작 - avatarId: {}", event.avatarId());
		voiceService.processVoiceCloningAsync(event.avatarId());
	}
}
