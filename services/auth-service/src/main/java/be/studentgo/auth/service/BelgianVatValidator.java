package be.studentgo.auth.service;

import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * Pure domain validator for Belgian enterprise identifiers and allowed sectors.
 */
@Component
public class BelgianVatValidator {

    private static final Set<String> ALLOWED_SECTORS = Set.of(
        "Horeca",
        "Retail",
        "Office/Admin",
        "Tech",
        "Event",
        "Tutoring",
        "Healthcare",
        "Logistics"
    );

    public boolean isValidBelgianVat(String vatNumber) {
        if (vatNumber == null) {
            return false;
        }
        String digits = vatNumber.replaceAll("[^0-9]", "");
        return digits.length() == 10;
    }

    public boolean isValidSector(String sector) {
        return sector != null && ALLOWED_SECTORS.contains(sector.trim());
    }
}
