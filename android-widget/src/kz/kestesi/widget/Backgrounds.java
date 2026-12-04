package kz.kestesi.widget;

// СГЕНЕРИРОВАНО tools/gen_backgrounds.py — не правьте вручную.
final class Backgrounds {

    static final String[] CATEGORIES = {"Без фона", "Стекло", "Однотонные", "Градиенты", "Тетради и текстуры", "Сцены"};

    static final class Bg {
        final String key, name, file;
        final int category, res;
        final boolean raster, light, shadow;
        final int text, dim, accent, next;

        Bg(String key, String name, int category, int res, boolean raster,
           boolean light, boolean shadow, int accent, int next) {
            this(key, name, category, res, raster, light, shadow, accent, next, null);
        }

        Bg(String key, String name, int category, int res, boolean raster,
           boolean light, boolean shadow, int accent, int next, String file) {
            this.key = key; this.name = name; this.category = category; this.res = res; this.file = file;
            this.raster = raster; this.light = light; this.shadow = shadow;
            this.text = light ? 0xFFFFFFFF : 0xFF16161A;
            this.dim = light ? 0x8CFFFFFF : 0x8016161A;
            this.accent = accent;
            this.next = next != 0 ? next : (light ? 0xFF9AD8FF : 0xFF1D5FBF);
        }
    }

