package com.comment.webcut.module.avatar.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.comment.webcut.common.domain.BaseTimeEntity;
import com.comment.webcut.module.avatar.domain.value.PromptType;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.comment.webcut.module.avatar.domain.value.QuestionType;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "survey_questions")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SurveyQuestion extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.BINARY)
	@Column(columnDefinition = "BINARY(16)")
	private UUID id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private PromptType promptType;

	@Column(nullable = false)
	private String title;

	@Column(nullable = false)
	private Integer sortOrder;

	@Column(nullable = false)
	private Boolean active;

	@Column(nullable = false)
	@Builder.Default
	private Boolean required = true;

	@Column(nullable = false)
	@Enumerated(EnumType.STRING)
	private QuestionType type;

	/**
	 * 질문 세부 카테고리 (프롬프트 생성 시 역할 식별용)
	 */
	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	@Builder.Default
	private QuestionCategory category = QuestionCategory.NONE;
}
