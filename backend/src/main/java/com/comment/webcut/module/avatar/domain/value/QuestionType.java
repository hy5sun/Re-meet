package com.comment.webcut.module.avatar.domain.value;

public enum QuestionType {
	OBJECTIVE, // 객관식
	SUBJECTIVE; // 주관식

	public boolean isObjective() {
		return this == OBJECTIVE;
	}

	public boolean isSubjective() {
		return this == SUBJECTIVE;
	}
}
