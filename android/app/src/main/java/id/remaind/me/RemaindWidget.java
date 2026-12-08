package id.remaind.me;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/** Widget layar utama: menampilkan tiga pengingat berikutnya dari daftar alarm yang tersimpan. */
public class RemaindWidget extends AppWidgetProvider {
    private static final int[] BARIS = {R.id.w_r1, R.id.w_r2, R.id.w_r3};
    private static final int[] JUDUL = {R.id.w_j1, R.id.w_j2, R.id.w_j3};
    private static final int[] SUB = {R.id.w_s1, R.id.w_s2, R.id.w_s3};
    private static final String[] BULAN = {"Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"};

    @Override
    public void onUpdate(Context c, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, bangun(c));
    }

    /** Dipanggil setelah jadwal berubah atau alarm berbunyi agar isi widget segar. */
    public static void perbaruiSemua(Context c) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(c);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(c, RemaindWidget.class));
            for (int id : ids) mgr.updateAppWidget(id, bangun(c));
        } catch (Exception ignore) {
            // widget hanya pelengkap; jangan sampai mengganggu alarm
        }
    }

    public static int jumlahTerpasang(Context c) {
        try {
            return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, RemaindWidget.class)).length;
        } catch (Exception e) {
            return 0;
        }
    }

    private static String hari(long at) {
        Calendar n = Calendar.getInstance();
        Calendar t = Calendar.getInstance();
        t.setTimeInMillis(at);
        n.set(Calendar.HOUR_OF_DAY, 0); n.set(Calendar.MINUTE, 0); n.set(Calendar.SECOND, 0); n.set(Calendar.MILLISECOND, 0);
        Calendar d = (Calendar) t.clone();
        d.set(Calendar.HOUR_OF_DAY, 0); d.set(Calendar.MINUTE, 0); d.set(Calendar.SECOND, 0); d.set(Calendar.MILLISECOND, 0);
        long selisih = Math.round((d.getTimeInMillis() - n.getTimeInMillis()) / 86400000.0);
        if (selisih == 0) return "Hari ini";
        if (selisih == 1) return "Besok";
        return t.get(Calendar.DAY_OF_MONTH) + " " + BULAN[t.get(Calendar.MONTH)];
    }

    static RemoteViews bangun(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_remaind);
        Intent buka = new Intent(c, MainActivity.class);
        buka.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 7001, buka, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.w_root, pi);
        v.setOnClickPendingIntent(R.id.w_add, pi);

        long sekarang = System.currentTimeMillis();
        final List<JSONObject> depan = new ArrayList<>();
        JSONArray a = AlarmStore.baca(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            String id = o.optString("id");
            // satu baris per pengingat: ambil yang tepat waktu (akhiran |0)
            if (id.endsWith("|0") && o.optLong("at") > sekarang) depan.add(o);
        }
        Collections.sort(depan, new Comparator<JSONObject>() {
            @Override
            public int compare(JSONObject x, JSONObject y) {
                return Long.compare(x.optLong("at"), y.optLong("at"));
            }
        });
        v.setViewVisibility(R.id.w_kosong, depan.isEmpty() ? View.VISIBLE : View.GONE);
        for (int i = 0; i < BARIS.length; i++) {
            if (i < depan.size()) {
                JSONObject o = depan.get(i);
                v.setViewVisibility(BARIS[i], View.VISIBLE);
                v.setTextViewText(JUDUL[i], o.optString("judul", "Pengingat"));
                v.setTextViewText(SUB[i], hari(o.optLong("at")) + " · " + o.optString("isi", ""));
            } else {
                v.setViewVisibility(BARIS[i], View.GONE);
            }
        }
        return v;
    }
}
