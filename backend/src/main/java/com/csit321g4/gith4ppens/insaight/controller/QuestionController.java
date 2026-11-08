
package com.csit321g4.gith4ppens.insaight.controller;

import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g4.gith4ppens.insaight.entity.QuestionEntity;
import com.csit321g4.gith4ppens.insaight.service.QuestionService;

@RestController
@RequestMapping("/question/api")
public class QuestionController {

    @Autowired
    QuestionService qserv;

    public QuestionController() {
    }

    // C - Create
    @PostMapping("/postNewQuestion")
    public QuestionEntity postQuestion(@RequestBody QuestionEntity question) {
        return qserv.postQuestion(question);
    }

    // R - Read
    @GetMapping("/getAllQuestions")
    public List<QuestionEntity> getAllQuestions() {
        return qserv.getAllQuestions();
    }

    // U - Update
    @PutMapping("/putQuestion")
    public QuestionEntity putQuestion(@RequestParam int id, @RequestBody QuestionEntity newQuestionDetails) {
        return qserv.putQuestion(id, newQuestionDetails);
    }

    // D - Delete
    @DeleteMapping("/deleteQuestion/{id}")
    public String deleteQuestion(@PathVariable int id) {
        return qserv.deleteQuestion(id);
    }

    // Handle question not found if mo update
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(org.springframework.http.HttpStatus.NOT_FOUND)
    public String handleNotFound(NoSuchElementException ex) {
        return ex.getMessage();
    }
}
