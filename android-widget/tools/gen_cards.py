#!/usr/bin/env python3
"""
Генератор «карточек» — универсальных виджетов v3 (100 видов в 10 разделах).

Каждый вид рисуется одним из архетипов разметки:
  value   — крупное значение, подпись, полоса, кнопки (большинство счётчиков)
  list    — до 8 строк: отметка · текст · правая колонка
  text    — цитата / слово / заметка (антиква)
  grid    — календарная сетка 7×6
  clock   — большие цифровые часы
  world   — три города с часами
  analog  — стрелочные часы с ретро-циферблатом
  image   — фото во весь виджет с подписью
  buttons — до 6 круглых кнопок с подписями
  ttt     — крестики-нолики 3×3
  pad     — калькулятор прямо на экране
  strip   — строка 4×1 для любого вида

Для каждого — вариант S (с тенью, для прозрачного/фото-фона) и P (без тени).
Также: drawables кнопок/точек, иконки (Material Icons, Apache 2.0), ретро-циферблат,
описания провайдеров (res/xml/card_*.xml) и превью для списка виджетов лаунчера.

Запуск:  python3 tools/gen_cards.py  [путь к пакету @material-design-icons/svg]
"""
import math
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "res")
LAYOUT = os.path.join(RES, "layout")
DRAW = os.path.join(RES, "drawable")
NODPI = os.path.join(RES, "drawable-nodpi")
XML = os.path.join(RES, "xml")
A = 'xmlns:android="http://schemas.android.com/apk/res/android"'
HEAD = '<?xml version="1.0" encoding="utf-8"?>\n<!-- СГЕНЕРИРОВАНО tools/gen_cards.py -->\n'

V = "S"  # текущий вариант при генерации


def shadow():
    return ('android:shadowColor="#D9000000" android:shadowRadius="6" android:shadowDy="1" '
            if V == "S" else "")


def tv(id_, size, family="sans-serif", w="match_parent", h="wrap_content", extra="", text="", color="#FFFFFFFF"):
    return (f'<TextView android:id="@+id/{id_}" android:layout_width="{w}" android:layout_height="{h}" '
            f'android:textSize="{size}sp" android:fontFamily="{family}" android:textColor="{color}" '
            f'android:includeFontPadding="false" {shadow()}{extra} android:text="{text}" />')


def kicker(id_, w="0dp", extra='android:layout_weight="1"', text=""):
    return tv(id_, 10.5, "sans-serif-medium", w=w,
              extra=f'android:letterSpacing="0.16" android:textAllCaps="true" android:singleLine="true" '
                    f'android:ellipsize="end" {extra}', text=text, color="#8CFFFFFF")


def header():
    return f'''<LinearLayout android:id="@+id/hdr" android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="horizontal">
            {kicker("title", text="Виджет")}
            {kicker("meta", w="wrap_content", extra='android:layout_marginStart="8dp"')}
        </LinearLayout>'''


def buttons(n=3, top="10dp"):
    bs = "\n            ".join(
        tv(f"b{i}", 13, "sans-serif-medium", w="wrap_content",
           extra=f'android:paddingStart="11dp" android:paddingEnd="11dp" android:paddingTop="7dp" '
                 f'android:paddingBottom="7dp" android:background="@drawable/btn_on_dark" android:singleLine="true" '
                 f'android:layout_marginEnd="6dp" android:visibility="gone"', text="")
        for i in range(1, n + 1))
    return f'''<LinearLayout android:id="@+id/btns" android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="horizontal" android:layout_marginTop="{top}" android:visibility="gone">
            {bs}
        </LinearLayout>'''


def foot(top="6dp"):
    return tv("foot", 11.5, extra=f'android:layout_marginTop="{top}" android:maxLines="2" android:ellipsize="end" '
                                  f'android:visibility="gone"', color="#8CFFFFFF")


def spacer(id_="sp"):
    return (f'<FrameLayout android:id="@+id/{id_}" android:layout_width="match_parent" android:layout_height="0dp" '
            f'android:layout_weight="1" />')


def bar(top="10dp"):
    return (f'<ProgressBar android:id="@+id/bar" style="@android:style/Widget.Material.ProgressBar.Horizontal" '
            f'android:layout_width="match_parent" android:layout_height="3dp" android:minHeight="3dp" '
            f'android:maxHeight="3dp" android:layout_marginTop="{top}" android:max="1000" android:progress="0" '
            f'android:progressDrawable="@drawable/progress" android:visibility="gone" />')


