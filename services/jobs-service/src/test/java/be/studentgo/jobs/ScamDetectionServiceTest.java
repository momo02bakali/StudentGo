package be.studentgo.jobs;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

import be.studentgo.jobs.service.ScamDetectionService;
import org.junit.jupiter.api.Test;

class ScamDetectionServiceTest {

    private final ScamDetectionService service = new ScamDetectionService();

    @Test
    void flagsScamKeywordsWithScoreNinety() {
        assertEquals(90, service.computeScamScore("Gagnez 5000€ vite", "Avance de frais requise via Telegram"));
        assertEquals(90, service.computeScamScore("Crypto Assistant", "easy money"));
    }

    @Test
    void cleanJobsHaveZeroScamScore() {
        assertEquals(0, service.computeScamScore("Student Barista", "Service au bar le weekend"));
    }

    @Test
    void dedupHashIsDeterministicAndNormalized() {
        String a = service.computeDedupHash("Student Barista", "Café Belga", "Brussels");
        String b = service.computeDedupHash("  student barista ", "café belga", "BRUSSELS ");
        assertEquals(a, b);
        assertEquals(64, a.length());
        assertNotEquals(a, service.computeDedupHash("Other job", "Café Belga", "Brussels"));
    }

    @Test
    void normalizesUnknownContractToDefault() {
        assertEquals("Flexi-job", service.normalizeContract("Flexi-job"));
        assertEquals("Dimona 650h", service.normalizeContract("Job étudiant (ponctuel)"));
        assertEquals("Dimona 650h", service.normalizeContract(null));
    }
}
