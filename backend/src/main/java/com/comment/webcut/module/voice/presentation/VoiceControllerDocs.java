package com.comment.webcut.module.voice.presentation;

import java.util.UUID;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.voice.domain.value.VoiceType;
import com.comment.webcut.module.voice.dto.response.VoiceResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "음성 API", description = "아바타 음성 관련 기능입니다.")
public interface VoiceControllerDocs {

	@Operation(summary = "음성 URL 조회", description = "아바타의 특정 타입 음성 URL을 조회합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "음성 조회 성공", content = @Content(mediaType = MediaType.APPLICATION_JSON_VALUE, examples = @ExampleObject(value = """
			{
			    "status": 200,
			    "message": "음성을 조회했습니다.",
			    "data": {
			        "voiceType": "GREETING",
			        "voiceUrl": "https://storage.googleapis.com/remeet-storage/voices/a2d2fbd4-1669-4854-8d9a-453b0c988a7b_greeting_1770293015412.mp3"
			    }
			}
			"""))),
		@ApiResponse(responseCode = "404", description = "음성 데이터가 존재하지 않음", content = @Content(mediaType = MediaType.APPLICATION_JSON_VALUE, examples = @ExampleObject(value = """
			{
			    "status": 404,
			    "code": "VOICE_NOT_FOUND",
			    "message": "음성 데이터가 존재하지 않습니다.",
			    "errors": []
			}
			""")))
	})
	ResponseEntity<Response<VoiceResponse>> getVoiceByType(
		@Parameter(description = "아바타 ID", required = true)
		UUID avatarId,
		@Parameter(description = "음성 타입 (GREETING, GETTING_READY, ENDING)", required = true)
		VoiceType voiceType);
}
