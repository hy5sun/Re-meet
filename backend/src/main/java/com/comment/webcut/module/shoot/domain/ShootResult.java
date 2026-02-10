package com.comment.webcut.module.shoot.domain;

import java.util.UUID;

import jakarta.persistence.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;

import lombok.*;

@Entity
@Table(name = "shoot_results", uniqueConstraints = {
	@UniqueConstraint(columnNames = {"roomId", "memberId"})
})
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ShootResult extends BaseCreatedTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.BINARY)
	@Column(columnDefinition = "BINARY(16)")
	private UUID id;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID roomId;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID memberId;

	@Column(nullable = true)
	private String finalImageUrl;

	@Column(nullable = true)
	private String thumbnailImageUrl;

	@Column(nullable = true)
	private String timelapseUrl;

	public void updateFinalImageUrl(String finalImageUrl) {
		this.finalImageUrl = finalImageUrl;
	}

	public void updateThumbnailImageUrl(String thumbnailImageUrl) {
		this.thumbnailImageUrl = thumbnailImageUrl;
	}

	public void updateTimelapseUrl(String timelapseUrl) {
		this.timelapseUrl = timelapseUrl;
	}
}
