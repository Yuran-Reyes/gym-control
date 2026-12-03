package cr.gymduo;

public final class YodaWeightTest {
    private static byte[] frame(int weight, int properties) {
        byte[] data = new byte[13];
        data[0] = (byte) (weight >> 8);
        data[1] = (byte) weight;
        data[6] = (byte) properties;
        return data;
    }

    private static void expect(double expected, String name, int id, byte[] data) {
        double actual = YodaWeight.stableKilograms(name, id, data);
        if (expected != actual) throw new AssertionError("Expected " + expected + ", got " + actual);
    }

    public static void main(String[] args) {
        expect(73.25, "Yoda1", 0x13c0, frame(7325, 0x25));
        expect(78.5, "Yoda1", 0xffc0, frame(785, 0x21));
        expect(180, "Yoda1", 0x0ac0, frame(18000, 0x25));
        expect(0, "Yoda1", 0x13c0, frame(7325, 0x24));
        expect(0, "Yoda1", 0x13c0, frame(785, 0x20));
        expect(0, "Yoda1", 0x13c0, frame(7325, 0x27));
        expect(0, "Yoda1", 0x13c0, frame(0, 0x25));
        expect(0, "Yoda1", 0x13c0, frame(18001, 0x25));
        expect(0, "Other", 0x13c0, frame(7325, 0x25));
        expect(0, "Yoda1", 0x13c1, frame(7325, 0x25));
        expect(0, "Yoda1", 0x13c0, new byte[5]);
        System.out.println("Yoda1 parser: 11 cases passed");
    }
}
