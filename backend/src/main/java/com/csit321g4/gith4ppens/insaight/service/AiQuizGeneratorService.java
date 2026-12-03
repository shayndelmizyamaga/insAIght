package com.csit321g4.gith4ppens.insaight.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * This specially-made service class is responsible for communicating with the Google Gemini AI API
 * to generate and validate quiz questions from a student's given finalized notes
 */
@Service
public class AiQuizGeneratorService {

    // This reads the API key and endpoint URL from application.properties
    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    // Built-in Spring HTTP client used to send POST requests to the AI API
    private final RestClient restClient = RestClient.create();

    // Jackson JSON parser used to convert Java objects to/from JSON strings
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Represents a single validated question returned by the AI.
     * Matches the exact JSON structure expected by the React frontend.
     *
     * @param topic         Short sub-topic label derived from the notes (used for weak-topic tracking)
     * @param question      The quiz question text
     * @param options       List of 4 multiple-choice options
     * @param correctAnswer Zero-based index (0 to 3) pointing to the right option in the list
     */
    public record GeneratedQuestion(
        String topic,
        String question,
        List<String> options,
        Integer correctAnswer
    ) {}

    // Internal Java records matching Google Gemini's JSON request/response shape
    private record GeminiRequest(List<Content> contents, GenerationConfig generationConfig) {}
    private record Content(List<Part> parts) {}
    private record Part(String text) {}
    private record GenerationConfig(String responseMimeType) {}
    private record GeminiResponse(List<Candidate> candidates) {}
    private record Candidate(Content content) {}

    /**
     * Sends finalized study notes to the AI, parses the JSON output,
     * and validates every question before returning it.
     *
     * @param sourceNotes  The student's finalized summary and key points
     * @param numQuestions Number of questions requested (clamped between 1 and 10)
     * @return A validated list of AI-generated quiz questions
     */
    public List<GeneratedQuestion> generateQuestionsFromNotes(String sourceNotes, int numQuestions) {

        // step a. Safety net against missing API keys or empty study notes
        if (apiKey == null || apiKey.isBlank() || apiKey.equals("YOUR_GEMINI_API_KEY_HERE")) {
            System.err.println("[AI Quiz Error] Gemini API key is missing in application.properties.");
            throw new IllegalStateException("AI service is not configured. Please check the API key.");
        }
        if (sourceNotes == null || sourceNotes.isBlank()) {
            throw new IllegalArgumentException("Please finalize some study notes before generating a quiz.");
        }

        int count = Math.max(1, Math.min(10, numQuestions));

        // step b. Build the instruction prompt telling the AI exact rules and output format
        String prompt = buildPrompt(sourceNotes, count);

        // step c. Wrap the prompt in Gemini's expected JSON request format and force JSON output
        GeminiRequest requestBody = new GeminiRequest(
            List.of(new Content(List.of(new Part(prompt)))),
            new GenerationConfig("application/json")
        );

        // step d. Send the HTTPS POST request to Gemini (with automatic retry on temporary 503 traffic spikes)
        GeminiResponse response = null;
        int maxAttempts = 3;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                System.out.println("[Gemini AI] Sending request for " + count + " questions (Attempt " + attempt + "/" + maxAttempts + ")...");
                response = restClient.post()
                    .uri(apiUrl)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(GeminiResponse.class);
                System.out.println("[Gemini AI] Response received successfully.");
                break;
            } catch (Exception e) {
                // Print the full technical error in the backend terminal for debugging
                System.err.println("[Gemini AI Error - Attempt " + attempt + "] " + e.getMessage());

                String errMsg = e.getMessage() != null ? e.getMessage() : "";
                boolean isOverloaded = errMsg.contains("503") || errMsg.contains("UNAVAILABLE");

                if (isOverloaded && attempt < maxAttempts) {
                    try {
                        Thread.sleep(1500L * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        throw new RuntimeException("Quiz generation was interrupted.");
                    }
                    continue;
                }

                // Throw a clean, presentation-safe message for the frontend banner
                if (isOverloaded) {
                    throw new RuntimeException("The AI server is temporarily busy due to high demand. Please try again in a few seconds.");
                }
                if (errMsg.contains("429") || errMsg.contains("RESOURCE_EXHAUSTED")) {
                    throw new RuntimeException("AI request limit reached. Please wait a moment and try again.");
                }
                if (errMsg.contains("400") || errMsg.contains("403") || errMsg.contains("API_KEY_INVALID")) {
                    throw new RuntimeException("AI authentication failed. Please verify the Gemini API key.");
                }
                throw new RuntimeException("Unable to reach the AI service right now. Please check your internet connection and try again.");
            }
        }

        // step e. Extract the raw JSON text from Gemini's response wrapper
        String rawJson = extractTextFromResponse(response);

        // step f. Parse the JSON text into Java objects and validate every field
        return parseAndValidateQuestions(rawJson, count);
    }

    // THIS MIGHT BE CHANGED
    /**
     * Creates a clear prompt instructing the AI to act as a study assistant
     * and return strictly formatted JSON based only on the provided notes.
     */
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

    //Navigates Gemini's nested response object to pull out the generated text.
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

        // Strip markdown code fences (```json ... ```) if the model included them
        return text.replaceAll("(?s)^```json\\s*", "")
                   .replaceAll("(?s)^```\\s*", "")
                   .replaceAll("(?s)\\s*```$", "")
                   .trim();
    }

    /**
     * Converts the AI's JSON string into GeneratedQuestion objects and validates
     * that every question has a valid topic, text, options list, and answer index.
     */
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
            // Stop once we have the requested number of valid questions
            if (validatedList.size() >= expectedCount) {
                break;
            }

            // Validates the question text
            if (item.question() == null || item.question().isBlank()) {
                throw new RuntimeException("Validation failed: AI generated a blank question.");
            }

            // Makes sure a meaningful topic label exists (fallback if blank)
            String cleanTopic = (item.topic() != null && !item.topic().isBlank())
                ? item.topic().trim()
                : "General Concept";

            // Validate answer choices (must have at least 2 non-blank options)
            if (item.options() == null || item.options().size() < 2) {
                throw new RuntimeException("Validation failed: Question has fewer than 2 options.");
            }
            for (String option : item.options()) {
                if (option == null || option.isBlank()) {
                    throw new RuntimeException("Validation failed: Question contains a blank option.");
                }
            }

            // Validates that correctAnswer points to a real index inside options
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