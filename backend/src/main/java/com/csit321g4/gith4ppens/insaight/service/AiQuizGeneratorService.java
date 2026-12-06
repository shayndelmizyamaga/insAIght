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

    // Hard timeout limits per model attempt (in milliseconds)
    private static final int CONNECT_TIMEOUT_MS = 3_000; // 3 seconds to connect
    private static final int READ_TIMEOUT_MS = 10_000;   // 10 seconds max wait for AI response

    private static final String GEMINI_API_URL_TEMPLATE =
            "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s";

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.models:gemini-3.5-flash-lite}")
    private String configuredModels;

    // Public record matching QuizService and QuizGenerationAuthorizationTest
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

    /**
     * Builds a RestClient with strict 3s connect and 10s read timeouts so stalled models
     * abort promptly and fail over to the next model.
     */
    private static RestClient createTimedRestClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(CONNECT_TIMEOUT_MS);
        factory.setReadTimeout(READ_TIMEOUT_MS);
        return RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    /**
     * Tries each configured Gemini model once with a 10-second timeout.
     * Emits real-time status updates via statusCallback.
     * Throws a RuntimeException if all models fail or a critical API failure occurs,
     * allowing QuizService to catch it and fall back to quizTemplates.json.
     */
    public List<GeneratedQuestion> generateQuestionsFromNotes(
            String sourceNotes,
            int numQuestions,
            Consumer<String> statusCallback
    ) {
        Consumer<String> statusSink = (statusCallback != null) ? statusCallback : msg -> {};

        // 1. Critical failure guard: missing API key
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("Gemini API key is not configured.");
        }

        List<String> models = parseConfiguredModels();
        if (models.isEmpty()) {
            throw new IllegalStateException("No Gemini models configured in gemini.api.models.");
        }

        Exception lastException = null;

        // 2. Iterate through models once each (no retry sleep)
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
                        numQuestions
                );

                if (questions != null && !questions.isEmpty()) {
                    return questions;
                }

                lastException = new IllegalStateException("Model " + currentModel + " returned empty questions.");
                if (nextModel != null) {
                    statusSink.accept("Empty response from " + currentModel + ". Trying " + nextModel + "...");
                }

            } catch (ResourceAccessException ex) {
                // Covers 10-second read timeout AND network unreachable / DNS failures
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
                // Covers HTTP 400, 403, 404, 429, 500, 503
                lastException = ex;
                logger.warn("Model {} returned HTTP {}: {}",
                        currentModel, ex.getStatusCode().value(), ex.getResponseBodyAsString());

                if (nextModel != null) {
                    statusSink.accept("Model " + currentModel + " unavailable. Trying " + nextModel + "...");
                }

            } catch (Exception ex) {
                // Covers malformed JSON or unexpected runtime failures
                lastException = ex;
                logger.error("Unexpected error on model {}: {}", currentModel, ex.getMessage(), ex);

                if (nextModel != null) {
                    statusSink.accept("Model " + currentModel + " failed. Trying " + nextModel + "...");
                }
            }
        }

        // 3. All models exhausted -> throw so QuizService triggers generateFromLocalTemplates(...)
        throw new RuntimeException("All Gemini models exhausted.", lastException);
    }

    private List<GeneratedQuestion> callGeminiSingleAttempt(
            String model,
            String sourceNotes,
            int numQuestions
    ) throws Exception {
        String url = String.format(GEMINI_API_URL_TEMPLATE, model.trim(), apiKey.trim());
        String prompt = buildPrompt(sourceNotes, numQuestions);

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

        return parseGeminiQuestions(rawResponse, numQuestions);
    }

    private List<GeneratedQuestion> parseGeminiQuestions(String rawResponse, int expectedCount) throws Exception {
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

        // Validate and sanitize each question so bad indices never break grading
        List<GeneratedQuestion> sanitized = new ArrayList<>();
        for (GeneratedQuestion q : parsed) {
            if (q.question() == null || q.question().isBlank()
                    || q.options() == null || q.options().size() < 2) {
                continue;
            }
            int idx = (q.correctAnswer() != null && q.correctAnswer() >= 0 && q.correctAnswer() < q.options().size())
                    ? q.correctAnswer()
                    : 0;
            String topic = (q.topic() != null && !q.topic().isBlank()) ? q.topic().trim() : "General";
            sanitized.add(new GeneratedQuestion(topic, q.question().trim(), q.options(), idx));
        }

        return sanitized.size() > expectedCount ? sanitized.subList(0, expectedCount) : sanitized;
    }

    private String buildPrompt(String sourceNotes, int numQuestions) {
        return """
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
                - "correctAnswer" MUST be the 0-based integer index (0, 1, 2, or 3) of the correct option in "options".
                - Do not include markdown fences or extra commentary.

                Study Notes:
                %s
                """.formatted(numQuestions, sourceNotes);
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