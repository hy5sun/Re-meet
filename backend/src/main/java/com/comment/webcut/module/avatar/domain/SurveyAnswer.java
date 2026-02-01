package com.comment.webcut.module.avatar.domain;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.module.avatar.domain.value.QuestionType;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "survey_answers")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SurveyAnswer extends BaseCreatedTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.BINARY)
	@Column(columnDefinition = "BINARY(16)")
	private UUID id;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID memberId;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID avatarId;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID questionId;

	@Column(nullable = true, columnDefinition = "BINARY(16)")
	private UUID optionId;

	@Column(nullable = true, columnDefinition = "TEXT") // 길어질 수 있으므로 TEXT 권장
	private String subjectiveContent;

	public void validateAnswer(QuestionType questionType) {
		if (questionType == QuestionType.OBJECTIVE) {
			if (this.optionId == null) {
				throw new BusinessException(ANSWER_OPTION_REQUIRED);
			}
			if (this.subjectiveContent != null) {
				throw new BusinessException(ANSWER_CONTENT_NOT_ALLOWED);
			}
		} else if (questionType == QuestionType.SUBJECTIVE) {
			if (this.subjectiveContent == null || this.subjectiveContent.isBlank()) {
				throw new BusinessException(ANSWER_CONTENT_REQUIRED);
			}
			if (this.optionId != null) {
				throw new BusinessException(ANSWER_OPTION_NOT_ALLOWED);
			}
		}
	}
}
