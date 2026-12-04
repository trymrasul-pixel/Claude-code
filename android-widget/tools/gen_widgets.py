#!/usr/bin/env python3
"""
Генератор виджетов «Сабақ кестесі».

Для каждого вида виджета создаёт:
  res/layout/w_<key>_s.xml  — вариант с тенью под текстом (для прозрачных фонов)
  res/layout/w_<key>_p.xml  — вариант без тени (для фонов-подложек)
  res/xml/info_<key>.xml    — описание виджета для лаунчера
  src/.../<Class>.java      — провайдер (кроме ScheduleWidget — он базовый с v1)
а также res/values/styles.xml, res/values/strings.xml и AndroidManifest.xml.

Запуск:  python3 tools/gen_widgets.py
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PKG = "kz.kestesi.widget"
SRC = os.path.join(ROOT, "src", *PKG.split("."))
A = 'xmlns:android="http://schemas.android.com/apk/res/android"'

# key, класс, название, описание, minW, minH, cellsW, cellsH, фон превью
TYPES = [
    ("day",      "ScheduleWidget", "Расписание на день", "Все уроки сегодня: время, текущий урок, отсчёт", 250, 240, 4, 4, "aurora"),
    ("now",      "NowWidget",      "Сейчас",             "Текущий урок крупно и сколько осталось",       140, 140, 2, 2, "sunset"),
    ("line",     "LineWidget",     "Строка",             "Урок и следующий урок в одну строку",          250, 50,  4, 1, "glass_dark"),
    ("week",     "WeekWidget",     "Неделя",             "Вся неделя сеткой, сегодня подсвечено",        280, 250, 4, 4, "grid"),
    ("bells",    "BellsWidget",    "Звонки",             "Расписание звонков на день",                   150, 220, 2, 3, "chalk"),
    ("clock",    "ClockWidget",    "Часы и урок",        "Большие часы, дата и текущий урок",            250, 120, 4, 2, "mountains"),
    ("progress", "ProgressWidget", "Прогресс дня",       "Сколько уроков прошло и полоса дня",           140, 140, 2, 2, "midnight"),
    ("tomorrow", "TomorrowWidget", "Завтра",             "Уроки следующего учебного дня",                200, 220, 3, 3, "lined"),
    ("mini",     "MiniWidget",     "Мини",               "Только урок и таймер",                         140, 50,  2, 1, "ink"),
]

TUE = [("13:40", "14:20", "Қазақстан тарихы"), ("14:25", "15:05", "Орыс тілі"), ("15:15", "15:55", "Физика"),
       ("16:00", "16:40", "Қазақ тілі"), ("16:50", "17:30", "Химия"), ("17:35", "18:15", "Еңбек"), ("18:20", "19:00", "Құқық")]
WEEK = [
    ["Сынып", "Орыс т.", "Химия", "Шетел т.", "Алгебра", "Биол.", "Ж.қауіпс."],
    ["Қаз.тар.", "Орыс т.", "Физика", "Қазақ т.", "Химия", "Еңбек", "Құқық"],
    ["Д.тарих", "Әдеб.", "Дене", "Инф.", "Геогр.", "Алгебра", ""],
    ["Қаз.тар.", "Орыс т.", "Геом.", "Шетел т.", "Қазақ т.", "Дене", "Заң"],
    ["Биол.", "Шетел т.", "Әдеб.", "Физика", "Алгебра", "Спорт", ""],
]
WEEK_H = ["Дс", "Сс", "Ср", "Бс", "Жм"]


def tv(id_, style, text, w="match_parent", extra=""):
    return (f'<TextView android:id="@+id/{id_}" style="@style/{{V}}.{style}"\n'
            f'            android:layout_width="{w}" android:layout_height="wrap_content"\n'
            f'            android:text="{text}" {extra}/>')


def status_block(top="5dp", size=None):
    sz = f'android:textSize="{size}" ' if size else ""
    return f'''
        {tv("small", "Status", "аяқталуына 24:59 қалды", extra=f'android:layout_marginTop="{top}" {sz}')}
        <Chronometer android:id="@+id/chrono" style="@style/{{V}}.Status"
            android:layout_width="match_parent" android:layout_height="wrap_content"
            android:layout_marginTop="{top}" {sz}android:visibility="gone" />'''


def progress(id_="progress", h=2, top="11dp", bottom="5dp", value=380):
    return f'''
        <ProgressBar android:id="@+id/{id_}"
            style="@android:style/Widget.Material.ProgressBar.Horizontal"
            android:layout_width="match_parent" android:layout_height="{h}dp"
            android:minHeight="{h}dp" android:maxHeight="{h}dp"
            android:layout_marginTop="{top}" android:layout_marginBottom="{bottom}"
            android:max="1000" android:progress="{value}"
            android:progressDrawable="@drawable/progress" />'''


def header_row(left="Бүгін · Сейсенбі", right="9«А»"):
    return f'''
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="horizontal">
            {tv("header", "Meta", left, w="0dp", extra='android:layout_weight="1" ')}
            {tv("cls", "Meta", right, w="wrap_content")}
        </LinearLayout>'''


def lesson_rows(time_w="84dp", with_num=True, start_only=False, sizes=("11sp", "12sp", "14sp"), gap="6dp"):
    out = []
    for i, (a, b, s) in enumerate(TUE, 1):
        t = a if start_only else f"{a}–{b}"
        num = (f'<TextView android:id="@+id/num{i}" style="@style/{{V}}.Num" android:textSize="{sizes[0]}"\n'
               f'                android:layout_width="18dp" android:layout_height="wrap_content" android:text="{i}" />') if with_num else ""
        out.append(f'''
        <LinearLayout android:id="@+id/row{i}" android:layout_width="match_parent" android:layout_height="wrap_content"
            android:layout_marginTop="{gap}" android:gravity="center_vertical" android:orientation="horizontal">
            {num}
            <TextView android:id="@+id/time{i}" style="@style/{{V}}.Time" android:textSize="{sizes[1]}"
                android:layout_width="{time_w}" android:layout_height="wrap_content" android:text="{t}" />
            <TextView android:id="@+id/subj{i}" style="@style/{{V}}.Subj" android:textSize="{sizes[2]}"
                android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
                android:text="{s}" />
        </LinearLayout>''')
    return "".join(out)


CONTENT = {
    "day": lambda: header_row() + f'''
        {tv("big", "Big", "Физика", extra='android:layout_marginTop="9dp" ')}''' + status_block() + progress() + lesson_rows(),

    "now": lambda: header_row("Бүгін · Сс") + f'''
        <TextView android:id="@+id/big" style="@style/{{V}}.Big" android:textSize="23sp"
            android:layout_width="match_parent" android:layout_height="wrap_content"
            android:layout_marginTop="8dp" android:singleLine="false" android:maxLines="2"
            android:text="Физика" />''' + status_block("4dp", "12sp") + progress(top="10dp", bottom="0dp") + f'''
        {tv("next", "Status", "Келесі → Қазақ тілі · 16:00", extra='android:layout_marginTop="8dp" android:textSize="11.5sp" ')}''',

    "line": lambda: f'''
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content"
            android:layout_weight="1" android:orientation="vertical">
            {tv("big", "Big", "Физика", extra='android:textSize="18sp" ')}''' + status_block("3dp", "11.5sp") + f'''
        </LinearLayout>
        <LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:layout_marginStart="12dp" android:gravity="end" android:orientation="vertical">
            {tv("nextlbl", "Meta", "Келесі", w="wrap_content")}
            {tv("next", "Subj", "Қазақ тілі · 16:00", w="wrap_content", extra='android:layout_marginTop="4dp" android:textSize="13sp" ')}
        </LinearLayout>''',

    "week": lambda: header_row("Апта", "9«А»") + f'''
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
            android:layout_marginTop="10dp" android:orientation="horizontal">''' + "".join(
        f'''
            <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content"
                android:layout_weight="1" android:orientation="vertical" android:layout_marginEnd="{'0dp' if d == 4 else '5dp'}">
                <TextView android:id="@+id/wkh{d}" style="@style/{{V}}.Meta" android:textSize="11sp"
                    android:layout_width="match_parent" android:layout_height="wrap_content" android:text="{WEEK_H[d]}" />''' + "".join(
            f'''
                <TextView android:id="@+id/wk{d}_{r}" style="@style/{{V}}.Cell"
                    android:layout_width="match_parent" android:layout_height="wrap_content"
                    android:layout_marginTop="{'8dp' if r == 0 else '5dp'}" android:text="{WEEK[d][r]}" />''' for r in range(7)) + '''
            </LinearLayout>''' for d in range(5)) + '''
        </LinearLayout>''',

    "bells": lambda: header_row("Қоңыраулар", "Сс") + "".join(f'''
        <LinearLayout android:id="@+id/row{i}" android:layout_width="match_parent" android:layout_height="wrap_content"
            android:layout_marginTop="{'12dp' if i == 1 else '8dp'}" android:gravity="center_vertical" android:orientation="horizontal">
            <TextView android:id="@+id/num{i}" style="@style/{{V}}.Num" android:textSize="11sp"
                android:layout_width="18dp" android:layout_height="wrap_content" android:text="{i}" />
            <TextView android:id="@+id/time{i}" style="@style/{{V}}.Time" android:textSize="14sp"
                android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
                android:text="{a} – {b}" />
            <TextView android:id="@+id/dur{i}" style="@style/{{V}}.Num" android:textSize="11sp"
                android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="40′" />
        </LinearLayout>''' for i, (a, b, _) in enumerate(TUE, 1)),

    "clock": lambda: f'''
        <TextClock android:id="@+id/clock" style="@style/{{V}}.Clock"
            android:layout_width="match_parent" android:layout_height="wrap_content"
            android:format24Hour="HH:mm" android:format12Hour="h:mm" />
        <TextClock android:id="@+id/date" style="@style/{{V}}.Meta"
            android:layout_width="match_parent" android:layout_height="wrap_content"
            android:layout_marginTop="2dp"
            android:format24Hour="EEEE, d MMMM" android:format12Hour="EEEE, d MMMM" />
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
            android:layout_marginTop="10dp" android:gravity="center_vertical" android:orientation="horizontal">
            {tv("big", "Subj", "Физика", w="wrap_content", extra='android:textSize="15sp" android:fontFamily="sans-serif-medium" ')}
            <TextView android:id="@+id/small" style="@style/{{V}}.Status"
                android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
                android:layout_marginStart="10dp" android:text="аяқталуына 24:59 қалды" />
            <Chronometer android:id="@+id/chrono" style="@style/{{V}}.Status"
                android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
                android:layout_marginStart="10dp" android:visibility="gone" />
        </LinearLayout>''',

    "progress": lambda: header_row("Бүгін · Сс", "") + f'''
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
            android:layout_marginTop="6dp" android:baselineAligned="true" android:orientation="horizontal">
            {tv("count", "Big", "3", w="wrap_content", extra='android:textSize="44sp" ')}
            {tv("total", "Big", "/7", w="wrap_content", extra='android:textSize="20sp" ')}
        </LinearLayout>
        {tv("big", "Subj", "Физика", extra='android:layout_marginTop="2dp" android:textSize="13sp" ')}''' + status_block("3dp", "11.5sp") + progress(h=4, top="10dp", bottom="0dp", value=420) + f'''
        {tv("range", "Meta", "13:40 → 19:00", extra='android:layout_marginTop="6dp" ')}''',

    "tomorrow": lambda: header_row("Ертең · Сейсенбі") + lesson_rows(time_w="50dp", start_only=True, sizes=("11sp", "12sp", "14sp"), gap="7dp"),

    "mini": lambda: f'''
        {tv("big", "Big", "Физика", extra='android:textSize="17sp" ')}''' + status_block("3dp", "11.5sp"),
}

PAD = {
    "day": (16, 14), "now": (16, 14), "line": (16, 10), "week": (14, 14), "bells": (16, 14),
    "clock": (18, 12), "progress": (16, 14), "tomorrow": (16, 14), "mini": (14, 8),
}


def layout(key, variant, preview_bg):
    content = CONTENT[key]().replace("{V}", variant)
    orient = "horizontal" if key == "line" else "vertical"
    grav = 'android:gravity="center_vertical"' if key in ("line", "mini", "clock") else ""
    ph, pv = PAD[key]
    return f'''<?xml version="1.0" encoding="utf-8"?>
<!-- СГЕНЕРИРОВАНО tools/gen_widgets.py -->
<FrameLayout {A}
    android:id="@+id/root"
    android:layout_width="match_parent"
    android:layout_height="match_parent">

    <ImageView android:id="@+id/bg"
        android:layout_width="match_parent" android:layout_height="match_parent"
        android:scaleType="centerCrop" android:clipToOutline="true"
        android:background="@drawable/clip_round"
        android:src="@drawable/bg_{preview_bg}" />

    <LinearLayout android:id="@+id/content"
        android:layout_width="match_parent" android:layout_height="match_parent"
        android:orientation="{orient}" {grav}
        android:paddingStart="{ph}dp" android:paddingEnd="{ph}dp"
        android:paddingTop="{pv}dp" android:paddingBottom="{pv}dp">
{content}
    </LinearLayout>
</FrameLayout>
'''


STYLES = '''<?xml version="1.0" encoding="utf-8"?>
<!-- СГЕНЕРИРОВАНО tools/gen_widgets.py. S — с тенью (прозрачный фон), P — без тени -->
<resources>
    <style name="S">
        <item name="android:textColor">#FFFFFFFF</item>
        <item name="android:shadowColor">#D9000000</item>
        <item name="android:shadowRadius">6</item>
        <item name="android:shadowDy">1</item>
        <item name="android:includeFontPadding">false</item>
        <item name="android:singleLine">true</item>
        <item name="android:ellipsize">end</item>
    </style>
    <style name="P">
        <item name="android:textColor">#FFFFFFFF</item>
        <item name="android:includeFontPadding">false</item>
        <item name="android:singleLine">true</item>
        <item name="android:ellipsize">end</item>
    </style>
'''
SUB = {
    "Meta":   [("textSize", "10.5sp"), ("textColor", "#8CFFFFFF"), ("fontFamily", "sans-serif-medium"), ("letterSpacing", "0.16"), ("textAllCaps", "true")],
    "Big":    [("textSize", "26sp"), ("fontFamily", "sans-serif-light")],
    "Status": [("textSize", "12.5sp"), ("fontFamily", "sans-serif-medium"), ("textColor", "#FFFFC94A")],
    "Num":    [("textSize", "11sp"), ("fontFamily", "sans-serif-medium")],
    "Time":   [("textSize", "12sp"), ("fontFamily", "sans-serif-condensed"), ("fontFeatureSettings", "tnum")],
    "Subj":   [("textSize", "14sp"), ("fontFamily", "sans-serif")],
    "Cell":   [("textSize", "10.5sp"), ("fontFamily", "sans-serif-condensed")],
    "Clock":  [("textSize", "54sp"), ("fontFamily", "sans-serif-thin"), ("fontFeatureSettings", "tnum")],
}


def styles():
    out = STYLES
    for v in ("S", "P"):
        for name, items in SUB.items():
            out += f'    <style name="{v}.{name}">\n'
            for k, val in items:
                out += f'        <item name="android:{k}">{val}</item>\n'
            out += "    </style>\n"
    return out + "</resources>\n"


def info(key, minw, minh, cw, ch):
    return f'''<?xml version="1.0" encoding="utf-8"?>
<!-- СГЕНЕРИРОВАНО tools/gen_widgets.py -->
<appwidget-provider {A}
    android:minWidth="{minw}dp"
    android:minHeight="{minh}dp"
    android:minResizeWidth="{min(minw, 110)}dp"
    android:minResizeHeight="{min(minh, 40)}dp"
    android:targetCellWidth="{cw}"
    android:targetCellHeight="{ch}"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/w_{key}_p"
    android:previewLayout="@layout/w_{key}_p"
    android:previewImage="@drawable/preview"
    android:configure="{PKG}.ConfigActivity"
    android:widgetFeatures="reconfigurable"
    android:description="@string/desc_{key}" />
'''


def strings():
    out = '''<?xml version="1.0" encoding="utf-8"?>
<!-- СГЕНЕРИРОВАНО tools/gen_widgets.py -->
<resources>
    <string name="app_name">Сабақ кестесі</string>
'''
    for key, _, name, desc, *_ in TYPES:
        out += f'    <string name="name_{key}">{name}</string>\n    <string name="desc_{key}">{desc}</string>\n'
    out += '    <string name="card_desc">Любой из 100 виджетов: время, погода, дела, учёба, здоровье, деньги, привычки, связь, развлечения, дизайн</string>\n'
    for k, n in (("s", "2×2"), ("w", "4×1"), ("m", "4×2"), ("l", "4×4")):
        out += f'    <string name="card_{k}">Виджет {n} · 100 видов</string>\n'
    out += '    <string name="translate_label">Перевести (Сабақ)</string>\n'
    return out + "</resources>\n"


def provider(cls):
    return f'''package {PKG};

// СГЕНЕРИРОВАНО tools/gen_widgets.py
public class {cls} extends BaseWidget {{
}}
'''


CARD_ACTIONS = """
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.intent.action.DATE_CHANGED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />"""

PERMS = [
    "android.permission.RECEIVE_BOOT_COMPLETED",
    ("android.permission.SCHEDULE_EXACT_ALARM", 32),
    "android.permission.USE_EXACT_ALARM",
    "android.permission.INTERNET",
    "android.permission.ACCESS_NETWORK_STATE",
    "android.permission.ACCESS_WIFI_STATE",
    ("android.permission.BLUETOOTH", 30),
    "android.permission.ACTIVITY_RECOGNITION",
    "android.permission.RECORD_AUDIO",
    "android.permission.CALL_PHONE",
    "android.permission.READ_CALENDAR",
    "android.permission.READ_MEDIA_IMAGES",
    ("android.permission.READ_EXTERNAL_STORAGE", 32),
    "android.permission.PACKAGE_USAGE_STATS",
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.VIBRATE",
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION",
    "android.permission.health.READ_HEART_RATE",
]


def manifest():
    recv = ""
    for key, cls, *_ in TYPES:
        extra = ""
        if cls == "ScheduleWidget":
            extra = """
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />"""
        recv += f"""
        <receiver android:name=".{cls}" android:label="@string/name_{key}" android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />{extra}
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/info_{key}" />
        </receiver>
