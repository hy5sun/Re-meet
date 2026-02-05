package com.comment.webcut.module.avatar.domain.value;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 설문 질문의 세부 카테고리
 * 프롬프트 생성 시 각 질문의 역할을 식별하기 위해 사용
 */
@Getter
@RequiredArgsConstructor
public enum QuestionCategory {
	// VIDEO 관련
	AURA("분위기", "Atmosphere & Lighting"),
	MOVEMENT("움직임", "Movement Style"),
	SMILE("표정", "Facial Expression"),
	GAZE("시선", "Gaze Direction"),

	// SPEECH 관련
	LANGUAGE_STYLE("언어 스타일", "Language Formality"),
	SPEECH_TEMPO("말하는 속도", "Speech Tempo"),
	DIALOGUE_STYLE("대화 스타일", "Dialogue Style"),
	PERSONALITY("성격 키워드", "Personality Keywords"),
	SPEECH_EXAMPLES("말투 예시", "Speech Examples"),

	// CHAT 관련
	VERBAL_HABITS("말버릇", "Verbal Habits"),
	CATCHPHRASE("캐치프레이즈", "Catchphrase"),
	USER_NICKNAME("호칭", "User Nickname"),
	SHARED_MEMORY("공유된 기억", "Shared Memory"),

	// 기타
	NONE("미분류", "None");

	private final String koreanName;
	private final String englishName;
}
