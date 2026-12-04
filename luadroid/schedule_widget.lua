--[[
═══════════════════════════════════════════════════════════════
  САБАҚ КЕСТЕСІ · 9«А»
  Прозрачный плавающий виджет расписания для LuaDroid / AndroLua+

  • Фон полностью прозрачный, текст с мягкой тенью —
    читается на любых обоях.
  • Сам выбирает день: после последнего урока (и в выходные)
    показывает следующий учебный день.
  • У каждого урока — время начала и конца.
  • Текущий урок подсвечен, есть полоска прогресса и
    «сколько осталось»; на перемене — какой урок следующий.
  • Понедельник: 1-й урок 30 минут (13:40–14:10).
    Вт–Пт: все уроки по 40 минут.

  Управление:
    перетащить пальцем   — переместить (позиция запоминается)
    долгое нажатие ~1 с  — закрыть виджет
═══════════════════════════════════════════════════════════════
]]

------------------------------------------------------------------
-- 1. НАСТРОЙКИ
------------------------------------------------------------------
local CLASS_NAME = "9«А»"
local UPDATE_SEC = 20            -- как часто обновлять, сек
local WIDTH_DP   = 270           -- ширина виджета, dp
local SCALE      = 1.0           -- общий размер текста (1.2 = крупнее)

local COLORS = {
  text   = "#FFFFFFFF",          -- основной текст
  dim    = "#8CFFFFFF",          -- прошедшие уроки
  accent = "#FFFFC94A",          -- текущий урок (тёплый янтарь)
  next   = "#FF9AD8FF",          -- следующий урок (холодный голубой)
  track  = "#33FFFFFF",          -- дорожка прогресса
  shadow = "#D9000000",          -- тень под текстом
}

------------------------------------------------------------------
-- 2. ЗВОНКИ
------------------------------------------------------------------
-- Понедельник: 1-й урок — 30 минут
local TIMES_MON = {
  { "13:40", "14:10" },
  { "14:15", "14:55" },
  { "15:05", "15:45" },
  { "15:50", "16:30" },
  { "16:40", "17:20" },
  { "17:25", "18:05" },
  { "18:10", "18:50" },
}

-- Вторник–пятница: все уроки по 40 минут
local TIMES_STD = {
  { "13:40", "14:20" },
  { "14:25", "15:05" },
  { "15:15", "15:55" },
  { "16:00", "16:40" },
  { "16:50", "17:30" },
  { "17:35", "18:15" },
  { "18:20", "19:00" },
}

------------------------------------------------------------------
-- 3. РАСПИСАНИЕ 9«А»
--    Ключ = день недели в Lua: 1=Вс, 2=Пн, 3=Вт, 4=Ср, 5=Чт, 6=Пт, 7=Сб
------------------------------------------------------------------
local DAYS = {
  [2] = { name = "Дүйсенбі", times = TIMES_MON, lessons = {
    "Сынып сағаты", "Орыс тілі", "Химия", "Шетел тілі",
    "Алгебра", "Биология", "Жеке қауіпсіздік",
  }},
  [3] = { name = "Сейсенбі", times = TIMES_STD, lessons = {
    "Қазақстан тарихы", "Орыс тілі", "Физика", "Қазақ тілі",
    "Химия", "Еңбек", "Құқық",
  }},
  [4] = { name = "Сәрсенбі", times = TIMES_STD, lessons = {
    "Дүниежүзі тарихы", "Әдебиет", "Дене шынықтыру", "Информатика",
    "География", "Алгебра",
  }},
  [5] = { name = "Бейсенбі", times = TIMES_STD, lessons = {
    "Қазақстан тарихы", "Орыс тілі", "Геометрия", "Шетел тілі",
    "Қазақ тілі", "Дене шынықтыру", "Заң мен тәртіп",
  }},
  [6] = { name = "Жұма", times = TIMES_STD, lessons = {
    "Биология", "Шетел тілі", "Әдебиет", "Физика",
    "Алгебра", "Спорттық ойын",
  }},
}

