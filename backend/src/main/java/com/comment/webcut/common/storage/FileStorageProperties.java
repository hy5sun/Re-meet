package com.comment.webcut.common.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.storage")
public record FileStorageProperties(
	String uploadDir,
	long maxFileSize,
	String baseUrl,
	String bucket) {
}
