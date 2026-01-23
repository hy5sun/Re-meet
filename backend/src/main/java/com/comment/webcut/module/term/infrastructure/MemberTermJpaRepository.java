package com.comment.webcut.module.term.infrastructure;

import com.comment.webcut.module.term.domain.MemberTerm;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberTermJpaRepository extends JpaRepository<MemberTerm, UUID> {}
