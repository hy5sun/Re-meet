package com.comment.webcut.module.voice.presentation;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.voice.application.VoiceService;
import com.comment.webcut.module.voice.domain.value.VoiceType;
import com.comment.webcut.module.voice.dto.request.ParallelVoiceCloneRequest;
import com.comment.webcut.module.voice.dto.response.VoiceCloneResult;
import com.comment.webcut.module.voice.dto.response.VoiceResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@Validated
@RequestMapping("/api/v1/avatars")
public class VoiceController implements VoiceControllerDocs {

	private final VoiceService voiceService;

	/**
	 * 병렬 음성 클론 (3개 텍스트 동시 처리) (관리용)
	 *
	 * 요청 예시:
	 * POST /api/v1/avatars/{avatarId}/voices/parallel
	 * {
	 *   "texts": [
	 *     "첫 번째 텍스트입니다.",
	 *     "두 번째 텍스트입니다.",
	 *     "세 번째 텍스트입니다."
	 *   ]
	 * }
	 */
	@PostMapping("/{avatarId}/voices/parallel")
	public ResponseEntity<Response<List<VoiceCloneResult>>> testVoiceCloneParallel(
		@PathVariable
		UUID avatarId,
		@Valid @RequestBody
		ParallelVoiceCloneRequest request) {

		List<VoiceCloneResult> results = voiceService.testVoiceCloneParallel(avatarId, request.texts());

		return ResponseEntity.ok(Response.ok(
			String.format("병렬 음성 클론을 완료했습니다. (%d개)", results.size()),
			results));
	}

	@Override
	@GetMapping("/{avatarId}/voices")
	public ResponseEntity<Response<VoiceResponse>> getVoiceByType(
		@PathVariable
		UUID avatarId,
		@RequestParam(value = "type")
		VoiceType voiceType) {
		VoiceResponse response = voiceService.getVoiceByType(avatarId, voiceType);

		return ResponseEntity.ok(Response.ok("음성을 조회했습니다.", response));
	}

	/**
	 * 모든 Voice Slot 목록 조회 (관리용)
	 */
	@GetMapping("/voices/slots")
	public ResponseEntity<Response<List<Map<String, Object>>>> listAllVoices() {
		List<Map<String, Object>> voices = voiceService.listAllVoices();

		return ResponseEntity.ok(Response.ok(
			String.format("Voice Slot 목록 조회를 완료했습니다. (%d개)", voices.size()),
			voices));
	}

	/**
	 * 모든 Voice Slot 삭제 (관리용)
	 */
	@DeleteMapping("/voices/slots")
	public ResponseEntity<Response<Integer>> deleteAllVoices() {
		int deletedCount = voiceService.deleteAllVoices();

		return ResponseEntity.ok(Response.ok(
			String.format("Voice Slot 전체 삭제를 완료했습니다. (%d개)", deletedCount),
			deletedCount));
	}
}