------------------------------------------------------------------
-- 4. ЛОГИКА (чистый Lua, без Android)
------------------------------------------------------------------
local function toMin(s)
  local h, m = s:match("(%d+):(%d+)")
  return tonumber(h) * 60 + tonumber(m)
end

local function fmtDur(mins)
  mins = math.ceil(mins)
  if mins < 1 then mins = 1 end
  if mins >= 60 then
    local h, m = math.floor(mins / 60), mins % 60
    if m == 0 then return h .. " сағ" end
    return h .. " сағ " .. m .. " мин"
  end
  return mins .. " мин"
end

-- Сегодня, если уроки ещё не закончились; иначе — ближайший учебный день
local function pickDay(t, now)
  local today = DAYS[t.wday]
  if today then
    local lastEnd = toMin(today.times[#today.lessons][2])
    if now < lastEnd then return today, 0 end
  end
  for i = 1, 7 do
    local wd = (t.wday - 1 + i) % 7 + 1
    if DAYS[wd] then return DAYS[wd], i end
  end
end

-- Всё, что нужно для отрисовки, в одной таблице
local function computeState()
  local t = os.date("*t")
  local now = t.hour * 60 + t.min + t.sec / 60
  local day, offset = pickDay(t, now)

  local st = { day = day, offset = offset, rows = {} }

  if offset == 0 then     st.header = "Бүгін · " .. day.name
  elseif offset == 1 then st.header = "Ертең · " .. day.name
  else                    st.header = day.name end

  local cur, nxt
  for i, subj in ipairs(day.lessons) do
    local s, e = toMin(day.times[i][1]), toMin(day.times[i][2])
    local state = "future"
    if offset == 0 then
      if now >= e then
        state = "past"
      elseif now >= s then
        state, cur = "now", i
      elseif not nxt then
        state, nxt = "next", i
      end
    elseif i == 1 then
      state, nxt = "next", 1
    end
    st.rows[i] = {
      n = i, subject = subj, state = state,
      time = day.times[i][1] .. "–" .. day.times[i][2],
    }
  end

  if offset > 0 then
    st.big   = day.lessons[1]
    st.small = "бірінші сабақ · " .. day.times[1][1]
    st.smallColor = "next"
  elseif cur then
    local s, e = toMin(day.times[cur][1]), toMin(day.times[cur][2])
    st.big   = day.lessons[cur]
    st.small = "аяқталуына " .. fmtDur(e - now) .. " қалды"
    st.smallColor = "accent"
    st.progress = (now - s) / (e - s)
  elseif nxt == 1 then
    st.big   = day.lessons[1]
    st.small = "басталуына " .. fmtDur(toMin(day.times[1][1]) - now) .. " қалды"
    st.smallColor = "next"
  else
    st.big   = "Үзіліс"
    st.small = day.lessons[nxt] .. " · " ..
               fmtDur(toMin(day.times[nxt][1]) - now) .. " қалды"
    st.smallColor = "next"
  end
  return st
end

------------------------------------------------------------------
-- 5. Если Android API недоступен — просто печатаем в консоль
------------------------------------------------------------------
local hasAndroid = pcall(require, "import") and activity ~= nil

if not hasAndroid then
  local st = computeState()
  local mark = { past = "  ✓", now = "  ▶", next = "  →", future = "   " }
  print(st.header .. "   " .. CLASS_NAME)
  print(st.big .. " — " .. st.small)
  print(string.rep("─", 40))
  for _, r in ipairs(st.rows) do
    print(mark[r.state] .. " " .. r.n .. "  " .. r.time .. "  " .. r.subject)
  end
  do return end
end

------------------------------------------------------------------
-- 6. ANDROID: прозрачное плавающее окно
------------------------------------------------------------------
import "android.app.*"
import "android.os.*"
import "android.view.*"
import "android.widget.*"
import "android.graphics.*"
import "android.content.*"
import "android.net.Uri"
import "android.provider.Settings"
import "android.util.TypedValue"
import "android.text.TextUtils"

local density = activity.getResources().getDisplayMetrics().density
local function dp(v) return math.floor(v * density + 0.5) end

local C = {}
for k, hex in pairs(COLORS) do C[k] = Color.parseColor(hex) end

local prefs   = activity.getSharedPreferences("schedule_widget_9a", 0)
local wm      = activity.getSystemService(Context.WINDOW_SERVICE)
local handler = Handler(Looper.getMainLooper())
local root, lp, tick
local shown = false

-- Типографика ---------------------------------------------------
local function label(str, sp, color, face, style)
  local tv = TextView(activity)
  tv.setText(str)
  tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp * SCALE)
  tv.setTextColor(color)
  tv.setTypeface(Typeface.create(face or "sans-serif", style or Typeface.NORMAL))
  tv.setShadowLayer(dp(5), 0, dp(1), C.shadow)
  tv.setIncludeFontPadding(false)
  tv.setSingleLine(true)
  tv.setEllipsize(TextUtils.TruncateAt.END)
  return tv
end

local function lpWrap(w, h, weight)
  if weight then return LinearLayout.LayoutParams(w, h, weight) end
  return LinearLayout.LayoutParams(w, h)
end

local MATCH, WRAP = -1, -2

-- Отрисовка -----------------------------------------------------
local function render()
  local st = computeState()
  root.removeAllViews()

  -- Шапка: «БҮГІН · СЕЙСЕНБІ»            9«А»
  local head = LinearLayout(activity)
  head.setOrientation(LinearLayout.HORIZONTAL)
  local h1 = label(st.header, 10.5, C.dim, "sans-serif-medium")
  h1.setAllCaps(true)
  h1.setLetterSpacing(0.16)
  head.addView(h1, lpWrap(0, WRAP, 1))
  local h2 = label(CLASS_NAME, 10.5, C.dim, "sans-serif-medium")
  h2.setLetterSpacing(0.08)
  head.addView(h2, lpWrap(WRAP, WRAP))
  root.addView(head, lpWrap(MATCH, WRAP))

  -- Крупно: текущий / следующий урок
  local big = label(st.big, 26, C.text, "sans-serif-light")
  local pBig = lpWrap(MATCH, WRAP); pBig.topMargin = dp(10)
  root.addView(big, pBig)

  local small = label(st.small, 12.5, C[st.smallColor], "sans-serif-medium")
  local pSmall = lpWrap(MATCH, WRAP); pSmall.topMargin = dp(5)
  root.addView(small, pSmall)

  -- Тонкая полоска прогресса текущего урока
  local bar = LinearLayout(activity)
  bar.setOrientation(LinearLayout.HORIZONTAL)
  local pct = st.progress or 0
  local fill, rest = View(activity), View(activity)
  fill.setBackgroundColor(st.progress and C.accent or C.track)
  rest.setBackgroundColor(C.track)
  bar.addView(fill, lpWrap(0, MATCH, pct))
  bar.addView(rest, lpWrap(0, MATCH, 1 - pct))
  local pBar = lpWrap(MATCH, dp(2)); pBar.topMargin = dp(12); pBar.bottomMargin = dp(10)
  root.addView(bar, pBar)

  -- Список уроков
  for _, r in ipairs(st.rows) do
    local color, face = C.text, "sans-serif"
    if r.state == "past" then color = C.dim
    elseif r.state == "now" then color, face = C.accent, "sans-serif-medium"
    elseif r.state == "next" then color = C.next end

    local row = LinearLayout(activity)
    row.setOrientation(LinearLayout.HORIZONTAL)
    row.setGravity(Gravity.CENTER_VERTICAL)

    local num = label(tostring(r.n), 11, color, "sans-serif-medium")
    row.addView(num, lpWrap(dp(16), WRAP))

    local tm = label(r.time, 12, color, "sans-serif-condensed")
    tm.setFontFeatureSettings("tnum")
    row.addView(tm, lpWrap(dp(86), WRAP))

    local sb = label(r.subject, 14, color, face)
    row.addView(sb, lpWrap(0, WRAP, 1))

    if r.state == "now" then
      row.addView(label("●", 9, C.accent), lpWrap(WRAP, WRAP))
    end

    local pRow = lpWrap(MATCH, WRAP); pRow.topMargin = dp(7)
    root.addView(row, pRow)
  end
end

-- Окно ----------------------------------------------------------
local function closeWidget()
  handler.removeCallbacksAndMessages(nil)
  if shown then pcall(function() wm.removeView(root) end) end
  shown = false
  activity.finish()
end

local function canOverlay()
  return Build.VERSION.SDK_INT < 23 or Settings.canDrawOverlays(activity)
end

local function showWidget()
  if shown then return end

  root = LinearLayout(activity)
  root.setOrientation(LinearLayout.VERTICAL)
  root.setBackgroundColor(Color.TRANSPARENT)
  root.setPadding(dp(14), dp(12), dp(14), dp(14))
  root.setMinimumWidth(dp(WIDTH_DP))

  lp = WindowManager.LayoutParams()
  if Build.VERSION.SDK_INT >= 26 then
    lp.type = WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
  else
    lp.type = WindowManager.LayoutParams.TYPE_PHONE
  end
  lp.format = PixelFormat.TRANSLUCENT
  lp.flags  = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
            + WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
  lp.gravity = Gravity.TOP + Gravity.LEFT
  lp.width   = dp(WIDTH_DP)
  lp.height  = WRAP
  lp.x = prefs.getInt("x", dp(16))
  lp.y = prefs.getInt("y", dp(120))

  -- Перетаскивание и закрытие долгим нажатием
  local downX, downY, startX, startY, downT, moved = 0, 0, 0, 0, 0, false
  root.setOnTouchListener(View.OnTouchListener{
    onTouch = function(v, e)
      local a = e.getAction()
      if a == MotionEvent.ACTION_DOWN then
        downX, downY = e.getRawX(), e.getRawY()
        startX, startY = lp.x, lp.y
        downT, moved = SystemClock.uptimeMillis(), false
      elseif a == MotionEvent.ACTION_MOVE then
        local dx, dy = e.getRawX() - downX, e.getRawY() - downY
        if math.abs(dx) + math.abs(dy) > dp(6) then moved = true end
        if moved then
          lp.x = math.floor(startX + dx)
          lp.y = math.floor(startY + dy)
          wm.updateViewLayout(root, lp)
        end
      elseif a == MotionEvent.ACTION_UP then
        if moved then
          prefs.edit().putInt("x", lp.x).putInt("y", lp.y).apply()
        elseif SystemClock.uptimeMillis() - downT > 900 then
          closeWidget()
        end
      end
      return true
    end
  })

  render()
  wm.addView(root, lp)
  shown = true

  -- Автообновление: время, текущий урок, смена дня
  tick = Runnable{ run = function()
    if not shown then return end
    pcall(render)
    handler.postDelayed(tick, UPDATE_SEC * 1000)
  end }
  handler.postDelayed(tick, UPDATE_SEC * 1000)

  -- Уходим на рабочий стол, виджет остаётся поверх
  activity.moveTaskToBack(true)
end

local function start()
  if canOverlay() then
    showWidget()
  else
    Toast.makeText(activity,
      "Рұқсат беріңіз: «Басқа қолданбалардың үстінен көрсету»",
      Toast.LENGTH_LONG).show()
    activity.startActivity(Intent(
      Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
      Uri.parse("package:" .. activity.getPackageName())))
  end
end

-- Вернулись из настроек с выданным разрешением — показываем виджет
function onResume()
  if not shown and canOverlay() then showWidget() end
end

function onDestroy()
  handler.removeCallbacksAndMessages(nil)
  if shown then pcall(function() wm.removeView(root) end) end
  shown = false
end

start()
