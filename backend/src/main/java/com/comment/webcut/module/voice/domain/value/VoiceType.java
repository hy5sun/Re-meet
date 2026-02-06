package com.comment.webcut.module.voice.domain.value;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum VoiceType {

	GREETING("지금 가고 있어! 조금만 기다려줘 얼른 같이 사진 찍고 싶다 ",
		"지금 가고 있어요! 잠시만 기다려주세요"),
	GETTING_READY("오늘 재밌게 사진 찍자 기대된다!",
		"오늘 재밌게 사진 찍어봐요!"),
	ENDING("너무 즐거웠어! 다음에 또 같이 찍자!",
		"너무 즐거웠어요. 다음에 또 뵐게요!");

	private final String informalText;
	private final String formalText;

	public String getText(boolean isFormal) {
		return isFormal ? formalText : informalText;
	}
}