def chrono(size=14, top="4dp"):
    return (f'<Chronometer android:id="@+id/chrono" android:layout_width="wrap_content" android:layout_height="wrap_content" '
            f'android:textSize="{size}sp" android:fontFamily="sans-serif-medium" android:textColor="#FFFFFFFF" '
            f'android:fontFeatureSettings="tnum" android:includeFontPadding="false" {shadow()}'
            f'android:layout_marginTop="{top}" android:visibility="gone" />')


def wrap(body, pad="16dp", padv="14dp", gravity="", content_orientation="vertical", extra_layers=""):
    g = f'android:gravity="{gravity}" ' if gravity else ""
    return f'''{HEAD}<FrameLayout {A}
    android:id="@+id/root" android:layout_width="match_parent" android:layout_height="match_parent">

    <ImageView android:id="@+id/bg" android:layout_width="match_parent" android:layout_height="match_parent"
        android:scaleType="centerCrop" android:clipToOutline="true" android:background="@drawable/clip_round"
        android:src="@drawable/bg_glass_dark" />
{extra_layers}
    <LinearLayout android:id="@+id/content" android:layout_width="match_parent" android:layout_height="match_parent"
        android:orientation="{content_orientation}" {g}android:paddingStart="{pad}" android:paddingEnd="{pad}"
        android:paddingTop="{padv}" android:paddingBottom="{padv}">

        {body}
    </LinearLayout>
</FrameLayout>
'''


# ── архетипы ────────────────────────────────────────────────────
def a_value():
    return wrap(f'''{header()}
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="horizontal" android:gravity="center_vertical" android:layout_marginTop="8dp">
            <ImageView android:id="@+id/icon" android:layout_width="34dp" android:layout_height="34dp"
                android:layout_marginEnd="10dp" android:scaleType="fitCenter" android:visibility="gone" />
            <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
                android:orientation="horizontal" android:baselineAligned="true">
                {tv("value", 40, "sans-serif-light", w="wrap_content", extra='android:fontFeatureSettings="tnum" android:singleLine="true" android:ellipsize="end" android:letterSpacing="-0.02"', text="0")}
                <Chronometer android:id="@+id/cbig" android:layout_width="wrap_content" android:layout_height="wrap_content"
                    android:textSize="40sp" android:fontFamily="sans-serif-light" android:textColor="#FFFFFFFF"
                    android:fontFeatureSettings="tnum" android:includeFontPadding="false" android:letterSpacing="-0.02" {shadow()}android:visibility="gone" />
                {tv("unit", 15, "sans-serif", w="wrap_content", extra='android:layout_marginStart="5dp" android:singleLine="true"', color="#8CFFFFFF")}
            </LinearLayout>
            <ImageView android:id="@+id/art" android:layout_width="58dp" android:layout_height="58dp"
                android:layout_marginStart="8dp" android:scaleType="fitCenter" android:visibility="gone" />
        </LinearLayout>
        {chrono()}
        {tv("sub", 13, extra='android:layout_marginTop="4dp" android:maxLines="2" android:ellipsize="end"')}
        {spacer()}
        <ImageView android:id="@+id/chart" android:layout_width="match_parent" android:layout_height="0dp"
            android:layout_weight="1.4" android:layout_marginTop="6dp" android:scaleType="fitXY" android:visibility="gone" />
        {bar()}
        {foot()}
        {buttons()}''')


def a_list():
    rows = []
    for i in range(8):
        rows.append(f'''<LinearLayout android:id="@+id/r{i}" android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="horizontal" android:gravity="center_vertical" android:paddingTop="4dp" android:paddingBottom="4dp"
            android:visibility="gone">
            {tv(f"rm{i}", 13, "sans-serif-medium", w="24dp", extra='android:singleLine="true" android:fontFeatureSettings="tnum"')}
            <ImageView android:id="@+id/ri{i}" android:layout_width="20dp" android:layout_height="20dp"
                android:layout_marginEnd="8dp" android:scaleType="fitCenter" android:visibility="gone" />
            {tv(f"rt{i}", 14, w="0dp", extra='android:layout_weight="1" android:singleLine="true" android:ellipsize="end"')}
            {tv(f"rr{i}", 13, w="wrap_content", extra='android:layout_marginStart="8dp" android:singleLine="true" android:fontFeatureSettings="tnum"')}
        </LinearLayout>''')
    return wrap(f'''{header()}
        {tv("sub", 12.5, extra='android:layout_marginTop="4dp" android:singleLine="true" android:ellipsize="end" android:visibility="gone"')}
        {chrono(12.5)}
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="vertical" android:layout_marginTop="6dp">
        {chr(10).join("        " + r for r in rows)}
        </LinearLayout>
        {spacer()}
        {foot()}
        {buttons(3, "8dp")}''')


