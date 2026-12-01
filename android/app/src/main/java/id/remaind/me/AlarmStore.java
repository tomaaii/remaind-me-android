package id.remaind.me;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;

/** Menyimpan daftar alarm terakhir agar bisa dipasang ulang setelah HP restart. */
public class AlarmStore {
    private static final String PREF = "remaind_alarm";
    private static final String KEY = "daftar";

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
    }

    public static JSONArray baca(Context c) {
        try {
            return new JSONArray(sp(c).getString(KEY, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    public static void simpan(Context c, JSONArray daftar) {
        sp(c).edit().putString(KEY, daftar.toString()).apply();
    }
}
