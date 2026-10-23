
# insAIght - Project Requirements

**Team:** Git H4ppens  
**Course:** Software Project Development

## 1. Project Overview

insAIght is an AI-assisted mobile study application that helps students organize study materials, generate summaries, create quizzes, and identify topics that require further review.

## 2. Problem Statement

Traditional study materials often follow a one-size-fits-all approach. Students may spend unnecessary time reviewing topics they already understand instead of focusing on areas where they need improvement.

insAIght aims to make reviewing more efficient by providing AI-assisted study materials and feedback based on quiz results.

## 3. Target Users

- Students preparing for quizzes and examinations
- Students who want to organize their study materials
- Students who need help identifying weak areas

## 4. Functional Requirements

### Must-Have Requirements

**FR-01: Submit Lesson Content**
- Students must be able to paste or enter lesson materials.
- Acceptance Criteria: The application accepts lesson text and makes it available for processing.

**FR-02: Generate Study Notes**
- The application must generate summaries and key points from submitted lesson content.
- Acceptance Criteria: Students can view the generated study notes.

**FR-03: Edit Study Notes**
- Students must be able to review and manually edit generated notes.
- Acceptance Criteria: Students can modify and save finalized notes.

**FR-04: Generate Quizzes**
- Students must be able to generate quizzes based on finalized study materials.
- Acceptance Criteria: The application generates questions based on the selected notes.

**FR-05: Display Quiz Results**
- The application must display quiz scores and incorrect answers.
- Acceptance Criteria: Students can view their scores and identify incorrectly answered questions.

**FR-06: Identify Weak Topics**
- The application must identify key topics that students need to review again.
- Acceptance Criteria: Students receive review recommendations based on their quiz results.

### Should-Have Requirements

**FR-07: Document Upload**
- Students should be able to upload PDF, DOCX, and TXT documents.
- Acceptance Criteria: The application accepts supported document formats and extracts their lesson content.

**FR-08: Quiz Customization**
- Students should be able to customize the number and type of quiz questions.
- Acceptance Criteria: Students can choose question quantity and supported question formats.

**FR-09: Export Study Materials**
- Students should be able to export finalized notes and quizzes.
- Acceptance Criteria: Students can download notes or quizzes in PDF or TXT format.

### Nice-to-Have Requirements

**FR-10: Audio Transcription**
- The application may support recording or uploading audio for transcription.
- Acceptance Criteria: Audio content can be converted into editable text.

**FR-11: Video Transcription**
- The application may extract lesson content from supported educational video links or files.
- Acceptance Criteria: Students can view extracted video transcripts as study material.

**FR-12: Advanced AI Study Assistance**
- The application may provide additional AI-generated key points and study recommendations.
- Acceptance Criteria: Students can access enhanced study assistance based on their submitted content.

## 5. MVP Scope

The first working version of insAIght will prioritize:

- Lesson content submission
- AI-assisted note generation
- Manual editing of generated notes
- Quiz generation
- Quiz results and feedback
- Identification of weak topics

Should-Have and Nice-to-Have features will be considered after the core features are functional.

## 6. Non-Functional Requirements

**Usability**
- The application should have a simple and understandable interface for students.

**Performance**
- The application should provide clear feedback while processing study materials.

**Security**
- Sensitive information and API credentials must be protected.

**Reliability**
- The application should handle invalid input and processing errors appropriately.

**Maintainability**
- The project should follow organized coding practices and GitHub collaboration guidelines.

## 7. Development Methodology

The team will follow an Agile development approach with one-week sprint planning.

Development tasks will be managed through ClickUp and tracked using GitHub issues and pull requests.

## 8. Requirement Traceability

Each feature will be assigned a ClickUp task and corresponding development activities where applicable.

Task cards will contain an owner, reviewer, priority, estimate, deadline, acceptance criteria, and dependencies.

GitHub issues and pull requests will be linked to their corresponding task cards.
