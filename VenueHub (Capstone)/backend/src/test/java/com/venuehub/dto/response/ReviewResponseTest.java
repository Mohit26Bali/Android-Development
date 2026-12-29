package com.venuehub.dto.response;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** A reviewer is shown as first name and last initial. */
class ReviewResponseTest {

    @Test
    @DisplayName("first name and last initial; a single name stays whole; a missing name becomes 'A member'")
    void shortNames() {
        assertThat(ReviewResponse.shortName("Sachin Suryawanshi")).isEqualTo("Sachin S.");
        assertThat(ReviewResponse.shortName("Ambashish Kumar Sharma")).isEqualTo("Ambashish S.");
        assertThat(ReviewResponse.shortName("Harsh")).isEqualTo("Harsh");
        assertThat(ReviewResponse.shortName("   ")).isEqualTo("A member");
        assertThat(ReviewResponse.shortName(null)).isEqualTo("A member");
    }
}
