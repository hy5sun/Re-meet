package com.comment.webcut.common.storage.presentation;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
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

		return ResponseEntity.ok()
			.header(HttpHeaders.CONTENT_DISPOSITION, "inline")
			.body(resource);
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
