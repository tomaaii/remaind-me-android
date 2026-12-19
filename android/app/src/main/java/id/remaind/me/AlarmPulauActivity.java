package id.remaind.me;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.view.animation.OvershootInterpolator;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextClock;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

/**
 * Pop-up pengingat bergaya "pulau" (mirip Dynamic Island): kapsul hitam di bagian atas layar
 * yang membesar dengan animasi memantul, berisi judul, jam, serta tombol Tunda dan Matikan.
 */
public class AlarmPulauActivity extends Activity {
    private TextView judulView, isiView;
    private Button tombolUtama;
    private LinearLayout pulau;
    private String idAktif = "";
    private boolean suara = true;
    private BroadcastReceiver penerima;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        AlarmTema t = AlarmTema.muat(this);

        FrameLayout akar = new FrameLayout(this);
        akar.setBackgroundColor(0x00000000);

        pulau = new LinearLayout(this);
        pulau.setOrientation(LinearLayout.VERTICAL);
        pulau.setPadding(dp(16), dp(14), dp(16), dp(14));
        GradientDrawable kapsul = new GradientDrawable();
        kapsul.setColor(0xFF000000);
        kapsul.setCornerRadius(dp(34));
        pulau.setBackground(kapsul);
        pulau.setElevation(dp(12));

        // Baris atas: ikon, judul/isi, jam
        LinearLayout baris = new LinearLayout(this);
        baris.setOrientation(LinearLayout.HORIZONTAL);
        baris.setGravity(Gravity.CENTER_VERTICAL);

        TextView ikon = new TextView(this);
        ikon.setText("\u23F0");
        ikon.setTextSize(20);
        ikon.setGravity(Gravity.CENTER);
        GradientDrawable lingkaran = new GradientDrawable();
        lingkaran.setShape(GradientDrawable.OVAL);
        lingkaran.setColor(t.tb1);
        ikon.setBackground(lingkaran);
        baris.addView(ikon, new LinearLayout.LayoutParams(dp(44), dp(44)));

        LinearLayout teks = new LinearLayout(this);
        teks.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams lpT = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        lpT.setMargins(dp(12), 0, dp(8), 0);
        judulView = new TextView(this);
        judulView.setTextColor(0xFFFFFFFF);
        judulView.setTextSize(17);
        judulView.setTypeface(Typeface.DEFAULT_BOLD);
        judulView.setMaxLines(2);
        judulView.setEllipsize(android.text.TextUtils.TruncateAt.END);
        isiView = new TextView(this);
        isiView.setTextColor(0xB3FFFFFF);
        isiView.setTextSize(14);
        isiView.setMaxLines(2);
        isiView.setEllipsize(android.text.TextUtils.TruncateAt.END);
        teks.addView(judulView);
        teks.addView(isiView);
        baris.addView(teks, lpT);

        TextClock jam = new TextClock(this);
        jam.setFormat24Hour("HH:mm");
        jam.setFormat12Hour("HH:mm");
        jam.setTextColor(0xFFFFFFFF);
        jam.setTextSize(16);
        jam.setTypeface(Typeface.DEFAULT_BOLD);
        baris.addView(jam);
        pulau.addView(baris);

        LinearLayout aksi = new LinearLayout(this);
        aksi.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams lpA = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lpA.topMargin = dp(12);
        Button tunda = tombol("Tunda", 0xFF2C2C2E, 0xFFFFFFFF, v -> kirim(AlarmService.AKSI_TUNDA));
        tombolUtama = tombol("Matikan", t.tb1, AlarmTema.kontras(t.tb1), v -> kirim(AlarmService.AKSI_STOP));
        LinearLayout.LayoutParams lpB1 = new LinearLayout.LayoutParams(0, dp(48), 1f);
        lpB1.setMargins(0, 0, dp(6), 0);
        LinearLayout.LayoutParams lpB2 = new LinearLayout.LayoutParams(0, dp(48), 1f);
        lpB2.setMargins(dp(6), 0, 0, 0);
        aksi.addView(tunda, lpB1);
        aksi.addView(tombolUtama, lpB2);
        pulau.addView(aksi, lpA);

        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.TOP);
        lp.setMargins(dp(12), tinggiStatus() + dp(6), dp(12), 0);
        akar.addView(pulau, lp);
        setContentView(akar);
        tampil(getIntent());

        // Animasi: kapsul kecil di tengah atas lalu membesar memantul
        pulau.setAlpha(0f);
        pulau.post(() -> {
            pulau.setPivotX(pulau.getWidth() / 2f);
            pulau.setPivotY(0f);
            pulau.setScaleX(0.3f);
            pulau.setScaleY(0.25f);
            pulau.setTranslationY(-dp(18));
            pulau.animate().alpha(1f).scaleX(1f).scaleY(1f).translationY(0f)
                    .setDuration(520).setInterpolator(new OvershootInterpolator(1.1f)).start();
            akar.animate().setDuration(300).start();
            akar.setBackgroundColor(0x55000000);
        });

        penerima = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) {
                if (AlarmService.SIARAN_SENYAP.equals(i.getAction())) {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    finish();
                }
            }
        };
        IntentFilter f = new IntentFilter(AlarmService.SIARAN_BERHENTI);
        f.addAction(AlarmService.SIARAN_SENYAP);
        ContextCompat.registerReceiver(this, penerima, f, ContextCompat.RECEIVER_NOT_EXPORTED);
    }

    private Button tombol(String teks, int warna, int warnaTeks, View.OnClickListener klik) {
        Button t = new Button(this);
        t.setText(teks);
        t.setAllCaps(false);
        t.setTextSize(16);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setTextColor(warnaTeks);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(warna);
        bg.setCornerRadius(dp(24));
        t.setBackground(bg);
        t.setOnClickListener(klik);
        return t;
    }

    private void kirim(String aksi) {
        Intent i = new Intent(this, AlarmService.class).setAction(aksi);
        i.putExtra("id", idAktif);
        i.putExtra("judul", judulView.getText().toString());
        i.putExtra("isi", isiView.getText().toString());
        i.putExtra("suara", suara);
        startService(i);
        finish();
    }

    private void tampil(Intent i) {
        String j = i == null ? null : i.getStringExtra("judul");
        String s = i == null ? null : i.getStringExtra("isi");
        String id = i == null ? null : i.getStringExtra("id");
        suara = i == null || i.getBooleanExtra("suara", true);
        idAktif = id == null ? "" : id;
        judulView.setText(j == null ? "Pengingat" : j);
        isiView.setText(s == null || s.isEmpty() ? "Waktunya sekarang" : s);
        tombolUtama.setText(suara ? "Matikan" : "Selesai");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        tampil(intent);
    }

    @Override
    protected void onDestroy() {
        if (penerima != null) unregisterReceiver(penerima);
        super.onDestroy();
    }

    private int tinggiStatus() {
        int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
        return id > 0 ? getResources().getDimensionPixelSize(id) : dp(24);
    }

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density);
    }
}