def a_text():
    return wrap(f'''{header()}
        <ImageView android:id="@+id/pic" android:layout_width="match_parent" android:layout_height="0dp"
            android:layout_weight="1" android:layout_marginTop="8dp" android:scaleType="fitStart" android:visibility="gone" />
        {tv("body", 20, "serif", extra='android:layout_marginTop="10dp" android:maxLines="9" android:ellipsize="end" android:lineSpacingMultiplier="1.08"')}
        {tv("sub", 13, "serif", extra='android:textStyle="italic" android:layout_marginTop="8dp" android:maxLines="4" android:ellipsize="end" android:lineSpacingMultiplier="1.1"', color="#8CFFFFFF")}
        {spacer()}
        {foot()}
        {buttons()}''')


def a_grid():
    head = "\n            ".join(
        tv(f"gh{c}", 10, "sans-serif-medium", w="0dp",
           extra='android:layout_weight="1" android:gravity="center" android:textAllCaps="true" android:letterSpacing="0.1"',
           color="#8CFFFFFF") for c in range(7))
    rows = []
    for r in range(6):
        cells = "\n                ".join(
            tv(f"g{r}_{c}", 12.5, w="0dp", h="match_parent",
               extra='android:layout_weight="1" android:gravity="center" android:fontFeatureSettings="tnum"')
            for c in range(7))
        rows.append(f'''<LinearLayout android:id="@+id/gr{r}" android:layout_width="match_parent" android:layout_height="0dp"
                android:layout_weight="1" android:orientation="horizontal">
                {cells}
            </LinearLayout>''')
    return wrap(f'''{header()}
        {tv("sub", 12.5, extra='android:layout_marginTop="4dp" android:singleLine="true" android:ellipsize="end" android:visibility="gone"')}
        <LinearLayout android:id="@+id/ghead" android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="horizontal" android:layout_marginTop="8dp" android:layout_marginBottom="2dp">
            {head}
        </LinearLayout>
        <LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"
            android:orientation="vertical">
            {chr(10).join("            " + r for r in rows)}
        </LinearLayout>
        {foot()}
        {buttons(3, "8dp")}''')


def a_clock():
    return wrap(f'''{kicker("title", w="match_parent", extra="")}
        {spacer()}
        <TextClock android:id="@+id/clock" android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:format12Hour="h:mm" android:format24Hour="HH:mm" android:textSize="64sp"
            android:fontFamily="sans-serif-thin" android:textColor="#FFFFFFFF" android:includeFontPadding="false"
            android:letterSpacing="-0.03" android:fontFeatureSettings="tnum" {shadow()}/>
        <TextClock android:id="@+id/date" android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:format12Hour="EEEE, d MMMM" android:format24Hour="EEEE, d MMMM" android:textSize="14sp"
            android:fontFamily="sans-serif" android:textColor="#FFFFFFFF" android:includeFontPadding="false"
            android:layout_marginTop="2dp" {shadow()}/>
        {tv("sub", 12, extra='android:layout_marginTop="6dp" android:singleLine="true" android:ellipsize="end" android:visibility="gone"', color="#8CFFFFFF")}''')


def a_world():
    cols = []
    for i in range(3):
        cols.append(f'''<LinearLayout android:id="@+id/w{i}" android:layout_width="0dp" android:layout_height="wrap_content"
                android:layout_weight="1" android:orientation="vertical">
                {kicker(f"wn{i}", w="match_parent", extra="")}
                <TextClock android:id="@+id/wc{i}" android:layout_width="wrap_content" android:layout_height="wrap_content"
                    android:format12Hour="h:mm" android:format24Hour="HH:mm" android:textSize="30sp"
                    android:fontFamily="sans-serif-light" android:textColor="#FFFFFFFF" android:includeFontPadding="false"
                    android:layout_marginTop="6dp" android:fontFeatureSettings="tnum" {shadow()}/>
                {tv(f"wd{i}", 11, extra='android:layout_marginTop="4dp" android:singleLine="true"', color="#8CFFFFFF")}
            </LinearLayout>''')
    return wrap(f'''{kicker("title", w="match_parent", extra="")}
        {spacer("sp0")}
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal">
            {chr(10).join("            " + c for c in cols)}
        </LinearLayout>
        {spacer()}''')


