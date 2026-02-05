package com.comment.webcut.module.video.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.video.domain.Pose;
import com.comment.webcut.module.video.domain.value.Personality;
import com.comment.webcut.module.video.domain.value.PoseType;

public interface PoseRepository {
	Optional<Pose> findByPersonalityAndPoseType(Personality personality, PoseType poseType);

	List<Pose> findAllByPersonalityAndPoseType(Personality personality, PoseType poseType);

	Pose save(Pose pose);

	Optional<Pose> findById(UUID id);
}
