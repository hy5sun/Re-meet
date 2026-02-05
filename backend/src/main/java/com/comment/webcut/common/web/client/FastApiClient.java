package com.comment.webcut.common.web.client;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.io.IOException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;

import com.comment.webcut.common.exception.BusinessException;

import reactor.core.publisher.Mono;

@Component
public class FastApiClient {

	private final WebClient webClient;

	public FastApiClient(@Qualifier("fastApiWebClient")
	WebClient webClient) {
		this.webClient = webClient;
	}

	public byte[] createVideo(MultipartFile file, String prompt) {
		MultiValueMap<String, Object> formData = new LinkedMultiValueMap<>();
		formData.add("file", toResource(file));
		formData.add("prompt", prompt);

		return sendVideoRequest(formData);
	}

	public byte[] createVideo(String imageUrl, String prompt) {
		MultiValueMap<String, Object> formData = new LinkedMultiValueMap<>();
		formData.add("image_url", imageUrl);
		formData.add("prompt", prompt);

		return sendVideoRequest(formData);
	}

	private byte[] sendVideoRequest(MultiValueMap<String, Object> formData) {
		return webClient.post()
			.uri("/video")
			.contentType(MediaType.MULTIPART_FORM_DATA)
			.body(BodyInserters.fromMultipartData(formData))
			.accept(MediaType.valueOf("video/mp4"), MediaType.APPLICATION_OCTET_STREAM)
			.retrieve()
			.onStatus(status -> status.value() == 400,
				response -> Mono.error(new BusinessException(FAST_API_BAD_REQUEST)))
			.onStatus(status -> status.value() == 422,
				response -> Mono.error(new BusinessException(FAST_API_CONTENT_FILTERED)))
			.onStatus(status -> status.value() == 429,
				response -> Mono.error(new BusinessException(FAST_API_QUOTA_EXCEEDED)))
			.onStatus(HttpStatusCode::is4xxClientError,
				response -> Mono.error(new BusinessException(FAST_API_BAD_REQUEST)))
			.onStatus(HttpStatusCode::is5xxServerError,
				response -> Mono.error(new BusinessException(FAST_API_SERVER_ERROR)))
			.bodyToMono(byte[].class)
			.block();
	}

	private ByteArrayResource toResource(MultipartFile file) {
		try {
			return new ByteArrayResource(file.getBytes()) {
				@Override
				public String getFilename() {
					return file.getOriginalFilename();
				}
			};
		} catch (IOException e) {
			throw new IllegalStateException("Failed to read multipart file for FastAPI request.", e);
		}
	}
}
