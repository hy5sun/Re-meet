package com.comment.webcut.module.member.application;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.authentication.builders.AuthenticationManagerBuilder;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.util.JwtTokenProvider;
import com.comment.webcut.module.member.domain.Member;
import com.comment.webcut.module.member.dto.request.JoinRequest;
import com.comment.webcut.module.member.dto.request.LoginRequest;
import com.comment.webcut.module.member.dto.response.TokenResponse;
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
	private final RedisTemplate<String, Object> redisTemplate;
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
	public TokenResponse login(LoginRequest request) {
		UsernamePasswordAuthenticationToken authenticationToken = new UsernamePasswordAuthenticationToken(
			request.email(), request.password());
		Authentication authentication = authenticationManagerBuilder.getObject().authenticate(authenticationToken);

		String accessToken = jwtTokenProvider.createToken(authentication);
		String refreshToken = jwtTokenProvider.createRefreshToken(authentication);

		redisTemplate.opsForValue().set(
			"RT:" + authentication.getName(),
			refreshToken,
			7, TimeUnit.DAYS);

		return new TokenResponse(accessToken, refreshToken, "Bearer");
	}

	// 🔄 메서드명 변경: reissue -> refresh
	@Transactional
	public TokenResponse refresh(String refreshToken) {
		if (!jwtTokenProvider.validateToken(refreshToken)) {
			throw new BusinessException(INVALID_TOKEN);
		}

		Authentication authentication = jwtTokenProvider.getAuthentication(refreshToken);
		String memberKey = "RT:" + authentication.getName();

		String savedRefreshToken = (String)redisTemplate.opsForValue().get(memberKey);
		if (savedRefreshToken == null || !savedRefreshToken.equals(refreshToken)) {
			throw new BusinessException(TOKEN_MISMATCH);
		}

		String newAccessToken = jwtTokenProvider.createToken(authentication);
		String newRefreshToken = jwtTokenProvider.createRefreshToken(authentication);

		redisTemplate.opsForValue().set(memberKey, newRefreshToken, 7, TimeUnit.DAYS);

		return new TokenResponse(newAccessToken, newRefreshToken, "Bearer");
	}

	@Transactional
	public void logoutById(UUID memberId) {
		redisTemplate.delete("RT:" + memberId);
	}

	@Transactional
	public void withdraw(UUID memberId) {
		Member member = memberRepository.findById(memberId)
			.orElseThrow(() -> new BusinessException(MEMBER_NOT_FOUND));

		member.withdraw();
		redisTemplate.delete("RT:" + memberId);
	}
}
