package cr.gymduo;

final class YodaWeight {
    // OKOK Chipsea C0 advertisements. The high byte of the ID is a counter.
    static double stableKilograms(String name, int manufacturerId, byte[] payload) {
        if (!"Yoda1".equals(name) || (manufacturerId & 0xff) != 0xc0
                || payload == null || payload.length != 13) {
            return 0;
        }
        int raw = ((payload[0] & 0xff) << 8) | (payload[1] & 0xff);
        double kg;
        switch (payload[6] & 0xff) {
            case 0x21: kg = raw / 10.0; break;
            case 0x25: kg = raw / 100.0; break;
            default: return 0;
        }
        return kg >= 2 && kg <= 180 ? kg : 0;
    }
}
