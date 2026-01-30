package com.comment.webcut.common.auth.handler;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.io.IOException;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import com.comment.webcut.common.exception.ErrorResponse;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class CustomAuthenticationEntryPoint implements AuthenticationEntryPoint {

	private final ObjectMapper objectMapper;

	@Override
	public void commence(
		HttpServletRequest request, HttpServletResponse response,
		AuthenticationException authException) throws IOException, ServletException {
		log.warn("인증 실패 - URI: {}, Error: {}", request.getRequestURI(), authException.getMessage());

		ErrorCode code = AUTHENTICATION_FAILED;
		ErrorResponse errorResponse = ErrorResponse.of(code);

		response.setStatus(code.getStatus());
		response.setContentType("application/json");
		response.setCharacterEncoding("UTF-8");

		response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
	}
}
