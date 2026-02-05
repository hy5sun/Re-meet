package com.comment.webcut.module.video.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.video.domain.Pose;
import com.comment.webcut.module.video.domain.value.Personality;
import com.comment.webcut.module.video.domain.value.PoseType;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class PoseRepositoryImpl implements PoseRepository {

	private final PoseJpaRepository jpaRepository;
	private final PoseDslRepository dslRepository;

	@Override
	public Optional<Pose> findByPersonalityAndPoseType(Personality personality, PoseType poseType) {
		return dslRepository.findByPersonalityAndPoseType(personality, poseType);
	}

	@Override
	public List<Pose> findAllByPersonalityAndPoseType(Personality personality, PoseType poseType) {
		return dslRepository.findAllByPersonalityAndPoseType(personality, poseType);
	}

	@Override
	public Pose save(Pose pose) {
		return jpaRepository.save(pose);
	}

	@Override
	public Optional<Pose> findById(UUID id) {
		return jpaRepository.findById(id);
	}
}
