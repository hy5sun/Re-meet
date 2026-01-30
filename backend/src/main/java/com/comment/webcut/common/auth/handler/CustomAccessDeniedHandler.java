package com.comment.webcut.common.auth.handler;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.io.IOException;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import com.comment.webcut.common.exception.ErrorResponse;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class CustomAccessDeniedHandler implements AccessDeniedHandler {

	private final ObjectMapper objectMapper;

	@Override
	public void handle(
		HttpServletRequest request, HttpServletResponse response,
		AccessDeniedException accessDeniedException) throws IOException, ServletException {
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

		String memberPrincipal = (authentication != null) ? authentication.getName() : "anonymous";

		log.warn("접근 권한 거부 - Member: {}, URI: {}, Error: {}",
			memberPrincipal,
			request.getRequestURI(),
			accessDeniedException.getMessage());

		ErrorCode code = ACCESS_DENIED;
		ErrorResponse errorResponse = ErrorResponse.of(code);

		response.setStatus(code.getStatus());
		response.setContentType("application/json");
		response.setCharacterEncoding("UTF-8");

		response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
	}
}
