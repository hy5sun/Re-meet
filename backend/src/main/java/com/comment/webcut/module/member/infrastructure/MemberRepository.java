package com.comment.webcut.module.member.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.member.domain.Member;

public interface MemberRepository extends JpaRepository<Member, UUID> {}
