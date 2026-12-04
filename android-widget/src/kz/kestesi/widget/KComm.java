package kz.kestesi.widget;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;

import java.math.BigDecimal;
import java.math.MathContext;
import java.util.ArrayList;
import java.util.List;

/** 71–80. Связь и быстрые действия. */
final class KComm {

    static Intent call(Context c, String phone) {
        Uri u = Uri.parse("tel:" + phone.replaceAll("[^+0-9]", ""));
        return Kx.granted(c, Kinds.CALL) ? new Intent(Intent.ACTION_CALL, u) : new Intent(Intent.ACTION_DIAL, u);
    }

    static Intent whatsapp(Context c, String phone) {
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.startsWith("8") && digits.length() == 11) digits = "7" + digits.substring(1);
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/" + digits));
        for (String p : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
            try { c.getPackageManager().getPackageInfo(p, 0); i.setPackage(p); break; } catch (PackageManager.NameNotFoundException ignored) {}
        }
        return i;
    }

    /** «Имя: номер» → {имя, номер} */
    static List<String[]> pairs(List<String> lines) {
        List<String[]> out = new ArrayList<>();
        for (String l : lines) {
            int i = l.lastIndexOf(':');
            if (i <= 0) continue;
            out.add(new String[]{l.substring(0, i).trim(), l.substring(i + 1).trim()});
        }
        return out;
    }

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Intent config = wid > 0 ? Cards.configIntent(c, wid) : null;
        switch (k.id) {
            case 71: {
                List<String[]> list = pairs(s.lines(k.p("f.list"), ""));
                List<Card.Btn> b = new ArrayList<>();
                for (String[] p : list) {
                    if (b.size() >= 6) break;
                    b.add(new Card.Btn(p[0].split("\\s+")[0], null, null, null, call(c, p[1])));
                }
                if (b.size() < 6 && config != null) b.add(new Card.Btn("Добавить", "i_add", null, null, config));
                card.btn(b.toArray(new Card.Btn[0]));
                if (list.isEmpty()) card.sub("Добавьте до 6 контактов в настройках");
                break;
            }
            case 72: case 73: {
                String name = k.get(s, "name"), phone = k.get(s, "phone");
                if (phone.trim().isEmpty()) {
                    card.btn(new Card.Btn("Указать номер", "i_settings", null, null, config));
                    card.sub("Нажмите и выберите контакт");
                    break;
                }
                boolean wa = k.id == 73;
                card.title = wa ? "WhatsApp" : name;
                card.meta = wa ? name : "";
                card.btn(new Card.Btn(wa ? "Написать" : "Позвонить", wa ? "i_chat" : "i_call", null, null, wa ? whatsapp(c, phone) : call(c, phone)).on(true));
                card.sub(phone);
                card.value = wa ? "Чат: " + name : name;
                card.tap = wa ? whatsapp(c, phone) : call(c, phone);
                break;
            }
            case 74: {
                boolean on = s.b("torch.on", false);
                card.btn(new Card.Btn(on ? "Выключить" : "Включить", on ? "i_flash_on" : "i_flash_off", "toggle", "", null).on(on));
                card.value = on ? "Свет включён" : "Выключен";
                card.tapAct = "toggle";
                break;
            }
            case 75: {
                WifiManager wm = (WifiManager) c.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                boolean wifi = wm != null && wm.isWifiEnabled();
                boolean bt = false;
                try {
                    BluetoothManager bm = c.getSystemService(BluetoothManager.class);
                    BluetoothAdapter ad = bm == null ? null : bm.getAdapter();
                    bt = ad != null && ad.isEnabled();
                } catch (Exception ignored) {}
                Intent wifiI = Build.VERSION.SDK_INT >= 29 ? new Intent(Settings.Panel.ACTION_WIFI) : new Intent(Settings.ACTION_WIFI_SETTINGS);
                Intent net = Build.VERSION.SDK_INT >= 29 ? new Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY) : new Intent(Settings.ACTION_WIRELESS_SETTINGS);
                card.btn(new Card.Btn("Wi-Fi", wifi ? "i_wifi" : "i_wifi_off", null, null, wifiI).on(wifi),
                        new Card.Btn("Bluetooth", bt ? "i_bt" : "i_bt_off", null, null, new Intent(Settings.ACTION_BLUETOOTH_SETTINGS)).on(bt),
                        new Card.Btn("Интернет", "i_open", null, null, net));
                card.sub("Wi-Fi " + (wifi ? "вкл" : "выкл") + " · Bluetooth " + (bt ? "вкл" : "выкл"));
                card.value = (wifi ? "Wi-Fi" : "Нет Wi-Fi");
                card.next(Kx.nextMinutes(15));
                break;
            }
            case 76: {
                String name = k.get(s, "name"), phone = k.get(s, "phone"), mail = k.get(s, "email"), ig = k.get(s, "ig");
                if (name.trim().isEmpty() && phone.trim().isEmpty()) {
                    card.value = "Заполните контакт";
                    card.sub("Нажмите: имя и телефон — и QR готов");
                    card.tap = config;
                    break;
                }
                StringBuilder v = new StringBuilder("BEGIN:VCARD\nVERSION:3.0\n");
                v.append("FN:").append(name).append('\n');
                if (!phone.isEmpty()) v.append("TEL;TYPE=CELL:").append(phone).append('\n');
                if (!mail.isEmpty()) v.append("EMAIL:").append(mail).append('\n');
                if (!ig.isEmpty()) v.append("URL:").append(ig.startsWith("http") ? ig : ig.startsWith("@") ? "https://instagram.com/" + ig.substring(1) : ig).append('\n');
                v.append("END:VCARD");
                card.image = Draw.qr(c, v.toString());
                card.imageIsPhoto = false;
                card.value = size == Cards.S ? null : name;
                card.sub(size == Cards.S ? null : "Наведите камеру — контакт сохранится");
                card.tap = config;
                break;
            }
            case 77: {
                String src = s.str("tr.src", ""), dst = s.str("tr.dst", "");
                card.icon = "i_translate";
                if (dst.isEmpty()) { card.value("Перевести", null); card.sub("Русский · English · Қазақша"); }
                else { card.value(dst, null); card.valueSp = 22; card.sub(src); card.meta = s.str("tr.dir", ""); }
                Intent t = new Intent(c, TranslateActivity.class);
                card.tap = t;
                card.btn(new Card.Btn("RU → EN", new Intent(c, TranslateActivity.class).putExtra("dir", "ru|en")),
                        new Card.Btn("EN → RU", new Intent(c, TranslateActivity.class).putExtra("dir", "en|ru")),
                        new Card.Btn("RU → KZ", new Intent(c, TranslateActivity.class).putExtra("dir", "ru|kk")));
                break;
            }
            case 78: {
                card.value = display(s, k);
                card.sub = s.str(k.p("hist"), "");
                break;
            }
            case 79: {
                int n = s.i("scan.count", 0);
                card.btn(new Card.Btn("Сканировать", "i_scan", null, null, new Intent(c, ScanActivity.class)).on(true));
                String last = s.str("scan.last", "");
                if (!last.isEmpty() && size != Cards.S) {
                    Intent open = new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(last), "application/pdf").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    card.btn(card.buttons[0], new Card.Btn("Последний", "i_open", null, null, open));
                }
                card.sub(n == 0 ? "Снимок → чёткий PDF в «Документы»" : "сканов: " + n);
                card.value = n == 0 ? "Сканер" : n + " PDF";
                break;
            }
            case 80: {
                boolean on = s.b("rec.on", false);
                if (on) {
                    card.btn(new Card.Btn("Стоп", "i_stop", "stop", "", null).on(true));
                    card.stopwatch(s.l("rec.start", System.currentTimeMillis()), "● %s");
                    card.sub("Идёт запись экрана");
                    card.value = "Запись";
                } else {
                    card.btn(new Card.Btn("Записать", "i_rec", null, null, new Intent(c, RecordActivity.class)));
                    card.sub("Видео сохранится в «Фильмы»");
                    card.value = "Запись экрана";
                }
                break;
            }
        }
        return card;
    }

    // ── калькулятор ─────────────────────────────────────────────
    static String fmt(BigDecimal v) {
        BigDecimal r = v.round(new MathContext(12));
        String s = r.stripTrailingZeros().toPlainString();
        if (s.equals("-0")) s = "0";
        boolean neg = s.startsWith("-");
        if (neg) s = s.substring(1);
        String ip = s.contains(".") ? s.substring(0, s.indexOf('.')) : s, fp = s.contains(".") ? s.substring(s.indexOf('.') + 1) : "";
        if (ip.length() > 15) return (neg ? "−" : "") + String.format(java.util.Locale.US, "%.6e", r.doubleValue()).replace('.', ',');
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < ip.length(); i++) { if (i > 0 && (ip.length() - i) % 3 == 0) b.append(' '); b.append(ip.charAt(i)); }
        return (neg ? "−" : "") + b + (fp.isEmpty() ? "" : "," + fp);
    }

    static String display(Store s, Kinds.Kind k) {
        String cur = s.str(k.p("cur"), "");
        if (!cur.isEmpty()) {
            boolean neg = cur.startsWith("-");
            String body = neg ? cur.substring(1) : cur;
            String ip = body.contains(".") ? body.substring(0, body.indexOf('.')) : body;
            String rest = body.contains(".") ? "," + body.substring(body.indexOf('.') + 1) : "";
            StringBuilder b = new StringBuilder();
            for (int i = 0; i < ip.length(); i++) { if (i > 0 && (ip.length() - i) % 3 == 0) b.append(' '); b.append(ip.charAt(i)); }
            return (neg ? "−" : "") + b + rest;
        }
        String a = s.str(k.p("a"), "0");
        try { return fmt(new BigDecimal(a)); } catch (Exception e) { return "Ошибка"; }
    }

    static BigDecimal apply(BigDecimal a, String op, BigDecimal b) {
        switch (op) {
            case "+": return a.add(b);
            case "−": return a.subtract(b);
            case "×": return a.multiply(b, MathContext.DECIMAL64);
            case "÷": return a.divide(b, MathContext.DECIMAL64);
            default: return b;
        }
    }

    static String sym(String op) { return op; }

    static void key(Store s, Kinds.Kind k, String key) {
        String a = s.str(k.p("a"), "0"), op = s.str(k.p("op"), ""), cur = s.str(k.p("cur"), "");
        boolean eval = s.b(k.p("eval"), false);
        String hist = s.str(k.p("hist"), "");
        try {
            switch (key) {
                case "C": a = "0"; op = ""; cur = ""; hist = ""; eval = false; break;
                case "⌫": if (!cur.isEmpty()) cur = cur.substring(0, cur.length() - 1); if (cur.equals("-")) cur = ""; break;
                case ",": if (eval) { a = "0"; eval = false; hist = ""; } if (cur.isEmpty()) cur = "0"; if (!cur.contains(".")) cur += "."; break;
                case "±":
                    if (!cur.isEmpty()) cur = cur.startsWith("-") ? cur.substring(1) : "-" + cur;
                    else a = new BigDecimal(a).negate().toPlainString();
                    break;
                case "%": {
                    BigDecimal x = new BigDecimal(cur.isEmpty() ? a : cur);
                    BigDecimal r = (op.equals("+") || op.equals("−")) ? new BigDecimal(a).multiply(x).divide(BigDecimal.valueOf(100), MathContext.DECIMAL64)
                            : x.divide(BigDecimal.valueOf(100), MathContext.DECIMAL64);
                    cur = r.stripTrailingZeros().toPlainString();
                    break;
                }
                case "+": case "−": case "×": case "÷":
                    if (!cur.isEmpty()) {
                        BigDecimal r = op.isEmpty() ? new BigDecimal(cur) : apply(new BigDecimal(a), op, new BigDecimal(cur));
                        a = r.toPlainString();
                        cur = "";
                    }
                    op = key; eval = false;
                    hist = fmt(new BigDecimal(a)) + " " + op;
                    break;
                case "=":
                    if (!op.isEmpty() && !cur.isEmpty()) {
                        BigDecimal b = new BigDecimal(cur);
                        BigDecimal r = apply(new BigDecimal(a), op, b);
                        hist = fmt(new BigDecimal(a)) + " " + op + " " + fmt(b) + " =";
                        a = r.toPlainString(); op = ""; cur = ""; eval = true;
                    }
                    break;
                default: // цифра
                    if (eval) { a = "0"; eval = false; hist = ""; }
                    if (cur.replace("-", "").replace(".", "").length() >= 12) break;
                    cur = cur.equals("0") ? key : cur.equals("-0") ? "-" + key : cur + key;
            }
        } catch (ArithmeticException e) {
            a = "0"; op = ""; cur = ""; hist = "на ноль делить нельзя"; eval = true;
        }
        s.put(k.p("a"), a).put(k.p("op"), op).put(k.p("cur"), cur).put(k.p("eval"), eval).put(k.p("hist"), hist);
    }

    // ── фонарик ─────────────────────────────────────────────────
    static void torch(Context c, Store s) {
        CameraManager cm = c.getSystemService(CameraManager.class);
        boolean on = !s.b("torch.on", false);
        try {
            for (String id : cm.getCameraIdList()) {
                Boolean f = cm.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (f != null && f) { cm.setTorchMode(id, on); s.put("torch.on", on); return; }
            }
            Toast.makeText(c, "Вспышки нет", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            s.put("torch.on", false);
            Toast.makeText(c, "Фонарик занят другим приложением", Toast.LENGTH_SHORT).show();
        }
    }

    static void act(Context c, Kinds.Kind k, Store s, String act, String arg) {
        switch (k.id) {
            case 74: if ("toggle".equals(act)) torch(c, s); break;
            case 78: if ("key".equals(act)) key(s, k, arg); break;
            case 80: if ("stop".equals(act)) {
                try { c.startService(new Intent(c, RecordService.class).setAction(RecordService.STOP)); } catch (Exception e) { s.put("rec.on", false); }
            } break;
        }
    }

    private KComm() {}
}
