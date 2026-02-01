package com.comment.webcut.module.avatar.infrastructure;

import static com.comment.webcut.module.avatar.domain.QSurveyOption.surveyOption;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.querydsl.jpa.impl.JPAQueryFactory;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class SurveyOptionDslRepository {

	private final JPAQueryFactory jpaQueryFactory;

	public List<SurveyOption> findByQuestionIdInOrderBySortOrder(List<UUID> questionIds) {
		return jpaQueryFactory
			.selectFrom(surveyOption)
			.where(surveyOption.questionId.in(questionIds))
			.orderBy(surveyOption.sortOrder.asc())
			.fetch();
	}
}
