package com.csit321g4.gith4ppens.insaight.service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class AiQuizGeneratorService {

    private static final Logger logger = LoggerFactory.getLogger(AiQuizGeneratorService.class);

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.base-url:https://generativelanguage.googleapis.com/v1beta/models}")
    private String baseUrl;

    @Value("${gemini.api.models:gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite,gemini-4-hydrogen}")
    private String modelsConfig;

    private final RestClient restClient = RestClient.create();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public record GeneratedQuestion(
        String topic,
        String question,
        List<String> options,
        Integer correctAnswer
    ) {}

    private record GeminiRequest(List<Content> contents, GenerationConfig generationConfig) {}
    private record Content(List<Part> parts) {}
    private record Part(String text) {}
    private record GenerationConfig(String responseMimeType) {}
    private record GeminiResponse(List<Candidate> candidates) {}
    private record Candidate(Content content) {}

    public List<GeneratedQuestion> generateQuestionsFromNotes(
        String sourceNotes,
        int numQuestions,
        java.util.function.Consumer<String> statusCallback) {

        if (apiKey == null || apiKey.isBlank() || apiKey.equals("YOUR_GEMINI_API_KEY_HERE") || apiKey.equals("redacted")) {
            logger.warn("Gemini quiz generation skipped because no valid API key is configured.");
            statusCallback.accept("AI API key not configured... failed!");
            throw new IllegalStateException("AI service is not configured.");
        }
        if (sourceNotes == null || sourceNotes.isBlank()) {
            throw new IllegalArgumentException("Please finalize some study notes before generating a quiz.");
        }

        int count = Math.max(1, Math.min(10, numQuestions));
        String prompt = buildPrompt(sourceNotes, count);

        GeminiRequest requestBody = new GeminiRequest(
            List.of(new Content(List.of(new Part(prompt)))),
            new GenerationConfig("application/json")
        );

        List<String> models = Arrays.stream(modelsConfig.split(","))
            .map(String::trim)
            .filter(s -> !s.isBlank())
            .toList();
        if (models.isEmpty()) {
            logger.warn("Gemini quiz generation skipped because no models are configured.");
            throw new IllegalStateException("No Gemini models are configured.");
        }

        Exception lastException = null;

        for (int i = 0; i < models.size(); i++) {
            String model = models.get(i);
            String endpointUrl = baseUrl + "/" + model + ":generateContent";
            int attemptsForModel = 2;

            statusCallback.accept(i == 0
                ? "Generating quiz with " + model + "..."
                : "Using another model (" + model + ")...");

            for (int attempt = 1; attempt <= attemptsForModel; attempt++) {
                try {
                    logger.info(
                        "Sending quiz-generation request to Gemini model '{}' (attempt {}/{}, {} questions).",
                        model,
                        attempt,
                        attemptsForModel,
                        count
                    );
                    GeminiResponse response = restClient.post()
                        .uri(endpointUrl)
                        .header("x-goog-api-key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(requestBody)
                        .retrieve()
                        .body(GeminiResponse.class);

                    String rawJson = extractTextFromResponse(response);
                    List<GeneratedQuestion> validated = parseAndValidateQuestions(rawJson, count);

                    logger.info(
                        "Gemini model '{}' returned {} valid quiz questions.",
                        model,
                        validated.size()
                    );
                    statusCallback.accept("Quiz generated with " + model + "!");
                    return validated;

                } catch (Exception e) {
                    lastException = e;
                    logger.warn(
                        "Gemini request failed for model '{}' (attempt {}/{}): {}.",
                        model,
                        attempt,
                        attemptsForModel,
                        failureDescription(e)
                    );
                    if (isAuthenticationFailure(e)) {
                        statusCallback.accept("Authentication failed!");
                        throw new RuntimeException("AI authentication failed.", e);
                    }

                    if (shouldTryNextModel(e)) {
                        statusCallback.accept("Model " + model + " failed!");
                        break;
                    }

                    if (attempt < attemptsForModel) {
                        statusCallback.accept("Retrying " + model + "...");
                        try {
                            Thread.sleep(1000L);
                        } catch (InterruptedException ie) {
                            Thread.currentThread().interrupt();
                            throw new RuntimeException("Quiz generation was interrupted.", ie);
                        }
                    } else {
                        statusCallback.accept("Model " + model + " failed!");
                    }
                }
            }
        }

        logger.error("All configured Gemini models failed; quiz generation will use the local template fallback.");
        throw new RuntimeException("All configured Gemini AI models are currently unavailable.", lastException);
    }

    private String failureDescription(Exception exception) {
        if (exception instanceof RestClientResponseException responseException) {
            return "HTTP " + responseException.getStatusCode().value();
        }
        return exception.getClass().getSimpleName();
    }

    private boolean isAuthenticationFailure(Exception exception) {
        if (exception instanceof RestClientResponseException responseException) {
            int status = responseException.getStatusCode().value();
            String responseBody = responseException.getResponseBodyAsString();
            return status == 401
                || status == 403
                || responseBody.contains("API_KEY_INVALID")
                || responseBody.contains("PERMISSION_DENIED");
        }
        String message = exception.getMessage();
        return message != null && message.contains("API_KEY_INVALID");
    }

    private boolean shouldTryNextModel(Exception exception) {
        if (exception instanceof RestClientResponseException responseException) {
            int status = responseException.getStatusCode().value();
            return status == 400 || status == 404 || status == 429 || status >= 500;
        }
        String message = exception.getMessage();
        return message != null
            && (message.contains("NOT_FOUND") || message.contains("RESOURCE_EXHAUSTED"));
    }

    private String buildPrompt(String notes, int count) {
        return """
            You are an educational quiz generator for a student study app.
            Based ONLY on the finalized study notes below, generate exactly %d multiple-choice quiz questions.

            Rules:
            1. Every question must test a concept found in the study notes.
            2. Assign each question a short, meaningful "topic" label (2 to 4 words) representing the specific concept tested.
            3. Provide exactly 4 distinct answer choices in "options".
            4. Set "correctAnswer" to the zero-based integer index (0, 1, 2, or 3) of the single correct option.
            5. Vary the position of the correct answer across questions (do not always make index 0 correct).
            6. Return ONLY a valid JSON array matching this exact schema, with no extra text:
            [
              {
                "topic": "Short Topic Name",
                "question": "Clear question based on the notes?",
                "options": ["Choice A", "Choice B", "Choice C", "Choice D"],
                "correctAnswer": 2
              }
            ]

            Finalized Study Notes:
            %s
            """.formatted(count, notes);
    }

    private String extractTextFromResponse(GeminiResponse response) {
        if (response == null || response.candidates() == null || response.candidates().isEmpty()) {
            throw new RuntimeException("AI returned an empty response.");
        }

        Candidate firstCandidate = response.candidates().get(0);
        if (firstCandidate.content() == null
                || firstCandidate.content().parts() == null
                || firstCandidate.content().parts().isEmpty()) {
            throw new RuntimeException("AI response contained no text parts.");
        }

        String text = firstCandidate.content().parts().get(0).text();
        if (text == null || text.isBlank()) {
            throw new RuntimeException("AI returned blank quiz content.");
        }

        return text.replaceAll("(?s)^```json\\s*", "")
                   .replaceAll("(?s)^```\\s*", "")
                   .replaceAll("(?s)\\s*```$", "")
                   .trim();
    }

    private List<GeneratedQuestion> parseAndValidateQuestions(String rawJson, int expectedCount) {
        GeneratedQuestion[] parsedArray;
        try {
            parsedArray = objectMapper.readValue(rawJson, GeneratedQuestion[].class);
        } catch (Exception e) {
            throw new RuntimeException("AI returned malformed JSON that could not be parsed.", e);
        }

        if (parsedArray == null || parsedArray.length == 0) {
            throw new RuntimeException("AI generated zero questions.");
        }

        List<GeneratedQuestion> validatedList = new ArrayList<>();

        for (GeneratedQuestion item : parsedArray) {
            if (validatedList.size() >= expectedCount) {
                break;
            }
            if (item.question() == null || item.question().isBlank()) {
                throw new RuntimeException("Validation failed: AI generated a blank question.");
            }

            String cleanTopic = (item.topic() != null && !item.topic().isBlank())
                ? item.topic().trim()
                : "General Concept";

            if (item.options() == null || item.options().size() < 2) {
                throw new RuntimeException("Validation failed: Question has fewer than 2 options.");
            }
            for (String option : item.options()) {
                if (option == null || option.isBlank()) {
                    throw new RuntimeException("Validation failed: Question contains a blank option.");
                }
            }

            if (item.correctAnswer() == null
                    || item.correctAnswer() < 0
                    || item.correctAnswer() >= item.options().size()) {
                throw new RuntimeException("Validation failed: correctAnswer index is out of bounds.");
            }

            validatedList.add(new GeneratedQuestion(
                cleanTopic,
                item.question().trim(),
                item.options(),
                item.correctAnswer()
            ));
        }

        if (validatedList.isEmpty()) {
            throw new RuntimeException("Validation failed: No valid questions remained after checks.");
        }

        return validatedList;
    }
}