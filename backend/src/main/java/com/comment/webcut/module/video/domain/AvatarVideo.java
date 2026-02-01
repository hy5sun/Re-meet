package com.comment.webcut.module.video.domain;

import java.util.List;
import java.util.UUID;

import jakarta.persistence.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import com.comment.webcut.module.video.domain.value.PoseType;
import com.comment.webcut.module.video.domain.value.VideoStatus;

import lombok.*;

@Entity
@Table(name = "avatar_videos")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AvatarVideo extends BaseCreatedTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.BINARY)
	@Column(columnDefinition = "BINARY(16)")
	private UUID id;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID avatarId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private List<PoseType> poses;

	@Column(nullable = false)
	private String videoUrl;

	@Column(nullable = false)
	private VideoStatus status;

	@Column(nullable = false)
	private String prompt;
}
