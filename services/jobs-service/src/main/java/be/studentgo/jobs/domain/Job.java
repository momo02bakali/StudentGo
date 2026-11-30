package be.studentgo.jobs.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "jobs")
public class Job {

    @Id
    @Column(nullable = false, length = 36)
    private String id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 255)
    private String employer;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(name = "postal_code", length = 10)
    private String postalCode;

    @Column(name = "campus_proximity", length = 255)
    private String campusProximity;

    @Column(nullable = false, length = 100)
    private String sector;

    @Column(name = "contract_type", nullable = false, length = 50)
    private String contractType = "Dimona 650h";

    @Column(nullable = false, precision = 6, scale = 2)
    private BigDecimal wage;

    @Column(name = "commute_minutes", nullable = false)
    private int commuteMinutes = 15;

    @Column(name = "bilingual_required", nullable = false)
    private boolean bilingualRequired = false;

    @Column(name = "languages_json", columnDefinition = "TEXT")
    private String languagesJson = "[\"FR\"]";

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "requirements_json", columnDefinition = "TEXT")
    private String requirementsJson = "[]";

    @Column(nullable = false, length = 100)
    private String source = "Direct Employer";

    @Column(name = "source_url", columnDefinition = "TEXT")
    private String sourceUrl;

    @Column(name = "dedup_hash", unique = true, length = 64)
    private String dedupHash;

    @Column(nullable = false)
    private boolean verified = true;

    @Column(name = "scam_score", nullable = false)
    private int scamScore = 0;

    @Column(nullable = false, length = 50)
    private String status = "approved";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) this.createdAt = now;
        if (this.updatedAt == null) this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getEmployer() { return employer; }
    public void setEmployer(String employer) { this.employer = employer; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getPostalCode() { return postalCode; }
    public void setPostalCode(String postalCode) { this.postalCode = postalCode; }
    public String getCampusProximity() { return campusProximity; }
    public void setCampusProximity(String campusProximity) { this.campusProximity = campusProximity; }
    public String getSector() { return sector; }
    public void setSector(String sector) { this.sector = sector; }
    public String getContractType() { return contractType; }
    public void setContractType(String contractType) { this.contractType = contractType; }
    public BigDecimal getWage() { return wage; }
    public void setWage(BigDecimal wage) { this.wage = wage; }
    public int getCommuteMinutes() { return commuteMinutes; }
    public void setCommuteMinutes(int commuteMinutes) { this.commuteMinutes = commuteMinutes; }
    public boolean isBilingualRequired() { return bilingualRequired; }
    public void setBilingualRequired(boolean bilingualRequired) { this.bilingualRequired = bilingualRequired; }
    public String getLanguagesJson() { return languagesJson; }
    public void setLanguagesJson(String languagesJson) { this.languagesJson = languagesJson; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getRequirementsJson() { return requirementsJson; }
    public void setRequirementsJson(String requirementsJson) { this.requirementsJson = requirementsJson; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public String getDedupHash() { return dedupHash; }
    public void setDedupHash(String dedupHash) { this.dedupHash = dedupHash; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public int getScamScore() { return scamScore; }
    public void setScamScore(int scamScore) { this.scamScore = scamScore; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
