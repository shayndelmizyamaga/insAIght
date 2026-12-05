
package com.csit321g4.gith4ppens.insaight.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDateTime;

@Entity
@Table(name = "notes")
public class NoteEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private int noteId;

    private int materialId;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(columnDefinition = "TEXT")
    private String keyPoints;

    private boolean isFinalized;
    private LocalDateTime createdAt;

    public NoteEntity() {
        //Empty Constructor
    }

    public NoteEntity(int materialId, String summary, String keyPoints, boolean isFinalized) {
        this.materialId = materialId;
        this.summary = summary;
        this.keyPoints = keyPoints;
        this.isFinalized = isFinalized;
    }

    @PrePersist
    public void setCreatedDate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public void setMaterialId(int materialId) {
        this.materialId = materialId;
    }

    public void setSummary(String summary) {
        this.summary = summary;
    }

    public void setKeyPoints(String keyPoints) {
        this.keyPoints = keyPoints;
    }

    public void setIsFinalized(boolean isFinalized) {
        this.isFinalized = isFinalized;
    }

    public int getNoteId() {
        return noteId;
    }

    public int getMaterialId() {
        return materialId;
    }

    public String getSummary() {
        return summary;
    }

    public String getKeyPoints() {
        return keyPoints;
    }

    public boolean getIsFinalized() {
        return isFinalized;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
