package kz.kestesi.widget;

import java.util.Calendar;
import java.util.TimeZone;

/** Солнце и Луна — без интернета (алгоритм NOAA и синодический месяц). */
final class Astro {

    /** Восход и закат в мс (UTC) для календарного дня; NaN — полярный день/ночь. */
    static double[] sun(Calendar day, double lat, double lon) {
        return new double[]{event(day, lat, lon, true), event(day, lat, lon, false)};
    }

    private static double event(Calendar day, double lat, double lon, boolean rise) {
        int n = day.get(Calendar.DAY_OF_YEAR);
        double lngHour = lon / 15.0;
        double t = n + ((rise ? 6 : 18) - lngHour) / 24.0;
        double m = 0.9856 * t - 3.289;
        double l = norm(m + 1.916 * sin(m) + 0.020 * sin(2 * m) + 282.634);
        double ra = norm(Math.toDegrees(Math.atan(0.91764 * Math.tan(Math.toRadians(l)))));
        ra += Math.floor(l / 90) * 90 - Math.floor(ra / 90) * 90;
        ra /= 15.0;
        double sinDec = 0.39782 * sin(l);
        double cosDec = Math.cos(Math.asin(sinDec));
        double cosH = (cos(90.833) - sinDec * sin(lat)) / (cosDec * cos(lat));
        if (cosH > 1 || cosH < -1) return Double.NaN;
        double h = rise ? 360 - Math.toDegrees(Math.acos(cosH)) : Math.toDegrees(Math.acos(cosH));
        h /= 15.0;
        double tt = h + ra - 0.06571 * t - 6.622;
        double ut = ((tt - lngHour) % 24 + 24) % 24;
        Calendar u = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
        u.clear();
        u.set(day.get(Calendar.YEAR), day.get(Calendar.MONTH), day.get(Calendar.DAY_OF_MONTH));
        double ms = u.getTimeInMillis() + ut * 3_600_000.0;
        // при большой разнице поясов UT может «перескочить» на соседние сутки
        double local = ms + day.getTimeZone().getOffset((long) ms);
        double dayStart = u.getTimeInMillis();
        if (local < dayStart) ms += 86_400_000.0;
        if (local >= dayStart + 86_400_000.0) ms -= 86_400_000.0;
        return ms;
    }

    static final double SYNODIC = 29.530588853;
    private static final long NEW_MOON_2000 = 947182440000L; // 2000-01-06 18:14 UTC

    /** Возраст Луны в днях (0 — новолуние, ~14.77 — полнолуние). */
    static double moonAge(long ms) {
        double d = (ms - NEW_MOON_2000) / 86_400_000.0;
        return ((d % SYNODIC) + SYNODIC) % SYNODIC;
    }

    static double illumination(double age) { return (1 - Math.cos(2 * Math.PI * age / SYNODIC)) / 2; }

    static String phaseName(double age) {
        String[] n = {"Новолуние", "Растущий серп", "Первая четверть", "Растущая луна", "Полнолуние",
                "Убывающая луна", "Последняя четверть", "Убывающий серп", "Новолуние"};
        return n[(int) Math.floor((age / SYNODIC) * 8 + 0.5) % 9];
    }

    private static double sin(double deg) { return Math.sin(Math.toRadians(deg)); }
    private static double cos(double deg) { return Math.cos(Math.toRadians(deg)); }
    private static double norm(double d) { return ((d % 360) + 360) % 360; }

    private Astro() {}
}
