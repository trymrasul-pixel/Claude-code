# «Уақыт саяхаты: Қазақстанның ортағасырлық тарихы». Производственный пакет

Хронометраж задан озвучкой ElevenLabs: **97,33 с**. Видео подогнано под голос; сам голос не изменялся (он лежит на дорожке с 0,00 с).
Формат: **1920×1080, 16:9, 30 fps**. Исторические эпохи идут с кашетированием 2.39:1 (чёрные полосы по 138 px). Сцены в классе идут в полном кадре 16:9.

> **Как получен тайминг.** Фразы озвучки были размечены по паузам в mp3 (детектор тишины ffmpeg) и по числу слогов, сопоставленному с пиками энергии. Распознавания речи (ASR) не было. Границы фраз точны примерно до ±0,1 с. Отметки отдельных слов внутри фразы (например, «Тараз», «Керей мен Жәнібек») оценочные: ±0,3 с.

---

## 1. Монтажная таблица (EDL)

Тайм-коды даны в секундах от начала. Колонка «Переход» описывает способ входа в шот из предыдущего.

| # | Шот | In | Out | Переход | Реплика (озвучка) | Текст на экране |
|---|---|---|---|---|---|---|
| 1 | Класс A | 0,00 | 4,10 | — (открытие) | «Сәлеметсіңдер ме, оқушылар!» | на доске: «Қазақстан тарихы / 6-сынып · Ортағасырлық кезең» |
| 2 | Книга A (крупно) | 4,10 | 8,00 | склейка | «Бүгін біз уақыт машинасымен…» | обложка: «УАҚЫТ САЯХАТЫ / Қазақстанның ортағасырлық тарихы» |
| 3 | Класс B (свет из книги) | 8,00 | 9,35 | склейка | «Дайынсыңдар ма?» | — |
| 4 | Книга B: страницы, наезд в карту | 9,35 | 11,60 | склейка → портал | «Ендеше, кеттік!» | — (полосы 2.39 въезжают 10,6–11,5) |
| 5 | Великая степь, 552 | 10,95 | 19,80 | песчаный ветер | фразы 5–7 | «552» · «Бумын қаған / Түрік қағанатының негізін қалаушы» · «Түрік қағанаты / 552 жыл · Ұлы дала» |
| 6 | Карта: Түрік қағанаты | 19,30 | 23,60 | прожиг пергамента | «…қуатты мемлекет қалыптасты» | «ҰЛЫ ДАЛА», «Түрік қағанаты · VI ғасыр», «Алтай» |
| 7 | Қарахан: синий час | 23,00 | 33,95 | прожиг | фразы 8–10 | «942» · «Қарахан мемлекеті / 942 жыл» · «960» · «Ислам — мемлекеттік дін / 960 жыл» |
| 8 | Наука и культура | 33,55 | 38,15 | вспышка света | «Ғылым, мәдениет және сәулет өнері дамыды» | «Ғылым» · «Мәдениет» · «Сәулет өнері» · «Қарахан дәуірі» |
| 9 | Жібек жолы: караван | 37,75 | 41,80 | песчаный ветер + свиш-пан | «Қараңдаршы! Мынау — Ұлы Жібек жолы» | «ҰЛЫ ЖІБЕК ЖОЛЫ» · «Шығыс пен Батысты жалғаған керуен жолы» |
| 10 | Карта: Шёлковый путь | 41,30 | 49,45 | прожиг | фраза 14 | «ШЫҒЫС», «БАТЫС», «Тараз», «Отырар», «Ұлы Жібек жолы» |
| 11 | Моңғол: буря, конница | 48,85 | 57,20 | дым/буря | фразы 15–16 | «XIII ғасыр» · «1206» · «Шыңғыс хан» · «Моңғол империясы / 1206 жыл» |
| 12 | Карта: 1219 | 56,75 | 62,20 | прожиг | фраза 17 | «1219», «Қазақстан аумағы», «Қарақорым», «Отырар» |
| 13 | Оборона Отырара | 61,80 | 66,30 | наплыв | «Отырар халқы жауға ерлікпен қарсы тұрды» | «Отырар қорғанысы / 1219–1220 жж.» |
| 14 | Әмір Темір | 65,60 | 75,00 | дым | фразы 19–20 | «Әмір Темір дәуірі / XIV ғасыр» · «1370» · «Қожа Ахмет Ясауи кесенесі / Түркістан · Әмір Темірдің бұйрығымен салынған» |
| 15 | Карта: походы Темира | 74,55 | 79,35 | прожиг | фраза 21 | «Әмір Темір жорықтары», «Самарқанд», «Жетісу» |
| 16 | Жетісу: основание ханства | 78,80 | 91,60 | вспышка света | фразы 22–23 | «1465–1466» · «Керей хан» · «Жәнібек хан» · «ҚАЗАҚ ХАНДЫҒЫ» · «Ж Е Т І С У» |
| 17 | Возврат: книга закрывается | 91,05 | 94,45 | свет → страницы | «Осымен тарихи саяхатымыз аяқталды» | полосы уезжают 92,5–93,5 |
| 18 | Класс, финал | 94,00 | 97,33 | наплыв | «Өткенді білу — болашақты түсіну!» | «Өткенді білу —» (94,55) · «болашақты түсіну» (95,25) |

