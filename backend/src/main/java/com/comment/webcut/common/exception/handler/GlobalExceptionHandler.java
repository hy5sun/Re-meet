package com.comment.webcut.common.exception.handler;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.List;
import java.util.stream.Collectors;

import jakarta.validation.ConstraintViolationException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestCookieException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.ErrorResponse;
import com.comment.webcut.common.exception.ErrorResponse.ErrorDetailResponse;
import com.comment.webcut.common.exception.value.ErrorCode;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {
	/** 파라미터 유효성 검증 실패 예외 처리 - javax.validation.Valid 혹은 @Validated 으로 binding error 발생시 발생 */
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	@ExceptionHandler(MethodArgumentNotValidException.class)
	protected ErrorResponse handleMethodArgumentNotValidException(
		final MethodArgumentNotValidException e) {
		log.info("유효하지 않은 파라미터입니다.");

		List<ErrorDetailResponse> errorDetailResponses = e.getBindingResult().getFieldErrors().stream()
			.map(
				error -> ErrorDetailResponse.of(
					error.getField(),
					error.getRejectedValue() == null ? "" : error.getRejectedValue().toString(),
					error.getDefaultMessage()))
			.toList();

		return ErrorResponse.of(INVALID_INPUT_VALUE, errorDetailResponses);
	}

	/** 바인딩 시 타입 불일치 예외 처리 - @RequestParam, @PathVariable 타입 불일치 시 발생 */
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	protected ErrorResponse handleMethodArgumentTypeMismatchException(
		final MethodArgumentTypeMismatchException e) {
		log.info("잘못된 타입의 파라미터 값이 전달되었습니다.");

		ErrorDetailResponse errorDetailResponse = ErrorDetailResponse.of(
			e.getValue() == null ? "null" : e.getValue().toString(), e.getName(), e.getMessage());

		return ErrorResponse.of(INVALID_TYPE_VALUE, List.of(errorDetailResponse));
	}

	/** 유효성 검증 실패 - @Validated가 붙은 Controller의 @RequestParam 검증 실패 시 */
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	@ExceptionHandler(ConstraintViolationException.class)
	protected ErrorResponse handleConstraintViolationException(final ConstraintViolationException e) {
		log.info("파라미터 유효성 검증에 실패했습니다.");

		List<ErrorResponse.ErrorDetailResponse> errorDetails = e.getConstraintViolations().stream()
			.map(
				violation -> {
					String propertyPath = violation.getPropertyPath().toString();
					String fieldName = propertyPath.substring(propertyPath.lastIndexOf('.') + 1);

					String invalidValue = violation.getInvalidValue() == null
						? "null"
						: violation.getInvalidValue().toString();

					String errorMessage = violation.getMessage();

					return ErrorDetailResponse.of(fieldName, invalidValue, errorMessage);
				})
			.collect(Collectors.toList());

		return ErrorResponse.of(INVALID_INPUT_VALUE, errorDetails);
	}

	/** 바인딩 시 파라미터 누락 예외 처리 - 요청 param이 누락되었을 경우 발생 */
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	@ExceptionHandler(MissingServletRequestParameterException.class)
	protected ErrorResponse handleMissingServletRequestParameterException(
		final MissingServletRequestParameterException e) {
		log.info("요청 파라미터가 누락되었습니다.");

		ErrorDetailResponse errorDetailResponse = ErrorDetailResponse.of(e.getParameterName(), null, e.getMessage());

		return ErrorResponse.of(MISSING_PARAMETER, List.of(errorDetailResponse));
	}

	/** 쿠키 누락 예외 처리 - 필수 요청 cookie가 누락되었을 경우 발생 */
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	@ExceptionHandler(MissingRequestCookieException.class)
	public ErrorResponse handleMissingRequestCookieException(MissingRequestCookieException e) {
		log.info("필수 쿠키가 누락되었습니다.");

		ErrorDetailResponse errorDetailResponse = ErrorResponse.ErrorDetailResponse.of(e.getCookieName(), null,
			"필수 쿠키가 누락되었습니다.");

		return ErrorResponse.of(MISSING_COOKIE, List.of(errorDetailResponse));
	}

	/** 지원하지 않은 HTTP method 호출 할 경우 발생 */
	@ResponseStatus(HttpStatus.METHOD_NOT_ALLOWED)
	@ExceptionHandler(HttpRequestMethodNotSupportedException.class)
	protected ErrorResponse handleHttpRequestMethodNotSupportedException(
		final HttpRequestMethodNotSupportedException e) {
		log.info("지원하지 않는 HTTP 메서드입니다.");

		return ErrorResponse.of(METHOD_NOT_ALLOWED);
	}

	/** 존재하지 않는 api가 호출될 경우 발생 */
	@ResponseStatus(HttpStatus.NOT_FOUND)
	@ExceptionHandler(NoHandlerFoundException.class)
	protected ErrorResponse handleNoHandlerFoundException(NoHandlerFoundException e) {
		log.info("지원하지 않은 API 요청입니다.");

		return ErrorResponse.of(API_NOT_FOUND);
	}

	/** 존재하지 않는 리소스가 호출될 경우 발생 */
	@ResponseStatus(HttpStatus.NOT_FOUND)
	@ExceptionHandler(NoResourceFoundException.class)
	protected ErrorResponse handleNoResourceFoundException(NoResourceFoundException e) {
		log.info("지원하지 않은 리소스 요청입니다.");

		return ErrorResponse.of(RESOURCE_NOT_FOUND);
	}

	/** 파일 업로드 크기 초과 예외 처리 */
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	@ExceptionHandler(MaxUploadSizeExceededException.class)
	protected ErrorResponse handleMaxUploadSizeExceededException(
		final MaxUploadSizeExceededException e) {
		log.info("파일 크기가 제한을 초과했습니다.");

		return ErrorResponse.of(FILE_SIZE_EXCEEDED);
	}

	/** 비즈니스 요구사항에 따른 예외 처리 */
	@ExceptionHandler(BusinessException.class)
	protected ResponseEntity<ErrorResponse> handleCustomException(BusinessException e) {
		log.info("비즈니스 요구사항에 따른 예외가 발생했습니다. (CODE: {})", e.getErrorCode().getCode());

		ErrorCode errorCode = e.getErrorCode();
		int status = errorCode.getStatus();

		return ResponseEntity.status(status).body(ErrorResponse.of(errorCode));
	}

	/** 서버 내부 예상하지 못한 오류 */
	@ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
	@ExceptionHandler(Exception.class)
	protected ErrorResponse handleException(Exception e) {
		log.error("서버 오류가 발생했습니다.", e);

		return ErrorResponse.of(INTERNAL_SERVER_ERROR);
	}

	/** Spring Security - 로그인 실패 시 예외 처리 */
	@ExceptionHandler(BadCredentialsException.class)
	protected ResponseEntity<ErrorResponse> handleBadCredentialsException(BadCredentialsException e) {
		log.error("로그인 정보 불일치: {}", e.getMessage());

		// ErrorCode에서 정보를 가져와 ResponseEntity를 직접 생성하여 반환합니다.
		return ResponseEntity
			.status(ErrorCode.INVALID_CREDENTIALS.getStatus())
			.body(ErrorResponse.of(ErrorCode.INVALID_CREDENTIALS));
	}

	/** Spring Security - 기타 인증 예외 처리 */
	@ExceptionHandler(AuthenticationException.class)
	protected ResponseEntity<ErrorResponse> handleAuthenticationException(AuthenticationException e) {
		log.error("인증 실패: {}", e.getMessage());

		return ResponseEntity
			.status(ErrorCode.AUTHENTICATION_REQUIRED.getStatus())
			.body(ErrorResponse.of(ErrorCode.AUTHENTICATION_REQUIRED));
	}
}
