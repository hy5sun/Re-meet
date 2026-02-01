package com.comment.webcut.common.storage.presentation;

import java.net.URLConnection;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.common.storage.application.FileValidationService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/files")
@RequiredArgsConstructor

public class FileController implements FileControllerDocs {

	private final FileStorageService fileStorageService;
	private final FileValidationService fileValidationService;

	@GetMapping("/**")
	public ResponseEntity<Resource> serveFile(HttpServletRequest request) {
		String filepath = request.getRequestURI().substring("/api/v1/files/".length());
		Resource resource = fileStorageService.loadAsResource(filepath);

		MediaType contentType = determineContentType(resource, filepath);

		return ResponseEntity.ok()
			.contentType(contentType)
			.header(HttpHeaders.CONTENT_DISPOSITION, "inline")
			.body(resource);
	}

	private MediaType determineContentType(Resource resource, String filepath) {
		String mimeType = null;

		try {
			mimeType = URLConnection.guessContentTypeFromName(resource.getFilename());
		} catch (Exception e) {
			// 무시
		}

		if (mimeType == null) {
			mimeType = URLConnection.guessContentTypeFromName(filepath);
		}

		if (mimeType == null) {
			String extension = getFileExtension(filepath);
			mimeType = switch (extension.toLowerCase()) {
				case "jpg", "jpeg" -> "image/jpeg";
				case "png" -> "image/png";
				case "webp" -> "image/webp";
				case "gif" -> "image/gif";
				case "mp4" -> "video/mp4";
				case "webm" -> "video/webm";
				case "mov" -> "video/quicktime";
				case "mp3" -> "audio/mpeg";
				case "wav" -> "audio/wav";
				case "aac" -> "audio/aac";
				case "ogg" -> "audio/ogg";
				case "m4a" -> "audio/mp4";
				default -> "application/octet-stream";
			};
		}

		return MediaType.parseMediaType(mimeType);
	}

	private String getFileExtension(String filepath) {
		int lastDotIndex = filepath.lastIndexOf('.');
		if (lastDotIndex > 0 && lastDotIndex < filepath.length() - 1) {
			return filepath.substring(lastDotIndex + 1);
		}
		return "";
	}

	@PostMapping
	public ResponseEntity<String> uploadFile(
		@RequestParam("file")
		MultipartFile file,
		@RequestParam(value = "dir", defaultValue = "")
		String dir) {
		fileValidationService.validate(file);

		String storedPath = fileStorageService.store(file, dir);
		return ResponseEntity.ok(storedPath);
	}
}
