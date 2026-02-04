package com.comment.webcut.module.member.presentation;

import java.util.Map;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.member.dto.request.EditMemberInfoRequest;
import com.comment.webcut.module.member.dto.response.MemberInfoResponse;
import com.comment.webcut.module.member.dto.response.MemberSearchResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "회원 API", description = "회원 정보 조회 및 관리 관련 기능입니다.")
public interface MemberControllerDocs {

	@Operation(summary = "회원 정보 조회", description = "로그인한 회원의 정보를 조회합니다. 쿠키에 access_token(JWT)이 필요합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "회원 정보 조회 성공", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 200,
			    "message": "회원 정보를 조회했습니다.",
			    "data": {
			        "memberId": "48e78b8d-9155-4e26-8206-6c632d1ba17c",
			        "email": "test@example.com",
			        "nickname": "은다니"
			    }
			}
			"""))),
		@ApiResponse(responseCode = "401", description = "인증 실패 (토큰 없음, 유효하지 않음, 만료됨, 불일치)", content = @Content(mediaType = "application/json", examples = {
			@ExampleObject(name = "토큰 없음", value = """
				{
				    "status": 401,
				    "code": "AUTHENTICATION_FAILED",
				    "message": "인증에 실패했습니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 유효하지 않음", value = """
				{
				    "status": 401,
				    "code": "INVALID_TOKEN",
				    "message": "유효하지 않은 토큰입니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 만료", value = """
				{
				    "status": 401,
				    "code": "TOKEN_EXPIRED",
				    "message": "액세스 토큰이 만료되었습니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 불일치", value = """
				{
				    "status": 401,
				    "code": "TOKEN_MISMATCH",
				    "message": "저장된 토큰 정보와 일치하지 않습니다.",
				    "errors": []
				}
				""")
		})),
		@ApiResponse(responseCode = "403", description = "접근 권한 없음", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 403,
			    "code": "ACCESS_DENIED",
			    "message": "접근 권한이 없습니다.",
			    "errors": []
			}
			"""))),
		@ApiResponse(responseCode = "404", description = "존재하지 않는 회원", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 404,
			    "code": "MEMBER_NOT_FOUND",
			    "message": "존재하지 않는 회원입니다.",
			    "errors": []
			}
			""")))
	})
	ResponseEntity<Response<MemberInfoResponse>> getMemberInfo(
		@Parameter(description = "로그인한 회원 ID (쿠키의 access_token에서 추출)", hidden = true)
		UUID memberId);

	@Operation(summary = "회원 정보 수정", description = "로그인한 회원의 정보를 수정합니다. 쿠키에 access_token(JWT)이 필요합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "회원 정보 수정 성공", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 200,
			    "message": "회원 정보가 수정되었습니다.",
			    "data": {
			        "memberId": "2daf8157-6fc8-4250-b868-38cbab2f2f85",
			        "email": "test@example.com",
			        "nickname": "윤다니"
			    }
			}
			"""))),
		@ApiResponse(responseCode = "400", description = "잘못된 입력값 (닉네임 누락 등)", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 400,
			    "code": "INVALID_INPUT_VALUE",
			    "message": "잘못된 값의 파라미터입니다.",
			    "errors": [
			        {
			            "field": "nickname",
			            "value": "",
			            "reason": "닉네임은 필수입니다."
			        }
			    ]
			}
			"""))),
		@ApiResponse(responseCode = "401", description = "인증 실패 (토큰 없음, 유효하지 않음, 만료됨, 불일치)", content = @Content(mediaType = "application/json", examples = {
			@ExampleObject(name = "토큰 없음", value = """
				{
				    "status": 401,
				    "code": "AUTHENTICATION_FAILED",
				    "message": "인증에 실패했습니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 유효하지 않음", value = """
				{
				    "status": 401,
				    "code": "INVALID_TOKEN",
				    "message": "유효하지 않은 토큰입니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 만료", value = """
				{
				    "status": 401,
				    "code": "TOKEN_EXPIRED",
				    "message": "액세스 토큰이 만료되었습니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 불일치", value = """
				{
				    "status": 401,
				    "code": "TOKEN_MISMATCH",
				    "message": "저장된 토큰 정보와 일치하지 않습니다.",
				    "errors": []
				}
				""")
		})),
		@ApiResponse(responseCode = "403", description = "접근 권한 없음", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 403,
			    "code": "ACCESS_DENIED",
			    "message": "접근 권한이 없습니다.",
			    "errors": []
			}
			"""))),
		@ApiResponse(responseCode = "404", description = "존재하지 않는 회원", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 404,
			    "code": "MEMBER_NOT_FOUND",
			    "message": "존재하지 않는 회원입니다.",
			    "errors": []
			}
			""")))
	})
	/*
	 * [FIX] @Valid를 MemberController(구현체)가 아닌 여기(인터페이스)에 선언
	 *
	 * 원인: Hibernate Validator는 인터페이스에서 정의한 파라미터 제약 조건을
	 *       구현 클래스에서 재정의(redeclare)하는 것을 금지함 (JSR-380 스펙)
	 *       → 구현체에 @Valid를 붙이면 ConstraintDeclarationException (HV000151) 발생
	 *       → MemberController의 모든 엔드포인트가 500 에러를 반환하게 됨
	 *         (getMemberInfo 포함 - 같은 컨트롤러의 모든 메서드가 영향받음)
	 *
	 * 해결: @Valid를 인터페이스(여기)에만 선언하고, 구현체에서는 제거
	 */
	ResponseEntity<Response<MemberInfoResponse>> editMemberInfo(
		@Parameter(description = "로그인한 회원 ID (쿠키의 access_token에서 추출)", hidden = true)
		UUID memberId,
		@Valid
		EditMemberInfoRequest request);

	@Operation(summary = "이메일 중복 확인", description = "회원가입 시 입력한 이메일의 중복 여부를 확인합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "사용 가능한 이메일", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 200,
			    "message": "사용 가능한 이메일입니다.",
			    "data": {}
			}
			"""))),
		@ApiResponse(responseCode = "409", description = "이미 사용 중인 이메일", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 409,
			    "code": "EMAIL_ALREADY_EXISTS",
			    "message": "이미 사용 중인 이메일입니다.",
			    "errors": []
			}
			""")))
	})
	ResponseEntity<Response<Map<String, Object>>> validateDuplicateEmail(
		@Parameter(description = "중복 확인할 이메일 주소", required = true, example = "test@example.com")
		String email);

	@Operation(summary = "닉네임 중복 확인", description = "회원가입 시 입력한 닉네임의 중복 여부를 확인합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "사용 가능한 닉네임", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 200,
			    "message": "사용 가능한 닉네임입니다.",
			    "data": {}
			}
			"""))),
		@ApiResponse(responseCode = "409", description = "이미 사용 중인 닉네임", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
			    "status": 409,
			    "code": "NICKNAME_ALREADY_EXISTS",
			    "message": "이미 사용 중인 닉네임입니다.",
			    "errors": []
			}
			""")))
	})
	ResponseEntity<Response<Map<String, Object>>> validateDuplicatedNickname(
		@Parameter(description = "중복 확인할 닉네임", required = true, example = "은다니")
		String nickname);

	@Operation(summary = "닉네임으로 회원 검색", description = "닉네임을 기반으로 회원을 검색합니다. 쿠키에 access_token(JWT)이 필요합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "회원 검색 성공 (검색 결과가 없을 수도 있음)", content = @Content(mediaType = "application/json", examples = {
			@ExampleObject(name = "사용자가 있을 경우", value = """
				{
				    "status": 200,
				    "message": "사용자를 검색했습니다.",
				    "data": {
				        "member": [
				            {
				                "memberId": "48e78b8d-9155-4e26-8206-6c632d1ba17c",
				                "email": "test@example.com",
				                "nickname": "은다니"
				            }
				        ]
				    }
				}
				"""),
			@ExampleObject(name = "사용자가 없을 경우", value = """
				{
				    "status": 200,
				    "message": "사용자를 검색했습니다.",
				    "data": {
				        "member": []
				    }
				}
				""")
		})),
		@ApiResponse(responseCode = "401", description = "인증 실패 (토큰 없음, 유효하지 않음, 만료됨, 불일치)", content = @Content(mediaType = "application/json", examples = {
			@ExampleObject(name = "토큰 없음", value = """
				{
				    "status": 401,
				    "code": "AUTHENTICATION_FAILED",
				    "message": "인증에 실패했습니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 유효하지 않음", value = """
				{
				    "status": 401,
				    "code": "INVALID_TOKEN",
				    "message": "유효하지 않은 토큰입니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 만료", value = """
				{
				    "status": 401,
				    "code": "TOKEN_EXPIRED",
				    "message": "액세스 토큰이 만료되었습니다.",
				    "errors": []
				}
				"""),
			@ExampleObject(name = "토큰 불일치", value = """
				{
				    "status": 401,
				    "code": "TOKEN_MISMATCH",
				    "message": "저장된 토큰 정보와 일치하지 않습니다.",
				    "errors": []
				}
				""")
		}))
	})
	ResponseEntity<Response<MemberSearchResponse>> searchByNickname(
		@Parameter(description = "검색할 닉네임", required = true, example = "은다니")
		String nickname);
}
