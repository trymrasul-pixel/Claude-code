package kz.kestesi.widget;

import android.Manifest;
import android.content.Context;

import java.util.ArrayList;
import java.util.List;

/** Каталог 100 виджетов в 10 разделах — ровно как в списке. */
final class Kinds {

    static final String[] CATEGORIES = {
        "Время и дата", "Погода и природа", "Продуктивность", "Учёба и английский", "Здоровье и спорт",
        "Финансы", "Привычки и мотивация", "Связь и быстрые действия", "Развлечения", "Для дизайнера и фрилансера",
        "Расписание",
    };
    /** Раздел расписания 9«А» (виды 101–109) — в приложении стоит отдельно от «100 виджетов». */
    static final int SCHEDULE = 10;
    static final String[] CATEGORY_NOTES = {
        "часы, отсчёты, календарь", "погода Курыка и не только", "дела, таймеры, заметки", "слова, экзамены, серии",
        "вода, сон, шаги, тренировки", "курсы, бюджет, цели", "трекеры, цитаты, челленджи", "звонки, фонарик, QR",
        "музыка, фото, игры", "палитры, клиенты, доход",
        "уроки 9«А», звонки, неделя",
    };
    static final String[] CATEGORY_BG = {"ink", "kok", "paper", "grid", "mint", "graphite", "dawn", "glass_dark", "nebula", "terrazzo", "clear"};

    /** Поле настройки вида. type: text, lines, date, num, city, phone, photos, time, choice:a|b|c */
    static final class Field {
        final String key, label, type, def, hint;
        Field(String key, String label, String type, String def, String hint) {
            this.key = key; this.label = label; this.type = type; this.def = def; this.hint = hint;
        }
    }

    static final class Kind {
        final int id, cat, size; final String key, name, desc, arch, defBg; String title;
        String net; String[] perms = new String[0]; String special; // usage, notif
        final List<Field> fields = new ArrayList<>();

        Kind(int id, String key, String name, String desc, String arch, int size, String defBg) {
            this.id = id; this.key = key; this.name = name; this.desc = desc; this.arch = arch; this.size = size;
            this.defBg = defBg; this.cat = (id - 1) / 10; this.title = name;
        }

        Kind t(String title) { this.title = title; return this; }
        Kind net(String n) { net = n; return this; }
        Kind perm(String... p) { perms = p; return this; }
        Kind special(String s) { special = s; return this; }
        Kind f(String key, String label, String type, String def) { fields.add(new Field(key, label, type, def, null)); return this; }
        Kind f(String key, String label, String type, String def, String hint) { fields.add(new Field(key, label, type, def, hint)); return this; }

        String p(String k) { return "k" + id + "." + k; }

        String get(Store s, String key) {
            if (key.equals("city")) return Net.cityName(s); // город общий для всех погодных виджетов
            for (Field f : fields) if (f.key.equals(key)) return s.str(p("f." + key), f.def);
            return s.str(p("f." + key), "");
        }
        void set(Store s, String key, String v) { s.put(p("f." + key), v); }
    }

    static final Kind PLACEHOLDER = new Kind(0, "none", "Виджет", "", "value", Cards.M, "glass_dark");

    static final int S = Cards.S, W = Cards.W, M = Cards.M, L = Cards.L;
    static final String CAL = Manifest.permission.READ_CALENDAR;
    static final String STEPS = "android.permission.ACTIVITY_RECOGNITION";
    static final String MIC = Manifest.permission.RECORD_AUDIO;
    static final String CALL = Manifest.permission.CALL_PHONE;
    static final String PHOTOS = android.os.Build.VERSION.SDK_INT >= 33 ? "android.permission.READ_MEDIA_IMAGES" : Manifest.permission.READ_EXTERNAL_STORAGE;
    static final String NOTIF = "android.permission.POST_NOTIFICATIONS";
    static final String HEART = "android.permission.health.READ_HEART_RATE";

    static final String MONEY_UNITS = "choice:₸|$|€|₽";