Затемнение в чёрное занимает последние 0,45 с.

### Привязка к тексту (ключевые синхроточки)

| Слово / событие | Время, с |
|---|---|
| «бес жүз елу екінші» → «552» | 11,45–14,17 |
| «Бумын қаған» | 14,67 |
| «тоғыз жүз қырық екінші» → «942» | 26,20 |
| «тоғыз жүз алпысыншы» → «960» | 29,17 |
| «Тараз» / «Отырар» (в фразе 14) | ≈45,2 / ≈45,9 |
| «он үшінші ғасыр» → «XIII ғасыр» | 49,23 |
| «Мың екі жүз алтыншы» → «1206» | 52,27 |
| «Мың екі жүз он тоғызыншы» → «1219» | 57,06 |
| «Мың үш жүз жетпісінші» → «1370» | 69,32 |
| «Мың төрт жүз алпыс бесінші…» → «1465–1466» | 82,31 |
| «Керей мен Жәнібек» | ≈86,6 |
| «Қазақ хандығын құрды» → «ҚАЗАҚ ХАНДЫҒЫ» | 89,29 |
| «Өткенді білу — болашақты түсіну!» | 94,49 |

---

## 2. Раскадровка

**Режиссёрская идея.** Книга — это машина времени. Каждая эпоха имеет свой свет и цвет, по которым её узнаёшь:
- степь — золотой контровой свет;
- Қарахан — синий час и огонь ламп;
- караван — пыльный закат;
- монголы — свинцовая буря;
- Отырар — огонь;
- Темир — бирюза и тёплый камень;
- Жетісу — чистый альпийский свет.

Карты-пергаменты — это «страницы книги» между эпохами. Учитель (путешественник) — единственный современный объект в кадре.

1. **Класс A** (0–4,1). Утренний класс. Свет из окна, на доске мелом «Қазақстан тарихы», на стене карта Казахстана, фон в боке. Учитель в правой трети кадра приветствует учеников.
2. **Книга A** (4,1–8,0). Макро: кожаная обложка, тиснение золотом «УАҚЫТ САЯХАТЫ», орнамент қошқар мүйіз. Обложка открывается, под ней форзац с орнаментом и страница с картой.
3. **Класс B** (8,0–9,35). Учитель держит открытую книгу, лицо подсвечено тёплым светом снизу. Фон размыт сильнее, мир «уходит».
4. **Книга B** (9,35–11,6). Страницы трепещут, вспышка, камера ныряет в карту на странице. Въезжают полосы 2.39:1.
5. **Степь, 552** (10,95–19,8). Портал раскрывается песчаным вихрем.
   - Золотой час против солнца, ковыль на переднем плане, горы Алтая в дымке.
   - Справа знаменосец с волчьим стягом (бөрі бас).
   - С 14,6 со всех сторон сходятся всадники кланов: идея «объединил тюркские племена».
   - Дата «552» стоит в глубине кадра, между небом и горами.
   - Учитель входит в кадр и останавливается.
