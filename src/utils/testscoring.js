
import { gradeQuiz } from "./scoring.js";

const questions = [
  {
    id: 1,
    topic: "Core Lesson Concept",
    question: "What is the primary focus?",
    options: ["Main concept", "Unrelated detail"],
    correctAnswer: 0,
  },
  {
    id: 2,
    topic: "Key Takeaways",
    question: "Which answer is correct?",
    options: ["Correct answer", "Wrong answer"],
    correctAnswer: 0,
  },
  {
    id: 3,
    topic: "Summary Synthesis",
    question: "True or False?",
    options: ["True", "False"],
    correctAnswer: 0,
  },
];

const answers = {
  1: 0, // Correct
  2: 1, // Incorrect
  3: 0, // Correct
};

const result = gradeQuiz(questions, answers);

console.log("Quiz Results:", result);

console.assert(result.total === 3);
console.assert(result.correctCount === 2);
console.assert(result.incorrectCount === 1);
console.assert(result.percentage === 67);
