package kz.kestesi.widget;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

/** 91–100. Для дизайнера и фрилансера. */
final class KDesign {

    static final String[] SCHEMES = {"аналоговая", "комплементарная", "триада", "монохром", "сплит-комплемент"};

    static Integer[] palette(int seed) {
        Random r = new Random(seed * 7919L + 17);
        float h = r.nextFloat() * 360;
        int scheme = ((seed % 5) + 5) % 5;
        float[][] hsv = new float[5][];
        switch (scheme) {
            case 0: for (int i = 0; i < 5; i++) hsv[i] = new float[]{h - 40 + i * 20, 0.35f + r.nextFloat() * 0.4f, 0.3f + i * 0.15f}; break;
            case 1: hsv = new float[][]{{h, .7f, .3f}, {h, .55f, .55f}, {h, .2f, .92f}, {h + 180, .6f, .85f}, {h + 180, .75f, .55f}}; break;
            case 2: hsv = new float[][]{{h, .65f, .35f}, {h, .45f, .8f}, {h + 120, .5f, .75f}, {h + 240, .55f, .7f}, {h + 240, .15f, .96f}}; break;
            case 3: for (int i = 0; i < 5; i++) hsv[i] = new float[]{h, 0.65f - i * 0.11f, 0.22f + i * 0.18f}; break;
            default: hsv = new float[][]{{h, .7f, .32f}, {h, .5f, .7f}, {h + 150, .55f, .8f}, {h + 210, .6f, .65f}, {h + 30, .12f, .97f}};
        }
        Integer[] out = new Integer[5];
        for (int i = 0; i < 5; i++) {
            float[] x = hsv[i];
            out[i] = Color.HSVToColor(new float[]{((x[0] % 360) + 360) % 360, Math.min(1, x[1]), Math.min(1, x[2])});
        }
        Arrays.sort(out, new Comparator<Integer>() { @Override public int compare(Integer a, Integer b) { return Double.compare(Draw.lum(a), Draw.lum(b)); } });
        return out;
    }

    static String hexes(Integer[] p) {
        StringBuilder b = new StringBuilder();
        for (Integer c : p) { if (b.length() > 0) b.append(", "); b.append(String.format("#%06X", c & 0xFFFFFF)); }
        return b.toString();
    }