"""
    for k in "swml":
        recv += f"""
        <receiver android:name=".Card{k.upper()}" android:label="@string/card_{k}" android:exported="true">
            <intent-filter>{CARD_ACTIONS}
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/card_{k}" />
        </receiver>
"""
    perms = ""
    for p in PERMS:
        if isinstance(p, tuple):
            perms += f'    <uses-permission android:name="{p[0]}" android:maxSdkVersion="{p[1]}" />\n'
        elif p == "android.permission.PACKAGE_USAGE_STATS":
            perms += f'    <uses-permission android:name="{p}" tools:ignore="ProtectedPermissions" />\n'
        else:
            perms += f'    <uses-permission android:name="{p}" />\n'
    sheet = 'android:theme="@android:style/Theme.Material.Light.Dialog.NoActionBar"'
    clear = 'android:theme="@android:style/Theme.Translucent.NoTitleBar"'
    return f"""<?xml version="1.0" encoding="utf-8"?>
<!-- СГЕНЕРИРОВАНО tools/gen_widgets.py -->
<manifest {A}
    xmlns:tools="http://schemas.android.com/tools"
    package="{PKG}">

{perms}
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.camera.flash" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />
    <uses-feature android:name="android.hardware.telephony" android:required="false" />

    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.HOME" />
        </intent>
        <intent><action android:name="android.media.action.IMAGE_CAPTURE" /></intent>
        <intent><action android:name="android.intent.action.DIAL" /></intent>
        <package android:name="com.whatsapp" />
        <package android:name="com.android.systemui" />
    </queries>

    <application
        android:label="@string/app_name"
        android:icon="@mipmap/ic_launcher"
        android:allowBackup="true"
        android:supportsRtl="false"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">

        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <!-- объяснение, зачем пульс (Health Connect, Android 14+) -->
            <intent-filter>
                <action android:name="android.intent.action.VIEW_PERMISSION_USAGE" />
                <category android:name="android.intent.category.HEALTH_PERMISSIONS" />
            </intent-filter>
        </activity>

        <activity android:name=".ConfigActivity" android:exported="true"
            android:excludeFromRecents="true" android:taskAffinity="{PKG}.config">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_CONFIGURE" />
            </intent-filter>
        </activity>

        <activity android:name=".CardConfigActivity" android:exported="true"
            android:excludeFromRecents="true" android:taskAffinity="{PKG}.config"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_CONFIGURE" />
            </intent-filter>
        </activity>

        <activity android:name=".CatalogActivity" android:exported="false" />
        <activity android:name=".InputActivity" android:exported="false" android:excludeFromRecents="true"
            android:taskAffinity="{PKG}.quick" {clear} android:windowSoftInputMode="adjustResize|stateVisible" />
        <activity android:name=".VoiceNoteActivity" android:exported="false" android:excludeFromRecents="true"
            android:taskAffinity="{PKG}.quick" />
        <activity android:name=".BreathActivity" android:exported="false" android:excludeFromRecents="true"
            android:taskAffinity="{PKG}.quick" />
        <activity android:name=".ConverterActivity" android:exported="false" android:taskAffinity="{PKG}.quick" />
        <activity android:name=".TranslateActivity" android:exported="true" android:label="@string/translate_label"
            android:taskAffinity="{PKG}.quick" android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.PROCESS_TEXT" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>
        </activity>
        <activity android:name=".ScanActivity" android:exported="false" android:taskAffinity="{PKG}.quick" />
        <activity android:name=".RecordActivity" android:exported="false" android:excludeFromRecents="true"
            android:taskAffinity="{PKG}.quick" {clear} />

        <service android:name=".RecordService" android:exported="false"
            android:foregroundServiceType="mediaProjection" />
        <service android:name=".NetJob" android:exported="false"
            android:permission="android.permission.BIND_JOB_SERVICE" />
        <service android:name=".MediaListener" android:exported="false" android:label="@string/app_name"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

        <provider android:name=".ImgProvider" android:authorities="{PKG}.img"
            android:exported="false" android:grantUriPermissions="true" />
{recv}
    </application>
</manifest>
"""


if __name__ == "__main__":
    for d in ("layout", "xml", "values"):
        os.makedirs(os.path.join(ROOT, "res", d), exist_ok=True)
    for key, cls, name, desc, mw, mh, cw, ch, pbg in TYPES:
        for v in ("S", "P"):
            open(os.path.join(ROOT, "res", "layout", f"w_{key}_{v.lower()}.xml"), "w").write(layout(key, v, pbg))
        open(os.path.join(ROOT, "res", "xml", f"info_{key}.xml"), "w").write(info(key, mw, mh, cw, ch))
        if cls != "ScheduleWidget":
            open(os.path.join(SRC, f"{cls}.java"), "w").write(provider(cls))
    open(os.path.join(ROOT, "res", "values", "styles.xml"), "w").write(styles())
    open(os.path.join(ROOT, "res", "values", "strings.xml"), "w").write(strings())
    open(os.path.join(ROOT, "AndroidManifest.xml"), "w").write(manifest())
    print(f"виджетов: {len(TYPES)}")
