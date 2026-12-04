package kz.kestesi.widget;

import android.app.Activity;
import android.app.DatePickerDialog;
import android.appwidget.AppWidgetManager;
import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.widget.DatePicker;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Настройка виджета v3: выбор одного из 100 видов (по разделам), его поля,
 * разрешения, фон — с живым превью сверху.
 */
public class CardConfigActivity extends Activity {

    private static final int REQ_PERM = 1, REQ_CONTACT = 2, REQ_PHOTOS = 3;

    private int widgetId;
    private Kinds.Kind kind;
    private int size;
    private Backgrounds.Bg bg;
    private boolean bgTouched;
    private Store store;

    private LinearLayout top, body, bottom;
    private FrameLayout previewHolder;
    private ScrollView scroll;
    private BgPicker picker;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Map<String, EditText> edits = new HashMap<>();
    private String contactTarget;
    private LinearLayout permBox;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        widgetId = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        setResult(RESULT_CANCELED, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId));
        if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) { finish(); return; }
        store = new Store(this);
        kind = Cards.kindOf(this, widgetId);
        size = Cards.sizeOf(this, widgetId);
        Ui.paperWindow(this);

        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setBackgroundColor(Ui.PAPER);
        final int pad = Ui.dp(this, 22);
        top = new LinearLayout(this);
        top.setOrientation(LinearLayout.VERTICAL);
        page.addView(top);
        scroll = new ScrollView(this);
        body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(pad, Ui.dp(this, 6), pad, Ui.dp(this, 28));
        scroll.addView(body);
        page.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        bottom = new LinearLayout(this);
        bottom.setGravity(Gravity.CENTER_VERTICAL);
        page.addView(bottom);
        top.setPadding(pad, Ui.dp(this, 18) + statusBar(), pad, Ui.dp(this, 10));
        bottom.setPadding(pad, Ui.dp(this, 12), pad, Ui.dp(this, 12));
        page.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                top.setPadding(pad, Ui.dp(CardConfigActivity.this, 18) + in.getSystemWindowInsetTop(), pad, Ui.dp(CardConfigActivity.this, 10));
                bottom.setPadding(pad, Ui.dp(CardConfigActivity.this, 12), pad, Ui.dp(CardConfigActivity.this, 12) + in.getSystemWindowInsetBottom());
                return in;
            }
        });
        setContentView(page);
        if (kind == null) showPicker(); else showEditor();
    }

    private int statusBar() {
        int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
        return id > 0 ? getResources().getDimensionPixelSize(id) : Ui.dp(this, 24);
    }

    // ── 1. выбор вида ───────────────────────────────────────────
    private void showPicker() {
        closePicker();
        top.removeAllViews();
        body.removeAllViews();
        bottom.removeAllViews();
        bottom.setVisibility(View.GONE);
        top.addView(Ui.kicker(this, "Виджет " + Cards.SIZE_NAMES[size] + " · " + Kinds.ALL.length + " видов", Ui.MUTED));
        top.addView(Ui.text(this, "Что показать?", 32, Ui.INK, "serif"), Ui.margins(this, 0, 6, 0, 4));
        top.addView(Ui.rule(this, Ui.INK, 2), Ui.margins(this, 0, 10, 0, 0));
        // расписание — первым: ради него приложение и ставят
        for (int ci = 0; ci < Kinds.CATEGORIES.length; ci++) {
            int cat = ci == 0 ? Kinds.SCHEDULE : ci - 1;
            java.util.List<Kinds.Kind> list = Kinds.inCategory(cat);
            LinearLayout h = new LinearLayout(this);
            h.setGravity(Gravity.BOTTOM);
            h.addView(Ui.text(this, Kinds.CATEGORIES[cat], 22, Ui.INK, "serif"), new LinearLayout.LayoutParams(0, -2, 1));
            h.addView(Ui.kicker(this, String.format(Locale.US, "%02d–%02d", list.get(0).id, list.get(list.size() - 1).id), Ui.MUTED));
            body.addView(h, Ui.margins(this, 0, 28, 0, 8));
            body.addView(Ui.rule(this, Ui.INK, 1));
            for (final Kinds.Kind k : list) {
                LinearLayout row = new LinearLayout(this);
                row.setPadding(0, Ui.dp(this, 12), 0, Ui.dp(this, 12));
                TextView num = Ui.text(this, String.format(Locale.US, "%02d", k.id), 13, Ui.AMBER, "sans-serif-medium");
                num.setFontFeatureSettings("tnum");
                row.addView(num, new LinearLayout.LayoutParams(Ui.dp(this, 34), -2));
                LinearLayout txt = new LinearLayout(this);
                txt.setOrientation(LinearLayout.VERTICAL);
                txt.addView(Ui.text(this, k.name, 16, Ui.INK, "sans-serif"));
                TextView d = Ui.text(this, k.desc, 13, Ui.MUTED, "sans-serif");
                d.setLineSpacing(0, 1.15f);
                txt.addView(d, Ui.margins(this, 0, 4, 0, 0));
                row.addView(txt, new LinearLayout.LayoutParams(0, -2, 1));
                row.setClickable(true);
                row.setBackgroundResource(android.R.drawable.list_selector_background);
                row.setOnClickListener(new View.OnClickListener() {
                    @Override public void onClick(View v) {
                        kind = k;
                        bg = null; bgTouched = false;
                        showEditor();
                    }
                });
                body.addView(row);
                body.addView(Ui.rule(this, Ui.RULE, 1));
            }
        }
        scroll.scrollTo(0, 0);
    }

    // ── 2. настройка вида ───────────────────────────────────────
    private void showEditor() {
        closePicker();
        if (bg == null) bg = Cards.bgOf(this, widgetId, kind);
        // если виджет только что выбран и фон по умолчанию — фон вида
        if (!bgTouched && Cards.kindOf(this, widgetId) != kind) bg = Backgrounds.byKey(kind.defBg);
        top.removeAllViews();
        body.removeAllViews();
        edits.clear();

        LinearLayout head = new LinearLayout(this);
        head.setGravity(Gravity.BOTTOM);
        head.addView(Ui.kicker(this, String.format(Locale.US, "%02d", kind.id) + " · " + Kinds.CATEGORIES[kind.cat], Ui.MUTED),
                new LinearLayout.LayoutParams(0, -2, 1));
        TextView other = Ui.kicker(this, "Другой вид →", Ui.AMBER);
        other.setClickable(true);
        other.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { showPicker(); } });
        head.addView(other);
        top.addView(head);
        TextView title = Ui.text(this, kind.name, 26, Ui.INK, "serif");
        title.setMaxLines(2);
        top.addView(title, Ui.margins(this, 0, 6, 0, 12));
        previewHolder = new FrameLayout(this);
        top.addView(previewHolder, new LinearLayout.LayoutParams(-1, -2));

        TextView desc = Ui.text(this, kind.desc, 14, Ui.MUTED, "sans-serif");
        desc.setLineSpacing(0, 1.2f);
        body.addView(desc, Ui.margins(this, 0, 14, 0, 0));
        String note = note(kind);
        if (note != null) {
            TextView n = Ui.text(this, note, 13, Ui.INK, "sans-serif");
            n.setLineSpacing(0, 1.2f);
            n.setPadding(Ui.dp(this, 14), Ui.dp(this, 12), Ui.dp(this, 14), Ui.dp(this, 12));
            n.setBackgroundColor(Ui.CARD);
            body.addView(n, Ui.margins(this, 0, 14, 0, 0));
        }

        permBox = new LinearLayout(this);
        permBox.setOrientation(LinearLayout.VERTICAL);
        body.addView(permBox);
        renderPerms();

        if (!kind.fields.isEmpty()) {
            section("Настройки");
            for (Kinds.Field f : kind.fields) fieldEditor(f);
        }

        section("Фон");
        LinearLayout bgList = new LinearLayout(this);
        bgList.setOrientation(LinearLayout.VERTICAL);
        body.addView(bgList);
        picker = new BgPicker(this, bgList, bg.key, new BgPicker.Listener() {
            @Override public void picked(Backgrounds.Bg b) { bg = b; bgTouched = true; refreshPreview(); }
        });

        bottom.removeAllViews();
        bottom.setVisibility(View.VISIBLE);
        TextView hint = Ui.text(this, Cards.SIZE_NAMES[size] + " · фон: " + bg.name, 13, Ui.MUTED, "sans-serif");
        hint.setTag("hint");
        bottom.addView(hint, new LinearLayout.LayoutParams(0, -2, 1));
        TextView done = Ui.button(this, "Готово", true);
        done.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { save(); } });
        bottom.addView(done);

        scroll.scrollTo(0, 0);
        previewHolder.post(new Runnable() { @Override public void run() { refreshPreview(); } });
    }

    /** Честные пояснения к видам, у которых есть ограничения. */
    private static String note(Kinds.Kind k) {
        switch (k.id) {
            case 20: return "На Каспии почти нет приливов: уровень у берега меняется на сантиметры, сильнее — от ветра (нагоны). Время берётся из морской модели Open-Meteo.";
            case 44: return "Пульс берётся из Health Connect (Android 14+), если часы или браслет туда пишут. Иначе — ручной ввод.";
            case 75: return "Android не даёт приложениям включать Wi-Fi и Bluetooth — кнопки открывают системные панели.";
            case 80: return "Записывается видео экрана, без звука. Перед стартом Android спросит разрешение.";
            case 93: return "У Behance и Dribbble нет открытого API — кнопки открывают их ленты, а на виджете фото и задание дня.";
            case 94: case 98: return "Заказы и письма вы ведёте сами в списке — виджет напоминает и открывает почту.";
            default: return null;
        }
    }

    private void section(String name) {
        body.addView(Ui.rule(this, Ui.INK, 1), Ui.margins(this, 0, 30, 0, 0));
        body.addView(Ui.text(this, name, 22, Ui.INK, "serif"), Ui.margins(this, 0, 12, 0, 4));
    }

    private void label(String s) {
        body.addView(Ui.kicker(this, s, Ui.MUTED), Ui.margins(this, 0, 16, 0, 8));
    }

    private Runnable previewTask = new Runnable() { @Override public void run() { refreshPreview(); } };

    private void changed() {
        ui.removeCallbacks(previewTask);
        ui.postDelayed(previewTask, 450);
    }

    private void refreshPreview() {
        if (previewHolder == null || kind == null) return;
        previewHolder.removeAllViews();
        int w = previewHolder.getWidth() > 0 ? previewHolder.getWidth() : getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 44);
        // превью не выше трети экрана
        int maxH = getResources().getDisplayMetrics().heightPixels / 3;
        int hDp = Cards.PREVIEW_DP[size][1], wDp = Cards.PREVIEW_DP[size][0];
        int maxW = Math.min(w, Math.round((float) maxH / Ui.dp(this, hDp + 36) * Ui.dp(this, wDp + 36)));
        FrameLayout pv = Ui.cardPreview(this, kind, size, bg, Math.max(maxW, Ui.dp(this, 160)));
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(pv.getLayoutParams().width, pv.getLayoutParams().height, Gravity.CENTER_HORIZONTAL);
        previewHolder.addView(pv, lp);
        View hint = bottom.findViewWithTag("hint");
        if (hint instanceof TextView) ((TextView) hint).setText(Cards.SIZE_NAMES[size] + " · фон: " + bg.name);
    }

    // ── поля ────────────────────────────────────────────────────
    private void fieldEditor(final Kinds.Field f) {
        label(f.label);
        String value = kind.get(store, f.key);
        String type = f.type;
        if (type.startsWith("choice:")) {
            chips(f, type.substring(7).split("\\|"), value);
        } else if (type.equals("city")) {
            String[] names = new String[Net.CITIES.length];
            for (int i = 0; i < names.length; i++) names[i] = Net.CITIES[i][0];
            chips(f, names, value);
        } else if (type.equals("tz")) {
            String[] names = new String[KTime.TZ.length];
            for (int i = 0; i < names.length; i++) names[i] = KTime.TZ[i][0];
            chips(f, names, value);
        } else if (type.equals("date")) {
            dateField(f, value);
        } else if (type.equals("photos")) {
            photosField();
        } else {
            int it = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES;
            if (type.equals("num")) it = InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL;
            else if (type.equals("phone")) it = InputType.TYPE_CLASS_PHONE;
            else if (type.equals("lines") || type.equals("contacts")) it |= InputType.TYPE_TEXT_FLAG_MULTI_LINE;
            final EditText e = Ui.field(this, value, f.hint, it);
            if ((it & InputType.TYPE_TEXT_FLAG_MULTI_LINE) != 0) { e.setMinLines(3); e.setGravity(Gravity.TOP | Gravity.START); }
            e.addTextChangedListener(new TextWatcher() {
                @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
                @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}
                @Override public void afterTextChanged(Editable s) { kind.set(store, f.key, s.toString()); changed(); }
            });
            edits.put(f.key, e);
            body.addView(e, new LinearLayout.LayoutParams(-1, -2));
            if (type.equals("lines") || type.equals("contacts")) {
                TextView tip = Ui.text(this, type.equals("contacts") ? "Каждый контакт с новой строки: «Имя: номер»" : "Каждый пункт с новой строки", 12, Ui.MUTED, "sans-serif");
                body.addView(tip, Ui.margins(this, 0, 6, 0, 0));
            }
            if (type.equals("phone") || type.equals("contacts")) {
                TextView pick = Ui.button(this, type.equals("phone") ? "Выбрать из контактов" : "+ Из контактов", false);
                pick.setOnClickListener(new View.OnClickListener() {
                    @Override public void onClick(View v) {
                        contactTarget = f.key;
                        try {
                            startActivityForResult(new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI), REQ_CONTACT);
                        } catch (Exception ex) { /* нет приложения контактов */ }
                    }
                });
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
                lp.topMargin = Ui.dp(this, 10);
                body.addView(pick, lp);
            }
        }
    }

    private void chips(final Kinds.Field f, final String[] options, String value) {
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        final LinearLayout row = new LinearLayout(this);
        hs.addView(row);
        for (final String o : options) {
            TextView chip = Ui.chip(this, o, o.equals(value));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
            lp.setMarginEnd(Ui.dp(this, 8));
            row.addView(chip, lp);
            chip.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    if (f.type.equals("city")) {
                        for (String[] c : Net.CITIES) if (c[0].equals(o)) Net.setCity(store, c);
                        store.remove("net.ok.weather").remove("net.ok.marine").remove("net.ok.air");
                        NetJob.runNow(CardConfigActivity.this);
                    }
                    kind.set(store, f.key, o);
                    int i = 0;
                    for (String x : options) {
                        TextView nc = Ui.chip(CardConfigActivity.this, x, x.equals(o));
                        View old = row.getChildAt(i);
                        nc.setOnClickListener(null);
                        ((TextView) old).setTextColor(x.equals(o) ? Ui.PAPER : Ui.INK);
                        old.setBackground(nc.getBackground());
                        i++;
                    }
                    changed();
                }
            });
        }
        body.addView(hs, new LinearLayout.LayoutParams(-1, -2));
    }

    private void dateField(final Kinds.Field f, String value) {
        final TextView t = Ui.field(this, value, "ДД.ММ.ГГГГ", InputType.TYPE_NULL);
        t.setFocusable(false);
        t.setClickable(true);
        t.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                Calendar c = Store.parseDate(t.getText().toString());
                if (c == null) c = Calendar.getInstance();
                new DatePickerDialog(CardConfigActivity.this, new DatePickerDialog.OnDateSetListener() {
                    @Override public void onDateSet(DatePicker dp, int y, int m, int d) {
                        String s = String.format(Locale.US, "%02d.%02d.%04d", d, m + 1, y);
                        t.setText(s);
                        kind.set(store, f.key, s);
                        changed();
                    }
                }, c.get(Calendar.YEAR), c.get(Calendar.MONTH), c.get(Calendar.DAY_OF_MONTH)).show();
            }
        });
        body.addView(t, new LinearLayout.LayoutParams(-1, -2));
    }

    private LinearLayout photoRow;

    private void photosField() {
        photoRow = new LinearLayout(this);
        body.addView(photoRow, new LinearLayout.LayoutParams(-1, -2));
        renderPhotos();
        TextView pick = Ui.button(this, "Выбрать до 4 фото", false);
        pick.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE)
                        .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(i, REQ_PHOTOS); } catch (Exception ignored) {}
            }
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.topMargin = Ui.dp(this, 10);
        body.addView(pick, lp);
    }

    private void renderPhotos() {
        photoRow.removeAllViews();
        for (int i = 0; i < 4; i++) {
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            iv.setBackgroundColor(0xFFE6E0D3);
            String f = "wish_" + i + ".jpg";
            if (Img.exists(this, f)) iv.setImageBitmap(Img.load(this, f, 240));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, Ui.dp(this, 74), 1);
            lp.setMarginEnd(i == 3 ? 0 : Ui.dp(this, 8));
            photoRow.addView(iv, lp);
        }
    }

    // ── разрешения ──────────────────────────────────────────────
    private void renderPerms() {
        permBox.removeAllViews();
        List<String> missing = new ArrayList<>();
        for (String p : kind.perms) {
            if (p.equals(Kinds.HEART) && Build.VERSION.SDK_INT < 34) continue;
            if (p.equals(Kinds.NOTIF) && Build.VERSION.SDK_INT < 33) continue;
            if (p.equals(Kinds.STEPS) && Build.VERSION.SDK_INT < 29) continue;
            if (!Kx.granted(this, p)) missing.add(p);
        }
        boolean special = false;
        if ("usage".equals(kind.special) && !Sensors.usageGranted(this)) special = true;
        if ("notif".equals(kind.special) && !MediaListener.granted(this)) special = true;
        if (missing.isEmpty() && !special) return;

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(Ui.dp(this, 16), Ui.dp(this, 14), Ui.dp(this, 16), Ui.dp(this, 16));
        box.setBackgroundColor(0xFFF6E7C1);
        box.addView(Ui.kicker(this, "Нужен доступ", Ui.INK));
        StringBuilder what = new StringBuilder();
        for (String p : missing) what.append("· ").append(permName(p)).append('\n');
        if ("usage".equals(kind.special) && special) what.append("· Статистика использования (в настройках)\n");
        if ("notif".equals(kind.special) && special) what.append("· Доступ к уведомлениям — чтобы видеть плеер (в настройках)\n");
        TextView t = Ui.text(this, what.toString().trim(), 14, Ui.INK, "sans-serif");
        t.setLineSpacing(0, 1.3f);
        box.addView(t, Ui.margins(this, 0, 8, 0, 12));
        TextView go = Ui.button(this, "Разрешить", true);
        final List<String> ask = missing;
        final boolean openSettings = special;
        go.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                if (!ask.isEmpty()) requestPermissions(ask.toArray(new String[0]), REQ_PERM);
                else if (openSettings) openSpecial();
            }
        });
        box.addView(go, new LinearLayout.LayoutParams(-2, -2));
        permBox.addView(box, Ui.margins(this, 0, 16, 0, 0));
    }

    private void openSpecial() {
        Intent i = "usage".equals(kind.special) ? new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
                : new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
        try { startActivity(i); } catch (Exception e) { startActivity(new Intent(Settings.ACTION_SETTINGS)); }
    }

    private static String permName(String p) {
        if (p.equals(Kinds.CAL)) return "Календарь — показывать ваши события";
        if (p.equals(Kinds.STEPS)) return "Физическая активность — считать шаги";
        if (p.equals(Kinds.MIC)) return "Микрофон — записывать голос";
        if (p.equals(Kinds.CALL)) return "Звонки — звонить одним нажатием";
        if (p.equals(Kinds.PHOTOS)) return "Фото — показывать вашу галерею";
        if (p.equals(Kinds.NOTIF)) return "Уведомления — таймеры и запись";
        if (p.equals(Kinds.HEART)) return "Пульс из Health Connect";
        return p;
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req != REQ_PERM || kind == null) return;
        if ((("usage".equals(kind.special) && !Sensors.usageGranted(this)) || ("notif".equals(kind.special) && !MediaListener.granted(this)))) openSpecial();
        renderPerms();
        afterPerms();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (kind != null && permBox != null) { renderPerms(); afterPerms(); }
    }

    /** Свежие данные датчиков после выдачи доступа. */
    private void afterPerms() {
        final android.content.Context app = getApplicationContext();
        Sensors.background(app, new Runnable() { @Override public void run() { Sensors.refresh(app); } });
        changed();
    }

    // ── результаты ──────────────────────────────────────────────
    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (picker != null && picker.onResult(req, res, data)) return;
        if (res != RESULT_OK || data == null) return;
        if (req == REQ_CONTACT && data.getData() != null) {
            String name = null, number = null;
            try (Cursor c = getContentResolver().query(data.getData(), new String[]{
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER}, null, null, null)) {
                if (c != null && c.moveToFirst()) { name = c.getString(0); number = c.getString(1); }
            } catch (Exception ignored) {}
            if (number == null) return;
            EditText e = edits.get(contactTarget);
            if (e == null) return;
            Kinds.Field f = null;
            for (Kinds.Field x : kind.fields) if (x.key.equals(contactTarget)) f = x;
            if (f != null && f.type.equals("contacts")) {
                String cur = e.getText().toString().trim();
                e.setText((cur.isEmpty() ? "" : cur + "\n") + (name == null ? "Контакт" : name) + ": " + number);
            } else {
                e.setText(number);
                EditText n = edits.get("name");
                if (n != null && name != null) n.setText(name);
            }
        } else if (req == REQ_PHOTOS) {
            final List<Uri> uris = new ArrayList<>();
            ClipData clip = data.getClipData();
            if (clip != null) for (int i = 0; i < clip.getItemCount() && uris.size() < 4; i++) uris.add(clip.getItemAt(i).getUri());
            else if (data.getData() != null) uris.add(data.getData());
            if (uris.isEmpty()) return;
            new Thread(new Runnable() {
                @Override public void run() {
                    for (int i = 0; i < 4; i++) Img.file(CardConfigActivity.this, "wish_" + i + ".jpg").delete();
                    for (int i = 0; i < uris.size(); i++) Img.copyScaled(CardConfigActivity.this, uris.get(i), "wish_" + i + ".jpg", 900);
                    ui.post(new Runnable() { @Override public void run() { renderPhotos(); refreshPreview(); } });
                }
            }).start();
        }
    }

    // ── сохранить ───────────────────────────────────────────────
    private void save() {
        Cards.setKind(this, widgetId, kind.id);
        Cards.setBg(this, widgetId, bg.key);
        if (kind.net != null) NetJob.runNow(this);
        afterPerms();
        Cards.updateAll(this);
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId));
        finish();
    }

    private void closePicker() {
        if (picker != null) { picker.close(); picker = null; }
    }

    @Override
    protected void onDestroy() {
        closePicker();
        super.onDestroy();
    }
}
