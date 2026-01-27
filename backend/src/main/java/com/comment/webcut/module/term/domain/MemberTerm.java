package com.comment.webcut.module.term.domain;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.SQLRestriction;
import org.hibernate.type.SqlTypes;

import com.comment.webcut.common.domain.BaseTimeEntity;

import lombok.*;

@Entity
@Table(name = "member_terms")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@SQLRestriction("deleted_at IS NULL")
public class MemberTerm extends BaseTimeEntity {
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.BINARY)
	@Column(columnDefinition = "BINARY(16)")
	private UUID id;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID memberId;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID termId;

	@Column(nullable = false)
	private Boolean agreed;

	private LocalDateTime deletedAt;

	public void withdraw() {
		this.deletedAt = LocalDateTime.now();
	}
}
