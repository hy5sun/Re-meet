package com.comment.webcut.module.video.infrastructure;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import com.comment.webcut.module.video.domain.QVideo;
import com.comment.webcut.module.video.domain.Video;
import com.comment.webcut.module.video.domain.value.VideoStatus;
import com.querydsl.jpa.impl.JPAQueryFactory;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class VideoDslRepository {
	private final JPAQueryFactory queryFactory;

	public Page<Video> findAllByAvatarIdExcludingFailed(UUID avatarId, Pageable pageable) {
		QVideo video = QVideo.video;

		List<Video> content = queryFactory
			.selectFrom(video)
			.where(
				video.avatarId.eq(avatarId),
				video.status.ne(VideoStatus.FAILED))
			.orderBy(video.createdAt.desc())
			.offset(pageable.getOffset())
			.limit(pageable.getPageSize())
			.fetch();

		Long total = queryFactory
			.select(video.count())
			.from(video)
			.where(
				video.avatarId.eq(avatarId),
				video.status.ne(VideoStatus.FAILED))
			.fetchOne();

		return new PageImpl<>(content, pageable, total != null ? total : 0);
	}
}