def a_analog():
    return wrap(f'''<AnalogClock android:id="@+id/analog" android:layout_width="match_parent" android:layout_height="0dp"
            android:layout_weight="1" android:dial="@drawable/dial_retro" android:hand_hour="@drawable/hand_hour"
            android:hand_minute="@drawable/hand_minute" />
        {tv("sub", 11, "sans-serif-medium", extra='android:gravity="center" android:layout_marginTop="6dp" android:letterSpacing="0.16" android:textAllCaps="true" android:singleLine="true"', color="#8CFFFFFF")}''',
                pad="10dp", padv="10dp")


def a_image():
    layers = '''
    <ImageView android:id="@+id/photo" android:layout_width="match_parent" android:layout_height="match_parent"
        android:scaleType="centerCrop" android:clipToOutline="true" android:background="@drawable/clip_round"
        android:visibility="gone" />
    <ImageView android:id="@+id/scrim" android:layout_width="match_parent" android:layout_height="match_parent"
        android:scaleType="fitXY" android:clipToOutline="true" android:background="@drawable/clip_round"
        android:src="@drawable/scrim_bottom" android:visibility="gone" />
'''
    return wrap(f'''{header()}
        {spacer()}
        <ImageView android:id="@+id/pic" android:layout_width="match_parent" android:layout_height="0dp"
            android:layout_weight="1" android:layout_marginTop="8dp" android:layout_marginBottom="4dp"
            android:scaleType="fitCenter" android:visibility="gone" />
        {tv("value", 18, "serif", extra='android:maxLines="3" android:ellipsize="end" android:lineSpacingMultiplier="1.05"')}
        {tv("sub", 12, extra='android:layout_marginTop="4dp" android:maxLines="2" android:ellipsize="end"', color="#B3FFFFFF")}
        {buttons(3, "8dp")}''', extra_layers=layers)


def a_buttons():
    rows = []
    for r in range(2):
        keys = []
        for c in range(3):
            i = r * 3 + c
            keys.append(f'''<LinearLayout android:id="@+id/k{i}" android:layout_width="0dp" android:layout_height="wrap_content"
                    android:layout_weight="1" android:orientation="vertical" android:gravity="center_horizontal" android:visibility="gone">
                    <FrameLayout android:id="@+id/kc{i}" android:layout_width="52dp" android:layout_height="52dp"
                        android:background="@drawable/key_on_dark">
                        <ImageView android:id="@+id/ki{i}" android:layout_width="24dp" android:layout_height="24dp"
                            android:layout_gravity="center" android:scaleType="fitCenter" />
                        {tv(f"kt{i}", 17, "sans-serif-medium", w="match_parent", h="match_parent", extra='android:gravity="center" android:visibility="gone"')}
                    </FrameLayout>
                    {tv(f"kl{i}", 11.5, w="wrap_content", extra='android:layout_marginTop="6dp" android:singleLine="true" android:ellipsize="end" android:maxWidth="96dp"')}
                </LinearLayout>''')
        rows.append(f'''<LinearLayout android:id="@+id/kr{r}" android:layout_width="match_parent" android:layout_height="0dp"
                android:layout_weight="1" android:orientation="horizontal" android:gravity="center_vertical" android:visibility="gone">
                {chr(10).join("                " + k for k in keys)}
            </LinearLayout>''')
    return wrap(f'''{header()}
        {tv("sub", 12.5, extra='android:layout_marginTop="4dp" android:singleLine="true" android:ellipsize="end" android:visibility="gone"')}
        <LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"
            android:orientation="vertical" android:layout_marginTop="4dp">
            {chr(10).join("            " + r for r in rows)}
        </LinearLayout>''')


def a_ttt():
    rows = []
    for r in range(3):
        cells = "\n                ".join(
            tv(f"t{r * 3 + c}", 26, "sans-serif-light", w="0dp", h="match_parent",
               extra=f'android:layout_weight="1" android:gravity="center" android:background="@drawable/cell_on_dark" '
                     f'android:layout_margin="2dp"')
            for c in range(3))
        rows.append(f'''<LinearLayout android:layout_width="match_parent" android:layout_height="0dp"
                android:layout_weight="1" android:orientation="horizontal">
                {cells}
            </LinearLayout>''')
    return wrap(f'''{header()}
        <LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"
            android:orientation="vertical" android:layout_marginTop="8dp">
            {chr(10).join("            " + r for r in rows)}
        </LinearLayout>
        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
            android:orientation="horizontal" android:gravity="center_vertical" android:layout_marginTop="8dp">
            {tv("sub", 12.5, w="0dp", extra='android:layout_weight="1" android:singleLine="true" android:ellipsize="end"')}
            {tv("b1", 13, "sans-serif-medium", w="wrap_content", extra='android:paddingStart="13dp" android:paddingEnd="13dp" android:paddingTop="6dp" android:paddingBottom="6dp" android:background="@drawable/btn_on_dark"', text="Заново")}
        </LinearLayout>''')


