package kz.kestesi.widget;

import java.util.Calendar;

/**
 * Расписание 9«А» и вся логика «что показать сейчас».
 * Чистая Java, без Android — чтобы легко менять и проверять.
 */
final class Schedule {

    static final String CLASS_NAME = "9«А»";

    // ── Звонки ──────────────────────────────────────────────────
    /** Понедельник: 1-й урок — 30 минут. */
    static final String[][] TIMES_MON = {
        {"13:40", "14:10"},
        {"14:15", "14:55"},
        {"15:05", "15:45"},
        {"15:50", "16:30"},
        {"16:40", "17:20"},
        {"17:25", "18:05"},
        {"18:10", "18:50"},
    };

    /** Вторник–пятница: все уроки по 40 минут. */
    static final String[][] TIMES_STD = {
        {"13:40", "14:20"},
        {"14:25", "15:05"},
        {"15:15", "15:55"},
        {"16:00", "16:40"},
        {"16:50", "17:30"},
        {"17:35", "18:15"},
        {"18:20", "19:00"},
    };

    // ── Дни (индекс = Calendar.DAY_OF_WEEK, 1 = воскресенье) ────
    static final String[] DAY_NAMES = {
        "", "Жексенбі", "Дүйсенбі", "Сейсенбі", "Сәрсенбі", "Бейсенбі", "Жұма", "Сенбі"
    };

    static final String[][] LESSONS = new String[8][];
    static {
        LESSONS[Calendar.MONDAY] = new String[]{
            "Сынып сағаты", "Орыс тілі", "Химия", "Шетел тілі",
            "Алгебра", "Биология", "Жеке қауіпсіздік"};
        LESSONS[Calendar.TUESDAY] = new String[]{
            "Қазақстан тарихы", "Орыс тілі", "Физика", "Қазақ тілі",
            "Химия", "Еңбек", "Құқық"};
        LESSONS[Calendar.WEDNESDAY] = new String[]{
            "Дүниежүзі тарихы", "Әдебиет", "Дене шынықтыру", "Информатика",
            "География", "Алгебра"};
        LESSONS[Calendar.THURSDAY] = new String[]{
            "Қазақстан тарихы", "Орыс тілі", "Геометрия", "Шетел тілі",
            "Қазақ тілі", "Дене шынықтыру", "Заң мен тәртіп"};
        LESSONS[Calendar.FRIDAY] = new String[]{
            "Биология", "Шетел тілі", "Әдебиет", "Физика",
            "Алгебра", "Спорттық ойын"};
    }

    static final int MAX_ROWS = 7;

    static String[][] times(int dow) {
        return dow == Calendar.MONDAY ? TIMES_MON : TIMES_STD;
    }

    static boolean isSchoolDay(int dow) {
        return LESSONS[dow] != null;
    }

    static int toMin(String hhmm) {
        int c = hhmm.indexOf(':');
        return Integer.parseInt(hhmm.substring(0, c)) * 60 + Integer.parseInt(hhmm.substring(c + 1));
    }

    // ── Состояние для отрисовки ─────────────────────────────────
    static final int PAST = 0, NOW = 1, NEXT = 2, FUTURE = 3;

    static final class Row {
        int n, state;
        String time, subject;
    }

    static final class State {
        int dow, offset;              // какой день показываем и через сколько дней
        String header, big;
        String small;                 // обычный текст или null, если идёт отсчёт
        String countdownFormat;       // «аяқталуына %s қалды»
        long countdownTarget;         // момент, к которому идёт отсчёт (ms)
        boolean accent;               // янтарный (идёт урок) или голубой
        int progress = -1;            // 0..1000, -1 — нет урока
        int cur = -1, nxt = -1;       // индекс текущего / следующего урока
        int done;                     // сколько уроков уже прошло (или идёт)
        int dayProgress;              // прогресс учебного дня 0..1000
        String dayStart, dayEnd;      // «13:40», «19:00»
        Row[] rows;
        long nextUpdate;              // когда перерисовать виджет (ms)
    }

