package id.remaind.me;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

/** Layar penuh yang tampil di atas layar kunci saat alarm berbunyi. */
public class AlarmActivity extends Activity {
    private TextView judulView;
    private TextView isiView;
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

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(dp(28), dp(28), dp(28), dp(28));
        root.setBackgroundColor(Color.parseColor("#0B2E3A"));

        TextView ikon = new TextView(this);
        ikon.setText("⏰");
        ikon.setTextSize(64);
        ikon.setGravity(Gravity.CENTER);
        root.addView(ikon);

        judulView = new TextView(this);
        judulView.setTextColor(Color.WHITE);
        judulView.setTextSize(30);
        judulView.setTypeface(Typeface.DEFAULT_BOLD);
        judulView.setGravity(Gravity.CENTER);
        judulView.setPadding(0, dp(16), 0, dp(8));
        root.addView(judulView);

        isiView = new TextView(this);
        isiView.setTextColor(Color.parseColor("#B8D4DC"));
        isiView.setTextSize(18);
        isiView.setGravity(Gravity.CENTER);
        isiView.setPadding(0, 0, 0, dp(40));
        root.addView(isiView);

        root.addView(tombol("Matikan", "#FF5A5F", Color.WHITE, v -> kirim(AlarmService.AKSI_STOP)));
        root.addView(tombol("Tunda 10 menit", "#1F5666", Color.WHITE, v -> kirim(AlarmService.AKSI_TUNDA)));
        setContentView(root);
        tampil(getIntent());

        penerima = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) {
                finish();
            }
        };
        ContextCompat.registerReceiver(this, penerima, new IntentFilter(AlarmService.SIARAN_BERHENTI),
                ContextCompat.RECEIVER_NOT_EXPORTED);
    }

    private Button tombol(String teks, String warna, int warnaTeks, View.OnClickListener klik) {
        Button t = new Button(this);
        t.setText(teks);
        t.setAllCaps(false);
        t.setTextSize(20);
        t.setTextColor(warnaTeks);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(warna));
        bg.setCornerRadius(dp(32));
        t.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(64));
        lp.setMargins(0, dp(8), 0, dp(8));
        t.setLayoutParams(lp);
        t.setOnClickListener(klik);
        return t;
    }

    private void kirim(String aksi) {
        startService(new Intent(this, AlarmService.class).setAction(aksi));
        finish();
    }

    private void tampil(Intent i) {
        String j = i == null ? null : i.getStringExtra("judul");
        String s = i == null ? null : i.getStringExtra("isi");
        judulView.setText(j == null ? "Pengingat" : j);
        isiView.setText(s == null ? "" : s);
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
