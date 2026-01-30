package com.comment.webcut.module.auth.application;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.UUID;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.authentication.builders.AuthenticationManagerBuilder;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.common.auth.util.JwtTokenProvider;
import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.module.auth.dto.request.JoinRequest;
import com.comment.webcut.module.auth.dto.request.LoginRequest;
import com.comment.webcut.module.auth.dto.response.LoginResponse;
import com.comment.webcut.module.auth.dto.response.TokenResponse;
import com.comment.webcut.module.member.domain.Member;
import com.comment.webcut.module.member.infrastructure.MemberRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

	private final MemberRepository memberRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtTokenProvider jwtTokenProvider;
	private final AuthenticationManagerBuilder authenticationManagerBuilder;

	@Transactional
	public UUID join(JoinRequest request) {
		if (memberRepository.existsByEmail(request.email())) {
			throw new BusinessException(EMAIL_ALREADY_EXISTS);
		}

		Member member = Member.builder()
			.email(request.email())
			.password(passwordEncoder.encode(request.password()))
			.nickname(request.nickname())
			.build();

		return memberRepository.save(member).getId();
	}

	@Transactional
	public LoginResponse login(LoginRequest request) {
		UsernamePasswordAuthenticationToken authenticationToken = new UsernamePasswordAuthenticationToken(
			request.email(), request.password());

		Authentication authentication = authenticationManagerBuilder.getObject().authenticate(authenticationToken);

		// authentication.getName()은 memberId (CustomUserDetailsService에서 설정)
		UUID memberId = UUID.fromString(authentication.getName());
		Member member = memberRepository.findById(memberId)
			.orElseThrow(() -> new BusinessException(MEMBER_NOT_FOUND));

		String accessToken = jwtTokenProvider.createAccessToken(authentication);
		String refreshToken = jwtTokenProvider.createRefreshToken(authentication);

		return LoginResponse.of(member, accessToken, refreshToken);
	}

	@Transactional
	public TokenResponse refresh(String refreshToken) {
		// RefreshToken 검증 및 memberId 추출 (Redis 검증 포함)
		UUID memberId = jwtTokenProvider.getMemberIdFromRefreshToken(refreshToken);

		// 새 토큰 발급 (기본 권한: ROLE_USER)
		String newAccessToken = jwtTokenProvider.createAccessToken(memberId, "ROLE_USER");
		String newRefreshToken = jwtTokenProvider.createRefreshToken(memberId, "ROLE_USER");

		return new TokenResponse(newAccessToken, newRefreshToken);
	}

	@Transactional
	public void logout(UUID memberId) {
		jwtTokenProvider.deleteRefreshToken(memberId);
	}

	@Transactional
	public void withdraw(UUID memberId) {
		Member member = memberRepository.findById(memberId)
			.orElseThrow(() -> new BusinessException(MEMBER_NOT_FOUND));

		member.withdraw();
		jwtTokenProvider.deleteRefreshToken(memberId);
	}
}
