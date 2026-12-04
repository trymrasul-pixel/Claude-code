package kz.kestesi.widget;

import android.content.res.Resources;
import android.text.Layout;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

/**
 * Примерка виджета к его настоящему размеру. Разметку разворачиваем у себя, меряем
 * и смотрим, не вылезает ли что-нибудь: за край, обрезано по высоте, сжато в ноль,
 * или главная цифра оборвана многоточием.
 */
final class Fit {

    /** Сколько проблем у главного текста (значение, часы, клетки) и у всего остального. */
    static final class Report {
        int primary, rest;
        StringBuilder log;
        boolean ok() { return primary == 0 && rest == 0; }
        @Override public String toString() { return "P" + primary + " R" + rest + (log != null ? " " + log : ""); }
    }

    static Report check(View root, int w, int h, boolean withLog) {
        Report r = new Report();
        if (withLog) r.log = new StringBuilder();
        wake(root);
        root.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        root.layout(0, 0, w, h);
        float d = root.getResources().getDisplayMetrics().density;
        walk(root, 0, 0, new int[]{0, 0, w, h}, d, r);
        return r;
    }

    /** Часы вне экрана пусты — просим их показать время, чтобы примерка учла его ширину. */
    static void wake(View v) {
        if (v instanceof android.widget.TextClock) {
            android.widget.TextClock t = (android.widget.TextClock) v;
            try {
                boolean h24 = android.text.format.DateFormat.is24HourFormat(v.getContext());
                CharSequence f = h24 ? t.getFormat24Hour() : t.getFormat12Hour();
                String fs = f == null ? "HH:mm" : f.toString();
                String txt = new java.text.SimpleDateFormat(fs, java.util.Locale.getDefault()).format(new java.util.Date());
                // время меняется каждую минуту: меряем по самому широкому «00:00»
                if (!fs.contains("E") && !fs.contains("M") && !fs.contains("d")) txt = txt.replaceAll("\\d", "0");
                if (txt.startsWith("0:")) txt = "0" + txt;
                t.setText(txt);
            } catch (Exception ignored) {}
        }
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) wake(((ViewGroup) v).getChildAt(i));
    }

    /** clip — видимая область, которую оставляют родители (с учётом их внутренних полей). */
    private static void walk(View v, int x, int y, int[] clip, float d, Report r) {
        if (v.getVisibility() != View.VISIBLE) return;
        String name = name(v);
        if (name.equals("bg") || name.equals("photo") || name.equals("scrim")) return;
        int left = x + v.getLeft(), top = y + v.getTop();
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            int[] c = clip;
            if (g.getClipChildren() || g.getClipToPadding()) {
                boolean pad = g.getClipToPadding();
                c = new int[]{
                    Math.max(clip[0], left + (pad ? g.getPaddingLeft() : 0)),
                    Math.max(clip[1], top + (pad ? g.getPaddingTop() : 0)),
                    Math.min(clip[2], left + g.getWidth() - (pad ? g.getPaddingRight() : 0)),
                    Math.min(clip[3], top + g.getHeight() - (pad ? g.getPaddingBottom() : 0))};
            }
            for (int i = 0; i < g.getChildCount(); i++) walk(g.getChildAt(i), left, top, c, d, r);
            return;
        }
        int right = left + v.getWidth(), bottom = top + v.getHeight();
        boolean primary = isPrimary(name);
        boolean row = name.length() >= 3 && (name.startsWith("rt") || name.startsWith("rr") || name.startsWith("rm")) && Character.isDigit(name.charAt(2));
        if (v.getWidth() == 0 && v.getHeight() == 0) return;
        // обрезано родителем (вылезло за край или в его внутренние поля)
        int contentBottom = bottom, contentRight = right;
        if (v instanceof TextView && v.getBackground() == null) {
            TextView t0 = (TextView) v;
            contentBottom = bottom - t0.getCompoundPaddingBottom() + Math.round(1 * d);
            contentRight = right - t0.getCompoundPaddingRight();
        }
        if (contentBottom > clip[3] + 1 * d) { bad(r, primary && !row, name, "срезан снизу"); return; }
        if (contentRight > clip[2] + 1 * d) { bad(r, primary, name, "срезан справа"); return; }
        if (!(v instanceof TextView)) return;
        TextView t = (TextView) v;
        CharSequence s = t.getText();
        if (s == null || s.length() == 0) return;
        float want = Math.min(10 * d, t.getPaint().measureText(s, 0, Math.min(s.length(), 3)));
        int innerW = v.getWidth() - t.getCompoundPaddingLeft() - t.getCompoundPaddingRight();
        if (v.getHeight() < 6 * d) { bad(r, primary && !row, name, "сжат по высоте"); return; }
        if (innerW + 1 < want) { bad(r, primary, name, "сжат"); return; }
        Layout l = t.getLayout();
        if (l == null) return;
        int lines = Math.min(l.getLineCount(), Math.max(1, t.getMaxLines()));
        int availH = t.getHeight() - t.getCompoundPaddingTop() - t.getCompoundPaddingBottom();
        if (l.getLineTop(lines) > availH + (primary ? 0.5f : 2) * d) { bad(r, primary && !row, name, "по высоте"); return; }
        boolean longText = (name.equals("value") || name.equals("cbig")) && s.length() > 14;
        // время, клетки, кнопки калькулятора, короткие значения — только в одну строку
        if (primary && !row && !longText && l.getLineCount() > 1) { bad(r, true, name, "перенос"); return; }
        int availW = t.getWidth() - t.getCompoundPaddingLeft() - t.getCompoundPaddingRight();
        boolean ellipsized = l.getEllipsisCount(lines - 1) > 0;
        // часы соседних городов не должны слипаться
        if (name.startsWith("wc") && v.getParent() instanceof View
                && ((View) v.getParent()).getWidth() - l.getLineWidth(0) < 10 * d) { bad(r, true, name, "тесно"); return; }
        if (!ellipsized && l.getLineWidth(0) > availW + 2 * d && t.getMaxLines() <= 1) { bad(r, primary, name, "по ширине"); return; }
        // главное и кнопки многоточием не обрываем
        // главное и кнопки многоточием не обрываем (длинный текст — цитату, заметку — можно)
        boolean rowText = name.startsWith("rt") || name.startsWith("rm") || name.startsWith("rr");
        if (ellipsized && !longText && !rowText && (primary || isStrict(name))) bad(r, primary, name, "…");
    }

    private static void bad(Report r, boolean primary, String name, String why) {
        if (primary) r.primary++; else r.rest++;
        if (r.log != null) r.log.append(name).append(':').append(why).append(' ');
    }

    static boolean isPrimary(String n) {
        return n.equals("value") || n.equals("unit") || n.equals("cbig") || n.equals("clock")
                || n.startsWith("wc") || n.startsWith("kt") || (n.length() >= 2 && (n.charAt(0) == 'g' || n.charAt(0) == 't' || n.charAt(0) == 'p')
                && Character.isDigit(n.charAt(1)))
                || (n.length() >= 3 && (n.startsWith("rt") || n.startsWith("rr") || n.startsWith("rm")) && Character.isDigit(n.charAt(2)));
    }

    private static boolean isStrict(String n) {
        return n.equals("b1") || n.equals("b2") || n.equals("b3") || n.equals("date");
    }

    private static String name(View v) {
        if (v.getId() == View.NO_ID) return "";
        try {
            Resources res = v.getResources();
            return res.getResourceEntryName(v.getId());
        } catch (Exception e) {
            return "";
        }
    }

    private Fit() {}
}
