// Тексты интерфейса: [русский, английский].
const STRINGS = {
  title: ['Живой Дом — модель', 'Living House — model'],
  newTemplate: ['Новый из шаблона', 'New from template'],
  newEmpty: ['Пустой проект', 'Empty project'],
  save: ['Сохранить', 'Save'],
  open: ['Открыть', 'Open'],
  mode: ['Режим', 'Mode'],
  modeFile: ['файл', 'file'],
  modePortal: ['портал', 'portal'],
  section: ['Разрез дома', 'House section'],
  clickHint: ['Нажмите на элемент, комнату или датчик', 'Click an element, room or sensor'],
  passport: ['Паспорт', 'Passport'],
  kind: ['Вид', 'Kind'],
  material: ['Материал', 'Material'],
  status: ['Статус', 'Status'],
  loadBearing: ['Несущий', 'Load-bearing'],
  yes: ['да', 'yes'], no: ['нет', 'no'],
  floor: ['Этаж', 'Floor'],
  sensors: ['Датчики', 'Sensors'],
  norm: ['Норма', 'Norm'],
  target: ['Где', 'Where'],
  materials: ['Материалы', 'Materials'],
  adaptive: ['Адаптивность', 'Adaptivity'],
  constitution: ['Конституция хозяина', 'Owner’s Constitution'],
  priorities: ['Приоритеты', 'Priorities'],
  rules: ['Правила', 'Rules'],
  history: ['История', 'History'],
  climate: ['Климат участка', 'Site climate'],
  saved: ['Модель сохранена', 'Model saved'],
  opened: ['Модель открыта', 'Model opened'],
  invalid: ['Файл не является моделью «Живой Дом»', 'The file is not a Living House model'],
  portalNoAnswer: ['Портал не ответил. Проверьте, что вы вошли в портал.', 'The portal did not respond. Check that you are signed in.'],
  portalNotEmbedded: ['Программа открыта не внутри портала', 'The program is not open inside the portal'],
  portalError: ['Ошибка портала', 'Portal error'],
  portalLater: ['Сохранение в портал появится после подключения к порталу', 'Saving to the portal will be available once connected to the portal'],
  disclaimer: ['Модель иллюстративная: это не инженерный расчёт.', 'Illustrative model: not an engineering calculation.'],
  none: ['нет', 'none'],
  // виды элементов
  foundation: ['Фундамент', 'Foundation'], wall: ['Стена', 'Wall'], slab: ['Перекрытие', 'Slab'], roof: ['Крыша', 'Roof'],
  window: ['Окно', 'Window'], door: ['Дверь', 'Door'], column: ['Колонна', 'Column'], beam: ['Балка', 'Beam'], pipe: ['Труба', 'Pipe'],
  room: ['Комната', 'Room'],
  // датчики
  strain: ['Деформация', 'Strain'], load: ['Нагрузка', 'Load'], crack: ['Трещина', 'Crack'], temperature: ['Температура', 'Temperature'],
  humidity: ['Влажность', 'Humidity'], co2: ['CO₂', 'CO₂'], leak: ['Протечка', 'Leak'],
  // статусы материалов
  today: ['существует сегодня', 'exists today'], prototype: ['прототип', 'prototype'], future: ['будущее', 'future'],
  // приоритеты
  safety: ['безопасность', 'safety'], health: ['здоровье', 'health'], comfort: ['комфорт', 'comfort'], economy: ['экономия', 'economy'],
  // виды правил
  limit: ['предел', 'limit'], forbid: ['запрет', 'prohibition'], principle: ['принцип', 'principle'],
  added: ['добавлено', 'added'], deleted: ['Удалено', 'Deleted'], moved: ['Перенесено', 'Moved'],
  addElement: ['+ Элемент', '+ Element'], addRoom: ['+ Комната', '+ Room'], addFloor: ['+ Этаж сверху', '+ Floor on top'],
  undo: ['Отменить', 'Undo'], dragHint: ['Элементы, комнаты и датчики можно двигать мышкой (шаг 5 см)', 'Drag elements, rooms and sensors with the mouse (5 cm step)'],
  deleteSelected: ['Удалить', 'Delete'], delete: ['удалить', 'delete'],
  confirmDeleteSensors: ['Вместе с элементом будут удалены его датчики: {n}. Продолжить?', 'Its sensors will be deleted too: {n}. Continue?'],
  floors: ['Этажи', 'Floors'], floorShort: ['этаж', 'floor'], floorAdded: ['Добавлен этаж', 'Floor added'], floorDeleted: ['Этаж удалён', 'Floor deleted'],
  floorNotEmpty: ['Этаж не пустой: сначала удалите или перенесите его элементы и комнаты', 'Floor is not empty: delete or move its elements and rooms first'],
  elementsShort: ['эл.', 'el.'], name: ['Название', 'Name'], width: ['Ширина, м', 'Width, m'], height: ['Высота, м', 'Height, m'],
  badNumber: ['Неверное число (ширина и высота должны быть больше нуля)', 'Invalid number (width and height must be positive)'],
  darkTheme: ['Тёмная тема', 'Dark theme'], lightTheme: ['Светлая тема', 'Light theme'],
  // датчики (этап 3)
  addSensor: ['+ Датчик', '+ Sensor'], normMin: ['Норма от', 'Norm min'], normMax: ['Норма до', 'Norm max'],
  selectTargetFirst: ['Сначала выберите элемент или комнату на разрезе', 'Select an element or room on the section first'],
  minGreaterMax: ['Минимум больше максимума', 'Minimum is greater than maximum'], noData: ['Данных пока нет — запустите симуляцию', 'No data yet — run the simulation'],
  last24h: ['последние сутки модели, полоса — норма', 'last model day, band = norm'], constitutionNorm: ['Действует предел Конституции', 'Constitution limit applies'],
  // материалы (этап 4)
  addMaterial: ['+ Материал', '+ Material'], note: ['Описание', 'Description'], manualControl: ['ручное управление', 'manual control'],
  confirmDeleteMaterial: ['Материал используется в элементах: {n}. У них материал будет снят. Продолжить?', 'Material is used by {n} elements; it will be removed from them. Continue?'],
  'prop_thermal-conductivity': ['Теплоизоляция', 'Thermal insulation'], prop_transparency: ['Затемнение', 'Tint'], prop_reflectance: ['Отражение солнца', 'Solar reflectance'],
  'prop_crack-healing': ['Самовосстановление трещин', 'Crack self-healing'], 'prop_leak-sealing': ['Самогерметизация', 'Leak self-sealing'],
  'levelHint_thermal-conductivity': ['100 % — держит тепло, 0 % — отдаёт', '100% holds heat, 0% releases it'], levelHint_transparency: ['100 % — окно тёмное', '100% = window fully tinted'],
  levelHint_reflectance: ['100 % — отражает солнце, 0 % — поглощает', '100% reflects sun, 0% absorbs'], 'levelHint_crack-healing': ['≥ 50 % — самовосстановление включено', '≥ 50% = self-healing on'],
  'levelHint_leak-sealing': ['≥ 50 % — самогерметизация включена', '≥ 50% = self-sealing on'],
  // Конституция (этап 5)
  prioritiesHint: ['мозг решает проблемы в этом порядке', 'the brain resolves problems in this order'], prioritiesChanged: ['Приоритеты', 'Priorities'],
  ruleAdded: ['Правило Конституции добавлено', 'Constitution rule added'], ruleDeleted: ['Правило Конституции удалено', 'Constitution rule deleted'],
  from: ['с', 'from'], to: ['до', 'to'], forbidWord: ['Запрещено', 'Forbidden'], badTime: ['Время в формате ЧЧ:ММ', 'Time must be HH:MM'],
  // мозг и сценарии (этап 6)
  brain: ['Мозг дома', 'House brain'], brainOn: ['Мозг включён', 'Brain on'], brainOffHint: ['Мозг выключен: управляйте материалами вручную в паспорте элемента', 'Brain is off: control materials manually in the element passport'],
  noDecisions: ['Решений пока нет. Запустите симуляцию ▶', 'No decisions yet. Start the simulation ▶'],
  brainMemory: ['Память мозга', 'Brain memory'], memoryHint: ['Что мозг пробовал и как часто это помогало (проверка через час модели). Плохо помогающие действия он пробует последними.', 'What the brain tried and how often it helped (checked one model hour later). Poorly performing actions are tried last.'],
  situation: ['Ситуация', 'Situation'], action: ['Действие', 'Action'], helped: ['Помогло', 'Helped'], clearMemory: ['Очистить память', 'Clear memory'], memoryCleared: ['Память мозга очищена', 'Brain memory cleared'],
  scenario: ['Сценарий', 'Scenario'], play: ['Пуск', 'Run'], pause: ['Пауза', 'Pause'], stepBtn: ['Шаг 10 мин', 'Step 10 min'], speed: ['Скорость', 'Speed'], reset: ['Сброс', 'Reset'],
  day: ['День', 'Day'], outside: ['Снаружи', 'Outside'], sun: ['солнце', 'sun'], rainWord: ['дождь', 'rain'], snowOnRoof: ['снег на крыше', 'snow on roof'], energy: ['Энергия', 'Energy'],
  dev_heating: ['отопление', 'heating'], dev_cooling: ['охлаждение', 'cooling'], dev_vent: ['вентиляция', 'ventilation'], dev_windows: ['окна открыты', 'windows open'],
  sc_normal: ['Обычный день', 'Normal day'], sc_heat: ['Жара', 'Heat wave'], sc_frost: ['Мороз', 'Frost'], sc_rain: ['Ливень', 'Heavy rain'], sc_snow: ['Снегопад', 'Snowfall'],
  sc_crack: ['Трещина в перекрытии', 'Crack in slab'], sc_leak: ['Протечка трубы', 'Pipe leak'],
  priority: ['приоритет', 'priority'], because: ['Причина', 'Reason'], wanted: ['Хотел', 'Wanted'], butForbidden: ['но запрещено Конституцией', 'but forbidden by the Constitution'],
  forbiddenBy: ['запрещено Конституцией', 'forbidden by the Constitution'], allNormal: ['всё в норме, экономим энергию', 'all normal, saving energy'],
  'act_open-window': ['Открыть окна', 'Open windows'], 'act_vent-mech': ['Включить вентиляцию', 'Turn on ventilation'], act_heating: ['Отопление', 'Heating'], act_cooling: ['Охлаждение', 'Cooling'],
  'act_tint-window': ['Менять затемнение окон', 'Change window tint'], 'act_insulation-change': ['Менять теплоизоляцию', 'Change insulation'], 'act_roof-change': ['Менять покрытие крыши', 'Change roof coating'],
  'act_heal-crack': ['Включить самовосстановление бетона', 'Activate concrete self-healing'], 'act_alert-repair': ['Сообщить хозяину: нужен ремонт трещины', 'Notify owner: crack repair needed'],
  'act_seal-leak': ['Включить самогерметизацию трубы', 'Activate pipe self-sealing'], 'act_close-valve': ['Перекрыть воду и сообщить хозяину', 'Shut off water and notify owner'],
  'act_roof-absorb': ['Крыша — поглощать солнце (греть)', 'Roof: absorb sun (warm)'], 'act_roof-reflect': ['Крыша — отражать солнце', 'Roof: reflect sun'],
  'act_alert-load': ['Сообщить хозяину: перегрузка конструкции', 'Notify owner: structural overload'], 'act_stop-vent': ['Прекратить проветривание', 'Stop ventilation'],
  act_insulate: ['Стены — держать тепло', 'Walls: hold heat'], act_untint: ['Окна — пропускать солнце', 'Windows: let sun in'], act_tint: ['Окна — затемнить', 'Windows: tint'],
  'act_close-windows': ['Закрыть окна и вентиляцию', 'Close windows and ventilation'], 'act_heating-on': ['Включить отопление', 'Turn heating on'], 'act_heating-off': ['Выключить отопление', 'Turn heating off'],
  'act_cooling-on': ['Включить охлаждение', 'Turn cooling on'], 'act_cooling-off': ['Выключить охлаждение', 'Turn cooling off'], 'act_vent-off': ['Выключить вентиляцию', 'Turn ventilation off'],
  act_dehumidifier: ['Осушитель', 'Dehumidifier'], act_dehumidify: ['Включить осушитель', 'Turn dehumidifier on'], 'act_dehumidifier-off': ['Выключить осушитель', 'Turn dehumidifier off'],
  dev_dehum: ['осушитель', 'dehumidifier'],
  'act_release-heat': ['Стены — отдавать тепло наружу', 'Walls: release heat'], 'act_block-heat': ['Стены — не пускать жару', 'Walls: block outside heat'],
  tMin: ['Мин. температура, °C', 'Min temperature, °C'], tMax: ['Макс. температура, °C', 'Max temperature, °C'],
  snow: ['Снеговая нагрузка, кПа', 'Snow load, kPa'], wind: ['Ветер, м/с', 'Wind, m/s'],
};
// Язык по умолчанию — английский (аудитория международная). Выбор запоминается.
let LANG = 1;
try { LANG = localStorage.getItem('lhm-lang') === 'ru' ? 0 : 1; } catch (e) { /* хранилище недоступно */ }
const t = key => (STRINGS[key] || [key, key])[LANG];
const L = (ru, en) => LANG ? en : ru;   // текст данных (шаблон) на текущем языке
function setLang(l) { LANG = l; try { localStorage.setItem('lhm-lang', l ? 'en' : 'ru'); } catch (e) { /* ignore */ } }

// Тема: светлая / тёмная. По умолчанию — как в системе.
let THEME = 'light';
try { THEME = localStorage.getItem('lhm-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (e) { /* ignore */ }
function setTheme(v) { THEME = v; try { localStorage.setItem('lhm-theme', v); } catch (e) { /* ignore */ } }
