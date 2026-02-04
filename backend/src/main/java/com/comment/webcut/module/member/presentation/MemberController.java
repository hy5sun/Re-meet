package com.comment.webcut.module.member.presentation;

import java.util.Map;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.member.application.MemberService;
import com.comment.webcut.module.member.dto.request.EditMemberInfoRequest;
import com.comment.webcut.module.member.dto.response.MemberInfoResponse;
import com.comment.webcut.module.member.dto.response.MemberSearchResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@Validated
@RequestMapping("/api/v1/members")
public class MemberController implements MemberControllerDocs {

	private final MemberService memberService;

	@Override
	@GetMapping("/me")
	public ResponseEntity<Response<MemberInfoResponse>> getMemberInfo(
		@Login
		UUID memberId) {
		MemberInfoResponse response = memberService.getMemberInfo(memberId);

		return ResponseEntity.ok().body(Response.ok("회원 정보를 조회했습니다.", response));
	}

	/*
	 * [FIX] @Valid 제거 - 인터페이스(MemberControllerDocs)에서만 선언
	 * 구현체에서 @Valid를 재선언하면 HV000151 에러로 컨트롤러 전체가 동작하지 않음
	 */
	@Override
	@PatchMapping("/me")
	public ResponseEntity<Response<MemberInfoResponse>> editMemberInfo(
		@Login
		UUID memberId,
		@RequestBody
		EditMemberInfoRequest request) {
		MemberInfoResponse response = memberService.editMemberInfo(memberId, request);

		return ResponseEntity.ok().body(Response.ok("회원 정보가 수정되었습니다.", response));
	}

	@Override
	@GetMapping("/email-check")
	public ResponseEntity<Response<Map<String, Object>>> validateDuplicateEmail(
		@RequestParam
		String email) {
		memberService.validateDuplicateEmail(email);

		return ResponseEntity.ok().body(Response.ok("사용 가능한 이메일입니다."));
	}

	@Override
	@GetMapping("/nickname-check")
	public ResponseEntity<Response<Map<String, Object>>> validateDuplicatedNickname(
		@RequestParam
		String nickname) {
		memberService.validateDuplicateNickname(nickname);

		return ResponseEntity.ok().body(Response.ok("사용 가능한 닉네임입니다."));
	}

	@Override
	@GetMapping("/search")
	public ResponseEntity<Response<MemberSearchResponse>> searchByNickname(
		@RequestParam
		String nickname) {
		MemberSearchResponse response = memberService.searchByNickname(nickname);

		return ResponseEntity.ok()
			.body(Response.ok("사용자를 검색했습니다.", response));
	}
}
