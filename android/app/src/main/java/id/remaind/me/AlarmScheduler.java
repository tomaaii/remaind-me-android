package id.remaind.me;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONObject;

/** Memasang alarm sistem (AlarmManager.setAlarmClock) yang tepat waktu dan tahan mode hemat daya. */
public class AlarmScheduler {
    static final String AKSI = "id.remaind.me.ALARM";

    private static PendingIntent buatPi(Context c, String id, long at, String judul, String isi, boolean suara, int flag) {
        Intent i = new Intent(c, AlarmReceiver.class);
        i.setAction(AKSI);
        i.setData(Uri.parse("remaind://alarm/" + Uri.encode(id)));
        i.putExtra("id", id);
        i.putExtra("at", at);
        i.putExtra("judul", judul);
        i.putExtra("isi", isi);
        i.putExtra("suara", suara);
        return PendingIntent.getBroadcast(c, 0, i, flag | PendingIntent.FLAG_IMMUTABLE);
    }

    /** @return true jika berhasil dijadwalkan (tepat waktu atau cadangan). */
    public static boolean pasang(Context c, String id, long at, String judul, String isi, boolean suara) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return false;
        Intent buka = new Intent(c, MainActivity.class);
        PendingIntent tampil = PendingIntent.getActivity(c, 0, buka,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent pi = buatPi(c, id, at, judul, isi, suara, PendingIntent.FLAG_UPDATE_CURRENT);
        try {
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, tampil), pi);
            return true;
        } catch (SecurityException e) {
            // Tanpa izin alarm tepat waktu: pakai jadwal biasa (bisa meleset beberapa menit)
            try {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                return true;
            } catch (Exception e2) {
                return false;
            }
        }
    }

    public static void batal(Context c, String id) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = buatPi(c, id, 0, "", "", true, PendingIntent.FLAG_NO_CREATE);
        if (pi != null) {
            am.cancel(pi);
            pi.cancel();
        }
    }

    /** Ganti seluruh jadwal: batalkan yang lama, pasang yang baru, simpan untuk boot. */
    public static int sinkron(Context c, JSONArray baru) {
        JSONArray lama = AlarmStore.baca(c);
        for (int i = 0; i < lama.length(); i++) {
            JSONObject o = lama.optJSONObject(i);
            if (o != null) batal(c, o.optString("id"));
        }
        long sekarang = System.currentTimeMillis();
        JSONArray simpan = new JSONArray();
        for (int i = 0; i < baru.length(); i++) {
            JSONObject o = baru.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at", 0);
            if (at <= sekarang) continue;
            if (pasang(c, o.optString("id"), at, o.optString("judul", "Pengingat"), o.optString("isi", ""), o.optBoolean("suara", true))) simpan.put(o);
        }
        AlarmStore.simpan(c, simpan);
        return simpan.length();
    }

    /** Dipanggil setelah HP restart atau aplikasi diperbarui. */
    public static void pasangUlang(Context c) {
        JSONArray daftar = AlarmStore.baca(c);
        long sekarang = System.currentTimeMillis();
        for (int i = 0; i < daftar.length(); i++) {
            JSONObject o = daftar.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at", 0);
            if (at > sekarang) pasang(c, o.optString("id"), at, o.optString("judul", "Pengingat"), o.optString("isi", ""), o.optBoolean("suara", true));
        }
    }
}
