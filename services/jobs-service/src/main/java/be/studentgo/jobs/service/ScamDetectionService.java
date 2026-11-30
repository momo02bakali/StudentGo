package be.studentgo.jobs.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/**
 * Anti-phishing keyword analysis, SHA-256 deduplication hashing,
 * and Belgian employment domain allowlists.
 */
@Service
public class ScamDetectionService {

    private static final HexFormat HEX = HexFormat.of();

    private static final List<String> SCAM_KEYWORDS = List.of(
        "crypto",
        "telegram",
        "whatsapp only",
        "avance de frais",
        "pay before",
        "easy money",
        "travail domicile sans diplome",
        "gagnez 5000€",
        "invest",
        "argent facile",
        "virement urgent",
        "cheque de banque"
    );

    public static final Set<String> ALLOWED_SECTORS = Set.of(
        "Horeca",
        "Retail",
        "Office/Admin",
        "Tech",
        "Event",
        "Tutoring",
        "Healthcare",
        "Logistics"
    );

    public static final Set<String> ALLOWED_CONTRACTS = Set.of(
        "Dimona 650h",
        "Dimona 475h",
        "Flexi-job",
        "Student Internship",
        "Weekend Job",
        "Summer Job"
    );

    public int computeScamScore(String title, String description) {
        String combined = ((title == null ? "" : title) + " " + (description == null ? "" : description)).toLowerCase();
        for (String kw : SCAM_KEYWORDS) {
            if (combined.contains(kw)) {
                return 90;
            }
        }
        return 0;
    }

    public String computeDedupHash(String title, String employer, String city) {
        String canonical = normalize(title) + "_" + normalize(employer) + "_" + normalize(city);
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HEX.formatHex(md.digest(canonical.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", e);
        }
    }

    public boolean isValidSector(String sector) {
        return sector != null && ALLOWED_SECTORS.contains(sector.trim());
    }

    public String normalizeContract(String contractType) {
        if (contractType == null) {
            return "Dimona 650h";
        }
        String trimmed = contractType.trim();
        return ALLOWED_CONTRACTS.contains(trimmed) ? trimmed : "Dimona 650h";
    }

    private String normalize(String input) {
        return input == null ? "" : input.trim().toLowerCase();
    }
}
