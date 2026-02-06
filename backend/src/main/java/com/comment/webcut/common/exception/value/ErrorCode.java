package com.comment.webcut.common.exception.value;

import org.springframework.http.HttpStatus;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {
	// auth
	LOGIN_FAILED(HttpStatus.UNAUTHORIZED.value(), "LOGIN_FAILED", "아이디 또는 비밀번호가 올바르지 않습니다."),
	INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED.value(), "INVALID_CREDENTIALS", "이메일 또는 비밀번호가 일치하지 않습니다."),
	AUTHENTICATION_REQUIRED(HttpStatus.UNAUTHORIZED.value(), "AUTHENTICATION_REQUIRED", "로그인이 필요한 서비스입니다."),
	AUTHENTICATION_FAILED(HttpStatus.UNAUTHORIZED.value(), "AUTHENTICATION_FAILED", "인증에 실패했습니다."),
	TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED.value(), "TOKEN_EXPIRED", "액세스 토큰이 만료되었습니다."),
	REFRESH_TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED.value(), "REFRESH_TOKEN_EXPIRED", "인증 정보가 만료되었습니다. 다시 로그인해주세요."),
	INVALID_TOKEN(HttpStatus.UNAUTHORIZED.value(), "INVALID_TOKEN", "유효하지 않은 토큰입니다."),
	TOKEN_MISMATCH(HttpStatus.UNAUTHORIZED.value(), "TOKEN_MISMATCH", "저장된 토큰 정보와 일치하지 않습니다."),

	ACCESS_DENIED(HttpStatus.FORBIDDEN.value(), "ACCESS_DENIED", "접근 권한이 없습니다."),

	// member
	MEMBER_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "MEMBER_NOT_FOUND", "존재하지 않는 회원입니다."),
	EMAIL_ALREADY_EXISTS(HttpStatus.CONFLICT.value(), "EMAIL_ALREADY_EXISTS", "이미 사용 중인 이메일입니다."),
	NICKNAME_ALREADY_EXISTS(HttpStatus.CONFLICT.value(), "NICKNAME_ALREADY_EXISTS", "이미 사용 중인 닉네임입니다."),

	// avatar
	AVATAR_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "AVATAR_NOT_FOUND", "존재하지 않는 아바타입니다."),
	AVATAR_ACCESS_FORBIDDEN(HttpStatus.FORBIDDEN.value(), "AVATAR_ACCESS_FORBIDDEN", "아바타에 접근 권한이 없습니다."),

	// survey
	QUESTION_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "QUESTION_NOT_FOUND", "존재하지 않는 질문입니다."),
	OPTION_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "OPTION_NOT_FOUND", "존재하지 않는 선택지입니다."),

	ANSWER_OPTION_REQUIRED(HttpStatus.BAD_REQUEST.value(), "ANSWER_OPTION_REQUIRED", "객관식 질문에는 옵션 선택이 필수입니다."),
	ANSWER_CONTENT_NOT_ALLOWED(HttpStatus.BAD_REQUEST.value(), "ANSWER_CONTENT_NOT_ALLOWED",
		"객관식 질문에는 주관식 내용을 작성할 수 없습니다."),
	ANSWER_CONTENT_REQUIRED(HttpStatus.BAD_REQUEST.value(), "ANSWER_CONTENT_REQUIRED", "주관식 답변 내용은 비어있을 수 없습니다."),
	ANSWER_OPTION_NOT_ALLOWED(HttpStatus.BAD_REQUEST.value(), "ANSWER_OPTION_NOT_ALLOWED", "주관식 질문에는 옵션을 선택할 수 없습니다."),

	// video
	AVATAR_VIDEO_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "AVATAR_VIDEO_NOT_FOUND", "존재하지 않는 아바타 영상입니다."),
	SURVEY_ANSWER_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "SURVEY_ANSWER_NOT_FOUND", "설문 답변을 찾을 수 없습니다."),

	// voice
	VOICE_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "VOICE_NOT_FOUND", "음성 데이터가 존재하지 않습니다."),

	// room
	ROOM_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "ROOM_NOT_FOUND", "존재하지 않는 방입니다."),

	// shoot
	CAPTURE_CUT_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "CAPTURE_CUT_NOT_FOUND", "촬영된 이미지가 없습니다."),
	SHOOT_RESULT_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "SHOOT_RESULT_NOT_FOUND", "최종 결과물이 없습니다."),

	// background
	BACKGROUND_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "BACKGROUND_NOT_FOUND", "존재하지 않는 배경입니다."),

	// voice
	INSUFFICIENT_VOICE(HttpStatus.BAD_REQUEST.value(), "INSUFFICIENT_VOICE", "음성 클론에 필요한 음성이 부족합니다."),

	// file
	FILE_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "FILE_NOT_FOUND", "존재하지 않는 파일입니다."),
	FILE_UPLOAD_FAILED(
		HttpStatus.INTERNAL_SERVER_ERROR.value(), "FILE_UPLOAD_FAILED", "파일 업로드에 실패했습니다."),
	INVALID_FILE_TYPE(HttpStatus.BAD_REQUEST.value(), "INVALID_FILE_TYPE", "허용되지 않는 파일 형식입니다."),
	FILE_SIZE_EXCEEDED(
		HttpStatus.BAD_REQUEST.value(), "FILE_SIZE_EXCEEDED", "파일 크기가 제한을 초과했습니다."),

	FILE_EMPTY(HttpStatus.BAD_REQUEST.value(), "FILE_EMPTY", "빈 파일은 업로드할 수 없습니다."),

	// fast api
	FAST_API_BAD_REQUEST(
		HttpStatus.BAD_REQUEST.value(), "FAST_API_BAD_REQUEST", "FastAPI image processing failed."),
	FAST_API_CONTENT_FILTERED(
		HttpStatus.UNPROCESSABLE_ENTITY.value(), "FAST_API_CONTENT_FILTERED", "FastAPI content filtered."),
	FAST_API_QUOTA_EXCEEDED(
		HttpStatus.TOO_MANY_REQUESTS.value(), "FAST_API_QUOTA_EXCEEDED", "FastAPI quota exceeded."),
	FAST_API_SERVER_ERROR(
		HttpStatus.INTERNAL_SERVER_ERROR.value(), "FAST_API_SERVER_ERROR", "FastAPI server error."),

	// system
	INVALID_INPUT_VALUE(HttpStatus.BAD_REQUEST.value(), "INVALID_INPUT_VALUE", "잘못된 값의 파라미터입니다."),
	INVALID_TYPE_VALUE(HttpStatus.BAD_REQUEST.value(), "INVALID_TYPE_VALUE", "잘못된 타입의 파라미터 값이 전달되었습니다."),
	MISSING_PARAMETER(HttpStatus.BAD_REQUEST.value(), "MISSING_PARAMETER", "요청 파라미터가 누락되었습니다."),
	MISSING_COOKIE(HttpStatus.BAD_REQUEST.value(), "MISSING_COOKIE", "필수 쿠키가 누락되었습니다."),
	API_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "API_NOT_FOUND", "요청하신 API를 찾을 수 없습니다."),
	RESOURCE_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "RESOURCE_NOT_FOUND", "지원하지 않는 리소스 요청입니다."),
	METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED.value(), "METHOD_NOT_ALLOWED", "지원하지 않는 HTTP 메서드입니다."),
	INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR.value(), "INTERNAL_SERVER_ERROR", "서버 내부 오류가 발생했습니다."),

	// chat
	CHAT_SESSION_NOT_FOUND(HttpStatus.NOT_FOUND.value(), "CHAT_SESSION_NOT_FOUND", "존재하지 않는 채팅 세션입니다."),
	CHAT_ACCESS_DENIED(HttpStatus.FORBIDDEN.value(), "CHAT_ACCESS_DENIED", "해당 채팅방에 접근할 권한이 없습니다."),
	CHAT_CONTENT_EMPTY(HttpStatus.BAD_REQUEST.value(), "CHAT_CONTENT_EMPTY", "대화 내용은 비어있을 수 없습니다."),

	// external (AI/GPT)
	GPT_API_ERROR(HttpStatus.SERVICE_UNAVAILABLE.value(), "GPT_API_ERROR", "AI 서비스 연결에 실패했습니다. 잠시 후 다시 시도해 주세요."),
	GPT_RESPONSE_INVALID(HttpStatus.INTERNAL_SERVER_ERROR.value(), "GPT_RESPONSE_INVALID", "AI 응답 형식이 올바르지 않습니다.");

	private final int status;
	private final String code;
	private final String message;
}
