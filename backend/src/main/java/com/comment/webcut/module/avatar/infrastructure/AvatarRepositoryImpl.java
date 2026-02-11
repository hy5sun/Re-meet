package com.comment.webcut.module.avatar.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import com.comment.webcut.module.avatar.domain.Avatar;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class AvatarRepositoryImpl implements AvatarRepository {

	private final AvatarJpaRepository avatarJpaRepository;

	@Override
	public Avatar save(Avatar avatar) {
		return avatarJpaRepository.save(avatar);
	}

	@Override
	public Optional<Avatar> findById(UUID avatarId) {
		return avatarJpaRepository.findById(avatarId);
	}

	@Override
	public Page<Avatar> findAllByMemberIdOrderByCreatedAtAsc(UUID memberId, Pageable pageable) {
		return avatarJpaRepository.findAllByMemberIdOrderByCreatedAtAsc(memberId, pageable);
	}

	@Override
	public void delete(Avatar avatar) {
		avatarJpaRepository.delete(avatar);
	}
}
