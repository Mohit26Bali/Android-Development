package com.carecircle.repository;

import com.carecircle.entity.Status;
import com.carecircle.entity.Task;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, Long> {

    /** Every filter is optional (null = ignore it). The service sorts the result. */
    @Query("""
            select t from Task t
            where (:assigneeId is null or t.assignee.id = :assigneeId)
              and (:status is null or t.status = :status)
              and (:dueDate is null or t.dueDate = :dueDate)
            """)
    List<Task> search(@Param("assigneeId") Long assigneeId, @Param("status") Status status, @Param("dueDate") LocalDate dueDate);

    /** Tasks a member completed since a moment: feeds points, weekly counts and streaks. */
    List<Task> findByCompletedByIdAndCompletedAtGreaterThanEqual(Long memberId, LocalDateTime since);

    long countByAssigneeIdAndStatus(Long assigneeId, Status status);

    /** All-time points a member has earned (completed tasks only; reopening a task removes its points). */
    @Query("select coalesce(sum(t.points), 0) from Task t where t.completedBy.id = :memberId and t.status = com.carecircle.entity.Status.COMPLETED")
    long totalPoints(@Param("memberId") Long memberId);
}