    static final Bg[] ALL = {
        new Bg("clear", "Прозрачный", 0, 0, false, true, true, 0xFFFFC94A, 0),
        new Bg("clear_dark", "Прозрачный · тёмный текст", 0, 0, false, false, false, 0xFFC2410C, 0),
        new Bg("glass_smoke", "Дымка", 1, R.drawable.bg_glass_smoke, false, true, true, 0xFFFFC94A, 0),
        new Bg("glass_dark", "Тёмное стекло", 1, R.drawable.bg_glass_dark, false, true, false, 0xFFFFC94A, 0),
        new Bg("glass_night", "Ночное стекло", 1, R.drawable.bg_glass_night, false, true, false, 0xFFFFC94A, 0),
        new Bg("glass_frost", "Иней", 1, R.drawable.bg_glass_frost, false, true, true, 0xFFFFE08A, 0),
        new Bg("glass_milk", "Молочное стекло", 1, R.drawable.bg_glass_milk, false, false, false, 0xFFC2410C, 0),
        new Bg("glass_china", "Фарфор", 1, R.drawable.bg_glass_china, false, false, false, 0xFFB45309, 0),
        new Bg("glass_blue", "Синее стекло", 1, R.drawable.bg_glass_blue, false, true, false, 0xFFFDE68A, 0),
        new Bg("glass_amber", "Янтарное стекло", 1, R.drawable.bg_glass_amber, false, true, false, 0xFFFFF1C2, 0xFFFFFFFF),
        new Bg("ink", "Чернила", 2, R.drawable.bg_ink, false, true, false, 0xFFFFC94A, 0),
        new Bg("graphite", "Графит", 2, R.drawable.bg_graphite, false, true, false, 0xFF7DD3FC, 0xFFC4B5FD),
        new Bg("paper", "Бумага", 2, R.drawable.bg_paper, false, false, false, 0xFFC2410C, 0),
        new Bg("snow", "Снег", 2, R.drawable.bg_snow, false, false, false, 0xFF2563EB, 0xFF0F766E),
        new Bg("navy", "Тёмно-синий", 2, R.drawable.bg_navy, false, true, false, 0xFFFBBF24, 0),
        new Bg("forest", "Лес", 2, R.drawable.bg_forest, false, true, false, 0xFFFDE68A, 0xFFA7F3D0),
        new Bg("wine", "Вино", 2, R.drawable.bg_wine, false, true, false, 0xFFFDA4AF, 0xFFFDE68A),
        new Bg("terracotta", "Терракота", 2, R.drawable.bg_terracotta, false, true, false, 0xFFFFF1C2, 0xFFFFFFFF),
        new Bg("olive", "Олива", 2, R.drawable.bg_olive, false, true, false, 0xFFFDE68A, 0xFFE5E7EB),
        new Bg("kokblue", "Көк", 2, R.drawable.bg_kokblue, false, true, false, 0xFFFDE047, 0xFFFFFFFF),
        new Bg("sage", "Шалфей", 2, R.drawable.bg_sage, false, false, false, 0xFF9A3412, 0xFF1E3A8A),
        new Bg("blush", "Пудра", 2, R.drawable.bg_blush, false, false, false, 0xFFBE123C, 0xFF1E40AF),
        new Bg("sunset", "Закат", 3, R.drawable.bg_sunset, true, true, false, 0xFFFFE08A, 0xFFFFD1DC),
        new Bg("aurora", "Аврора", 3, R.drawable.bg_aurora, true, true, false, 0xFF7CFFCB, 0xFFA5B4FC),
        new Bg("ocean", "Океан", 3, R.drawable.bg_ocean, true, true, false, 0xFF67E8F9, 0xFFFDE68A),
        new Bg("peach", "Персик", 3, R.drawable.bg_peach, true, false, false, 0xFFC2410C, 0xFF1D4ED8),
        new Bg("mint", "Мята", 3, R.drawable.bg_mint, true, false, false, 0xFF047857, 0xFF1D4ED8),
        new Bg("lavender", "Лаванда", 3, R.drawable.bg_lavender, true, false, false, 0xFF7C3AED, 0xFFBE185D),
        new Bg("ember", "Угли", 3, R.drawable.bg_ember, true, true, false, 0xFFFDBA74, 0xFFFDE68A),
        new Bg("midnight", "Полночь", 3, R.drawable.bg_midnight, true, true, false, 0xFFA5B4FC, 0xFF7DD3FC),
        new Bg("rosegold", "Розовое золото", 3, R.drawable.bg_rosegold, true, false, false, 0xFF9F1239, 0xFF7C2D12),
        new Bg("citrus", "Цитрус", 3, R.drawable.bg_citrus, true, false, false, 0xFFC2410C, 0xFF166534),
        new Bg("dawn", "Рассвет", 3, R.drawable.bg_dawn, true, false, false, 0xFFBE185D, 0xFF1D4ED8),
        new Bg("kok", "Көк аспан", 3, R.drawable.bg_kok, true, true, false, 0xFFFDE047, 0xFFFFFFFF),
        new Bg("grid", "Тетрадь в клетку", 4, R.drawable.bg_grid, true, false, false, 0xFFD62828, 0xFF1D4ED8),
        new Bg("lined", "Тетрадь в линейку", 4, R.drawable.bg_lined, true, false, false, 0xFFD62828, 0xFF1D4ED8),
        new Bg("mm", "Миллиметровка", 4, R.drawable.bg_mm, true, false, false, 0xFFC2410C, 0xFF1E3A8A),
        new Bg("chalk", "Школьная доска", 4, R.drawable.bg_chalk, true, true, false, 0xFFFDE68A, 0xFFBAE6FD),
        new Bg("kraft", "Крафт", 4, R.drawable.bg_kraft, true, false, false, 0xFF7F1D1D, 0xFF1E3A8A),
        new Bg("blueprint", "Чертёж", 4, R.drawable.bg_blueprint, true, true, false, 0xFFFDE047, 0xFFBAE6FD),
        new Bg("dots", "Точки", 4, R.drawable.bg_dots, true, true, false, 0xFFFFC94A, 0xFF9AD8FF),
        new Bg("terrazzo", "Терраццо", 4, R.drawable.bg_terrazzo, true, false, false, 0xFFB91C1C, 0xFF1E3A8A),
        new Bg("marble", "Топокарта", 4, R.drawable.bg_marble, true, false, false, 0xFFA16207, 0xFF1E3A8A),
        new Bg("concrete", "Бетон", 4, R.drawable.bg_concrete, true, false, false, 0xFF9A3412, 0xFF1E3A8A),
        new Bg("stars", "Звёздная ночь", 5, R.drawable.bg_stars, true, true, false, 0xFFFDE68A, 0xFFA5B4FC),
        new Bg("nebula", "Туманность", 5, R.drawable.bg_nebula, true, true, true, 0xFFF0ABFC, 0xFF67E8F9),
        new Bg("bokeh", "Огни", 5, R.drawable.bg_bokeh, true, true, true, 0xFFFFD27A, 0xFFBAE6FD),
        new Bg("mountains", "Горы", 5, R.drawable.bg_mountains, true, true, true, 0xFFFFD27A, 0xFFBAE6FD),
        new Bg("dunes", "Дюны", 5, R.drawable.bg_dunes, true, true, true, 0xFFFFE08A, 0xFFFFFFFF),
        new Bg("waves", "Волны", 5, R.drawable.bg_waves, true, true, false, 0xFF67E8F9, 0xFFFDE68A),
        new Bg("steppe", "Дала", 5, R.drawable.bg_steppe, true, true, true, 0xFFFDE047, 0xFFFFFFFF),
        new Bg("oyu", "Ою-өрнек", 5, R.drawable.bg_oyu, true, true, true, 0xFFF5D27A, 0xFFBAE6FD),
        new Bg("neon", "Неон", 5, R.drawable.bg_neon, true, true, true, 0xFFF472B6, 0xFF67E8F9),
    };

    /** Палитра для фото во весь виджет (светлый текст с тенью). */
    static final Bg PHOTO = new Bg("photo", "Фото", -1, 0, true, true, true, 0xFFFFD27A, 0xFFBAE6FD);

    /** Фото из интернета («net:<id>») или своё фото («photo:<файл>») — лежат в files/img. */
    static Bg fileBg(String key) {
        String file = key.startsWith("net:") ? "net_" + key.substring(4) + ".jpg" : key.substring(6);
        String name = key.startsWith("net:") ? "Фото из интернета" : "Своё фото";
        return new Bg(key, name, -1, 0, true, true, true, 0xFFFFD27A, 0xFFBAE6FD, file);
    }

    static Bg byKey(String key) {
        if (key != null) {
            if (key.startsWith("net:") || key.startsWith("photo:")) return fileBg(key);
            for (Bg b : ALL) if (b.key.equals(key)) return b;
        }
        return ALL[0];
    }

    private Backgrounds() {}
}