6. **Карта VI в.** (19,3–23,6). Камера отъезжает. От Алтая по пергаменту расползается территория каганата, проступает «ҰЛЫ ДАЛА».
7. **Қарахан** (23,0–33,95). Синий час, полумесяц.
   - Кирпичный мавзолей с порталом, минарет, факелы, горожане идут на вечернюю молитву.
   - Учитель справа, освещён тёплым огнём.
   - Кран вверх (29–32,2): «960», камера уходит к минарету.
8. **Наука** (33,55–38,15). Тёмное пространство. Сами собой вычерчиваются линии гирих-орнамента, вращается астролябия. Слова «Ғылым», «Мәдениет», «Сәулет өнері» появляются под чтение фразы.
9. **Жібек жолы** (37,75–41,8). На «Қараңдаршы!» резкий свиш-пан (размытие в движении). Двугорбые верблюды идут караваном на фоне заката, пыль, звон колокольчиков. Титр «ҰЛЫ ЖІБЕК ЖОЛЫ».
10. **Карта пути** (41,3–49,45). Маршрут прочерчивается от Сианя до Константинополя; «ШЫҒЫС» — «БАТЫС». Наезд на Тараз и Отырар точно на словах. По линии ползут точки-караваны.
11. **Монголы** (48,85–57,2). Свинцовая буря, лучи сквозь тучи. Конная лавина из 150 всадников, вожак на сером коне с белым тугом. «XIII ғасыр», затем «1206», затем «Шыңғыс хан». Учитель держится против ветра.
12. **Карта 1219** (56,75–62,2). Пунктир границ современного Казахстана, «Қазақстан аумағы». Две красные стрелы из Каракорума к Отырару и Таразу. Крупная дата «1219».
13. **Отырар** (61,8–66,3). Ночь. Крепость в огне, горящие стрелы, защитники на стенах, дым. Учитель подсвечен пожаром.
14. **Әмір Темір** (65,6–75,0). Мавзолей Ходжи Ахмеда Ясави. Портал недостроен (леса), бирюзовый ребристый купол. «1370» в небе. Аннотация к зданию: «Әмір Темірдің бұйрығымен салынған».
15. **Карта походов** (74,55–79,35). Синие стрелы из Самарканда: на Жетісу и через Ұлытау к Волге.
16. **Жетісу** (78,8–91,6). Кульминация.
    - Снежные вершины, ели, река, аул из юрт, табуны.
    - Керей и Жәнібек въезжают рысью (с 83,5).
    - «1465–1466», подписи «Керей хан» и «Жәнібек хан».
    - На «Қазақ хандығын құрды» появляется «ҚАЗАҚ ХАНДЫҒЫ»; финальный подъём музыки.
17. **Возврат** (91,05–94,45). Свет, камера вылетает из страницы, книга закрывается, полосы уезжают.
18. **Финал** (94,0–97,33). Класс, учитель. Титр «Өткенді білу — болашақты түсіну», вторая строка золотом. Затемнение.

---

## 3. Character Reference Prompt (учитель-путешественник)

Используйте **один и тот же** текст во всех клипах Veo, плюс прикреплённое фото как reference image.

```
CHARACTER — "the Teacher" (must stay identical in every shot):
A Kazakh woman history teacher in her late 20s–early 30s, warm intelligent face, calm confident smile.
Long straight dark-brown hair with soft light-brown highlights, worn loose past the shoulders, center part.
Thin round gold metal-frame glasses. Small gold hoop earrings.
Wardrobe (never changes): plain pale-pink short-sleeve crew-neck t-shirt, simple dark trousers, flat dark shoes.
She carries a large antique leather-bound book with gold tooling (Kazakh ram-horn "qoshqar muiz" ornament).
She is the only modern element in every historical era — modern clothes, no costume change.
Body language: walks with purpose, turns to camera to address 6th-grade students, open-palm explanatory gestures,
points toward key landmarks, never exaggerated. Natural eye contact with lens when speaking.
Consistency: same face, same hairstyle, same glasses, same pink t-shirt, same proportions in every clip.
```

