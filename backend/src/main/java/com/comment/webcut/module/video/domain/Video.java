package com.comment.webcut.module.video.domain;

import java.util.UUID;

import jakarta.persistence.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.comment.webcut.common.domain.BaseTimeEntity;
import com.comment.webcut.module.video.domain.value.VideoStatus;

import lombok.*;

@Entity
@Table(name = "videos")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Video extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.BINARY)
	@Column(columnDefinition = "BINARY(16)")
	private UUID id;

	@Column(nullable = false)
	private UUID avatarId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	@Builder.Default
	private VideoStatus status = VideoStatus.PROCESSING;

	@Column(nullable = false, columnDefinition = "TEXT")
	private String prompt;

	@Column(nullable = true)
	private String idlePosePath;

	@Column(nullable = true)
	private String actionPosePath;

	public void complete(String idlePosePath, String actionPosePath) {
		this.status = VideoStatus.COMPLETED;
		this.idlePosePath = idlePosePath;
		this.actionPosePath = actionPosePath;
	}

	public void fail() {
		this.status = VideoStatus.FAILED;
	}
}
