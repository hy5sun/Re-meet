package com.comment.webcut.module.avatar.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.PromptType;
import com.comment.webcut.module.avatar.domain.value.QuestionType;
import com.comment.webcut.module.avatar.dto.request.AnswerRequest;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;
import com.comment.webcut.module.avatar.dto.response.QuestionListResponse;
import com.comment.webcut.module.avatar.infrastructure.SurveyRepository;

@ExtendWith(MockitoExtension.class)
class SurveyServiceTest {

	@Mock
	private SurveyRepository surveyRepository;

	@InjectMocks
	private SurveyService surveyService;

	private UUID memberId;
	private UUID avatarId;
	private UUID questionId;
	private UUID optionId;
	private SurveyQuestion objectiveQuestion;
	private SurveyQuestion subjectiveQuestion;
	private SurveyOption option;

	@BeforeEach
	void setUp() {
		memberId = UUID.randomUUID();
		avatarId = UUID.randomUUID();
		questionId = UUID.randomUUID();
		optionId = UUID.randomUUID();

		objectiveQuestion = SurveyQuestion.builder()
			.id(questionId)
			.title("객관식 질문")
			.type(QuestionType.OBJECTIVE)
			.promptType(PromptType.VIDEO)
			.sortOrder(1)
			.active(true)
			.build();

		subjectiveQuestion = SurveyQuestion.builder()
			.id(questionId)
			.title("주관식 질문")
			.type(QuestionType.SUBJECTIVE)
			.promptType(PromptType.CHAT)
			.sortOrder(2)
			.active(true)
			.build();

		option = SurveyOption.builder()
			.id(optionId)
			.questionId(questionId)
			.content("옵션 내용")
			.prompt("프롬프트")
			.sortOrder(1)
			.build();
	}

	@Nested
	class 설문_답변_저장 {

		@Test
		void 객관식_답변을_정상적으로_저장한다() {
			// given
			AnswerRequest request = new AnswerRequest(questionId, optionId, null);
			given(surveyRepository.findAllQuestionsById(anyList()))
				.willReturn(List.of(objectiveQuestion));
			given(surveyRepository.findAllOptionsById(anyList()))
				.willReturn(List.of(option));

			// when
			surveyService.saveSurveyAnswer(memberId, avatarId, List.of(request));

			// then
			verify(surveyRepository).saveAllAnswers(anyList());
		}

		@Test
		void 주관식_답변을_정상적으로_저장한다() {
			// given
			AnswerRequest request = new AnswerRequest(questionId, null, "주관식 답변 내용");
			given(surveyRepository.findAllQuestionsById(anyList()))
				.willReturn(List.of(subjectiveQuestion));

			// when
			surveyService.saveSurveyAnswer(memberId, avatarId, List.of(request));

			// then
			verify(surveyRepository).saveAllAnswers(anyList());
		}

		@Test
		void 존재하지_않는_질문에_답변하면_예외가_발생한다() {
			// given
			AnswerRequest request = new AnswerRequest(questionId, optionId, null);
			given(surveyRepository.findAllQuestionsById(anyList()))
				.willReturn(List.of());
			given(surveyRepository.findAllOptionsById(anyList()))
				.willReturn(List.of(option));

			// when & then
			assertThatThrownBy(() -> surveyService.saveSurveyAnswer(memberId, avatarId, List.of(request)))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.QUESTION_NOT_FOUND);
		}

