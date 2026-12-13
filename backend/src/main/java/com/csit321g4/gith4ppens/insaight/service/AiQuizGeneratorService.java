package com.csit321g4.gith4ppens.insaight.service;

import java.net.SocketTimeoutException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class AiQuizGeneratorService {

    private static final Logger logger = LoggerFactory.getLogger(AiQuizGeneratorService.class);

    private static final int CONNECT_TIMEOUT_MS = 3_000;
    private static final int READ_TIMEOUT_MS = 10_000;

    private static final String GEMINI_API_URL_TEMPLATE =
            "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s";

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.models:gemini-3.5-flash-lite}")
    private String configuredModels;

    public record GeneratedQuestion(
            String topic,
            String question,
            List<String> options,
            Integer correctAnswer
    ) {}

    public AiQuizGeneratorService() {
        this.objectMapper = new ObjectMapper();
        this.restClient = createTimedRestClient();
    }

    private static RestClient createTimedRestClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(CONNECT_TIMEOUT_MS);
        factory.setReadTimeout(READ_TIMEOUT_MS);
        return RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    public List<GeneratedQuestion> generateQuestionsFromNotes(
            String sourceNotes,
            int numQuestions,
            Consumer<String> statusCallback) {
        return generateQuestionsFromNotes(sourceNotes, numQuestions, "multiple-choice", List.of(), statusCallback);
    }

    public List<GeneratedQuestion> generateQuestionsFromNotes(
            String sourceNotes,
            int numQuestions,
            String questionType,
            Consumer<String> statusCallback) {
        return generateQuestionsFromNotes(sourceNotes, numQuestions, questionType, List.of(), statusCallback);
    }

    public List<GeneratedQuestion> generateQuestionsFromNotes(
            String sourceNotes,
            int numQuestions,
            String questionType,
            List<String> weakTopics,
            Consumer<String> statusCallback) {
        Consumer<String> statusSink = (statusCallback != null) ? statusCallback : msg -> {};

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("Gemini API key is not configured.");
        }

        List<String> models = parseConfiguredModels();
        if (models.isEmpty()) {
            throw new IllegalStateException("No Gemini models configured in gemini.api.models.");
        }

        Exception lastException = null;

        for (int i = 0; i < models.size(); i++) {
            String currentModel = models.get(i);
            String nextModel = (i + 1 < models.size()) ? models.get(i + 1) : null;

            if (i == 0) {
                statusSink.accept("Generating with " + currentModel + "...");
            }

            try {
                List<GeneratedQuestion> questions = callGeminiSingleAttempt(
                        currentModel,
                        sourceNotes,
                        numQuestions,
                        questionType,
                        weakTopics
                );

                if (questions != null && !questions.isEmpty()) {
                    return questions;
                }

                lastException = new IllegalStateException("Model " + currentModel + " returned empty questions.");
                if (nextModel != null) {
                    statusSink.accept("Empty response from " + currentModel + ". Trying " + nextModel + "...");
                }

            } catch (ResourceAccessException ex) {
                lastException = ex;
                boolean isTimeout = isReadTimeout(ex);
                logger.warn("Model {} failed ({}): {}",
                        currentModel, isTimeout ? "10s timeout" : "connection error", ex.getMessage());

                if (nextModel != null) {
                    if (isTimeout) {
                        statusSink.accept("Took too long! Trying " + nextModel + "...");
                    } else {
                        statusSink.accept("Cannot reach " + currentModel + ". Trying " + nextModel + "...");
                    }
                }

            } catch (RestClientResponseException ex) {
                lastException = ex;
                logger.warn("Model {} returned HTTP {}: {}",
                        currentModel, ex.getStatusCode().value(), ex.getResponseBodyAsString());

                if (nextModel != null) {
                    statusSink.accept("Model " + currentModel + " unavailable. Trying " + nextModel + "...");
                }

            } catch (Exception ex) {
                lastException = ex;
                logger.error("Unexpected error on model {}: {}", currentModel, ex.getMessage(), ex);

                if (nextModel != null) {
                    statusSink.accept("Model " + currentModel + " failed. Trying " + nextModel + "...");
                }
            }
        }

        throw new RuntimeException("All Gemini models exhausted.", lastException);
    }

    private List<GeneratedQuestion> callGeminiSingleAttempt(
            String model,
            String sourceNotes,
            int numQuestions,
            String questionType,
            List<String> weakTopics) throws Exception {
        String url = String.format(GEMINI_API_URL_TEMPLATE, model.trim(), apiKey.trim());
        String prompt = buildPrompt(sourceNotes, numQuestions, questionType, weakTopics);

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                ),
                "generationConfig", Map.of(
                        "temperature", 0.4,
                        "responseMimeType", "application/json"
                )
        );

        String rawResponse = restClient.post()
                .uri(url)
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(String.class);

        if (rawResponse == null || rawResponse.isBlank()) {
            throw new IllegalStateException("Blank response from Gemini.");
        }

        return parseGeminiQuestions(rawResponse, numQuestions, questionType);
    }

    private String buildPrompt(
            String sourceNotes,
            int numQuestions,
            String questionType,
            List<String> weakTopics) {
        String typeInstructions = switch (questionType) {
            case "true-false" -> """
                    Generate %d True/False quiz questions strictly based on the following study notes.
                    Return ONLY a valid JSON array matching this exact schema:
                    [
                      {
                        "topic": "Short topic label from the notes",
                        "question": "Clear declarative statement that is either true or false",
                        "options": ["True", "False"],
                        "correctAnswer": 0
                      }
                    ]
                    Rules:
                    - Every question MUST have "options": ["True", "False"].
                    - "correctAnswer" MUST be 0 (if True) or 1 (if False).
                    - Do not include markdown fences or extra commentary.
                    """.formatted(numQuestions);
            case "mixed" -> """
                    Generate %d quiz questions strictly based on the following study notes, mixing 4-option multiple-choice questions and 2-option True/False questions roughly evenly.
                    Return ONLY a valid JSON array matching this exact schema:
                    [
                      {
                        "topic": "Short topic label from the notes",
                        "question": "Clear question or declarative statement",
                        "options": ["Option A", "Option B", "Option C", "Option D"],
                        "correctAnswer": 0
                      }
                    ]
                    Rules:
                    - Multiple-choice items MUST have 4 options and "correctAnswer" between 0 and 3.
                    - True/False items MUST have "options": ["True", "False"] and "correctAnswer" 0 (True) or 1 (False).
                    - Do not include markdown fences or extra commentary.
                    """.formatted(numQuestions);
            default -> """
                    Generate %d multiple-choice quiz questions strictly based on the following study notes.
                    Return ONLY a valid JSON array matching this exact schema:
                    [
                      {
                        "topic": "Short topic label from the notes",
                        "question": "Clear question text",
                        "options": ["Option A", "Option B", "Option C", "Option D"],
                        "correctAnswer": 0
                      }
                    ]
                    Rules:
                    - Each question MUST have 4 distinct options.
                    - "correctAnswer" MUST be the 0-based integer index (0, 1, 2, or 3) of the correct option in "options".
                    - Do not include markdown fences or extra commentary.
                    """.formatted(numQuestions);
        };

        String targetedBlock = "";
        if (weakTopics != null && !weakTopics.isEmpty()) {
            String topicList = String.join(", ", weakTopics);
            targetedBlock = """

                    Targeted Practice Focus (Weak Topics):
                    - Focus ALL generated questions exclusively on these weak topics from the study notes: [%s].
                    - Write fresh, newly phrased questions that test understanding of these weak topics rather than repeating generic definitions.
                    - Set each question's "topic" field to the exact matching weak topic name from [%s].
                    """.formatted(topicList, topicList);
        }

        return typeInstructions + targetedBlock + "\nStudy Notes:\n" + sourceNotes;
    }

    private List<GeneratedQuestion> parseGeminiQuestions(
            String rawResponse, int expectedCount, String questionType) throws Exception {
        JsonNode root = objectMapper.readTree(rawResponse);
        JsonNode textNode = root.path("candidates")
                .path(0)
                .path("content")
                .path("parts")
                .path(0)
                .path("text");

        if (textNode.isMissingNode() || textNode.asText().isBlank()) {
            throw new IllegalStateException("Missing candidates text in Gemini response.");
        }

        String jsonText = stripMarkdownCodeFences(textNode.asText());
        List<GeneratedQuestion> parsed = objectMapper.readValue(
                jsonText,
                new TypeReference<List<GeneratedQuestion>>() {}
        );

        if (parsed == null || parsed.isEmpty()) {
            return Collections.emptyList();
        }

        List<GeneratedQuestion> sanitized = new ArrayList<>();
        for (GeneratedQuestion q : parsed) {
            if (q.question() == null || q.question().isBlank() || q.options() == null) {
                continue;
            }
            List<String> opts = q.options();
            if ("true-false".equals(questionType) && opts.size() != 2) {
                continue;
            }
            if ("multiple-choice".equals(questionType) && opts.size() < 3) {
                continue;
            }
            if (opts.size() < 2) {
                continue;
            }

            int idx = (q.correctAnswer() != null && q.correctAnswer() >= 0 && q.correctAnswer() < opts.size())
                    ? q.correctAnswer()
                    : 0;
            String topic = (q.topic() != null && !q.topic().isBlank()) ? q.topic().trim() : "General";
            sanitized.add(new GeneratedQuestion(topic, q.question().trim(), opts, idx));
        }

        return sanitized.size() > expectedCount ? sanitized.subList(0, expectedCount) : sanitized;
    }

    private List<String> parseConfiguredModels() {
        if (configuredModels == null || configuredModels.isBlank()) {
            return Collections.emptyList();
        }
        return Arrays.stream(configuredModels.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    private boolean isReadTimeout(ResourceAccessException ex) {
        Throwable cause = ex.getCause();
        while (cause != null) {
            if (cause instanceof SocketTimeoutException) {
                return true;
            }
            cause = cause.getCause();
        }
        String msg = ex.getMessage();
        return msg != null && msg.toLowerCase().contains("timed out");
    }

    private String stripMarkdownCodeFences(String raw) {
        String cleaned = raw.trim();
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceFirst("^```[a-zA-Z]*\\s*", "");
            cleaned = cleaned.replaceFirst("\\s*```$", "");
        }
        return cleaned.trim();
    }
}