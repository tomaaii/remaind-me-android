package id.remaind.me;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;

import androidx.core.graphics.ColorUtils;

/** Warna layar penuh dan pop-up alarm yang dipilih pengguna (disimpan di HP). */
public class AlarmTema {
    private static final String PREF = "remaind_tema";

    public int bgA = 0xFFFFF6D6;
    public int bgB = 0xFFFFD23F;
    public int teks = 0xFF111111;
    public int tb1 = 0xFFFF7A59;
    public int tb2 = 0xFF7FD6FF;
    public boolean gradasi = false;
    public boolean pulau = true;

    public static AlarmTema muat(Context c) {
        AlarmTema t = new AlarmTema();
        SharedPreferences sp = c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        t.bgA = sp.getInt("bgA", t.bgA);
        t.bgB = sp.getInt("bgB", t.bgB);
        t.teks = sp.getInt("teks", t.teks);
        t.tb1 = sp.getInt("tb1", t.tb1);
        t.tb2 = sp.getInt("tb2", t.tb2);
        t.gradasi = sp.getBoolean("gradasi", false);
        t.pulau = sp.getBoolean("pulau", true);
        return t;
    }

    public static void simpan(Context c, String bgA, String bgB, String teks, String tb1, String tb2, boolean gradasi, boolean pulau) {
        AlarmTema d = new AlarmTema();
        c.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit()
                .putInt("bgA", warna(bgA, d.bgA))
                .putInt("bgB", warna(bgB, d.bgB))
                .putInt("teks", warna(teks, d.teks))
                .putInt("tb1", warna(tb1, d.tb1))
                .putInt("tb2", warna(tb2, d.tb2))
                .putBoolean("gradasi", gradasi)
                .putBoolean("pulau", pulau)
                .apply();
    }

    static int warna(String s, int def) {
        if (s == null) return def;
        try {
            return Color.parseColor(s);
        } catch (Exception e) {
            return def;
        }
    }

    /** Warna tulisan (hitam/putih) yang terbaca di atas warna latar tertentu. */
    public static int kontras(int latar) {
        return ColorUtils.calculateLuminance(latar) > 0.4 ? 0xFF111111 : 0xFFFFFFFF;
    }
}
