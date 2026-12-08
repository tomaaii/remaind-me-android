package id.remaind.me;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.content.ContextCompat;

/** Dipanggil sistem tepat pada waktu alarm. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent in) {
        RemaindWidget.perbaruiSemua(c);
        String id = in.getStringExtra("id");
        String judul = in.getStringExtra("judul");
        String isi = in.getStringExtra("isi");
        boolean suara = in.getBooleanExtra("suara", true);
        Intent s = new Intent(c, AlarmService.class);
        s.setAction(AlarmService.AKSI_BUNYI);
        s.putExtra("id", id == null ? "" : id);
        s.putExtra("judul", judul == null ? "Pengingat" : judul);
        s.putExtra("isi", isi == null ? "" : isi);
        s.putExtra("suara", suara);
        try {
            ContextCompat.startForegroundService(c, s);
        } catch (Exception e) {
            // Cadangan: notifikasi layar penuh dengan suara di saluran alarm
            AlarmService.notifCadangan(c, id == null ? "" : id, judul == null ? "Pengingat" : judul, isi == null ? "" : isi, suara);
        }
    }
}
