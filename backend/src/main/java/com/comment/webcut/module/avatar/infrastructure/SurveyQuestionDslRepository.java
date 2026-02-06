package com.comment.webcut.module.avatar.infrastructure;

import static com.comment.webcut.module.avatar.domain.QSurveyQuestion.surveyQuestion;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.querydsl.jpa.impl.JPAQueryFactory;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class SurveyQuestionDslRepository {

	private final JPAQueryFactory jpaQueryFactory;

	public List<SurveyQuestion> findByIdInAndActiveTrueOrderBySortOrderAsc(List<UUID> ids) {
		return jpaQueryFactory
			.selectFrom(surveyQuestion)
			.where(
				surveyQuestion.id.in(ids),
				surveyQuestion.active.isTrue())
			.orderBy(surveyQuestion.sortOrder.asc())
			.fetch();
	}

	public List<SurveyQuestion> findAllActiveOrderBySortOrder() {
		return jpaQueryFactory
			.selectFrom(surveyQuestion)
			.where(surveyQuestion.active.isTrue())
			.orderBy(surveyQuestion.sortOrder.asc())
			.fetch();
	}

	public List<SurveyQuestion> findByCategoryInOrderBySortOrderAsc(List<QuestionCategory> categories) {
		return jpaQueryFactory
			.selectFrom(surveyQuestion)
			.where(surveyQuestion.category.in(categories))
			.orderBy(surveyQuestion.sortOrder.asc())
			.fetch();
	}
}
