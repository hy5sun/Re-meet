package com.comment.webcut.common.storage.application;

import java.io.IOException;
import java.util.UUID;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.common.storage.FileStorageProperties;
import com.google.cloud.storage.BlobId;
import com.google.cloud.storage.BlobInfo;
import com.google.cloud.storage.Storage;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.storage.provider", havingValue = "gcp")
public class GcpFileStorageService implements FileStorageService {

	private final Storage storage;
	private final FileStorageProperties properties;

	@Override
	public String store(MultipartFile file, String directory) {
		try {
			String extension = resolveExtension(file.getOriginalFilename(), file.getContentType());
			String storedFilename = UUID.randomUUID() + "." + extension;
			String fullPath = createPath(directory, storedFilename);

			BlobId blobId = BlobId.of(properties.bucket(), fullPath);
			BlobInfo blobInfo = BlobInfo.newBuilder(blobId)
				.setContentType(file.getContentType())
				.build();

			storage.create(blobInfo, file.getBytes());

			// Keep the contract consistent across providers:
			// return the stored "relative path" (object name) like "backgrounds/uuid.jpg".
			// The client can later fetch via GET /api/v1/files/{relativePath}.
			return fullPath;
		} catch (IOException e) {
			log.error("Failed to upload file to GCS", e);
			throw new BusinessException(ErrorCode.FILE_UPLOAD_FAILED);
		}
	}

	@Override
	public void delete(String relativePathOrUrl) {
		try {
			String objectName = extractObjectName(relativePathOrUrl);
			BlobId blobId = BlobId.of(properties.bucket(), objectName);
			boolean deleted = storage.delete(blobId);
			if (deleted) {
				log.info("File deleted from GCS: {}", objectName);
			} else {
				log.warn("File not found in GCS for deletion: {}", objectName);
			}
		} catch (Exception e) {
			log.error("Failed to delete file from GCS: {}", relativePathOrUrl, e);
		}
	}

	@Override
	public Resource loadAsResource(String relativePathOrUrl) {
		try {
			return new UrlResource(toPublicUrl(relativePathOrUrl));
		} catch (Exception e) {
			throw new BusinessException(ErrorCode.FILE_NOT_FOUND);
		}
	}

	@Override
	public String getFullUrl(String relativePath) {
		if (relativePath == null || relativePath.isBlank()) {
			return null;
		}
		return toPublicUrl(relativePath);
	}

	@Override
	public String store(byte[] bytes, String directory, String filename, String contentType) {
		String fullPath = createPath(directory, filename);

		BlobId blobId = BlobId.of(properties.bucket(), fullPath);
		BlobInfo blobInfo = BlobInfo.newBuilder(blobId)
			.setContentType(contentType)
			.build();

		storage.create(blobInfo, bytes);
		log.info("File uploaded to GCS: {}", fullPath);

		return fullPath;
	}

	private String createPath(String directory, String filename) {
		String normalizedDirectory = directory == null ? "" : directory.trim();
		while (normalizedDirectory.startsWith("/")) {
			normalizedDirectory = normalizedDirectory.substring(1);
		}
		while (normalizedDirectory.endsWith("/")) {
			normalizedDirectory = normalizedDirectory.substring(0, normalizedDirectory.length() - 1);
		}

		if (normalizedDirectory.isBlank()) {
			return filename;
		}
		return normalizedDirectory + "/" + filename;
	}

	private String resolveExtension(String filename, String contentType) {
		if (filename != null && filename.contains(".")) {
			return filename.substring(filename.lastIndexOf('.') + 1).toLowerCase();
		}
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

	private String extractObjectName(String url) {
		// Example: https://storage.googleapis.com/bucket-name/dir/file.png
		// match bucket name and get the rest
		String prefix = String.format("https://storage.googleapis.com/%s/", properties.bucket());
		if (url.startsWith(prefix)) {
			return url.substring(prefix.length());
		}
		// If it's just the object name (legacy relative path support)
		return url;
	}

	private String toPublicUrl(String relativePathOrUrl) {
		if (relativePathOrUrl == null || relativePathOrUrl.isBlank()) {
			throw new BusinessException(ErrorCode.FILE_NOT_FOUND);
		}
		if (relativePathOrUrl.startsWith("http://") || relativePathOrUrl.startsWith("https://")) {
			return relativePathOrUrl;
		}
		return String.format("https://storage.googleapis.com/%s/%s", properties.bucket(), relativePathOrUrl);
	}
}
