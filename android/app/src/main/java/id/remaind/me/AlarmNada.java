package id.remaind.me;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;

/** Pilihan nada alarm: nada bawaan HP atau nada yang disertakan di aplikasi (res/raw). */
public class AlarmNada {
    public static final String BAWAAN = "bawaan";
    public static final String GETAR = "getar";
    public static final String ADZAN = "adzan";
    private static final String PREF = "remaind_alarm";
    private static final String KEY = "nada";
    private static MediaPlayer contoh;

    public static String dapatkan(Context c) {
        SharedPreferences sp = c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        return sp.getString(KEY, BAWAAN);
    }

    public static void simpan(Context c, String nama) {
        c.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit().putString(KEY, nama).apply();
    }

    /** Alamat suara untuk nama nada; null jika tidak dikenal (pakai bawaan HP). */
    public static Uri uri(Context c, String nama) {
        if (nama != null && !BAWAAN.equals(nama) && nama.matches("[a-z0-9_]{1,24}")) {
            int id = c.getResources().getIdentifier("nada_" + nama, "raw", c.getPackageName());
            if (id != 0) return Uri.parse("android.resource://" + c.getPackageName() + "/" + id);
        }
        Uri u = RingtoneManager.getActualDefaultRingtoneUri(c, RingtoneManager.TYPE_ALARM);
        if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        return u;
    }

    /** Nada "hanya getar": tanpa suara sama sekali. */
    public static boolean hanyaGetar(String nama) {
        return GETAR.equals(nama);
    }

    /** Adzan diputar sekali sampai selesai, tidak diulang. */
    public static boolean sekali(String nama) {
        return ADZAN.equals(nama);
    }

    public static AudioAttributes atributAlarm() {
        return new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
    }

    /** Putar contoh sebentar (di volume alarm) agar pengguna bisa memilih. */
    public static synchronized void putarContoh(Context c, String nama) {
        hentikanContoh();
        if (hanyaGetar(nama)) {
            getarContoh(c);
            return;
        }
        try {
            MediaPlayer p = new MediaPlayer();
            p.setAudioAttributes(atributAlarm());
            p.setDataSource(c, uri(c, nama));
            p.setLooping(false);
            p.setOnCompletionListener(m -> hentikanContoh());
            p.prepare();
            p.start();
            contoh = p;
        } catch (Exception e) {
            hentikanContoh();
        }
    }

    @SuppressWarnings("deprecation")
    private static void getarContoh(Context c) {
        try {
            android.os.Vibrator v = (android.os.Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator()) {
                if (android.os.Build.VERSION.SDK_INT >= 26) {
                    v.vibrate(android.os.VibrationEffect.createWaveform(new long[]{0, 500, 250, 500}, -1));
                } else {
                    v.vibrate(new long[]{0, 500, 250, 500}, -1);
                }
            }
        } catch (Exception ignored) {
        }
    }

    public static synchronized void hentikanContoh() {
        if (contoh != null) {
            try {
                if (contoh.isPlaying()) contoh.stop();
            } catch (Exception ignored) {
            }
            contoh.release();
            contoh = null;
        }
    }
}
