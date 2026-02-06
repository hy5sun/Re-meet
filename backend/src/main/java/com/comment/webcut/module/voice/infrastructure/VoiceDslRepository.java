package com.comment.webcut.module.voice.infrastructure;

import static com.comment.webcut.module.voice.domain.QVoice.voice;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.voice.domain.value.VoiceType;
import com.querydsl.jpa.impl.JPAQueryFactory;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class VoiceDslRepository {

	private final JPAQueryFactory jpaQueryFactory;

	/**
	 * 아바타 ID와 보이스 타입으로 오디오 경로(URL) 조회
	 * * @param memberId  요청한 사용자의 ID (현재 엔티티 구조상 직접 비교 불가, 아래 리뷰 참고)
	 * @param avatarId  아바타 ID
	 * @param voiceType 보이스 타입
	 * @return 오디오 경로 (Optional)
	 */
	public Optional<String> findVoiceUrlByAvatarIdAndVoiceType(UUID avatarId, VoiceType voiceType) {

		/* * [최적화 포인트]
		 * 엔티티 전체(Voice)를 조회하지 않고, 필요한 컬럼(audioPath)만 콕 집어서 조회(Projection)합니다.
		 * 불필요한 필드 로딩을 막아 성능상 이점이 있습니다.
		 */
		String url = jpaQueryFactory
			.select(voice.audioPath)
			.from(voice)
			.where(
				voice.avatarId.eq(avatarId),
				voice.voiceType.eq(voiceType))
			.fetchOne(); // 결과가 없으면 null 반환, 2개 이상이면 NonUniqueResultException 발생

		// null일 경우 빈 Optional 반환, 값이 있으면 감싸서 반환
		return Optional.ofNullable(url);
	}
}
