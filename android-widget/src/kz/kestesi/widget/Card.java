package kz.kestesi.widget;

import android.content.Intent;

/**
 * Что показать в виджете. Вид (Kind) заполняет карточку, Cards превращает её в RemoteViews.
 * Цветовые роли: 0 — текст, 1 — акцент, 2 — «следующее», 3 — приглушённый.
 */
final class Card {
    static final int TEXT = 0, ACCENT = 1, NEXT = 2, DIM = 3;

    /** Кнопка: либо действие (broadcast act/arg), либо готовый Intent на экран. */
    static final class Btn {
        final String label; final String act, arg; final Intent open; final String icon; boolean on;
        Btn(String label, String act, String arg) { this.label = label; this.act = act; this.arg = arg; this.open = null; this.icon = null; }
        Btn(String label, Intent open) { this.label = label; this.act = null; this.arg = null; this.open = open; this.icon = null; }
        Btn(String label, String icon, String act, String arg, Intent open) { this.label = label; this.icon = icon; this.act = act; this.arg = arg; this.open = open; }
        Btn on(boolean v) { on = v; return this; }
    }

    static final class Row {
        CharSequence mark, text, right; int markRole = DIM, textRole = TEXT, rightRole = DIM; String icon;
        String act, arg; Intent open;
        Row(CharSequence mark, CharSequence text, CharSequence right) { this.mark = mark; this.text = text; this.right = right; }
        Row roles(int m, int t, int r) { markRole = m; textRole = t; rightRole = r; return this; }
        Row tap(String act, String arg) { this.act = act; this.arg = arg; return this; }
        Row open(Intent i) { open = i; return this; }
        Row icon(String name) { icon = name; return this; }
    }

    final Kinds.Kind kind;
    String arch;

    String title = "", meta = "";
    CharSequence value, unit, sub, foot, body;
    int valueRole = TEXT, subRole = DIM, footRole = DIM, bodyRole = TEXT;
    float valueSp, bodySp, subSp;
    String icon;              // имя иконки (drawable)
    String art, chart, image, pic; // файлы картинок (Img)
    boolean imageIsPhoto = true;

    // Chronometer: обратный отсчёт до chronoTarget (ms) или прямой счёт от chronoBase
    long chronoTarget, chronoFrom; String chronoFmt; boolean chronoUp;

    int progress = -1;        // 0..1000
    int maxRows;              // >0 — сколько строк списка помещается в 2×2 и 4×2 (строки короткие, в одну линию)

    Btn[] buttons = new Btn[0];
    Row[] rows = new Row[0];

    // сетка
    String[] gridHead; String[] cells = new String[42]; int[] cellRole = new int[42];
    int[] cellBg = new int[42]; // 0 — нет, 1 — точка, 2 — кольцо (сегодня), 3 — акцентная точка
    String[] cellAct = new String[42], cellArg = new String[42];
    int gridRows = 6;

    // часы
    String[] tz = new String[3], tzName = new String[3], tzNote = new String[3];

    // крестики-нолики / калькулятор
    String[] tcells = new String[9];

    // куда ведёт нажатие на сам виджет
    Intent tap; String tapAct, tapArg;

    long nextUpdate; boolean exact;

    Card(Kinds.Kind k) { kind = k; arch = k.arch; title = k.title; }

    Card btn(Btn... b) { buttons = b; return this; }
    Card rows(Row... r) { rows = r; return this; }
    Card value(CharSequence v, CharSequence u) { value = v; unit = u; return this; }
    Card sub(CharSequence s) { sub = s; return this; }
    Card foot(CharSequence s) { foot = s; return this; }
    Card progress(double fraction) { progress = (int) Math.max(0, Math.min(1000, Math.round(fraction * 1000))); return this; }
    Card countdown(long targetMs, String fmt) { chronoTarget = targetMs; chronoFmt = fmt; chronoUp = false; return this; }
    Card stopwatch(long fromMs, String fmt) { chronoFrom = fromMs; chronoFmt = fmt; chronoUp = true; return this; }
    Card next(long ms) { if (ms > 0 && (nextUpdate == 0 || ms < nextUpdate)) nextUpdate = ms; return this; }
}
