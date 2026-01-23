package com.comment.webcut.module.member.infrastructure;

import com.comment.webcut.module.member.domain.Member;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberRepository extends JpaRepository<Member, UUID> {}
