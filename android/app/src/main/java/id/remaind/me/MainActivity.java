package id.remaind.me;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RemaindAlarmPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