		@Test
		void 존재하지_않는_옵션으로_답변하면_예외가_발생한다() {
			// given
			AnswerRequest request = new AnswerRequest(questionId, optionId, null);
			given(surveyRepository.findAllQuestionsById(anyList()))
				.willReturn(List.of(objectiveQuestion));
			given(surveyRepository.findAllOptionsById(anyList()))
				.willReturn(List.of());

			// when & then
			assertThatThrownBy(() -> surveyService.saveSurveyAnswer(memberId, avatarId, List.of(request)))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.OPTION_NOT_FOUND);
		}

		@Test
		void 객관식_질문에_옵션_없이_답변하면_예외가_발생한다() {
			// given
			AnswerRequest request = new AnswerRequest(questionId, null, null);
			given(surveyRepository.findAllQuestionsById(anyList()))
				.willReturn(List.of(objectiveQuestion));

			// when & then
			assertThatThrownBy(() -> surveyService.saveSurveyAnswer(memberId, avatarId, List.of(request)))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.ANSWER_OPTION_REQUIRED);
		}

		@Test
		void 주관식_질문에_내용_없이_답변하면_예외가_발생한다() {
			// given
			AnswerRequest request = new AnswerRequest(questionId, null, null);
			given(surveyRepository.findAllQuestionsById(anyList()))
				.willReturn(List.of(subjectiveQuestion));

			// when & then
			assertThatThrownBy(() -> surveyService.saveSurveyAnswer(memberId, avatarId, List.of(request)))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.ANSWER_CONTENT_REQUIRED);
		}

		@Test
		void 주관식_질문에_빈_문자열로_답변하면_예외가_발생한다() {
			// given
			AnswerRequest request = new AnswerRequest(questionId, null, "   ");
			given(surveyRepository.findAllQuestionsById(anyList()))
				.willReturn(List.of(subjectiveQuestion));

			// when & then
			assertThatThrownBy(() -> surveyService.saveSurveyAnswer(memberId, avatarId, List.of(request)))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.ANSWER_CONTENT_REQUIRED);
		}
	}

	@Nested
	class 설문_답변_조회 {

		@Test
		void 설문_답변을_정상적으로_조회한다() {
			// given
			List<QuestionAndAnswerDto> expected = List.of(
				new QuestionAndAnswerDto(1, "질문1", "답변1"),
				new QuestionAndAnswerDto(2, "질문2", "답변2"));
			given(surveyRepository.findQuestionAndAnswerByAvatarId(memberId, avatarId))
				.willReturn(expected);

			// when
			List<QuestionAndAnswerDto> result = surveyService.getSurveyAnswer(memberId, avatarId);

			// then
			assertThat(result).hasSize(2);
			assertThat(result.get(0).question()).isEqualTo("질문1");
			assertThat(result.get(1).question()).isEqualTo("질문2");
		}
	}

	@Nested
	class 설문_질문_목록_조회 {

		@Test
		void 활성화된_질문과_옵션을_정상적으로_조회한다() {
			// given
			given(surveyRepository.findAllActiveQuestions())
				.willReturn(List.of(objectiveQuestion));
			given(surveyRepository.findAllOptionsByQuestionIds(anyList()))
				.willReturn(List.of(option));

			// when
			QuestionListResponse result = surveyService.getSurveyQuestionAndOptions();

			// then
			assertThat(result.questions()).hasSize(1);
			assertThat(result.questions().get(0).title()).isEqualTo("객관식 질문");
			assertThat(result.questions().get(0).options()).hasSize(1);
		}

		@Test
		void 옵션이_없는_주관식_질문도_조회된다() {
			// given
			given(surveyRepository.findAllActiveQuestions())
				.willReturn(List.of(subjectiveQuestion));
			given(surveyRepository.findAllOptionsByQuestionIds(anyList()))
				.willReturn(List.of());

			// when
			QuestionListResponse result = surveyService.getSurveyQuestionAndOptions();

			// then
			assertThat(result.questions()).hasSize(1);
			assertThat(result.questions().get(0).title()).isEqualTo("주관식 질문");
			assertThat(result.questions().get(0).options()).isEmpty();
		}
	}

	@Nested
	class 설문_답변_삭제 {

		@Test
		void 설문_답변을_정상적으로_삭제한다() {
			// when
			surveyService.deleteSurveyAnswer(memberId, avatarId);

			// then
			verify(surveyRepository).delete(memberId, avatarId);
		}
	}
}