**Negative (для всех клипов):** `no costume change, no extra modern objects, no smartphones, no text, no subtitles, no watermark, no logo, no distorted hands, no extra fingers, no face morphing, no cartoon style, no anime, no plastic CGI look, no fantasy creatures, no anachronistic weapons or buildings`.

---

## 4. Промпты Veo 3.1 (по клипам)

Общий стиль. Добавляйте в конец каждого промпта:

```
STYLE: high-budget historical adventure film, shot on ARRI Alexa 65 with anamorphic lenses, 2.39:1 framing inside 16:9,
natural motivated lighting, volumetric atmosphere, filmic grain, restrained color grade, photoreal, 24fps motion feel.
Audio: no dialogue (voice-over is added in post), ambient sound only.
```

У Veo длина клипа не больше 8 с. Длинные шоты из EDL разбиты на 2 клипа; монтажная точка внутри шота замаскирована движением камеры. Для склейки используйте режим «first and last frame»: **конечный кадр клипа N = стартовый кадр клипа N+1**.

### V01 Класс: приветствие (0,0–4,1 · 4 с)
- **Start frame:** `Bright modern school classroom in Kazakhstan, morning sun through tall window, chalkboard with Kazakh chalk text, wall map of Kazakhstan, rows of desks softly out of focus. The Teacher stands right third of frame, holding a closed antique leather book, smiling at camera. Medium shot, eye level, 35mm.`
- **Prompt:** `The Teacher greets her students warmly, a small wave of her free hand, steps half a pace toward camera. Slow push-in. Dust particles float in the sunbeam.`
- **End frame:** `Same classroom, medium close-up, the Teacher lifts the leather book to chest height, looking down at it with curiosity.`

### V02 Книга: обложка (4,1–8,0 · 4 с)
- **Start frame:** `Macro close-up of an antique dark-brown leather book cover with gold-tooled Kazakh ram-horn (qoshqar muiz) ornament border, embossed blank title cartouche, warm window light raking across the leather texture.`
- **Prompt:** `Slow macro dolly across the cover; the Teacher's hand opens the cover; gold leaf catches light; ornamented endpaper revealed, then an old parchment page with a hand-drawn map of the Great Steppe.`
- **End frame:** `Top-down view of the open book, parchment page with a sepia map of Central Asia, warm glow beginning to rise from the page.`
- *Текст обложки «УАҚЫТ САЯХАТЫ» накладывается в монтаже: Veo пишет казахский текст неправильно.*

### V03 Класс: «Дайынсыңдар ма?» (8,0–9,35 · 1,5 с; генерировать 4 с и обрезать)
- **Start/End frame:** `Close-up of the Teacher holding the open book, her face lit warmly from below by golden light coming out of the pages, classroom background melting into heavy bokeh. She looks up into camera with an inviting, excited expression.`

### V04 Портал (9,35–11,6 · 2,5 с)
- **Start frame:** = End frame V02.
- **Prompt:** `Pages flutter rapidly by themselves, a burst of warm light and drifting dust erupts from the map, camera dives fast into the map until the parchment texture dissolves into swirling golden sand.`
- **End frame:** `Full frame of swirling golden sand and light, no recognisable objects.`

### V05a Степь, 552: прибытие (10,95–15,5 · 4,5 с)
- **Start frame:** = End frame V04 (вихрь песка).
- **Prompt:** `The sand wind clears to reveal the Great Steppe at golden hour, backlit: endless feather grass (stipa) glowing, Altai mountains layered in haze, a camp of white felt yurts in the middle distance. The Teacher walks in from the left in her pink t-shirt, holding the book, wind in her hair, and stops, looking around in awe. Low wide tracking shot.`
- **End frame:** `Wide shot: the Teacher stands right of center in the grass, in the distance a rider holds a tall standard topped with a golden wolf head; small groups of horsemen approach from several directions.`

