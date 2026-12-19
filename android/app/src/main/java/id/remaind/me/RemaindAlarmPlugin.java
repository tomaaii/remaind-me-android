package id.remaind.me;

import android.Manifest;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

/** Jembatan antara aplikasi web (JavaScript) dan alarm Android. */
@CapacitorPlugin(name = "RemaindAlarm")
public class RemaindAlarmPlugin extends Plugin {

    /** items: [{id, at (epoch ms), judul, isi}] -> mengganti seluruh jadwal alarm. */
    @PluginMethod
    public void sinkron(PluginCall call) {
        try {
            JSArray items = call.getArray("items");
            JSONArray bersih = new JSONArray();
            if (items != null) {
                for (int i = 0; i < items.length() && i < 200; i++) {
                    JSONObject o = items.getJSONObject(i);
                    JSONObject n = new JSONObject();
                    n.put("id", o.getString("id"));
                    n.put("at", o.getLong("at"));
                    n.put("judul", o.optString("judul", "Pengingat"));
                    n.put("isi", o.optString("isi", ""));
                    n.put("suara", o.optBoolean("suara", true));
                    String nd = o.optString("nada", "");
                    n.put("nada", nd.matches("[a-z0-9_]{1,24}") ? nd : "");
                    bersih.put(n);
                }
            }
            int jumlah = AlarmScheduler.sinkron(getContext(), bersih);
            RemaindWidget.perbaruiSemua(getContext());
            JSObject r = new JSObject();
            r.put("jumlah", jumlah);
            call.resolve(r);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    /** Status widget layar utama: berapa yang terpasang dan apakah peluncur HP mendukung pemasangan langsung. */
    @PluginMethod
    public void statusWidget(PluginCall call) {
        JSObject r = new JSObject();
        r.put("terpasang", RemaindWidget.jumlahTerpasang(getContext()));
        r.put("terpasangQuran", RemaindWidgetQuran.jumlahTerpasang(getContext()));
        boolean dukung = false;
        try {
            dukung = android.os.Build.VERSION.SDK_INT >= 26
                    && android.appwidget.AppWidgetManager.getInstance(getContext()).isRequestPinAppWidgetSupported();
        } catch (Exception ignore) {
            dukung = false;
        }
        r.put("dukung", dukung);
        call.resolve(r);
    }

    /** Meminta HP menaruh widget di layar utama (pengguna tinggal menyetujui). */
    @PluginMethod
    public void pasangWidget(PluginCall call) {
        JSObject r = new JSObject();
        boolean diminta = false;
        try {
            if (android.os.Build.VERSION.SDK_INT >= 26) {
                android.appwidget.AppWidgetManager m = android.appwidget.AppWidgetManager.getInstance(getContext());
                if (m.isRequestPinAppWidgetSupported()) {
                    diminta = m.requestPinAppWidget(new android.content.ComponentName(getContext(),
                            "quran".equals(call.getString("jenis")) ? RemaindWidgetQuran.class : RemaindWidget.class), null, null);
                }
            }
        } catch (Exception ignore) {
            diminta = false;
        }
        r.put("diminta", diminta);
        call.resolve(r);
    }

    /** Surat dan ayat terakhir dibaca, untuk widget Al-Qur'an. */
    @PluginMethod
    public void setTerakhirQuran(PluginCall call) {
        RemaindWidgetQuran.simpan(getContext(), call.getString("nama", ""), call.getInt("ayat", 1),
                call.getString("arab", ""), call.getInt("surat", 1));
        call.resolve();
    }

    /** Alarm uji yang berbunyi 5 detik lagi. */
    @PluginMethod
    public void uji(PluginCall call) {
        Boolean suaraArg = call.getBoolean("suara", true);
        boolean suara = suaraArg == null || suaraArg;
        boolean ok = AlarmScheduler.pasang(getContext(), "uji", System.currentTimeMillis() + 5000,
                suara ? "Tes alarm" : "Tes pop-up",
                suara ? "Jika ini berbunyi keras, alarm sudah siap." : "Pop-up tanpa suara tampil seperti ini.", suara);
        if (ok) call.resolve(); else call.reject("Sistem menolak jadwal alarm. Cek izin aplikasi.");
    }

    /** Warna layar penuh dan pop-up alarm: bgA, bgB, teks, tb1, tb2 (#RRGGBB), gaya (solid|gradasi). */
    @PluginMethod
    public void setTema(PluginCall call) {
        AlarmTema.simpan(getContext(), call.getString("bgA"), call.getString("bgB"), call.getString("teks"),
                call.getString("tb1"), call.getString("tb2"), "gradasi".equals(call.getString("gaya")),
                !"penuh".equals(call.getString("tampil")));
        call.resolve();
    }

    @PluginMethod
    public void setNada(PluginCall call) {
        String nama = call.getString("nama", AlarmNada.BAWAAN);
        AlarmNada.simpan(getContext(), nama == null ? AlarmNada.BAWAAN : nama);
        call.resolve();
    }

    @PluginMethod
    public void getNada(PluginCall call) {
        JSObject r = new JSObject();
        r.put("nama", AlarmNada.dapatkan(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void contoh(PluginCall call) {
        AlarmNada.putarContoh(getContext(), call.getString("nama", AlarmNada.BAWAAN));
        call.resolve();
    }

    @PluginMethod
    public void hentikanContoh(PluginCall call) {
        AlarmNada.hentikanContoh();
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        JSObject r = new JSObject();
        r.put("notifikasi", NotificationManagerCompat.from(c).areNotificationsEnabled());
        boolean layarPenuh = true;
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            layarPenuh = nm != null && nm.canUseFullScreenIntent();
        }
        r.put("layarPenuh", layarPenuh);
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        r.put("baterai", pm != null && pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        JSONArray daftar = AlarmStore.baca(c);
        long berikut = 0;
        for (int i = 0; i < daftar.length(); i++) {
            JSONObject o = daftar.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at", 0);
            if (at > System.currentTimeMillis() && (berikut == 0 || at < berikut)) berikut = at;
        }
        r.put("jumlah", daftar.length());
        r.put("berikut", berikut);
        call.resolve(r);
    }

    @PluginMethod
    public void mintaIzin(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getActivity() != null
                && ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7001);
        }
        call.resolve();
    }

    /** jenis: notifikasi | layarPenuh | baterai | aplikasi */
    @PluginMethod
    public void bukaPengaturan(PluginCall call) {
        String jenis = call.getString("jenis", "aplikasi");
        String paket = getContext().getPackageName();
        Intent i;
        if ("notifikasi".equals(jenis)) {
            i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, paket);
        } else if ("layarPenuh".equals(jenis) && Build.VERSION.SDK_INT >= 34) {
            i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + paket));
        } else if ("baterai".equals(jenis)) {
            i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + paket));
        } else {
            i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + paket));
        }
        try {
            getActivity().startActivity(i);
        } catch (Exception e) {
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + paket)));
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }
}