PAD_KEYS = ["C", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "±", "0", ",", "="]


def a_pad():
    rows = []
    for r in range(5):
        cells = "\n                ".join(
            tv(f"p{r * 4 + c}", 18, "sans-serif", w="0dp", h="match_parent",
               extra=f'android:layout_weight="1" android:gravity="center" android:background="@drawable/cell_on_dark" '
                     f'android:layout_margin="2dp"', text=PAD_KEYS[r * 4 + c])
            for c in range(4))
        rows.append(f'''<LinearLayout android:layout_width="match_parent" android:layout_height="0dp"
                android:layout_weight="1" android:orientation="horizontal">
                {cells}
            </LinearLayout>''')
    return wrap(f'''{tv("sub", 12, extra='android:gravity="end" android:maxLines="1"', color="#8CFFFFFF")}
        {tv("value", 30, "sans-serif-light", extra='android:gravity="end" android:maxLines="1" android:fontFeatureSettings="tnum" android:layout_marginTop="2dp" android:layout_marginBottom="6dp"', text="0")}
        <LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1"
            android:orientation="vertical">
            {chr(10).join("            " + r for r in rows)}
        </LinearLayout>''', pad="12dp", padv="12dp")


def a_strip():
    btns = "\n        ".join(
        tv(f"b{i}", 13, "sans-serif-medium", w="wrap_content",
           extra='android:paddingStart="12dp" android:paddingEnd="12dp" android:paddingTop="7dp" android:paddingBottom="7dp" '
                 'android:background="@drawable/btn_on_dark" android:singleLine="true" android:layout_marginStart="6dp" '
                 'android:visibility="gone"')
        for i in (1, 2))
    return wrap(f'''<ImageView android:id="@+id/icon" android:layout_width="30dp" android:layout_height="30dp"
            android:layout_marginEnd="12dp" android:scaleType="fitCenter" android:visibility="gone" />
        <ImageView android:id="@+id/art" android:layout_width="44dp" android:layout_height="44dp"
            android:layout_marginEnd="12dp" android:scaleType="fitCenter" android:visibility="gone" />
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:orientation="vertical">
            {kicker("title", w="match_parent", extra="")}
            <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
                android:orientation="horizontal" android:baselineAligned="true" android:layout_marginTop="3dp">
                {tv("value", 22, "sans-serif-light", w="wrap_content", extra='android:singleLine="true" android:ellipsize="end" android:fontFeatureSettings="tnum"')}
                <Chronometer android:id="@+id/cbig" android:layout_width="wrap_content" android:layout_height="wrap_content"
                    android:textSize="40sp" android:fontFamily="sans-serif-light" android:textColor="#FFFFFFFF"
                    android:fontFeatureSettings="tnum" android:includeFontPadding="false" android:letterSpacing="-0.02" {shadow()}android:visibility="gone" />
                <TextClock android:id="@+id/clock" android:layout_width="wrap_content" android:layout_height="wrap_content"
                    android:format12Hour="h:mm" android:format24Hour="HH:mm" android:textSize="22sp"
                    android:fontFamily="sans-serif-light" android:textColor="#FFFFFFFF" android:includeFontPadding="false"
                    android:visibility="gone" {shadow()}/>
                {tv("unit", 13, w="wrap_content", extra='android:layout_marginStart="4dp" android:singleLine="true"', color="#8CFFFFFF")}
                {tv("sub", 12.5, w="0dp", extra='android:layout_weight="1" android:layout_marginStart="10dp" android:singleLine="true" android:ellipsize="end"', color="#8CFFFFFF")}
            </LinearLayout>
            {chrono(12, "2dp")}
        </LinearLayout>
        {btns}''', padv="10dp", gravity="center_vertical", content_orientation="horizontal")


ARCHES = {"value": a_value, "list": a_list, "text": a_text, "grid": a_grid, "clock": a_clock, "world": a_world,
          "analog": a_analog, "image": a_image, "buttons": a_buttons, "ttt": a_ttt, "pad": a_pad, "strip": a_strip}


# ── drawables ───────────────────────────────────────────────────
def shape_xml(name, body):
    open(os.path.join(DRAW, name + ".xml"), "w").write(HEAD + body)


