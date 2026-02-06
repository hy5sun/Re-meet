package com.comment.webcut.common.storage.application;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.common.storage.FileStorageProperties;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@ConditionalOnProperty(name = "app.storage.provider", havingValue = "local", matchIfMissing = true)
public class LocalFileStorageService implements FileStorageService {

	private final Path rootLocation;
	private final String baseUrl;

	public LocalFileStorageService(FileStorageProperties properties) {
		this.rootLocation = Paths.get(properties.uploadDir()).toAbsolutePath().normalize();
		this.baseUrl = normalizeBaseUrl(properties.baseUrl());
		try {
			Files.createDirectories(this.rootLocation);
		} catch (IOException e) {
			throw new RuntimeException("업로드 디렉토리를 생성할 수 없습니다.", e);
		}
	}

	private String normalizeBaseUrl(String url) {
		if (url == null || url.isBlank()) {
			return "";
		}
		return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
	}

	@Override
	public String store(MultipartFile file, String directory) {
		try {
			String extension = resolveExtension(file.getOriginalFilename(), file.getContentType());
			String storedFilename = UUID.randomUUID() + "." + extension;

			Path relativePath = createRelativePath(directory, storedFilename);
			Path targetPath = this.rootLocation.resolve(relativePath).normalize();
			validatePathWithinRoot(targetPath);

			Path parent = targetPath.getParent();
			if (parent == null) {
				throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
			}
			Files.createDirectories(parent);

			try (InputStream inputStream = file.getInputStream()) {
				Files.copy(inputStream, targetPath, StandardCopyOption.REPLACE_EXISTING);
			}

			String relativePathString = toUrlPath(relativePath);
			log.info("파일 저장 완료: {}", relativePathString);
			return relativePathString;
		} catch (IOException e) {
			log.error("파일 저장 실패", e);
			throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
		}
	}

	@Override
	public void delete(String relativePath) {
		try {
			Path filePath = this.rootLocation.resolve(relativePath).normalize();
			validatePathWithinRoot(filePath);
			Files.deleteIfExists(filePath);
			log.info("파일 삭제 완료: {}", relativePath);
		} catch (IOException e) {
			log.error("파일 삭제 실패: {}", relativePath, e);
		}
	}

	@Override
	public Resource loadAsResource(String relativePath) {
		try {
			Path filePath = this.rootLocation.resolve(relativePath).normalize();
			validatePathWithinRoot(filePath);
			Resource resource = new UrlResource(filePath.toUri());
			if (resource.exists() && resource.isReadable()) {
				return resource;
			}
			throw new BusinessException(ErrorCode.FILE_NOT_FOUND);
		} catch (IOException e) {
			throw new BusinessException(ErrorCode.FILE_NOT_FOUND);
		}
	}

	@Override
	public String getFullUrl(String relativePath) {
		if (relativePath == null || relativePath.isBlank()) {
			return null;
		}
		String normalizedPath = relativePath.startsWith("/") ? relativePath.substring(1) : relativePath;
		return baseUrl + "/" + normalizedPath;
	}

	@Override
	public String store(byte[] bytes, String directory, String filename, String contentType) {
		try {
			Path relativePath = createRelativePath(directory, filename);
			Path targetPath = this.rootLocation.resolve(relativePath).normalize();
			validatePathWithinRoot(targetPath);

			Path parent = targetPath.getParent();
			if (parent == null) {
				throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
			}
			Files.createDirectories(parent);

			Files.write(targetPath, bytes);

			String relativePathString = toUrlPath(relativePath);
			log.info("파일 저장 완료: {}", relativePathString);
			return relativePathString;
		} catch (IOException e) {
			log.error("파일 저장 실패", e);
			throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
		}
	}

	private Path createRelativePath(String directory, String filename) {
		String normalizedDirectory = directory == null ? "" : directory.trim();
		while (normalizedDirectory.startsWith("/")) {
			normalizedDirectory = normalizedDirectory.substring(1);
		}
		while (normalizedDirectory.endsWith("/")) {
			normalizedDirectory = normalizedDirectory.substring(0, normalizedDirectory.length() - 1);
		}

		if (normalizedDirectory.isBlank()) {
			return Paths.get(filename);
		}
		return Paths.get(normalizedDirectory, filename);
	}

	private String toUrlPath(Path relativePath) {
		return relativePath.toString().replace('\\', '/');
	}

	private void validatePathWithinRoot(Path path) {
		if (!path.startsWith(this.rootLocation)) {
			throw new BusinessException(ErrorCode.FILE_NOT_FOUND);
		}
	}

	private String resolveExtension(String filename, String contentType) {
		if (filename == null || !filename.contains(".")) {
			return extensionFromContentType(contentType);
		}
		return filename.substring(filename.lastIndexOf('.') + 1).toLowerCase();
	}

	private String extensionFromContentType(String contentType) {
		if (contentType == null) {
			return "bin";
		}
		return switch (contentType.toLowerCase()) {
			case "image/jpeg" -> "jpg";
			case "image/png" -> "png";
			case "image/webp" -> "webp";
			case "video/mp4" -> "mp4";
			case "video/webm" -> "webm";
			case "video/quicktime" -> "mov";
			case "audio/mpeg" -> "mp3";
			case "audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave" -> "wav";
			case "audio/aac" -> "aac";
			case "audio/ogg" -> "ogg";
			case "audio/webm" -> "webm";
			case "audio/mp4", "audio/x-m4a" -> "m4a";
			default -> "bin";
		};
	}
}
