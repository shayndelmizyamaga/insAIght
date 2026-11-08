
package com.csit321g4.gith4ppens.insaight.service;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.csit321g4.gith4ppens.insaight.entity.QuestionEntity;
import com.csit321g4.gith4ppens.insaight.repository.QuestionRepository;

@Service
public class QuestionService {

    @Autowired
    QuestionRepository qrepo;

    public QuestionService() {
    }

    // C - Create
    public QuestionEntity postQuestion(QuestionEntity question) {
        question.setId(0);
        return qrepo.save(question);
    }

    // R - Read
    public List<QuestionEntity> getAllQuestions() {
        return qrepo.findAll();
    }

    // U - Update
    public QuestionEntity putQuestion(int id, QuestionEntity newQuestionDetails) {

        QuestionEntity question = qrepo.findById(id)
                .orElseThrow(() -> new NoSuchElementException(
                        "Question " + id + " does not exist!"
                ));

        question.setTopic(newQuestionDetails.getTopic());
        question.setQuestion(newQuestionDetails.getQuestion());
        question.setOptions(newQuestionDetails.getOptions());
        question.setCorrectAnswer(newQuestionDetails.getCorrectAnswer());

        return qrepo.save(question);
    }

    // D - Delete
    public String deleteQuestion(int id) {

        if (qrepo.existsById(id)) {
            qrepo.deleteById(id);
            return "Question " + id + " is successfully deleted!";
        }

        return "Question " + id + " does not exist!";
    }
}
