package id.remaind.me;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.widget.RemoteViews;

import androidx.core.app.NotificationCompat;

/**
 * Menampilkan pengingat: pop-up + layar penuh, dengan atau tanpa suara.
 * Bersuara: berbunyi di volume ALARM (bukan volume notifikasi), berulang sampai dimatikan atau 3 menit.
 * Setelah itu (atau tanpa suara) pengingat tetap tampil sebagai notifikasi sampai pengguna menutupnya.
 */
public class AlarmService extends Service {
    public static final String AKSI_BUNYI = "id.remaind.me.BUNYI";
    public static final String AKSI_STOP = "id.remaind.me.STOP";
    public static final String AKSI_TUNDA = "id.remaind.me.TUNDA";
    public static final String SIARAN_BERHENTI = "id.remaind.me.ALARM_BERHENTI";
    public static final String SIARAN_SENYAP = "id.remaind.me.ALARM_SENYAP";
    static final String CH_ALARM = "alarm_remaind";
    static final String CH_CADANGAN = "alarm_cadangan";
    static final String CH_SHOLAT = "alarm_sholat";
    static final int NOTIF_ID = 4242;
    static final long BATAS_BUNYI_MS = 3 * 60 * 1000L;
    static final long BATAS_SENYAP_MS = 15 * 1000L;
    static final long TUNDA_MS = 10 * 60 * 1000L;

