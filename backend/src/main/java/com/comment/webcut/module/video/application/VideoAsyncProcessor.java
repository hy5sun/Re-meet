// package com.comment.webcut.module.video.application;
//
// import java.util.UUID;
//
// import org.springframework.scheduling.annotation.Async;
// import org.springframework.stereotype.Component;
// import org.springframework.transaction.annotation.Transactional;
//
// import com.comment.webcut.common.web.client.FastApiClient;
// import com.comment.webcut.module.video.infrastructure.VideoRepository;
//
// import lombok.RequiredArgsConstructor;
// import lombok.extern.slf4j.Slf4j;
//
// @Slf4j
// @Component
// @RequiredArgsConstructor
// public class VideoAsyncProcessor {
//
// 	private final VideoRepository videoRepository;
// 	private final FastApiClient fastApiClient;
//
// 	private static final String DEFAULT_VIDEO_URL = "https://example.com/video.mp4"; // S3 연결 후 삭제 예정
//
// 	@Async("videoExecutor")
// 	@Transactional
// 	public void processVideoGeneration(UUID videoId, String imageUrl, String prompt) {
// 		log.info("영상 생성 시작 - videoId: {}", videoId);
//
// 		try {
// 			byte[] videoBytes = fastApiClient.createVideo(imageUrl, prompt);
//
// 			// TODO: S3에 videoBytes 저장하고 URL 받기
// 			String videoUrl = DEFAULT_VIDEO_URL;
//
// 			videoRepository.findById(videoId).ifPresent(video -> {
// 				video.completeGeneration(videoUrl);
// 				videoRepository.save(video);
// 				log.info("영상 생성 완료 - videoId: {}", videoId);
// 			});
//
// 		} catch (Exception e) {
// 			log.error("영상 생성 실패 - videoId: {}, error: {}", videoId, e.getMessage());
//
// 			videoRepository.findById(videoId).ifPresent(video -> {
// 				video.failGeneration();
// 				videoRepository.save(video);
// 			});
// 		}
// 	}
// }