    static final Kind[] ALL = {
        // ── 1. Время и дата ─────────────────────────────────────
        new Kind(1, "clock_min", "Минималистичные часы", "Крупное время и дата — ничего лишнего", "clock", M, "clear").t("Сейчас"),
        new Kind(2, "world", "Часы с мировыми городами", "Нью-Йорк, Лондон, Курык — время и разница", "world", M, "glass_night").t("Мировое время")
                .f("c1", "Город 1", "tz", "Нью-Йорк").f("c2", "Город 2", "tz", "Лондон").f("c3", "Город 3", "tz", "Курык"),
        new Kind(3, "newyear", "Отсчёт до Нового года", "Сколько дней и часов до 1 января", "value", S, "stars").t("До Нового года"),
        new Kind(4, "birthday", "Отсчёт до дня рождения", "Дни до дня рождения — своего или близкого", "value", S, "rosegold").t("День рождения")
                .f("name", "Чей день рождения", "text", "Мой").f("date", "Дата (ДД.ММ.ГГГГ)", "date", "15.03.2011"),
        new Kind(5, "year", "Прогресс года в процентах", "Какая часть года уже прошла", "value", S, "navy").t("Прогресс года"),
        new Kind(6, "daypct", "Прогресс дня", "Сколько часов дня прошло и сколько осталось", "value", S, "dawn").t("Прогресс дня"),
        new Kind(7, "weekno", "Номер недели", "Номер недели в году и её даты", "value", S, "paper").t("Неделя"),
        new Kind(8, "month", "Календарь на месяц", "Месяц сеткой, сегодня обведено", "grid", L, "paper").t("Календарь"),
        new Kind(9, "event", "Ближайшее событие", "Следующее событие из календаря телефона и своих дат", "value", M, "glass_dark").t("Ближайшее событие")
                .perm(CAL).f("own", "Свои события (ДД.ММ ЧЧ:ММ Название)", "lines", "", "25.12 18:00 Ёлка в школе"),
        new Kind(10, "analog", "Аналоговые часы в ретро-стиле", "Эмаль, римские цифры, стрелки «бреге»", "analog", S, "clear").t("Ретро-часы"),

        // ── 2. Погода и природа ─────────────────────────────────
        new Kind(11, "weather", "Погода сейчас", "Температура, ощущается, ветер, влажность", "value", M, "kok").t("Погода").net("weather")
                .f("city", "Город", "city", "Курык"),
        new Kind(12, "forecast", "Прогноз на неделю", "7 дней: днём и ночью, вероятность осадков", "list", L, "ocean").t("Прогноз").net("weather")
                .f("city", "Город", "city", "Курык"),
        new Kind(13, "wind", "Сила ветра", "Скорость, порывы и направление с компасом", "value", S, "glass_blue").t("Ветер").net("weather")
                .f("city", "Город", "city", "Курык"),
        new Kind(14, "sun", "Восход и закат", "Время восхода, заката и длина дня — считается без интернета", "value", M, "sunset").t("Солнце")
                .f("city", "Город", "city", "Курык"),
        new Kind(15, "moon", "Фаза луны", "Фаза, освещённость, ближайшее полнолуние", "value", S, "midnight").t("Луна"),
        new Kind(16, "sea", "Температура моря", "Каспий у вашего города: вода и волна", "value", S, "waves").t("Море").net("marine")
                .f("city", "Город", "city", "Курык"),
        new Kind(17, "air", "Качество воздуха", "Индекс AQI, PM2.5 и PM10", "value", S, "mint").t("Воздух").net("air")
                .f("city", "Город", "city", "Курык"),
        new Kind(18, "uv", "УФ-индекс", "Сейчас и максимум за день, нужен ли крем", "value", S, "citrus").t("УФ-индекс").net("weather")
                .f("city", "Город", "city", "Курык"),
        new Kind(19, "rain", "Вероятность дождя по часам", "График на 12 часов вперёд", "value", M, "glass_smoke").t("Осадки").net("weather")
                .f("city", "Город", "city", "Курык"),
        new Kind(20, "tide", "Время прилива и отлива", "Ближайшие максимум и минимум уровня моря", "value", M, "ocean").t("Прилив и отлив").net("marine")
                .f("city", "Город", "city", "Курык"),

        // ── 3. Продуктивность ───────────────────────────────────
        new Kind(21, "todo", "Список дел на сегодня", "Нажмите на дело — отметится. Выполненные исчезнут завтра", "list", L, "paper").t("Дела на сегодня"),
        new Kind(22, "top3", "Три главные задачи дня", "Только три — самое важное. Каждый день заново", "list", M, "kraft").t("Три главных"),
        new Kind(23, "pomodoro", "Pomodoro-таймер", "25 минут работы, 5 отдыха; живой обратный отсчёт", "value", S, "terracotta").t("Pomodoro")
                .perm(NOTIF).f("work", "Работа, мин", "num", "25").f("rest", "Отдых, мин", "num", "5"),
        new Kind(24, "note", "Быстрая заметка", "Нажмите и пишите — заметка сразу на экране", "text", M, "lined").t("Заметка"),
        new Kind(25, "voice", "Голосовая заметка одной кнопкой", "Одна кнопка — запись; последние записи списком", "list", M, "glass_dark").t("Голосовые").perm(MIC),
        new Kind(26, "deadlines", "Дедлайны проектов", "Проекты по сроку: сколько дней осталось", "list", M, "graphite").t("Дедлайны")
                .f("list", "Проекты (ДД.ММ Название)", "lines", "20.12 Логотип для кафе\n28.12 Сайт-визитка\n15.01 Курсовая"),
        new Kind(27, "worktime", "Трекер времени на работу", "Старт/стоп; сегодня и за неделю", "value", S, "concrete").t("Работа"),
        new Kind(28, "focus", "Счётчик часов фокуса", "Часы глубокой работы за день к цели", "value", S, "forest").t("Фокус")
                .f("goal", "Цель, часов в день", "num", "4"),
        new Kind(29, "morning", "Чек-лист на утро", "Утренние дела, обнуляется каждый день", "list", M, "peach").t("Утро")
                .f("list", "Пункты", "lines", "Заправить кровать\nСтакан воды\nЗарядка 10 минут\nДуш\nЗавтрак\nСобрать рюкзак"),
        new Kind(30, "evening", "Чек-лист на вечер", "Вечерние дела, обнуляется каждый день", "list", M, "lavender").t("Вечер")
                .f("list", "Пункты", "lines", "Домашнее задание\nСобрать рюкзак на завтра\nОдежда на завтра\nТелефон на зарядку\nЧтение 20 минут\nСпать до 23:00"),

        // ── 4. Учёба и английский ───────────────────────────────
        new Kind(31, "word", "Слово дня", "Английское слово, транскрипция, перевод, пример", "text", M, "paper").t("Word of the day"),
        new Kind(32, "idiom", "Фраза дня (идиома)", "Идиома, смысл и пример", "text", M, "kraft").t("Idiom of the day"),
        new Kind(33, "cards", "Карточки для запоминания слов", "Слово → нажмите → перевод. «Знаю» / «Ещё раз»", "text", M, "grid").t("Карточки")
                .f("own", "Свои слова (слово — перевод)", "lines", "", "ubiquitous — вездесущий"),
        new Kind(34, "exam", "Отсчёт до экзамена", "Дни до экзамена и полоса подготовки", "value", S, "chalk").t("Экзамен")
                .f("name", "Экзамен", "text", "Итоговый экзамен").f("date", "Дата (ДД.ММ.ГГГГ)", "date", "25.05.2027"),
        new Kind(35, "verb", "Неправильный глагол дня", "Три формы, перевод и пример", "text", M, "blueprint").t("Irregular verb"),
        new Kind(36, "streak", "Серия дней занятий (streak)", "Отмечайте день — серия растёт", "value", S, "ember").t("Серия занятий"),
        new Kind(37, "lessons", "Расписание уроков", "Расписание 9«А» на сегодня с отсчётом", "list", L, "glass_dark").t("Сабақ кестесі"),
        new Kind(38, "enquote", "Цитата великого человека на английском", "Цитата, автор и перевод", "text", M, "ink").t("Quote of the day"),
        new Kind(39, "fact", "Факт дня", "Короткий удивительный факт", "text", M, "nebula").t("Факт дня"),
        new Kind(40, "studygoal", "Цель недели в учёбе", "Цель, счётчик и полоса — обнуляется в понедельник", "value", S, "sage").t("Цель недели")
                .f("goal", "Цель", "text", "Выучить новых слов").f("target", "Сколько", "num", "50"),

        // ── 5. Здоровье и спорт ─────────────────────────────────
        new Kind(41, "steps", "Шаги за день", "Шагомер телефона, цель 10 000", "value", S, "mint").t("Шаги").perm(STEPS)
                .f("goal", "Цель, шагов", "num", "10000"),
        new Kind(42, "water", "Стаканы выпитой воды", "+1 стакан одним нажатием", "value", S, "kokblue").t("Вода")
                .f("goal", "Цель, стаканов", "num", "8"),
        new Kind(43, "sleep", "Часы сна", "«Ложусь» вечером и «Встал» утром — и видно, сколько спали", "value", S, "midnight").t("Сон")
                .f("goal", "Норма, часов", "num", "8"),
        new Kind(44, "pulse", "Пульс (с часов)", "Последний пульс из Health Connect (Android 14+) или вручную", "value", S, "wine").t("Пульс").perm(HEART),
        new Kind(45, "workout", "Таймер тренировки", "Интервалы: работа / отдых × раунды", "value", S, "ember").t("Тренировка")
                .perm(NOTIF).f("work", "Работа, сек", "num", "40").f("rest", "Отдых, сек", "num", "20").f("rounds", "Раундов", "num", "8"),
        new Kind(46, "pushups", "Отжимания за день", "+1, +5, +10; рекорд и всего", "value", S, "concrete").t("Отжимания")
                .f("goal", "Цель на день", "num", "50"),
        new Kind(47, "stretch", "Напоминание размяться", "Каждый час днём — уведомление размяться", "value", S, "olive").t("Разминка")
                .perm(NOTIF).f("every", "Каждые, мин", "num", "60").f("from", "С (час)", "num", "9").f("to", "До (час)", "num", "21"),
        new Kind(48, "screen", "Время на экране", "Сколько сегодня в телефоне и в каких приложениях", "list", M, "graphite").t("Экранное время").special("usage"),
        new Kind(49, "breath", "Дыхательное упражнение одной кнопкой", "Нажмите — дыхание 4-7-8 с анимацией", "value", S, "sage").t("Дыхание"),
        new Kind(50, "trainings", "Календарь тренировок", "Отмечайте дни тренировок в календаре", "grid", L, "concrete").t("Тренировки"),

        // ── 6. Финансы ──────────────────────────────────────────
        new Kind(51, "rates", "Курс доллара и евро к тенге", "USD, EUR, RUB к тенге и изменение за день", "list", M, "graphite").t("Курс валют").net("rates"),
        new Kind(52, "spend", "Расходы за день", "+ расход одним нажатием, сумма за день", "value", S, "paper").t("Расходы сегодня")
                .f("cur", "Валюта", MONEY_UNITS, "₸"),
        new Kind(53, "budget", "Баланс бюджета на месяц", "Сколько осталось из бюджета и сколько можно в день", "value", M, "olive").t("Бюджет месяца")
                .f("budget", "Бюджет на месяц", "num", "100000").f("cur", "Валюта", MONEY_UNITS, "₸"),
        new Kind(54, "savings", "Прогресс накопления на цель", "Цель, сколько отложено и полоса", "value", S, "rosegold").t("Накопления")
                .f("goal", "На что копим", "text", "Новый ноутбук").f("target", "Сколько нужно", "num", "350000").f("cur", "Валюта", MONEY_UNITS, "₸"),
        new Kind(55, "btc", "Курс биткоина", "BTC в долларах и тенге, изменение за 24 ч", "value", S, "ink").t("Bitcoin").net("btc"),
        new Kind(56, "freelance", "Доход от фриланса за месяц", "+ доход; месяц и прошлый месяц", "value", S, "forest").t("Фриланс")
                .f("cur", "Валюта", MONEY_UNITS, "₸"),
        new Kind(57, "bills", "Напоминание об оплатах", "Ежемесячные платежи по дате; нажмите — оплачено", "list", M, "paper").t("Оплаты")
                .f("list", "Платежи (день Название сумма)", "lines", "5 Интернет 6500\n10 Телефон 3000\n20 Спортзал 12000\n25 Подписка музыка 990"),
        new Kind(58, "convert", "Конвертер валют", "Быстрый пересчёт: на виджете и полный конвертер", "value", M, "glass_dark").t("Конвертер").net("rates")
                .f("amount", "Сумма", "num", "100").f("from", "Из", "choice:USD|EUR|RUB|KZT|CNY|TRY|AED|GBP", "USD").f("to", "В", "choice:KZT|USD|EUR|RUB|CNY|TRY|AED|GBP", "KZT"),
        new Kind(59, "stocks", "Цены на акции", "Цены и изменение за день (Stooq)", "list", M, "navy").t("Акции").net("stocks")
                .f("list", "Тикеры через запятую", "text", "AAPL, MSFT, NVDA, TSLA, GOOGL"),
        new Kind(60, "nospend", "Счётчик «дней без лишних трат»", "Отмечайте дни без лишних покупок", "value", S, "sage").t("Без лишних трат"),

        // ── 7. Привычки и мотивация ─────────────────────────────
        new Kind(61, "habits", "Трекер привычек", "Привычки и отметки за 7 дней", "list", L, "paper").t("Привычки")
                .f("list", "Привычки", "lines", "Зарядка\nЧтение\nАнглийский 15 мин\nБез сладкого\n8 стаканов воды"),
        new Kind(62, "quote", "Цитата дня", "Мысль на день", "text", M, "ink").t("Цитата дня"),
        new Kind(63, "yeargoal", "Цель года", "Главная цель и прогресс против хода года", "value", M, "aurora").t("Цель года")
                .f("goal", "Цель", "text", "Сдать экзамены на отлично"),
        new Kind(64, "clean", "Счётчик дней без вредной привычки", "Сколько дней держитесь и рекорд", "value", S, "forest").t("Держусь")
                .f("what", "Без чего", "text", "без сладкого").f("since", "С какого дня (ДД.ММ.ГГГГ)", "date", ""),
        new Kind(65, "affirm", "Аффирмация дня", "Тёплая фраза для себя", "text", S, "blush").t("Аффирмация"),
        new Kind(66, "wishes", "Доска желаний (фото)", "Ваши фото мечты — коллажем", "image", L, "ink").t("Доска желаний")
                .f("photos", "Фото (до 4)", "photos", "").f("caption", "Подпись", "text", "Всё получится"),
        new Kind(67, "proud", "«Чем я горжусь сегодня»", "Записывайте маленькие победы дня", "list", M, "peach").t("Горжусь сегодня"),
        new Kind(68, "pages", "Счётчик прочитанных страниц", "+10 страниц; сегодня, за год, цель", "value", S, "kraft").t("Чтение")
                .f("goal", "Страниц в день", "num", "20"),
        new Kind(69, "books", "Список книг на год", "Книги: нажмите — прочитано", "list", L, "paper").t("Книги года")
                .f("goal", "Цель, книг", "num", "12").f("list", "Книги", "lines", "Абай — Слова назидания\nМ. Ауэзов — Путь Абая\nДж. Оруэлл — 1984\nА. Сент-Экзюпери — Маленький принц\nР. Брэдбери — 451° по Фаренгейту"),
        new Kind(70, "challenge", "Прогресс личного челленджа (30 дней)", "30 клеток — отмечайте каждый день", "grid", M, "ember").t("Челлендж 30 дней")
                .f("name", "Челлендж", "text", "30 дней без соцсетей до обеда"),

        // ── 8. Связь и быстрые действия ─────────────────────────
        new Kind(71, "contacts", "Избранные контакты", "До 6 контактов — звонок одним нажатием", "buttons", M, "glass_dark").t("Избранные")
                .perm(CALL).f("list", "Контакты (Имя: номер)", "contacts", ""),
        new Kind(72, "mom", "Быстрый звонок маме", "Одна кнопка — звонок", "buttons", S, "blush").t("Позвонить")
                .perm(CALL).f("name", "Кому", "text", "Мама").f("phone", "Номер", "phone", ""),
        new Kind(73, "whatsapp", "Открыть WhatsApp-чат одной кнопкой", "Чат с нужным человеком сразу", "buttons", S, "forest").t("WhatsApp")
                .f("name", "С кем", "text", "Мама").f("phone", "Номер", "phone", ""),
        new Kind(74, "torch", "Включить фонарик", "Нажмите — свет", "buttons", S, "ink").t("Фонарик"),
        new Kind(75, "wifi", "Wi-Fi и Bluetooth", "Состояние и быстрые панели", "buttons", M, "glass_dark").t("Связь"),
        new Kind(76, "qr", "QR-код своего контакта", "Отсканируют — сохранят ваш контакт", "image", S, "snow").t("Мой контакт")
                .f("name", "Имя", "text", "").f("phone", "Телефон", "phone", "").f("email", "Почта", "text", "").f("ig", "Instagram / сайт", "text", ""),
        new Kind(77, "translate", "Быстрый перевод текста", "Нажмите — переводчик RU ⇄ EN ⇄ KZ", "value", M, "paper").t("Перевод"),
        new Kind(78, "calc", "Калькулятор", "Считает прямо на рабочем столе", "pad", L, "graphite").t("Калькулятор"),
        new Kind(79, "scan", "Сканер документов", "Снимок → чёткий скан → PDF", "buttons", S, "concrete").t("Сканер"),
        new Kind(80, "record", "Запись экрана", "Старт и стоп записи экрана", "buttons", S, "ink").t("Запись экрана").perm(NOTIF),

        // ── 9. Развлечения ──────────────────────────────────────
        new Kind(81, "music", "Сейчас играет (музыка)", "Трек, исполнитель, обложка и управление", "value", M, "nebula").t("Сейчас играет").special("notif"),
        new Kind(82, "podcast", "Подкаст дня", "Подборка: каждый день новый", "text", M, "wine").t("Подкаст дня"),
        new Kind(83, "memories", "Фото-воспоминания «год назад»", "Ваши фото этого дня в прошлые годы", "image", L, "ink").t("Год назад").perm(PHOTOS),
        new Kind(84, "randphoto", "Случайное фото из галереи", "Новое фото каждый час или по нажатию", "image", M, "ink").t("Из галереи").perm(PHOTOS),
        new Kind(85, "match", "Счёт спортивного матча", "Последний и следующий матч команды", "value", M, "forest").t("Матч").net("sport")
                .f("team", "Команда (латиницей)", "text", "Kairat"),
        new Kind(86, "series", "Новые серии сериалов", "Когда выходят новые серии", "list", M, "nebula").t("Сериалы").net("tv")
                .f("list", "Сериалы (по-английски)", "lines", "Wednesday\nThe Last of Us\nStranger Things\nThe Boys"),
        new Kind(87, "joke", "Анекдот дня", "Добрый школьный анекдот", "text", M, "citrus").t("Анекдот дня"),
        new Kind(88, "ttt", "Мини-игра (крестики-нолики)", "Вы — ×, телефон — ○. Счёт сохраняется", "ttt", M, "chalk").t("Крестики-нолики"),
        new Kind(89, "pet", "Виртуальный питомец", "Кормите, играйте, укладывайте спать", "value", M, "peach").t("Питомец")
                .f("name", "Имя питомца", "text", "Мурзик"),
        new Kind(90, "art", "Картина дня из музея", "Шедевр из Чикагского института искусств", "image", L, "ink").t("Картина дня").net("art"),

        // ── 10. Для дизайнера и фрилансера ──────────────────────
        new Kind(91, "palette", "Палитра цветов дня", "5 гармоничных цветов с HEX", "image", M, "snow").t("Палитра дня"),
        new Kind(92, "font", "Шрифт дня", "Каждый день — новый шрифт с кириллицей", "text", M, "paper").t("Шрифт дня"),
        new Kind(93, "inspo", "Лента вдохновения (Behance, Dribbble)", "Фото дня, задание и быстрый вход на Behance/Dribbble", "image", L, "ink").t("Вдохновение").net("insp"),
        new Kind(94, "orders", "Новые заказы", "Список заказов и вход на биржи", "list", M, "glass_dark").t("Заказы")
                .f("sites", "Биржи (Название ссылка)", "lines", "Kwork https://kwork.ru/projects\nUpwork https://www.upwork.com/nx/find-work/\nFiverr https://www.fiverr.com/"),
        new Kind(95, "clients", "Статус клиентов (ждёт, в работе, сдано)", "Нажмите на клиента — статус меняется", "list", M, "paper").t("Клиенты")
                .f("list", "Клиенты", "lines", "Кафе «Арай» — логотип\nФитнес-клуб — баннеры\nАйгуль — визитки"),
        new Kind(96, "projects", "Счётчик выполненных проектов", "Сданные проекты за месяц и всего", "value", S, "terrazzo").t("Проекты"),
        new Kind(97, "billable", "Таймер оплачиваемых часов", "Старт/стоп и сколько заработано по ставке", "value", S, "graphite").t("Оплачиваемые часы")
                .f("rate", "Ставка в час", "num", "5000").f("cur", "Валюта", MONEY_UNITS, "₸"),
        new Kind(98, "mail", "Новые письма от клиентов", "Клиенты одной кнопкой: открыть почту или написать", "buttons", M, "glass_dark").t("Почта клиентов")
                .f("list", "Клиенты (Имя: почта)", "lines", "Арай: hello@arai.kz\nФитнес: info@fit.kz"),
        new Kind(99, "price", "Курс доллара для расчёта цены", "Ваш прайс в $ и сразу в тенге", "list", M, "olive").t("Прайс в тенге").net("rates")
                .f("list", "Услуги (Название цена в $)", "lines", "Логотип 60\nВизитка 15\nБаннер 25\nЛендинг 250\nЧас работы 12"),
        new Kind(100, "incomegoal", "Цель по доходу на месяц", "Доход месяца (из «Фриланса») против цели", "value", M, "forest").t("Цель по доходу")
                .f("goal", "Цель на месяц", "num", "300000").f("cur", "Валюта", MONEY_UNITS, "₸"),

        // ── 11. Расписание 9«А» (те же 9 видов, теперь любого размера) ──
        new Kind(101, "day", "Расписание на день", "Все уроки сегодня, текущий урок и отсчёт до звонка", "list", L, "clear"),
        new Kind(102, "now", "Сейчас", "Текущий урок крупно и сколько осталось", "value", S, "glass_dark"),
        new Kind(103, "line", "Строка", "Урок и следующий урок в одну строку", "value", W, "glass_dark"),
        new Kind(104, "week", "Неделя", "Вся неделя, сегодняшний день подсвечен", "list", L, "paper"),
        new Kind(105, "bells", "Звонки", "Звонки на день: начало и конец каждого урока", "list", M, "chalk"),
        new Kind(106, "clock", "Часы и урок", "Большие часы, дата и текущий урок", "clock", M, "clear"),
        new Kind(107, "progress", "Прогресс дня", "Сколько уроков позади и полоса учебного дня", "value", S, "midnight"),
        new Kind(108, "tomorrow", "Завтра", "Уроки следующего учебного дня", "list", M, "grid"),
        new Kind(109, "mini", "Мини", "Только урок и таймер", "value", W, "ink"),
    };

