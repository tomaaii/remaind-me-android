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
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextClock;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

/** Layar penuh yang tampil di atas layar kunci saat pengingat tiba. Warna mengikuti pilihan pengguna. */
public class AlarmActivity extends Activity {
    private TextView judulView;
    private TextView isiView;
    private Button tombolUtama, tombolTunda;
    private TextView chipView;
    private boolean sholatMode = false;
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
        try {
            getWindow().setStatusBarColor(t.bgA);
            getWindow().setNavigationBarColor(t.gradasi ? t.bgB : t.bgA);
        } catch (Exception ignored) {
        }

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(24), dp(40), dp(24), dp(32));
        if (t.gradasi) {
            root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{t.bgA, t.bgB}));
        } else {
            root.setBackgroundColor(t.bgA);
        }

        View atas = new View(this);
        root.addView(atas, new LinearLayout.LayoutParams(1, 0, 1f));

        TextView chip = new TextView(this);
        chipView = chip;
        chip.setText("PENGINGAT");
        chip.setTextColor(t.teks);
        chip.setTextSize(12);
        chip.setTypeface(Typeface.DEFAULT_BOLD);
        chip.setLetterSpacing(0.12f);
        chip.setPadding(dp(14), dp(5), dp(14), dp(5));
        GradientDrawable garis = new GradientDrawable();
        garis.setColor(0x00000000);
        garis.setStroke(dp(2), t.teks);
        garis.setCornerRadius(dp(99));
        chip.setBackground(garis);
        root.addView(chip, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        TextClock jam = new TextClock(this);
        jam.setFormat24Hour("HH:mm");
        jam.setFormat12Hour("HH:mm");
        jam.setTextColor(t.teks);
        jam.setTextSize(88);
        jam.setTypeface(Typeface.DEFAULT_BOLD);
        jam.setGravity(Gravity.CENTER);
        jam.setPadding(0, dp(12), 0, dp(4));
        root.addView(jam);

        judulView = new TextView(this);
        judulView.setTextColor(t.teks);
        judulView.setTextSize(28);
        judulView.setTypeface(Typeface.DEFAULT_BOLD);
        judulView.setGravity(Gravity.CENTER);
        judulView.setPadding(0, dp(8), 0, dp(6));
        root.addView(judulView);

        isiView = new TextView(this);
        isiView.setTextColor(t.teks);
        isiView.setAlpha(0.85f);
        isiView.setTextSize(18);
        isiView.setGravity(Gravity.CENTER);
        root.addView(isiView);

        View tengah = new View(this);
        root.addView(tengah, new LinearLayout.LayoutParams(1, 0, 1f));

        tombolUtama = tombol("Matikan", t.tb1, t.teks, v -> kirim(AlarmService.AKSI_STOP));
        root.addView(tombolUtama);
        tombolTunda = tombol("Tunda 10 menit", t.tb2, t.teks, v -> kirim(AlarmService.AKSI_TUNDA));
        root.addView(tombolTunda);
        setContentView(root);
        tampil(getIntent());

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

    /** Tampilan khusus waktu sholat (hijau, tanpa tombol tunda) atau kembali ke tema pengingat. */
    private void gayaSholat(boolean sh) {
        sholatMode = sh;
        AlarmTema t = AlarmTema.muat(this);
        int a = t.bgA, b2 = t.bgB, tk = t.teks, b1 = t.tb1;
        boolean grad = t.gradasi;
        if (sh) { a = 0xFF0B6B4F; b2 = 0xFF063D2E; tk = 0xFFFFFFFF; b1 = 0xFFFFD23F; grad = true; }
        View root = (View) judulView.getParent();
        if (grad) root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{a, b2}));
        else root.setBackgroundColor(a);
        try { getWindow().setStatusBarColor(a); getWindow().setNavigationBarColor(grad ? b2 : a); } catch (Exception ignored) { }
        chipView.setText(sh ? "WAKTU SHOLAT" : "PENGINGAT");
        chipView.setTextColor(tk);
        GradientDrawable g = new GradientDrawable();
        g.setColor(0x00000000); g.setStroke(dp(2), tk); g.setCornerRadius(dp(99));
        chipView.setBackground(g);
        judulView.setTextColor(tk); isiView.setTextColor(tk);
        judulView.setTextSize(sh ? 40 : 28); isiView.setTextSize(sh ? 22 : 18);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(b1); bg.setStroke(dp(3), tk); bg.setCornerRadius(dp(20));
        tombolUtama.setBackground(bg); tombolUtama.setTextColor(AlarmTema.kontras(b1));
        tombolTunda.setVisibility(sh ? View.GONE : View.VISIBLE);
    }

    private Button tombol(String teks, int warna, int garisWarna, View.OnClickListener klik) {
        Button t = new Button(this);
        t.setText(teks);
        t.setAllCaps(false);
        t.setTextSize(20);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setTextColor(AlarmTema.kontras(warna));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(warna);
        bg.setStroke(dp(3), garisWarna);
        bg.setCornerRadius(dp(20));
        t.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(64));
        lp.setMargins(0, dp(8), 0, dp(8));
        t.setLayoutParams(lp);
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
        isiView.setText(s == null ? "" : s);
        tombolUtama.setText(suara ? "Matikan" : "Selesai");
        boolean sh = idAktif.startsWith("sholat-");
        if (sh != sholatMode || sh) gayaSholat(sh);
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

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density);
    }
}