    private MediaPlayer pemutar;
    private Vibrator getar;
    private PowerManager.WakeLock kunci;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable otomatis = () -> senyapkan();
    private String idAktif = "";
    private String judulAktif = "Pengingat";
    private String isiAktif = "";
    private boolean suaraAktif = true;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String aksi = intent == null ? null : intent.getAction();
        if (intent != null) {
            String id = intent.getStringExtra("id");
            String judul = intent.getStringExtra("judul");
            String isi = intent.getStringExtra("isi");
            if (id != null) idAktif = id;
            if (judul != null) judulAktif = judul;
            if (isi != null) isiAktif = isi;
            suaraAktif = intent.getBooleanExtra("suara", true);
        }
        if (AKSI_STOP.equals(aksi)) {
            berhenti();
            return START_NOT_STICKY;
        }
        if (AKSI_TUNDA.equals(aksi)) {
            String idTunda = idAktif.endsWith("|tunda") ? idAktif : idAktif + "|tunda";
            AlarmScheduler.pasang(this, idTunda, System.currentTimeMillis() + TUNDA_MS, judulAktif, isiAktif, suaraAktif);
            berhenti();
            return START_NOT_STICKY;
        }
        buatSaluran(this);
        Notification n = bangunNotif(this, CH_ALARM, idAktif, judulAktif, isiAktif, suaraAktif, true, true, true);
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIF_ID, n);
        }
        ambilKunci();
        handler.removeCallbacks(otomatis);
        if (suaraAktif) {
            mulaiSuara();
            mulaiGetar();
            handler.postDelayed(otomatis, BATAS_BUNYI_MS);
        } else {
            getarSekali();
            handler.postDelayed(otomatis, BATAS_SENYAP_MS);
        }
        return START_NOT_STICKY;
    }

    private void ambilKunci() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && (kunci == null || !kunci.isHeld())) {
                kunci = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "remaind:alarm");
                kunci.acquire(BATAS_BUNYI_MS + 5000);
            }
        } catch (Exception ignored) {
        }
    }

    private void lepasKunci() {
        try {
            if (kunci != null && kunci.isHeld()) kunci.release();
        } catch (Exception ignored) {
        }
    }

    private void mulaiSuara() {
        try {
            selesaiSuara();
            AlarmNada.hentikanContoh();
            String khusus = AlarmStore.nadaUntuk(this, idAktif);
            String pilih = khusus.isEmpty() ? AlarmNada.dapatkan(this) : khusus;
            if (AlarmNada.hanyaGetar(pilih)) return; // hanya getar, tanpa suara
            Uri uri = AlarmNada.uri(this, pilih);
            pemutar = new MediaPlayer();
            pemutar.setAudioAttributes(AlarmNada.atributAlarm());
            pemutar.setDataSource(this, uri);
            pemutar.setLooping(!AlarmNada.sekali(pilih));
            pemutar.prepare();
            pemutar.start();
        } catch (Exception e) {
            selesaiSuara();
        }
    }

    private void selesaiSuara() {
        if (pemutar != null) {
            try {
                if (pemutar.isPlaying()) pemutar.stop();
            } catch (Exception ignored) {
            }
            pemutar.release();
            pemutar = null;
        }
    }

    @SuppressWarnings("deprecation")
    private void mulaiGetar() {
        try {
            getar = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (getar != null && getar.hasVibrator()) {
                long[] pola = {0, 800, 600};
                if (Build.VERSION.SDK_INT >= 26) {
                    getar.vibrate(VibrationEffect.createWaveform(pola, 0));
                } else {
                    getar.vibrate(pola, 0);
                }
            }
        } catch (Exception ignored) {
        }
    }

    @SuppressWarnings("deprecation")
    private void getarSekali() {
        try {
            getar = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (getar != null && getar.hasVibrator()) {
                if (Build.VERSION.SDK_INT >= 26) {
                    getar.vibrate(VibrationEffect.createOneShot(400, VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    getar.vibrate(400);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private void hentikanGetar() {
        try {
            if (getar != null) getar.cancel();
        } catch (Exception ignored) {
        }
    }

    /** Suara berhenti, tetapi pengingat tetap tampil sebagai notifikasi sampai pengguna menutupnya. */
    @SuppressWarnings("deprecation")
    private void senyapkan() {
        handler.removeCallbacks(otomatis);
        selesaiSuara();
        hentikanGetar();
        lepasKunci();
        try {
            stopForeground(false);
        } catch (Exception ignored) {
        }
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(NOTIF_ID, bangunNotif(this, CH_ALARM, idAktif, judulAktif, isiAktif, suaraAktif, false, true, false));
            }
        } catch (Exception ignored) {
        }
        Intent siaran = new Intent(SIARAN_SENYAP);
        siaran.setPackage(getPackageName());
        sendBroadcast(siaran);
        stopSelf();
    }

    /** Pengguna menekan Matikan/Selesai/Tunda: semuanya dihentikan dan notifikasi dihapus. */
    private void berhenti() {
        handler.removeCallbacks(otomatis);
        selesaiSuara();
        hentikanGetar();
        lepasKunci();
        stopForeground(true);
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(NOTIF_ID);
        } catch (Exception ignored) {
        }
        Intent siaran = new Intent(SIARAN_BERHENTI);
        siaran.setPackage(getPackageName());
        sendBroadcast(siaran);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(otomatis);
        selesaiSuara();
        hentikanGetar();
        lepasKunci();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // ---------- notifikasi ----------

    static void buatSaluran(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel senyap = new NotificationChannel(CH_ALARM, "Alarm (layar penuh)", NotificationManager.IMPORTANCE_HIGH);
        senyap.setSound(null, null);
        senyap.enableVibration(false);
        senyap.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(senyap);

        NotificationChannel sholat = new NotificationChannel(CH_SHOLAT, "Waktu sholat (layar penuh)", NotificationManager.IMPORTANCE_HIGH);
        sholat.setSound(null, null);
        sholat.enableVibration(false);
        sholat.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(sholat);

        Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        NotificationChannel cadangan = new NotificationChannel(CH_CADANGAN, "Alarm (cadangan)", NotificationManager.IMPORTANCE_HIGH);
        cadangan.setSound(uri, new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        cadangan.enableVibration(true);
        cadangan.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(cadangan);
    }

    private static Intent extras(Intent i, String id, String judul, String isi, boolean suara) {
        i.putExtra("id", id);
        i.putExtra("judul", judul);
        i.putExtra("isi", isi);
        i.putExtra("suara", suara);
        return i;
    }

    static Notification bangunNotif(Context c, String saluran, String id, String judul, String isi, boolean suara,
                                    boolean ongoing, boolean denganAksi, boolean layarPenuh) {
        AlarmTema t = AlarmTema.muat(c);
        boolean sholat = id != null && id.startsWith("sholat-");
        if (sholat) {
            if (CH_ALARM.equals(saluran)) saluran = CH_SHOLAT;
            t.bgA = 0xFF0B6B4F;
            t.teks = 0xFFFFFFFF;
            t.tb1 = 0xFFFFD23F;
        }
        boolean pulau = !sholat && t.pulau;
        Intent layar = extras(new Intent(c, pulau ? AlarmPulauActivity.class : AlarmActivity.class), id, judul, isi, suara);
        layar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent buka = PendingIntent.getActivity(c, 1, layar,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        String teksIsi = isi.isEmpty() ? "Waktunya sekarang" : isi;
        RemoteViews rv = new RemoteViews(c.getPackageName(), R.layout.notif_alarm);
        rv.setTextViewText(R.id.nt_judul, judul);
        rv.setTextViewText(R.id.nt_isi, teksIsi);
        rv.setTextColor(R.id.nt_judul, t.teks);
        rv.setTextColor(R.id.nt_isi, t.teks);
        rv.setInt(R.id.nt_root, "setBackgroundColor", t.bgA);
        if (pulau) {
            rv.setInt(R.id.nt_root, "setBackgroundResource", R.drawable.island_bg);
            rv.setTextColor(R.id.nt_judul, 0xFFFFFFFF);
            rv.setTextColor(R.id.nt_isi, 0xCCFFFFFF);
        }

        NotificationCompat.Builder b = new NotificationCompat.Builder(c, saluran)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(judul)
                .setContentText(teksIsi)
                .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
                .setCustomContentView(rv)
                .setCustomHeadsUpContentView(rv)
                .setColor(t.tb1)
                .setSubText(sholat ? "Waktu Sholat" : null)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(ongoing)
                .setOnlyAlertOnce(!layarPenuh)
                .setAutoCancel(false)
                .setContentIntent(buka);
        if (layarPenuh) b.setFullScreenIntent(buka, true);
        if (denganAksi) {
            Intent stop = extras(new Intent(c, AlarmService.class).setAction(AKSI_STOP), id, judul, isi, suara);
            Intent tunda = extras(new Intent(c, AlarmService.class).setAction(AKSI_TUNDA), id, judul, isi, suara);
            b.addAction(0, suara ? "Matikan" : "Selesai", PendingIntent.getService(c, 2, stop,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            if (!sholat) b.addAction(0, "Tunda 10 menit", PendingIntent.getService(c, 3, tunda,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        return b.build();
    }

    /** Dipakai jika layanan latar tidak boleh dimulai: notifikasi penting (bersuara alarm bila suara aktif). */
    static void notifCadangan(Context c, String id, String judul, String isi, boolean suara) {
        try {
            buatSaluran(c);
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify((int) (System.currentTimeMillis() % 100000) + 10,
                        bangunNotif(c, suara ? CH_CADANGAN : CH_ALARM, id, judul, isi, suara, false, false, true));
            }
        } catch (Exception ignored) {
        }
    }
}