    static Kind byId(int id) { return id >= 1 && id <= ALL.length ? ALL[id - 1] : null; }

    static List<Kind> inCategory(int cat) {
        List<Kind> out = new ArrayList<>();
        for (Kind k : ALL) if (k.cat == cat) out.add(k);
        return out;
    }

    // ── диспетчер по разделам ───────────────────────────────────
    static Card build(Context c, Kind k, int size, int wid) {
        Store s = new Store(c);
        switch (k.cat) {
            case 0: return KTime.build(c, k, s, size, wid);
            case 1: return KWeather.build(c, k, s, size, wid);
            case 2: return KProd.build(c, k, s, size, wid);
            case 3: return KStudy.build(c, k, s, size, wid);
            case 4: return KHealth.build(c, k, s, size, wid);
            case 5: return KMoney.build(c, k, s, size, wid);
            case 6: return KHabits.build(c, k, s, size, wid);
            case 7: return KComm.build(c, k, s, size, wid);
            case 8: return KFun.build(c, k, s, size, wid);
            case SCHEDULE: return KSchedule.build(c, k, s, size, wid);
            default: return KDesign.build(c, k, s, size, wid);
        }
    }

    static void act(Context c, Kind k, String act, String arg, int wid) {
        Store s = new Store(c);
        switch (k.cat) {
            case 0: KTime.act(c, k, s, act, arg); break;
            case 1: KWeather.act(c, k, s, act, arg); break;
            case 2: KProd.act(c, k, s, act, arg); break;
            case 3: KStudy.act(c, k, s, act, arg); break;
            case 4: KHealth.act(c, k, s, act, arg); break;
            case 5: KMoney.act(c, k, s, act, arg); break;
            case 6: KHabits.act(c, k, s, act, arg); break;
            case 7: KComm.act(c, k, s, act, arg); break;
            case 8: KFun.act(c, k, s, act, arg); break;
            case SCHEDULE: KSchedule.act(c, k, s, act, arg); break;
            default: KDesign.act(c, k, s, act, arg); break;
        }
    }

    /** Текст, введённый в InputActivity для действия act. */
    static void input(Context c, Kind k, String act, String text) {
        act(c, k, "in:" + act, text, 0);
    }

    private Kinds() {}
}
