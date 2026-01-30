package com.comment.webcut.common.auth.filter;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.io.IOException;
import java.util.UUID;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.filter.OncePerRequestFilter;

import com.comment.webcut.common.auth.principal.AuthDetails;
import com.comment.webcut.common.auth.util.JwtTokenProvider;
import com.comment.webcut.common.auth.util.TokenCookieManager;
import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.ErrorResponse;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

	private static final String SET_COOKIE_HEADER = "Set-Cookie";

	private final JwtTokenProvider jwtTokenProvider;
	private final TokenCookieManager tokenCookieManager;
	private final ObjectMapper objectMapper;

	/**
	 * 클라이언트가 API를 호출 했을 때 DispatcherServlet에 도달하기 전에 실행함
	 */
	@Override
	protected void doFilterInternal(
		HttpServletRequest request, HttpServletResponse response,
		FilterChain filterChain) throws ServletException, IOException {

		// 쿠키에서 토큰 추출
		String accessToken = tokenCookieManager.getAccessToken(request);

		// 엑세스 토큰이 없다면 비회원을 고려하여 다음 필터로 넘기기
		if (accessToken == null) {
			filterChain.doFilter(request, response);
			return;
		}

		try {
			// 가져온 엑세스 토큰이 위조되지 않았는지 & 만료되지 않았는지 확인 및 유저 정보 추출
			UUID memberId = jwtTokenProvider.getMemberIdFromAccessToken(accessToken);

			// 토큰이 유효하면 토큰에서 유저 정보를 꺼내서 Authentication 객체 생성
			// 해당 객체를 SecurityContextHolder에 저장
			setAuthenticationToContextHolder(memberId);

			// 다음 필터로 넘어가기 (filterChain.doFilter())
			filterChain.doFilter(request, response);
		} catch (BusinessException e) {
			log.warn("[JwtAuthFilter] SSE Request - Token validation failed: {}", e.getMessage());
			handleAuthException(response, e.getErrorCode());
		} catch (Exception e) {
			log.error("인증 과정 중 알 수 없는 에러 발생", e);
			handleAuthException(response, AUTHENTICATION_FAILED);
		}
	}

	/**
	 * 유저 정보를 Authentication 객체에 저장 및 SecurityContextHolder에 저장
	 *
	 * @param memberId
	 */
	private void setAuthenticationToContextHolder(UUID memberId) {
		UserDetails authDetails = new AuthDetails(memberId);

		Authentication authentication = new UsernamePasswordAuthenticationToken(authDetails, null,
			authDetails.getAuthorities());
		SecurityContextHolder.getContext().setAuthentication(authentication);
	}

	/**
	 * 인증 실패 시 보안 컨텍스트와 쿠키를 삭제하고, 클라이언트에게 에러 응답을 반환한다.
	 *
	 * @param response
	 * @param errorCode
	 * @throws IOException
	 */
	private void handleAuthException(HttpServletResponse response, ErrorCode errorCode) throws IOException {
		clearAuthenticationAndCookie(response);
		setErrorResponse(response, errorCode);
	}

	/**
	 * SecurityContext를 비우고, 쿠키를 삭제한다.
	 *
	 * @param response
	 */
	private void clearAuthenticationAndCookie(HttpServletResponse response) {
		// SecurityContext 비우기
		SecurityContextHolder.clearContext();

		// 쿠키 삭제
		ResponseCookie cookie = tokenCookieManager.deleteRefreshTokenCookie();
		response.addHeader(SET_COOKIE_HEADER, cookie.toString());
	}

	/**
	 * 클라이언트에게 JSON 형식의 에러 응답 전달
	 *
	 * @param response
	 * @param errorCode
	 * @throws IOException
	 */
	private void setErrorResponse(HttpServletResponse response, ErrorCode errorCode) throws IOException {
		response.setStatus(errorCode.getStatus());
		response.setContentType(MediaType.APPLICATION_JSON_VALUE);
		response.setCharacterEncoding("UTF-8");

		ErrorResponse errorResponse = ErrorResponse.of(errorCode);

		response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
	}
}