    static Card build(Context c, Kinds.Kind k, Store s, int size, int wid) {
        Card card = new Card(k);
        Calendar now = Kx.now();
        int day = Store.epochDay() + s.i(k.p("shift"), 0);
        Backgrounds.Bg pal = wid > 0 ? Cards.bgOf(c, wid, k) : Backgrounds.byKey(k.defBg);
        String cur = k.get(s, "cur");
        switch (k.id) {
            case 91: {
                Integer[] p = palette(day);
                int[] ints = new int[5];
                for (int i = 0; i < 5; i++) ints[i] = p[i];
                card.image = Draw.palette(c, ints, "p" + day);
                card.imageIsPhoto = false;
                card.meta = SCHEMES[((day % 5) + 5) % 5];
                card.btn(new Card.Btn("Копировать HEX", "copy", ""), new Card.Btn("Другая", "more", ""));
                card.next(Kx.tomorrow());
                break;
            }
            case 92: {
                String[] f = Content.pick(Content.FONTS, day).split("\\|");
                card.pic = Draw.specimen(c, f[0], pal.text, pal.accent);
                card.sub = f[1] + " — " + f[2];
                card.subRole = Card.TEXT;
                card.foot = "лицензия OFL · можно в коммерческих работах";
                card.meta = Kx.dateShort(now);
                card.btn(new Card.Btn("Ещё", "more", ""), new Card.Btn("Google Fonts", Kx.view("https://fonts.google.com/specimen/" + f[1].replace(' ', '+'))));
                card.next(Kx.tomorrow());
                break;
            }
            case 93: {
                if (Img.exists(c, "insp.jpg")) card.image = "insp.jpg";
                card.value = Content.pick(Content.PROMPTS, day);
                card.sub("Задание дня · фото Unsplash");
                card.btn(new Card.Btn("Behance", Kx.view("https://www.behance.net/galleries")),
                        new Card.Btn("Dribbble", Kx.view("https://dribbble.com/shots/popular")),
                        new Card.Btn("Pinterest", Kx.view("https://www.pinterest.com/search/pins/?q=graphic%20design")));
                card.next(Kx.tomorrow());
                break;
            }
            case 94: {
                String key = k.p("items");
                List<Kx.Item> items = Kx.items(s, key);
                List<Card.Row> rows = new ArrayList<>();
                int open = 0;
                for (int i = 0; i < items.size(); i++) {
                    Kx.Item it = items.get(i);
                    if (!it.done) open++;
                    rows.add(new Card.Row(it.done ? "✓" : "●", it.done ? Kx.strike(it.text) : it.text, it.done ? "взят" : "новый")
                            .roles(it.done ? Card.DIM : Card.ACCENT, it.done ? Card.DIM : Card.TEXT, it.done ? Card.DIM : Card.ACCENT).tap("toggle", String.valueOf(i)));
                }
                if (rows.isEmpty()) rows.add(new Card.Row(null, "Заказов пока нет — проверьте биржи", null).roles(Card.DIM, Card.DIM, Card.DIM));
                card.rows(rows.toArray(new Card.Row[0]));
                card.meta = open > 0 ? "новых: " + open : "";
                List<Card.Btn> b = new ArrayList<>();
                b.add(new Card.Btn("+ Заказ", Kx.input(c, k, "add", "Новый заказ", "Что и от кого, например: логотип для кафе", "", Kx.TEXT)).on(true));
                for (String site : s.lines(k.p("f.sites"), k.fields.get(0).def)) {
                    String[] p = site.split("\\s+");
                    if (p.length >= 2 && b.size() < 3) b.add(new Card.Btn(p[0], Kx.view(p[p.length - 1])));
                }
                card.btn(b.toArray(new Card.Btn[0]));
                break;
            }
            case 95: {
                List<String> cl = s.lines(k.p("f.list"), k.fields.get(0).def);
                String[] names = {"ждёт", "в работе", "сдано"};
                int[] roles = {Card.DIM, Card.ACCENT, Card.NEXT};
                int[] cnt = new int[3];
                List<Card.Row> rows = new ArrayList<>();
                for (int i = 0; i < cl.size(); i++) {
                    int st = s.i(k.p("st." + cl.get(i).hashCode()), 0);
                    cnt[st]++;
                    rows.add(new Card.Row(st == 2 ? "✓" : st == 1 ? "●" : "○", st == 2 ? Kx.strike(cl.get(i)) : cl.get(i), names[st])
                            .roles(roles[st], st == 2 ? Card.DIM : Card.TEXT, roles[st]).tap("cycle", String.valueOf(i)));
                }
                card.rows(rows.toArray(new Card.Row[0]));
                card.meta = cnt[1] + " в работе · " + cnt[0] + " ждут";
                card.foot = "нажмите на клиента: ждёт → в работе → сдано";
                break;
            }
            case 96: {
                int m = s.i("projects.m." + Store.month(), 0), total = s.i("projects.total", 0), prev = s.i("projects.m." + KMoney.prevMonth(), 0);
                card.value(String.valueOf(m), "в " + KMoney.monthIn(now));
                card.sub("всего " + Store.plural(total, "проект", "проекта", "проектов"));
                card.subRole = Card.TEXT;
                card.foot = "прошлый месяц " + prev + " · «Клиенты → сдано» считает сам";
                card.btn(new Card.Btn("+1 проект", "add", "1").on(true), new Card.Btn("−1", "add", "-1"));
                break;
            }
            case 97: {
                KProd.worktime(c, k, s, card, true);
                double rate = Kx.num(k.get(s, "rate"), 5000);
                long ms = s.l(k.p("ms.m." + Store.month()), 0);
                long st = s.l(k.p("start"), 0);
                if (st > 0) ms += System.currentTimeMillis() - st;
                double earned = ms / 3_600_000.0 * rate;
                card.foot = "в " + KMoney.monthIn(now) + " " + Store.hm(ms / 60000) + " · " + KMoney.amount(earned, cur);
                if (st == 0) card.sub("сегодня · ставка " + KMoney.amount(rate, cur) + "/ч");
                if (st > 0) card.next(Kx.nextMinutes(15));
                break;
            }
            case 98: {
                List<String[]> list = KComm.pairs(s.lines(k.p("f.list"), k.fields.get(0).def));
                List<Card.Btn> b = new ArrayList<>();
                Intent mail = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_EMAIL);
                b.add(new Card.Btn("Почта", "i_mail", null, null, mail).on(true));
                for (String[] p : list) {
                    if (b.size() >= 6) break;
                    b.add(new Card.Btn(p[0], null, null, null, new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:" + p[1]))));
                }
                card.btn(b.toArray(new Card.Btn[0]));
                card.sub("Откройте почту или напишите клиенту");
                break;
            }
            case 99: {
                double r = KMoney.kzt(s, "net.rates", "USD");
                List<Card.Row> rows = new ArrayList<>();
                for (String line : s.lines(k.p("f.list"), k.fields.get(0).def)) {
                    String[] p = line.trim().split("\\s+");
                    double usd = Kx.num(p[p.length - 1], Double.NaN);
                    if (Double.isNaN(usd) || p.length < 2) continue;
                    String name = line.trim().substring(0, line.trim().lastIndexOf(p[p.length - 1])).trim();
                    rows.add(new Card.Row(null, name, "$" + Kx.dec(usd, 2) + (Double.isNaN(r) ? "" : " · " + Store.money(usd * r) + " ₸"))
                            .roles(Card.DIM, Card.TEXT, Card.TEXT));
                }
                card.rows(rows.toArray(new Card.Row[0]));
                card.meta = Double.isNaN(r) ? "нет курса" : "1 $ = " + Kx.dec(r, 2) + " ₸";
                if (Double.isNaN(r)) card.foot = "нужен интернет для курса";
                card.tapAct = "refresh";
                break;
            }
            case 100: {
                double goal = Kx.num(k.get(s, "goal"), 300000), m = KMoney.sum(s, KMoney.INCOME, Store.month());
                int daysLeft = now.getActualMaximum(Calendar.DAY_OF_MONTH) - now.get(Calendar.DAY_OF_MONTH) + 1;
                card.value(Math.round(m / goal * 100) + "", "%").progress(m / goal);
                card.valueRole = m >= goal ? Card.ACCENT : Card.TEXT;
                card.sub(KMoney.amount(m, cur) + " из " + KMoney.amount(goal, cur));
                card.subRole = Card.TEXT;
                card.foot = m >= goal ? "Цель месяца достигнута!" : "осталось " + KMoney.amount(goal - m, cur) + " · ≈ " + KMoney.amount((goal - m) / daysLeft, cur) + " в день";
                card.btn(new Card.Btn("+ Доход", Kx.input(c, k, "add", "Доход", "Сумма и от кого: 50000 логотип", "", Kx.TEXT)).on(true));
                card.next(Kx.tomorrow());
                break;
            }
        }
        return card;
    }

    static void act(Context c, Kinds.Kind k, Store s, String act, String arg) {
        switch (k.id) {
            case 91:
                if ("copy".equals(act)) {
                    String hex = hexes(palette(Store.epochDay() + s.i(k.p("shift"), 0)));
                    ClipboardManager cm = c.getSystemService(ClipboardManager.class);
                    if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Палитра", hex));
                    Toast.makeText(c, "Скопировано: " + hex, Toast.LENGTH_SHORT).show();
                } else if ("more".equals(act)) s.add(k.p("shift"), 1);
                break;
            case 92: if ("more".equals(act)) s.add(k.p("shift"), 1); break;
            case 94: {
                String key = k.p("items");
                List<Kx.Item> items = Kx.items(s, key);
                if ("toggle".equals(act)) { int i = Integer.parseInt(arg); if (i < items.size()) items.get(i).done = !items.get(i).done; }
                else if ("in:add".equals(act) && !arg.trim().isEmpty()) items.add(0, new Kx.Item(false, arg.trim()));
                while (items.size() > 12) items.remove(items.size() - 1);
                Kx.saveItems(s, key, items);
                break;
            }
            case 95:
                if ("cycle".equals(act)) {
                    List<String> cl = s.lines(k.p("f.list"), k.fields.get(0).def);
                    int i = Integer.parseInt(arg);
                    if (i >= cl.size()) break;
                    String key = k.p("st." + cl.get(i).hashCode());
                    int st = (s.i(key, 0) + 1) % 3;
                    s.put(key, st);
                    if (st == 2) { s.add("projects.m." + Store.month(), 1); s.add("projects.total", 1); }
                }
                break;
            case 96:
                if ("add".equals(act)) {
                    int d = Integer.parseInt(arg);
                    s.put("projects.m." + Store.month(), Math.max(0, s.i("projects.m." + Store.month(), 0) + d));
                    s.put("projects.total", Math.max(0, s.i("projects.total", 0) + d));
                }
                break;
            case 97: KProd.workAct(c, k, s, act); break;
            case 99: if ("refresh".equals(act)) NetJob.runNow(c); break;
            case 100: KMoney.act(c, k, s, act, arg); break;
        }
    }

    private KDesign() {}
}