### V05b Степь: объединение племён (15,5–19,8 · 4,3 с)
- **Start frame:** = End frame V05a.
- **Prompt:** `6th-century Turkic horsemen in lamellar and felt caftans, conical caps, bows and spears, ride in from all directions and gather around the wolf-head standard of their leader; dust glows in the low sun. The Teacher turns to camera and gestures toward the gathering. Slow crane up.`
- **End frame:** `High wide shot: a large assembly of riders around the wolf-head banner on the golden steppe, long shadows.`
- *Историческая заметка: волчья голова на знамени тюрков описана в китайских хрониках. Не изображайте конкретное лицо Бумына портретно: его облик неизвестен.*

### V06 Карта VI в.: свой рендер или V-ролик (19,3–23,6)
- **Prompt:** `Top-down camera slowly pulls back over an aged parchment map of Central Asia lit by candlelight; a terracotta ink wash spreads across the steppe from the Altai mountains westward, like ink bleeding into paper.` Надписи добавляются в монтаже.

### V07a Қарахан: город на закате (23,0–28,5 · 5,5 с)
- **Start frame:** `Blue hour in a 10th-century Central Asian city: fired-brick mausoleum with a deep arched portal (pishtaq) and decorative brick patterns, a tall cylindrical brick minaret, flat-roofed adobe houses, torches. Crescent moon in deep blue sky. The Teacher stands right in warm torchlight.`
- **Prompt:** `Townspeople in long robes and turbans walk past carrying lamps; warm lamp light glows inside the portal; the Teacher gestures toward the mausoleum explaining. Gentle lateral dolly.`
- **End frame:** `Same composition, the Teacher looking up toward the minaret.`

### V07b Қарахан: ислам — государственная религия (28,5–33,95 · 5,5 с)
- **Start frame:** = End frame V07a.
- **Prompt:** `Camera cranes up slowly along the brick minaret into the darkening blue sky; first stars; warm light at the top.`
- **End frame:** `Top of the brick minaret against deep blue sky with crescent moon.`

### V08 Наука и культура (33,55–38,15 · 4,6 с)
- **Prompt:** `Dark scholarly interior: a brass astrolabe slowly rotating on a wooden table, manuscripts with geometric diagrams, golden geometric girih pattern lines drawing themselves in light across the frame, oil lamp glow. Macro, shallow depth of field.`

### V09 Жібек жолы (37,75–41,8 · 4 с)
- **Prompt:** `Fast whip-pan to a caravan of Bactrian two-humped camels laden with bales and carpets crossing desert foothills at sunset, merchants on foot in robes, dust backlit, camel bells. The Teacher walks alongside the caravan, pointing ahead. Long lens, heat haze.`
- **End frame:** `Caravan silhouettes against an orange sun disk.`

### V10 Карта Шёлкового пути (41,3–49,45): рекомендуется собственный рендер (анимация маршрута точна по координатам).

### V11a Монголы: буря (48,85–53,0 · 4,2 с)
- **Prompt:** `Lead-grey storm over the steppe, shafts of light breaking through clouds, wind flattening the grass. The Teacher stands bracing against the wind, hair blowing, looking toward the horizon where a dark mass of cavalry appears.`

### V11b Монголы: империя (53,0–57,2 · 4,2 с)
- **Prompt:** `Thousands of 13th-century Mongol horse archers in lamellar armor and fur-trimmed helmets gallop across the steppe toward camera; at the front a commander on a grey horse beneath a white horse-hair tug standard. Low angle, ground shakes, mud and grass flying. The Teacher steps aside, turning to camera.`
- *Не показывайте лицо Шыңғыс хана крупно: портрет условный; достаточно фигуры полководца под белым тугом.*

### V12 Карта 1219: собственный рендер.

