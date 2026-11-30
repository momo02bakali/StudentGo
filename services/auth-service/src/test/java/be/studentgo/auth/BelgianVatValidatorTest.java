package be.studentgo.auth;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import be.studentgo.auth.service.BelgianVatValidator;
import org.junit.jupiter.api.Test;

class BelgianVatValidatorTest {

    private final BelgianVatValidator validator = new BelgianVatValidator();

    @Test
    void acceptsValidBelgianVatFormats() {
        assertTrue(validator.isValidBelgianVat("BE 0123.456.789"));
        assertTrue(validator.isValidBelgianVat("BE0842193582"));
        assertTrue(validator.isValidBelgianVat("0123456789"));
    }

    @Test
    void rejectsInvalidBelgianVatFormats() {
        assertFalse(validator.isValidBelgianVat(null));
        assertFalse(validator.isValidBelgianVat(""));
        assertFalse(validator.isValidBelgianVat("12345"));
        assertFalse(validator.isValidBelgianVat("BE 0123.456.7890"));
    }

    @Test
    void validatesAllowedSectors() {
        assertTrue(validator.isValidSector("Horeca"));
        assertTrue(validator.isValidSector("Tech"));
        assertFalse(validator.isValidSector("UnknownSector"));
    }
}
