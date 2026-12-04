package kz.kestesi.widget;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

import java.util.Set;

/** Фоновая загрузка данных (каждые 30 минут при наличии интернета) — только для виджетов на экране. */
public class NetJob extends JobService {
    private static final int PERIODIC = 41, NOW = 42;

    static void schedule(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null) return;
        Set<String> needs = Cards.netNeeds(c);
        if (needs.isEmpty()) { js.cancel(PERIODIC); return; }
        if (js.getPendingJob(PERIODIC) == null) {
            js.schedule(new JobInfo.Builder(PERIODIC, new ComponentName(c, NetJob.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPeriodic(30 * 60_000L)
                    .setPersisted(false)
                    .build());
        }
    }

    static void runNow(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null || Cards.netNeeds(c).isEmpty()) return;
        js.schedule(new JobInfo.Builder(NOW, new ComponentName(c, NetJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setOverrideDeadline(5_000)
                .build());
    }

    @Override
    public boolean onStartJob(final JobParameters params) {
        new Thread(new Runnable() {
            @Override public void run() {
                Net.refresh(NetJob.this, Cards.netNeeds(NetJob.this));
                Cards.updateAll(NetJob.this);
                jobFinished(params, false);
            }
        }).start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) { return true; }
}
