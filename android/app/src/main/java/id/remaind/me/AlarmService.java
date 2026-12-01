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

import androidx.core.app.NotificationCompat;

/**
 * Membunyikan alarm di saluran volume ALARM (bukan volume notifikasi),
 * berulang sampai dimatikan atau 3 menit berlalu.
 */
public class AlarmService extends Service {
    public static final String AKSI_BUNYI = "id.remaind.me.BUNYI";
    public static final String AKSI_STOP = "id.remaind.me.STOP";
    public static final String AKSI_TUNDA = "id.remaind.me.TUNDA";
    public static final String SIARAN_BERHENTI = "id.remaind.me.ALARM_BERHENTI";
    static final String CH_ALARM = "alarm_remaind";
    static final String CH_CADANGAN = "alarm_cadangan";
    static final int NOTIF_ID = 4242;
    static final long BATAS_BUNYI_MS = 3 * 60 * 1000L;
    static final long TUNDA_MS = 10 * 60 * 1000L;

    private MediaPlayer pemutar;
    private Vibrator getar;
    private PowerManager.WakeLock kunci;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable otomatisBerhenti = () -> berhenti();
    private String idAktif = "";
    private String judulAktif = "Pengingat";
    private String isiAktif = "";

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String aksi = intent == null ? null : intent.getAction();
        if (AKSI_STOP.equals(aksi)) {
            berhenti();
            return START_NOT_STICKY;
        }
        if (AKSI_TUNDA.equals(aksi)) {
            AlarmScheduler.pasang(this, idAktif + "|tunda", System.currentTimeMillis() + TUNDA_MS, judulAktif, isiAktif);
            berhenti();
            return START_NOT_STICKY;
        }
        if (intent != null) {
            idAktif = intent.getStringExtra("id") == null ? "" : intent.getStringExtra("id");
            judulAktif = intent.getStringExtra("judul") == null ? "Pengingat" : intent.getStringExtra("judul");
            isiAktif = intent.getStringExtra("isi") == null ? "" : intent.getStringExtra("isi");
        }
        buatSaluran(this);
        Notification n = bangunNotif(this, CH_ALARM, judulAktif, isiAktif, true);
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIF_ID, n);
        }
        ambilKunci();
        mulaiSuara();
        mulaiGetar();
        handler.removeCallbacks(otomatisBerhenti);
        handler.postDelayed(otomatisBerhenti, BATAS_BUNYI_MS);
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

    private void mulaiSuara() {
        try {
            selesaiSuara();
            Uri uri = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM);
            if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            pemutar = new MediaPlayer();
            pemutar.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
            pemutar.setDataSource(this, uri);
            pemutar.setLooping(true);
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

    private void berhenti() {
        handler.removeCallbacks(otomatisBerhenti);
        selesaiSuara();
        try {
            if (getar != null) getar.cancel();
        } catch (Exception ignored) {
        }
        try {
            if (kunci != null && kunci.isHeld()) kunci.release();
        } catch (Exception ignored) {
        }
        stopForeground(true);
        Intent siaran = new Intent(SIARAN_BERHENTI);
        siaran.setPackage(getPackageName());
        sendBroadcast(siaran);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(otomatisBerhenti);
        selesaiSuara();
        try {
            if (getar != null) getar.cancel();
        } catch (Exception ignored) {
        }
        try {
            if (kunci != null && kunci.isHeld()) kunci.release();
        } catch (Exception ignored) {
        }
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

    static Notification bangunNotif(Context c, String saluran, String judul, String isi, boolean denganAksi) {
        Intent layar = new Intent(c, AlarmActivity.class);
        layar.putExtra("judul", judul);
        layar.putExtra("isi", isi);
        layar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent buka = PendingIntent.getActivity(c, 1, layar,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, saluran)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(judul)
                .setContentText(isi.isEmpty() ? "Waktunya sekarang" : isi)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(denganAksi)
                .setAutoCancel(!denganAksi)
                .setFullScreenIntent(buka, true)
                .setContentIntent(buka);
        if (denganAksi) {
            Intent stop = new Intent(c, AlarmService.class).setAction(AKSI_STOP);
            Intent tunda = new Intent(c, AlarmService.class).setAction(AKSI_TUNDA);
            b.addAction(0, "Matikan", PendingIntent.getService(c, 2, stop,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            b.addAction(0, "Tunda 10 menit", PendingIntent.getService(c, 3, tunda,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        return b.build();
    }

    /** Dipakai jika layanan latar tidak boleh dimulai: notifikasi penting dengan suara alarm. */
    static void notifCadangan(Context c, String judul, String isi) {
        try {
            buatSaluran(c);
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify((int) (System.currentTimeMillis() % 100000) + 10, bangunNotif(c, CH_CADANGAN, judul, isi, false));
            }
        } catch (Exception ignored) {
        }
    }
}
