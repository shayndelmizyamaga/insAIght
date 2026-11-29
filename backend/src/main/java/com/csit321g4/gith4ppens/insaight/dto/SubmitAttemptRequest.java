package com.csit321g4.gith4ppens.insaight.dto;

import java.util.List;

// questionIds is optional: send it when only some of the quiz's questions were asked
public record SubmitAttemptRequest(
    Integer userId,
    Integer quizId,
    Integer parentAttemptId,
    List<Integer> questionIds,
    List<SubmittedAnswer> answers
) {
    public record SubmittedAnswer(Integer questionId, Integer selectedIndex) { }
}
