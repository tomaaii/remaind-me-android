package id.remaind.me;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/** Widget "Terakhir dibaca" Al-Qur'an: menampilkan surat dan ayat terakhir; ketuk untuk lanjut membaca. */
public class RemaindWidgetQuran extends AppWidgetProvider {
    private static final String PREF = "remaind_quran";

    @Override
    public void onUpdate(Context c, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, bangun(c));
    }

    public static void simpan(Context c, String nama, int ayat, String arab, int surat) {
        c.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit()
                .putString("nama", nama == null ? "" : nama).putInt("ayat", ayat)
                .putString("arab", arab == null ? "" : arab).putInt("surat", surat).apply();
        perbaruiSemua(c);
    }

    public static void perbaruiSemua(Context c) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(c);
            for (int id : mgr.getAppWidgetIds(new ComponentName(c, RemaindWidgetQuran.class))) mgr.updateAppWidget(id, bangun(c));
        } catch (Exception ignore) {
            // widget hanya pelengkap
        }
    }

    public static int jumlahTerpasang(Context c) {
        try {
            return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, RemaindWidgetQuran.class)).length;
        } catch (Exception e) {
            return 0;
        }
    }

    static RemoteViews bangun(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_quran);
        SharedPreferences sp = c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        String nama = sp.getString("nama", "");
        if (nama.isEmpty()) {
            v.setTextViewText(R.id.wq_arab, "");
            v.setTextViewText(R.id.wq_nama, "Belum ada bacaan");
            v.setTextViewText(R.id.wq_ayat, "Ketuk untuk mulai membaca");
        } else {
            v.setTextViewText(R.id.wq_arab, sp.getString("arab", ""));
            v.setTextViewText(R.id.wq_nama, nama);
            v.setTextViewText(R.id.wq_ayat, "Ayat " + sp.getInt("ayat", 1) + " · ketuk untuk lanjut");
        }
        Intent buka = new Intent(c, MainActivity.class);
        buka.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        buka.putExtra("buka", "quran");
        PendingIntent pi = PendingIntent.getActivity(c, 7002, buka, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.wq_root, pi);
        return v;
    }
}
