package com.comment.webcut.common.storage.application;

import java.util.Set;

import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.common.storage.FileStorageProperties;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class FileValidationService {

	private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
		"image/jpeg", "image/png", "image/webp",
		"video/mp4", "video/webm", "video/quicktime",
		"audio/mpeg", "audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave",
		"audio/aac", "audio/ogg", "audio/webm", "audio/mp4", "audio/x-m4a");
	private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
		"jpg", "jpeg", "png", "webp",
		"mp4", "webm", "mov",
		"mp3", "wav", "aac", "ogg", "m4a");

	private final FileStorageProperties storageProperties;

	public void validate(MultipartFile file) {
		if (file.isEmpty()) {
			throw new BusinessException(ErrorCode.FILE_EMPTY);
		}

		if (file.getSize() > storageProperties.maxFileSize()) {
			throw new BusinessException(ErrorCode.FILE_SIZE_EXCEEDED);
		}

		String contentType = file.getContentType();
		if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
			throw new BusinessException(ErrorCode.INVALID_FILE_TYPE);
		}

		String filename = file.getOriginalFilename();
		if (filename != null && filename.contains(".")) {
			String extension = filename.substring(filename.lastIndexOf('.') + 1).toLowerCase();
			if (!ALLOWED_EXTENSIONS.contains(extension)) {
				throw new BusinessException(ErrorCode.INVALID_FILE_TYPE);
			}
		}
	}
}