### V13 Отырар (61,8–66,3 · 4,5 с)
- **Prompt:** `Night siege of a medieval Central Asian mud-brick fortress city on a hill: flaming arrows arc through smoke, defenders with bows and spears on crenellated adobe walls, fires inside the city lighting the smoke orange. The Teacher in the foreground, face lit by fire, looks up at the walls with respect.`

### V14a Әмір Темір: эпоха (65,6–70,5 · 4,9 с)
- **Start frame:** `Morning sun on the monumental mausoleum of Khoja Ahmed Yasawi in Turkistan: huge unfinished brick entrance portal with wooden scaffolding beams, ribbed turquoise-tiled dome, glazed tile bands.`
- **Prompt:** `Slow push-in toward the giant portal; builders on scaffolding; the Teacher walks into frame from left, stops and looks up at the dome.`

### V14b Темир: государство (70,5–75,0 · 4,5 с)
- **Prompt:** `Side tracking shot along the facade with glazed turquoise and cobalt tile mosaics; the Teacher turns to camera and gestures toward the building.`
- *Факт для титра: мавзолей строился по приказу Әмір Темира (конец XIV века); главный портал остался незавершённым, это видно и сегодня. Не показывайте лицо Темира.*

### V15 Карта походов Темира: собственный рендер.

### V16a Жетісу: аул (78,8–84,5 · 5,7 с)
- **Prompt:** `Crystal-clear alpine morning in Zhetysu (Seven Rivers): snow-capped Tian Shan peaks, Tian Shan spruce forests, a winding river, a 15th-century Kazakh aul of white yurts, herds of horses grazing. The Teacher walks into frame smiling, wind in her hair, crane up revealing the valley.`

### V16b Жетісу: Керей и Жәнібек (84,5–91,6 · 7 с)
- **Prompt:** `Two khans in fur-trimmed caftans and borik hats canter side by side on horseback toward the aul, followed by riders with banners; people gather in front of the yurts. The Teacher stands in the foreground and turns to camera with pride. Slow heroic push-in, warm sun.`
- *Внешность Керея и Жәнібека по источникам неизвестна. Их не нужно делать «портретными»: средние планы, лица не в фокусе.*

### V17 Возврат (91,05–94,45 · 3,4 с)
- **Prompt:** `Reverse of the portal: golden light and sand swirl, pulling back out of the parchment map page, the antique book closes with a soft thud on a classroom desk.`

### V18 Финал (94,0–97,33 · 3,3 с)
- **Prompt:** `Classroom, warm morning light, the Teacher holds the closed book against her chest and smiles at camera; slow push-in; final title space left in the left half of frame.`

---

## 5. Бесшовные переходы

| Переход | Где | Как сделать |
|---|---|---|
| Книга → портал | 9,35–11,6 | Трепет страниц + вспышка + наезд в карту; последний кадр — песок/свет |
| Песчаный ветер | → степь, → караван | Слой песчинок по направлению ветра + шумовая маска, ~0,6 с; в CapCut: «Эффекты → Пыль/Частицы» + наплыв 12 кадров |
| Прожиг пергамента | эпоха ↔ карта | Тёмный край, ползущий по шумовой маске, с оранжевой кромкой; в CapCut — «Burn» / «Ink» |
| Свет | → наука, → Жетісу, → возврат | Пересвет в белое-тёплое за 6 кадров, обратный за 10 |
| Свиш-пан | внутри «Жібек жолы» | Горизонтальное размытие движения на 0,6 с, звук «whoosh» |
| Дым/буря | → монголы, → Темир | Дым по маске снизу вверх, 0,8 с |
| Наплыв | → Отырар, → финал | Классический кроссфейд 0,4–0,5 с |

Правило. Каждый переход мотивирован тем, что в кадре уже есть: ветром, огнём, светом, страницей. Совпадение по движению: если камера в конце клипа едет вправо, следующий клип начинается движением вправо.

---

## 6. Список ассетов

