package com.carecircle.repository;

import com.carecircle.entity.HouseholdMember;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HouseholdMemberRepository extends JpaRepository<HouseholdMember, Long> {
    List<HouseholdMember> findAllByOrderByIdAsc();
}
