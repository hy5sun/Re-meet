package com.comment.webcut.common.exception.value;

import org.springframework.http.HttpStatus;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {
	// member
	MEMBER_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "MEMBER_NOT_FOUND", "존재하지 않는 회원입니다."),

	// room
	ROOM_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "ROOM_NOT_FOUND", "존재하지 않는 방입니다."),

	// system
	INVALID_INPUT_VALUE(HttpStatus.BAD_REQUEST.value(), "INVALID_INPUT_VALUE", "잘못된 값의 파라미터입니다."),
	INVALID_TYPE_VALUE(
		HttpStatus.BAD_REQUEST.value(), "INVALID_TYPE_VALUE", "잘못된 타입의 파라미터 값이 전달되었습니다."),
	MISSING_PARAMETER(HttpStatus.BAD_REQUEST.value(), "MISSING_PARAMETER", "요청 파라미터가 누락되었습니다."),
	MISSING_COOKIE(HttpStatus.BAD_REQUEST.value(), "MISSING_COOKIE", "필수 쿠키가 누락되었습니다."),

	API_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "API_NOT_FOUND", "요청하신 API를 찾을 수 없습니다."),
	RESOURCE_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "RESOURCE_NOT_FOUND", "지원하지 않는 리소스 요청입니다."),

	METHOD_NOT_ALLOWED(
		HttpStatus.METHOD_NOT_ALLOWED.value(), "METHOD_NOT_ALLOWED", "지원하지 않는 HTTP 메서드입니다."),

	INTERNAL_SERVER_ERROR(
		HttpStatus.INTERNAL_SERVER_ERROR.value(), "INTERNAL_SERVER_ERROR", "서버 내부 오류가 발생했습니다.");

	private final int status;
	private final String code;
	private final String message;
}