def drawables():
    def pill(name, color):
        shape_xml(name, f'<shape {A} android:shape="rectangle">\n    <solid android:color="{color}" />\n'
                        f'    <corners android:radius="100dp" />\n</shape>\n')

    def cell(name, color, r=10):
        shape_xml(name, f'<shape {A} android:shape="rectangle">\n    <solid android:color="{color}" />\n'
                        f'    <corners android:radius="{r}dp" />\n</shape>\n')

    def oval(name, color, size=None, stroke=None):
        inner = f'<shape android:shape="oval">' + (f'<solid android:color="{color}" />' if color else "") + \
                (f'<stroke android:width="1.5dp" android:color="{stroke}" />' if stroke else "") + '</shape>'
        if size:
            shape_xml(name, f'<layer-list {A}>\n    <item android:width="{size}dp" android:height="{size}dp" '
                            f'android:gravity="center">{inner}</item>\n</layer-list>\n')
        else:
            shape_xml(name, inner.replace('<shape ', f'<shape {A} ', 1) + "\n")

    pill("btn_on_dark", "#2EFFFFFF")
    pill("btn_on_light", "#14000000")
    pill("btn_accent", "#FFFFD27A")
    cell("cell_on_dark", "#1FFFFFFF")
    cell("cell_on_light", "#0F000000")
    cell("cell_accent", "#FFFFD27A")
    oval("key_on_dark", "#2EFFFFFF")
    oval("key_on_light", "#14000000")
    oval("key_accent", "#FFFFD27A")
    oval("dot_on_dark", "#3DFFFFFF", 22)
    oval("dot_on_light", "#1F000000", 22)
    oval("dot_accent", "#FFFFD27A", 22)
    oval("ring_on_dark", None, 22, "#E6FFFFFF")
    oval("ring_on_light", None, 22, "#E616161A")
    shape_xml("scrim_bottom", f'<shape {A} android:shape="rectangle">\n'
                              f'    <gradient android:angle="90" android:startColor="#D9000000" android:centerColor="#40000000" '
                              f'android:endColor="#1A000000" android:centerY="0.45" />\n</shape>\n')


# ── иконки ──────────────────────────────────────────────────────
ICONS = {
    # погода
    "w_sun": "wb_sunny", "w_moon": "nights_stay", "w_partly": "filter_drama", "w_cloud": "cloud",
    "w_fog": "dehaze", "w_rain": "umbrella", "w_snow": "ac_unit", "w_storm": "thunderstorm",
    # действия
    "i_flash_on": "flashlight_on", "i_flash_off": "flashlight_off", "i_wifi": "wifi", "i_wifi_off": "wifi_off",
    "i_bt": "bluetooth", "i_bt_off": "bluetooth_disabled", "i_call": "call", "i_chat": "chat", "i_mic": "mic",
    "i_scan": "document_scanner", "i_rec": "fiber_manual_record", "i_stop": "stop", "i_translate": "translate",
    "i_calc": "calculate", "i_qr": "qr_code", "i_add": "add", "i_remove": "remove", "i_play": "play_arrow",
    "i_pause": "pause", "i_next": "skip_next", "i_prev": "skip_previous", "i_refresh": "refresh",
    "i_check": "check", "i_mail": "mail", "i_open": "open_in_new", "i_breath": "self_improvement",
    "i_settings": "settings", "i_note": "edit", "i_music": "music_note", "i_person": "person",
    "i_camera": "photo_camera", "i_timer": "timer", "i_drop": "water_drop", "i_air": "air", "i_heart": "favorite",
    "i_bolt": "bolt", "i_palette": "palette", "i_brush": "brush", "i_pets": "pets", "i_game": "sports_esports",
    "i_wind": "navigation", "i_sms": "sms", "i_videocam": "videocam",
}


def circle_to_path(m):
    cx, cy, r = (float(m.group(i)) for i in (1, 2, 3))
    return f"M{cx - r},{cy}a{r},{r} 0 1,0 {2 * r},0a{r},{r} 0 1,0 {-2 * r},0z"


def icons(pkg):
    for name, src in ICONS.items():
        svg = open(os.path.join(pkg, "round", src + ".svg")).read()
        paths = re.findall(r'<path[^>]*?\sd="([^"]+)"', svg)
        paths += [circle_to_path(m) for m in re.finditer(
            r'<circle[^>]*cx="([\d.]+)"[^>]*cy="([\d.]+)"[^>]*r="([\d.]+)"', svg)]
        if not paths:
            raise SystemExit("нет путей в " + src)
        body = "\n".join(f'    <path android:fillColor="#FFFFFFFF" android:pathData="{p}" />' for p in paths)
        open(os.path.join(DRAW, name + ".xml"), "w").write(
            f'{HEAD}<vector {A}\n    android:width="24dp" android:height="24dp"\n'
            f'    android:viewportWidth="24" android:viewportHeight="24">\n{body}\n</vector>\n')


