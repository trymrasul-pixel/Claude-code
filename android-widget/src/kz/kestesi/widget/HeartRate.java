package kz.kestesi.widget;

import android.content.Context;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.HealthConnectException;
import android.health.connect.datatypes.HeartRateRecord;
import android.os.OutcomeReceiver;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/** Последний пульс из Health Connect (встроен в Android 14+). Часы пишут туда через своё приложение. */
final class HeartRate {

    static void read(final Context c) throws Exception {
        HealthConnectManager hc = c.getSystemService(HealthConnectManager.class);
        if (hc == null) return;
        Instant end = Instant.now(), start = end.minusSeconds(48 * 3600);
        ReadRecordsRequestUsingFilters<HeartRateRecord> req = new ReadRecordsRequestUsingFilters.Builder<>(HeartRateRecord.class)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                .setAscending(false).setPageSize(10).build();
        final CountDownLatch latch = new CountDownLatch(1);
        hc.readRecords(req, Executors.newSingleThreadExecutor(),
                new OutcomeReceiver<ReadRecordsResponse<HeartRateRecord>, HealthConnectException>() {
                    @Override public void onResult(ReadRecordsResponse<HeartRateRecord> r) {
                        long bestT = 0; long bpm = 0;
                        for (HeartRateRecord rec : r.getRecords()) {
                            List<HeartRateRecord.HeartRateSample> ss = rec.getSamples();
                            for (HeartRateRecord.HeartRateSample x : ss) {
                                long t = x.getTime().toEpochMilli();
                                if (t > bestT) { bestT = t; bpm = x.getBeatsPerMinute(); }
                            }
                        }
                        if (bestT > 0) new Store(c).put("hr.bpm", (int) bpm).put("hr.time", bestT).put("hr.src", "hc");
                        latch.countDown();
                    }
                    @Override public void onError(HealthConnectException e) { latch.countDown(); }
                });
        latch.await(6, TimeUnit.SECONDS);
    }

    private HeartRate() {}
}
