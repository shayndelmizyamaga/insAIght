package com.csit321g4.gith4ppens.insaight.service;

import java.net.SocketTimeoutException;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import com.csit321g4.gith4ppens.insaight.controller.NoteDraftController;
import com.csit321g4.gith4ppens.insaight.entity.MaterialEntity;
import com.csit321g4.gith4ppens.insaight.security.CurrentUserProvider;
import com.fasterxml.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class AiNotesSummarizationServiceTest {
    private static final String BASE_URL = "https://gemini.example.invalid/v1beta/models";
    private static final String MODEL_URL = BASE_URL + "/test-model:generateContent";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private MaterialService materials;
    private RestClient restClient;
    private MockRestServiceServer server;
    private AiNotesSummarizationService service;

    @BeforeEach
    void setUp() {
        materials = mock(MaterialService.class);
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        restClient = builder.build();
        service = new AiNotesSummarizationService(materials, "fake-test-key", BASE_URL, " test-model, other-model", restClient);
    }

    @Test
    void returnsAValidatedDraftFromTheOwnedMaterial() throws Exception {
        giveOwnedMaterial("Each table has a primary key.");
        String response = providerResponse("A primary key identifies a row.", List.of("Every row has a key."));
        server.expect(requestTo(MODEL_URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "fake-test-key"))
                .andExpect(request -> {
                    var sent = objectMapper.readTree(((MockClientHttpRequest) request).getBodyAsString());
                    assertTrue(sent.at("/contents/0/parts/0/text").asText().contains("Each table has a primary key."));
                    assertEquals("application/json", sent.at("/generationConfig/responseMimeType").asText());
                })
                .andRespond(withSuccess(response, MediaType.APPLICATION_JSON));

        var draft = service.generateFromMaterial(12, 7);
        assertEquals("Database Systems", draft.title());
        assertEquals("A primary key identifies a row.", draft.summary());
        assertEquals(List.of("Every row has a key."), draft.keyPoints());
        verify(materials).getOwnedMaterial(12, 7);
        verifyNoMoreInteractions(materials);
        server.verify();
    }

    @Test
    void rejectsMissingOrForeignMaterialBeforeContactingGemini() {
        when(materials.getOwnedMaterial(12, 7)).thenThrow(new NoSuchElementException("Material not found"));

        assertThrows(NoSuchElementException.class, () -> service.generateFromMaterial(12, 7));
        verify(materials).getOwnedMaterial(12, 7);
        server.verify();
    }

    @Test
    void rejectsBlankAndOversizedLessonsBeforeContactingGemini() {
        giveOwnedMaterial("  ");
        assertStatus(HttpStatus.BAD_REQUEST);

        giveOwnedMaterial("a".repeat(20_001));
        assertStatus(HttpStatus.BAD_REQUEST);
        server.verify();
    }

    @Test
    void treatsMissingConfigurationAsProviderUnavailability() {
        giveOwnedMaterial("Lesson content.");
        service = new AiNotesSummarizationService(materials, "", BASE_URL, "test-model", restClient);

        assertStatus(HttpStatus.SERVICE_UNAVAILABLE);
        server.verify();
    }

    @Test
    void treatsProviderAuthenticationFailureAsAnUpstreamError() {
        giveOwnedMaterial("Lesson content.");
        server.expect(requestTo(MODEL_URL)).andRespond(withStatus(HttpStatus.FORBIDDEN).body("provider detail"));

        var error = assertThrows(ResponseStatusException.class, () -> service.generateFromMaterial(12, 7));
        assertEquals(HttpStatus.BAD_GATEWAY, error.getStatusCode());
        assertFalse(error.getReason().contains("provider detail"));
        server.verify();
    }

    @Test
    void handlesProviderRateLimits() {
        giveOwnedMaterial("Lesson content.");
        server.expect(requestTo(MODEL_URL)).andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        assertStatus(HttpStatus.SERVICE_UNAVAILABLE);
        server.verify();
    }

    @Test
    void handlesProviderTimeouts() {
        giveOwnedMaterial("Lesson content.");
        server.expect(requestTo(MODEL_URL)).andRespond(withException(new SocketTimeoutException()));

        assertStatus(HttpStatus.GATEWAY_TIMEOUT);
        server.verify();
    }

    @Test
    void rejectsEmptyMalformedAndIncompleteDrafts() throws Exception {
        giveOwnedMaterial("Lesson content.");
        server.expect(requestTo(MODEL_URL)).andRespond(withSuccess("{\"candidates\":[]}", MediaType.APPLICATION_JSON));
        server.expect(requestTo(MODEL_URL)).andRespond(withSuccess(providerResponse("broken json"), MediaType.APPLICATION_JSON));
        server.expect(requestTo(MODEL_URL)).andRespond(withSuccess(
                providerResponse("Draft summary.", List.of()), MediaType.APPLICATION_JSON));
        server.expect(requestTo(MODEL_URL)).andRespond(withSuccess(
                providerResponse("Draft summary.", List.of(42)), MediaType.APPLICATION_JSON));

        for (int i = 0; i < 4; i++) {
            assertStatus(HttpStatus.BAD_GATEWAY);
        }
        server.verify();
    }

    @Test
    void acceptsFencedJsonAndIgnoresThoughtParts() throws Exception {
        giveOwnedMaterial("Lesson content.");
        String json = "{\"summary\":\"Brief summary.\",\"keyPoints\":[\"First point.\"]}";
        String reply = objectMapper.writeValueAsString(Map.of("candidates", List.of(Map.of(
                "finishReason", "STOP", "content", Map.of("parts", List.of(
                        Map.of("thought", true, "text", "internal reasoning"),
                        Map.of("text", "```json\n" + json + "\n```")))))));
        server.expect(requestTo(MODEL_URL)).andRespond(withSuccess(reply, MediaType.APPLICATION_JSON));

        assertEquals(List.of("First point."), service.generateFromMaterial(12, 7).keyPoints());
        server.verify();
    }

    @Test
    void controllerUsesTheSessionUserForTheMaterialLookup() {
        var currentUser = mock(CurrentUserProvider.class);
        when(currentUser.getCurrentUserId()).thenReturn(7);
        var drafts = mock(AiNotesSummarizationService.class);
        var controller = new NoteDraftController(drafts, currentUser);
        var draft = new AiNotesSummarizationService.NoteDraft("Title", "Summary", List.of("Point"));
        when(drafts.generateFromMaterial(12, 7)).thenReturn(draft);

        assertSame(draft, controller.generateDraft(new NoteDraftController.GenerateDraftRequest(12)));
        assertThrows(ResponseStatusException.class,
                () -> controller.generateDraft(new NoteDraftController.GenerateDraftRequest(null)));
        verify(drafts).generateFromMaterial(12, 7);
        verifyNoMoreInteractions(drafts);
    }

    private void giveOwnedMaterial(String content) {
        when(materials.getOwnedMaterial(12, 7)).thenReturn(new MaterialEntity(7, "Database Systems", content));
    }

    private String providerResponse(String summary, List<?> keyPoints) throws Exception {
        return providerResponse(objectMapper.writeValueAsString(Map.of("summary", summary, "keyPoints", keyPoints)));
    }

    private String providerResponse(String text) throws Exception {
        return objectMapper.writeValueAsString(Map.of("candidates", List.of(Map.of(
                "content", Map.of("parts", List.of(Map.of("text", text)))))));
    }

    private void assertStatus(HttpStatus status) {
        assertEquals(status, assertThrows(ResponseStatusException.class,
                () -> service.generateFromMaterial(12, 7)).getStatusCode());
    }
}
