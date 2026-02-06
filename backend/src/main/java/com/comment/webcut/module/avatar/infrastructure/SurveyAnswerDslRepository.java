package com.comment.webcut.module.avatar.infrastructure;

import static com.comment.webcut.module.avatar.domain.QSurveyAnswer.surveyAnswer;
import static com.comment.webcut.module.avatar.domain.QSurveyOption.surveyOption;
import static com.comment.webcut.module.avatar.domain.QSurveyQuestion.surveyQuestion;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.value.PromptType;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;
import com.querydsl.core.types.Projections;
import com.querydsl.core.types.dsl.Expressions;
import com.querydsl.jpa.impl.JPAQueryFactory;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class SurveyAnswerDslRepository {

	private final JPAQueryFactory jpaQueryFactory;

	public List<QuestionAndAnswerDto> findQuestionAndAnswerByAvatarId(UUID memberId, UUID avatarId) {
		return jpaQueryFactory
			.select(Projections.constructor(QuestionAndAnswerDto.class,
				surveyQuestion.sortOrder,
				surveyQuestion.title,
				Expressions.cases()
					.when(surveyAnswer.optionId.isNotNull())
					.then(surveyOption.content)
					.otherwise(surveyAnswer.subjectiveContent)))
			.from(surveyAnswer)
			.join(surveyQuestion).on(surveyAnswer.questionId.eq(surveyQuestion.id))
			.leftJoin(surveyOption).on(surveyAnswer.optionId.eq(surveyOption.id))
			.where(
				surveyAnswer.memberId.eq(memberId),
				surveyAnswer.avatarId.eq(avatarId))
			.orderBy(surveyQuestion.sortOrder.asc())
			.fetch();
	}

	public List<SurveyAnswer> findAllAnswersByAvatarId(UUID memberId, UUID avatarId) {
		return jpaQueryFactory
			.selectFrom(surveyAnswer)
			.where(
				surveyAnswer.memberId.eq(memberId),
				surveyAnswer.avatarId.eq(avatarId))
			.fetch();
	}

	public void delete(UUID memberId, UUID avatarId) {
		jpaQueryFactory
			.delete(surveyAnswer)
			.where(
				surveyAnswer.memberId.eq(memberId),
				surveyAnswer.avatarId.eq(avatarId))
			.execute();
	}

	/**
	 * 특정 카테고리의 설문 답변에서 prompt 값들을 조회합니다.
	 *
	 * @param memberId 회원 ID
	 * @param avatarId 아바타 ID
	 * @param promptType 프롬프트 타입 (SPEECH, VIDEO, CHAT)
	 * @return prompt 값 목록
	 */
	public List<String> findPromptsByPromptType(UUID memberId, UUID avatarId, PromptType promptType) {
		return jpaQueryFactory
			.select(surveyOption.prompt)
			.from(surveyAnswer)
			.join(surveyQuestion).on(surveyAnswer.questionId.eq(surveyQuestion.id))
			.join(surveyOption).on(surveyAnswer.optionId.eq(surveyOption.id))
			.where(
				surveyAnswer.memberId.eq(memberId),
				surveyAnswer.avatarId.eq(avatarId),
				surveyQuestion.promptType.eq(promptType),
				surveyAnswer.optionId.isNotNull())
			.orderBy(surveyQuestion.sortOrder.asc())
			.fetch();

	}
}
