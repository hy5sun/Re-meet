package com.comment.webcut.module.term.domain.value;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum TermType {
    SERVICE("서비스 이용 약관"),
    PRIVACY("개인정보 처리 방침"),
    AGE("만 14세 이상");

    private final String title;
}
