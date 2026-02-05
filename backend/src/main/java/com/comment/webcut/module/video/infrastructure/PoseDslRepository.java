package com.comment.webcut.module.video.infrastructure;

import static com.comment.webcut.module.video.domain.QPose.pose;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.video.domain.Pose;
import com.comment.webcut.module.video.domain.value.Personality;
import com.comment.webcut.module.video.domain.value.PoseType;
import com.querydsl.jpa.impl.JPAQueryFactory;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class PoseDslRepository {

	private final JPAQueryFactory queryFactory;

	public Optional<Pose> findByPersonalityAndPoseType(Personality personality, PoseType poseType) {
		Pose result = queryFactory
			.selectFrom(pose)
			.where(
				pose.poseType.eq(poseType),
				pose.personalities.contains(personality))
			.fetchFirst();
		return Optional.ofNullable(result);
	}

	public List<Pose> findAllByPersonalityAndPoseType(Personality personality, PoseType poseType) {
		return queryFactory
			.selectFrom(pose)
			.where(
				pose.poseType.eq(poseType),
				pose.personalities.contains(personality))
			.fetch();
	}
}