# ── ретро-циферблат ─────────────────────────────────────────────
def dial():
    S = 4  # суперсэмплинг
    N = 480
    W = N * S
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = W / 2
    # корпус: латунь с мягким градиентом
    for k in range(60):
        t = k / 59
        r = c - k * S * 0.12
        col = (int(176 + 40 * (1 - t)), int(132 + 34 * (1 - t)), int(64 + 20 * (1 - t)), 255)
        d.ellipse([c - r, c - r, c + r, c + r], fill=col)
    face_r = c - 26 * S
    # эмаль: тёплый кремовый с лёгкой виньеткой
    face = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    fd = ImageDraw.Draw(face)
    for k in range(40):
        t = k / 39
        r = face_r * (1 - 0.35 * t)
        col = (int(236 + 8 * t), int(226 + 10 * t), int(204 + 14 * t), 255)
        fd.ellipse([c - r, c - r, c + r, c + r], fill=col)
    img.alpha_composite(face)
    d = ImageDraw.Draw(img)
    ink = (38, 30, 24, 255)
    # минутная дорожка (железнодорожная)
    r1, r2 = face_r - 14 * S, face_r - 26 * S
    d.ellipse([c - r1, c - r1, c + r1, c + r1], outline=ink, width=int(1.6 * S))
    d.ellipse([c - r2, c - r2, c + r2, c + r2], outline=ink, width=int(1.2 * S))
    for m in range(60):
        a = math.radians(m * 6 - 90)
        w = int((3.2 if m % 5 == 0 else 1.4) * S)
        ra = r2 if m % 5 == 0 else r2 + 3 * S
        d.line([c + ra * math.cos(a), c + ra * math.sin(a), c + r1 * math.cos(a), c + r1 * math.sin(a)], fill=ink, width=w)
    # римские цифры
    font_path = os.path.join(ROOT, "assets", "fonts", "Cormorant.ttf")
    font = ImageFont.truetype(font_path, int(50 * S))
    try:
        font.set_variation_by_axes([600])
    except Exception:
        pass
    romans = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
    rn = r2 - 40 * S
    for h, s in enumerate(romans):
        a = math.radians(h * 30 - 90)
        x, y = c + rn * math.cos(a), c + rn * math.sin(a)
        layer = Image.new("RGBA", (int(180 * S), int(100 * S)), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        bb = ld.textbbox((0, 0), s, font=font)
        ld.text(((layer.width - (bb[2] - bb[0])) / 2 - bb[0], (layer.height - (bb[3] - bb[1])) / 2 - bb[1]), s, font=font, fill=ink)
        layer = layer.rotate(-h * 30, resample=Image.BICUBIC, expand=True)
        img.alpha_composite(layer, (int(x - layer.width / 2), int(y - layer.height / 2)))
    # подпись
    small = ImageFont.truetype(font_path, int(19 * S))
    for txt, dy in (("SABAQ", -96), ("· 1926 ·", 98)):
        bb = d.textbbox((0, 0), txt, font=small)
        d.text((c - (bb[2] - bb[0]) / 2 - bb[0], c + dy * S - (bb[3] - bb[1]) / 2 - bb[1]), txt, font=small,
               fill=(120, 30, 24, 255) if dy < 0 else (90, 76, 60, 255))
    # стекло: блик
    glare = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glare)
    gd.ellipse([c - face_r * 0.9, c - face_r * 0.98, c + face_r * 0.5, c - face_r * 0.05], fill=(255, 255, 255, 34))
    glare = glare.filter(ImageFilter.GaussianBlur(28 * S))
    img.alpha_composite(glare)
    img = img.resize((N, N), Image.LANCZOS)
    # тень снаружи
    sh = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([10, 16, N - 10, N - 4], fill=(0, 0, 0, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(8))
    sh.alpha_composite(img)
    sh.save(os.path.join(NODPI, "dial_retro.png"))

    def hand(name, length, width, kind):
        H = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        hd = ImageDraw.Draw(H)
        col = (28, 22, 18, 255)
        L = length * S
        wd = width * S
        if kind == "hour":   # «бреге»: лопатка с кольцом
            hd.polygon([(c - wd, c + 22 * S), (c + wd, c + 22 * S), (c + wd * 0.55, c - L * 0.62), (c - wd * 0.55, c - L * 0.62)], fill=col)
            rr = wd * 2.4
            cy = c - L * 0.70
            hd.ellipse([c - rr, cy - rr, c + rr, cy + rr], outline=col, width=int(wd * 0.9))
            hd.polygon([(c - wd * 0.6, cy - rr * 0.9), (c + wd * 0.6, cy - rr * 0.9), (c, c - L)], fill=col)
        else:
            hd.polygon([(c - wd, c + 30 * S), (c + wd, c + 30 * S), (c + wd * 0.35, c - L), (c - wd * 0.35, c - L)], fill=col)
        hd.ellipse([c - 9 * S, c - 9 * S, c + 9 * S, c + 9 * S], fill=col)
        hd.ellipse([c - 3 * S, c - 3 * S, c + 3 * S, c + 3 * S], fill=(176, 132, 64, 255))
        H = H.resize((N, N), Image.LANCZOS)
        H.save(os.path.join(NODPI, name + ".png"))

    hand("hand_hour", 118, 5.0, "hour")
    hand("hand_minute", 178, 3.6, "minute")


# ── провайдеры ──────────────────────────────────────────────────
SIZES = [  # класс, minW, minH, cellsW, cellsH, подпись
    ("s", 102, 102, 2, 2, "Карточка 2×2"),
    ("w", 250, 40, 4, 1, "Строка 4×1"),
    ("m", 250, 110, 4, 2, "Карточка 4×2"),
    ("l", 250, 250, 4, 4, "Большая 4×4"),
]


def providers():
    for key, mw, mh, cw, ch, label in SIZES:
        open(os.path.join(XML, f"card_{key}.xml"), "w").write(
            f'''{HEAD}<appwidget-provider {A}
    android:minWidth="{mw}dp" android:minHeight="{mh}dp"
    android:minResizeWidth="{min(mw, 102)}dp" android:minResizeHeight="40dp"
    android:targetCellWidth="{cw}" android:targetCellHeight="{ch}"
    android:resizeMode="horizontal|vertical" android:updatePeriodMillis="0"
    android:initialLayout="@layout/c_loading" android:previewLayout="@layout/c_preview_{key}"
    android:previewImage="@drawable/preview" android:description="@string/card_desc"
    android:configure="kz.kestesi.widget.CardConfigActivity"
    android:widgetFeatures="reconfigurable" android:widgetCategory="home_screen" />
''')
    open(os.path.join(LAYOUT, "c_loading.xml"), "w").write(f'''{HEAD}<FrameLayout {A}
    android:id="@+id/root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:background="@drawable/bg_glass_dark">
    <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_gravity="center"
        android:text="Сабақ · виджет" android:textColor="#8CFFFFFF" android:textSize="12sp" />
</FrameLayout>
''')
    previews = {
        "s": ("Прогресс года", "92,4", "%", "осталось 27 дней", "bg_navy"),
        "w": ("Курык · погода", "−3°", "", "Ясно · ветер 5 м/с", "bg_glass_dark"),
        "m": ("100 виджетов", "14:20", "", "Время · погода · учёба · финансы", "bg_graphite"),
        "l": ("Выберите вид", "100", "видов", "10 разделов: от часов до фриланса", "bg_ink"),
    }
    for key, (t, v, u, s, bg) in previews.items():
        open(os.path.join(LAYOUT, f"c_preview_{key}.xml"), "w").write(f'''{HEAD}<LinearLayout {A}
    android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="vertical"
    android:background="@drawable/{bg}" android:padding="16dp" android:gravity="{'center_vertical' if key == 'w' else 'bottom'}">
    <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="{t}"
        android:textAllCaps="true" android:letterSpacing="0.16" android:textSize="10.5sp" android:textColor="#8CFFFFFF"
        android:fontFamily="sans-serif-medium" />
    <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="{v}{(' ' + u) if u else ''}"
        android:textSize="{26 if key == 'w' else 40}sp" android:textColor="#FFFFFFFF" android:fontFamily="sans-serif-light"
        android:layout_marginTop="4dp" />
    <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="{s}"
        android:textSize="12.5sp" android:textColor="#B3FFFFFF" android:layout_marginTop="4dp" />
</LinearLayout>
''')


def main():
    global V
    pkg = sys.argv[1] if len(sys.argv) > 1 else "/tmp/claude-0/s/180479166082/scratchpad/mi/package"
    for arch, fn in ARCHES.items():
        for v in ("S", "P"):
            V = v
            open(os.path.join(LAYOUT, f"c_{arch}_{v.lower()}.xml"), "w").write(fn())
    drawables()
    icons(pkg)
    dial()
    providers()
    print("ok:", len(ARCHES) * 2, "разметок,", len(ICONS), "иконок")


if __name__ == "__main__":
    main()