    static State compute(Calendar now) {
        long nowMs = now.getTimeInMillis();
        Calendar dayStart = (Calendar) now.clone();
        dayStart.set(Calendar.HOUR_OF_DAY, 0);
        dayStart.set(Calendar.MINUTE, 0);
        dayStart.set(Calendar.SECOND, 0);
        dayStart.set(Calendar.MILLISECOND, 0);

        double nowMin = now.get(Calendar.HOUR_OF_DAY) * 60
                + now.get(Calendar.MINUTE)
                + now.get(Calendar.SECOND) / 60.0;

        // Сегодня, если уроки ещё не закончились; иначе — ближайший учебный день
        int today = now.get(Calendar.DAY_OF_WEEK);
        int dow = -1, offset = -1;
        if (isSchoolDay(today)) {
            String[][] t = times(today);
            if (nowMin < toMin(t[LESSONS[today].length - 1][1])) {
                dow = today;
                offset = 0;
            }
        }
        if (offset < 0) {
            for (int i = 1; i <= 7; i++) {
                int d = (today - 1 + i) % 7 + 1;
                if (isSchoolDay(d)) { dow = d; offset = i; break; }
            }
        }

        String[] lessons = LESSONS[dow];
        String[][] t = times(dow);

        State st = new State();
        st.dow = dow;
        st.offset = offset;
        if (offset == 0) st.header = "Бүгін · " + DAY_NAMES[dow];
        else if (offset == 1) st.header = "Ертең · " + DAY_NAMES[dow];
        else st.header = DAY_NAMES[dow];

        int cur = -1, nxt = -1;
        st.rows = new Row[lessons.length];
        for (int i = 0; i < lessons.length; i++) {
            int s = toMin(t[i][0]), e = toMin(t[i][1]);
            Row r = new Row();
            r.n = i + 1;
            r.subject = lessons[i];
            r.time = t[i][0] + "–" + t[i][1];
            r.state = FUTURE;
            if (offset == 0) {
                if (nowMin >= e) r.state = PAST;
                else if (nowMin >= s) { r.state = NOW; cur = i; }
                else if (nxt < 0) { r.state = NEXT; nxt = i; }
            } else if (i == 0) {
                r.state = NEXT;
                nxt = 0;
            }
            st.rows[i] = r;
        }

        int firstStart = toMin(t[0][0]);
        int lastEnd = toMin(t[lessons.length - 1][1]);
        st.cur = cur;
        st.nxt = nxt;
        st.dayStart = t[0][0];
        st.dayEnd = t[lessons.length - 1][1];
        if (offset == 0) {
            int d = 0;
            for (Row r : st.rows) if (r.state == PAST || r.state == NOW) d++;
            st.done = d;
            st.dayProgress = (int) Math.round(Math.max(0, Math.min(1, (nowMin - firstStart) / (lastEnd - firstStart))) * 1000);
        }
        if (offset > 0) {
            st.big = lessons[0];
            st.small = "бірінші сабақ · " + t[0][0];
        } else if (cur >= 0) {
            int s = toMin(t[cur][0]), e = toMin(t[cur][1]);
            st.big = lessons[cur];
            st.countdownFormat = "аяқталуына %s қалды";
            st.countdownTarget = at(dayStart, 0, e);
            st.accent = true;
            st.progress = (int) Math.round((nowMin - s) / (e - s) * 1000);
        } else if (nxt == 0) {
            st.big = lessons[0];
            if (firstStart - nowMin > 60) {
                st.small = "басталуы " + t[0][0];
            } else {
                st.countdownFormat = "басталуына %s қалды";
                st.countdownTarget = at(dayStart, 0, firstStart);
            }
        } else {
            st.big = "Үзіліс";
            st.countdownFormat = lessons[nxt] + " · %s қалды";
            st.countdownTarget = at(dayStart, 0, toMin(t[nxt][0]));
        }

        // Ближайший момент, когда картинка должна поменяться
        long next = at(dayStart, 1, 0);                       // полночь: «Ертең» → «Бүгін»
        next = earliest(next, at(dayStart, offset, firstStart - 60), nowMs);
        if (offset == 0) {
            for (String[] p : t) {
                next = earliest(next, at(dayStart, 0, toMin(p[0])), nowMs);
                next = earliest(next, at(dayStart, 0, toMin(p[1])), nowMs);
            }
        }
        if (cur >= 0) next = earliest(next, nowMs + 5 * 60_000L, nowMs); // полоска прогресса
        st.nextUpdate = next;
        return st;
    }

    /** Следующий учебный день строго после сегодняшнего (для виджета «Ертең»). */
    static State nextDay(Calendar now) {
        Calendar c = (Calendar) now.clone();
        c.set(Calendar.HOUR_OF_DAY, 23);
        c.set(Calendar.MINUTE, 59);
        c.set(Calendar.SECOND, 59);
        return compute(c);
    }

    /** Короткое название предмета для недельной сетки. */
    static String shortName(String s) {
        switch (s) {
            case "Сынып сағаты": return "Сынып";
            case "Орыс тілі": return "Орыс т.";
            case "Шетел тілі": return "Шетел т.";
            case "Қазақ тілі": return "Қазақ т.";
            case "Қазақстан тарихы": return "Қаз.тар.";
            case "Дүниежүзі тарихы": return "Д.тарих";
            case "Жеке қауіпсіздік": return "Ж.қауіпс.";
            case "Дене шынықтыру": return "Дене";
            case "Информатика": return "Инф.";
            case "География": return "Геогр.";
            case "Геометрия": return "Геом.";
            case "Биология": return "Биол.";
            case "Заң мен тәртіп": return "Заң";
            case "Спорттық ойын": return "Спорт";
            case "Әдебиет": return "Әдеб.";
            default: return s;
        }
    }

    static final String[] DAY_SHORT = {"", "Жс", "Дс", "Сс", "Ср", "Бс", "Жм", "Сб"};

    private static long at(Calendar dayStart, int addDays, int minuteOfDay) {
        Calendar c = (Calendar) dayStart.clone();
        c.add(Calendar.DAY_OF_YEAR, addDays);
        c.add(Calendar.MINUTE, minuteOfDay);
        return c.getTimeInMillis();
    }

    private static long earliest(long best, long candidate, long nowMs) {
        return (candidate > nowMs + 1000 && candidate < best) ? candidate : best;
    }

    private Schedule() {}
}
