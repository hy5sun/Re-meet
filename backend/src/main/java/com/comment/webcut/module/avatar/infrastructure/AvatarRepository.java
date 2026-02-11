package com.comment.webcut.module.avatar.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.comment.webcut.module.avatar.domain.Avatar;

public interface AvatarRepository {
	Avatar save(Avatar avatar);

	Optional<Avatar> findById(UUID avatarId);

	Page<Avatar> findAllByMemberIdOrderByCreatedAtAsc(UUID memberId, Pageable pageable);

	void delete(Avatar avatar);
}
