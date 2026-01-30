package com.comment.webcut.common.auth.infrastructure;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;

import com.comment.webcut.common.util.RedisUtil;

@Repository
public class RefreshTokenRedisRepository {

	private static final String REFRESH_TOKEN_KEY = "refresh_token:%s";

	private final RedisUtil redisUtil;
	private final long refreshTokenExpiration;

	public RefreshTokenRedisRepository(
		RedisUtil redisUtil,
		@Value("${jwt.refresh.expiration}")
		long refreshTokenExpiration) {
		this.redisUtil = redisUtil;
		this.refreshTokenExpiration = refreshTokenExpiration;
	}

	public void save(UUID memberId, String refreshToken) {
		String key = createKey(memberId);
		redisUtil.setDataWithExpire(key, refreshToken, refreshTokenExpiration);
	}

	public String get(UUID memberId) {
		String key = createKey(memberId);
		return redisUtil.getData(key, String.class);
	}

	public void delete(UUID memberId) {
		String key = createKey(memberId);
		redisUtil.deleteData(key);
	}

	private String createKey(UUID memberId) {
		return String.format(REFRESH_TOKEN_KEY, memberId);
	}
}
