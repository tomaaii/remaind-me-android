package id.remaind.me;

import android.os.Bundle;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        if (intent != null && "quran".equals(intent.getStringExtra("buka")) && getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().evaluateJavascript("(function(){try{var b=document.getElementById('qCard');if(b)b.click();}catch(e){}})()", null);
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RemaindAlarmPlugin.class);
        super.onCreate(savedInstanceState);

        // Tombol/gestur back: serahkan ke aplikasi (kembali ke halaman sebelumnya).
        // Bila aplikasi menjawab "false" (back kedua di beranda), baru keluar.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView wv = getBridge() != null ? getBridge().getWebView() : null;
                if (wv == null) { finish(); return; }
                wv.evaluateJavascript("(function(){try{return window.__rmBack?window.__rmBack():false}catch(e){return false}})()", v -> {
                    if (!"true".equals(v)) finish();
                });
            }
        });
    }
}