| Ассет | Источник | Статус |
|---|---|---|
| Озвучка `voice.mp3` (97,31 с) | ElevenLabs (пользователь) | используется без изменений |
| Учитель | фото пользователя → вырезка BiRefNet (`tools/cutout.py`) | статичная «плашка» с дыханием и покачиванием; заменить на HeyGen |
| Фоны эпох, всадники, верблюды, юрты, архитектура, огонь, дым, ковыль | процедурно (Canvas2D, `src/*.js`) | готово |
| Карты | Natural Earth 50m (public domain), `tools/geo.py` | готово; Арал — в историческом контуре |
| Шрифты | Cormorant Garamond / Cormorant SC / Inter (SIL OFL, fontsource) | поддерживают казахские буквы |
| Музыка и SFX | синтезированы `audio.py` (домбра методом Karplus-Strong, ней, барабаны, горловой дрон, ветер, копыта, огонь, страницы) | готово, лицензионно чистые |
| Пост-обработка | WebGL2 шейдер `src/post.js` (bloom, лучи, грейд, зерно, полосы) | готово |

---

## 7. Сборка в CapCut (если монтировать из клипов Veo)

1. Проект 1920×1080, 30 fps. Импортируйте `voice.mp3` и положите на 0,00. **Не двигайте и не растягивайте.**
2. Расставьте маркеры по таблице синхроточек (раздел 1).
3. Положите клипы V01–V18 по колонкам In/Out. Лишнее обрежьте с конца клипа, а не ускорением.
4. Для исторических эпох добавьте оверлей кашетирования 2.39:1: два чёрных прямоугольника по 138 px сверху и снизу, с 10,6 по 93,5 с.
5. Переходы — по разделу 5.
6. Тексты на казахском — по колонке «Текст на экране». Шрифты: Cormorant Garamond для заголовков и дат; Inter для подписей (или Montserrat из библиотеки CapCut, если Cormorant нет).
   - Дата — крупно, ~200 pt, появляется с размытием и разрядкой за 0,8 с.
   - Заголовок эпохи — внизу слева, под ним тонкая линия и подзаголовок.
7. Грейд: для каждой эпохи свой LUT/фильтр по описанию в раскадровке. Зерно 3–4 %, виньетка.
8. Музыка: положите `soundtrack.wav`, если используете мой микс (в нём уже есть голос). Иначе своя музыка: −18…−22 dB под голосом и «Автодакинг» включён.
9. Экспорт: 1080p, 30 fps, H.264, битрейт «Высокий».

---

## 8. Интеграция видео из HeyGen

Чтобы учитель реально говорил, жестикулировал и двигал губами:
1. В HeyGen создайте аватар из фото (или по своему видео) и загрузите **ровно этот же `voice.mp3`** как аудио. Тогда липсинк совпадёт с фильмом без сдвига.
2. Фон зелёный `#00FF00` или прозрачный (WebM/ProRes 4444, если тариф позволяет). Разрешение 1080p, вся длина 97 с одним куском.
3. Кадрирование: учитель в полный рост или по колено, по центру, без обрезки рук.
4. Пришлите файл: я заменю статичную плашку на кадры HeyGen. Кеинг, тот же свет эпохи, контровой свет и тени уже настроены в `src/env.js` (`Teacher.bake`) и `src/main.js` (`LOOKS`). Пересчитаю видео целиком.

---

## 9. Технические файлы

| Файл | Назначение |
|---|---|
| `src/timeline.js` | монтажный лист (шоты, переходы, грейд, полосы) |
| `src/scenes_*.js` | сцены |
| `src/post.js` | шейдер пост-обработки |
| `data/timing.json` | разметка фраз озвучки |
| `render_all.sh` | рендер кадров через headless Chromium → ffmpeg (по частям, параллельно) |
| `audio.py` | музыка, шумы, микс с голосом (голос не изменяется, дакинг ≈ −7 dB) |
| `finalize.sh` | склейка частей и звука → `out/Uaqyt_sayahaty.mp4` |

Личные файлы (`assets/`: фото и голос) в репозиторий **не** коммитятся.
