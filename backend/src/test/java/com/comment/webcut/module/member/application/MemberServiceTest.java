package com.comment.webcut.module.member.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.module.auth.dto.request.JoinRequest;
import com.comment.webcut.module.member.domain.Member;
import com.comment.webcut.module.member.dto.request.EditMemberInfoRequest;
import com.comment.webcut.module.member.dto.response.MemberInfoResponse;
import com.comment.webcut.module.member.dto.response.MemberSearchResponse;
import com.comment.webcut.module.member.infrastructure.MemberRepository;

@ExtendWith(MockitoExtension.class)
class MemberServiceTest {

	@Mock
	private MemberRepository memberRepository;

	@InjectMocks
	private MemberService memberService;

	private UUID memberId;
	private Member member;

	@BeforeEach
	void setUp() {
		memberId = UUID.randomUUID();
		member = Member.builder()
			.id(memberId)
			.email("test@email.com")
			.nickname("테스트")
			.password("encoded-password")
			.build();
	}

	@Nested
	class 회원_저장 {

		@Test
		void 회원을_저장한다() {
			// given
			JoinRequest request = new JoinRequest("test@email.com", "raw-password", "테스트");
			String encodedPassword = "encoded-password";
			given(memberRepository.save(any(Member.class))).willReturn(member);

			// when
			Member saved = memberService.save(request, encodedPassword);

			// then
			assertThat(saved).isSameAs(member);

			ArgumentCaptor<Member> captor = ArgumentCaptor.forClass(Member.class);
			verify(memberRepository).save(captor.capture());

			Member toSave = captor.getValue();
			assertThat(toSave.getEmail()).isEqualTo("test@email.com");
			assertThat(toSave.getNickname()).isEqualTo("테스트");
			assertThat(toSave.getPassword()).isEqualTo("encoded-password");
		}
	}

	@Nested
	class 중복_닉네임_검증 {

		@Test
		void 닉네임이_이미_존재하면_예외가_발생한다() {
			// given
			given(memberRepository.existsByNickname("테스트")).willReturn(true);

			// when & then
			assertThatThrownBy(() -> memberService.validateDuplicateNickname("테스트"))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.NICKNAME_ALREADY_EXISTS);
		}

		@Test
		void 닉네임이_존재하지_않으면_통과한다() {
			// given
			given(memberRepository.existsByNickname("테스트")).willReturn(false);

			// when & then
			assertThatCode(() -> memberService.validateDuplicateNickname("테스트"))
				.doesNotThrowAnyException();
		}
	}

	@Nested
	class 중복_이메일_검증 {

		@Test
		void 이메일이_이미_존재하면_예외가_발생한다() {
			// given
			given(memberRepository.existsByEmail("test@email.com")).willReturn(true);

			// when & then
			assertThatThrownBy(() -> memberService.validateDuplicateEmail("test@email.com"))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.EMAIL_ALREADY_EXISTS);
		}

		@Test
		void 이메일이_존재하지_않으면_통과한다() {
			// given
			given(memberRepository.existsByEmail("test@email.com")).willReturn(false);

			// when & then
			assertThatCode(() -> memberService.validateDuplicateEmail("test@email.com"))
				.doesNotThrowAnyException();
		}
	}

	@Nested
	class 회원_조회 {

		@Test
		void 회원이_존재하면_회원_정보를_반환한다() {
			// given
			given(memberRepository.findById(memberId)).willReturn(Optional.of(member));

			// when
			Member found = memberService.findById(memberId);

			// then
			assertThat(found).isSameAs(member);
		}

		@Test
		void 회원이_존재하지_않으면_예외가_발생한다() {
			// given
			given(memberRepository.findById(memberId)).willReturn(Optional.empty());

			// when & then
			assertThatThrownBy(() -> memberService.findById(memberId))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.MEMBER_NOT_FOUND);
		}
	}

	@Nested
	class 회원_정보_조회 {

		@Test
		void 회원_정보를_조회한다() {
			// given
			given(memberRepository.findById(memberId)).willReturn(Optional.of(member));

			// when
			MemberInfoResponse response = memberService.getMemberInfo(memberId);

			// then
			assertThat(response.memberId()).isEqualTo(memberId);
			assertThat(response.email()).isEqualTo("test@email.com");
			assertThat(response.nickname()).isEqualTo("테스트");
		}
	}

	@Nested
	class 회원_정보_수정 {

		@Test
		void 닉네임을_수정한다() {
			// given
			given(memberRepository.findById(memberId)).willReturn(Optional.of(member));
			EditMemberInfoRequest request = new EditMemberInfoRequest("새닉네임");

			// when
			MemberInfoResponse response = memberService.editMemberInfo(memberId, request);

			// then
			assertThat(member.getNickname()).isEqualTo("새닉네임");
			assertThat(response.nickname()).isEqualTo("새닉네임");
		}
	}

	@Nested
	class 회원_검색 {

		@Test
		void 닉네임으로_검색했을_때_회원이_있으면_결과를_반환한다() {
			// given
			given(memberRepository.findByNickname("테스트")).willReturn(Optional.of(member));

			// when
			MemberSearchResponse response = memberService.searchByNickname("테스트");

			// then
			assertThat(response.member()).hasSize(1);
			assertThat(response.member().get(0).memberId()).isEqualTo(memberId);
			assertThat(response.member().get(0).email()).isEqualTo("test@email.com");
			assertThat(response.member().get(0).nickname()).isEqualTo("테스트");
		}

		@Test
		void 닉네임으로_검색했을_때_회원이_없으면_빈_결과를_반환한다() {
			// given
			given(memberRepository.findByNickname("테스트")).willReturn(Optional.empty());

			// when
			MemberSearchResponse response = memberService.searchByNickname("테스트");

			// then
			assertThat(response.member()).isEmpty();
		}
	}
}
