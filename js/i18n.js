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
  saved: ['Модель сохранена в файл', 'Model saved to file'],
  opened: ['Модель открыта', 'Model opened'],
  invalid: ['Файл не является моделью «Живой Дом»', 'The file is not a Living House model'],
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
  tMin: ['Мин. температура, °C', 'Min temperature, °C'], tMax: ['Макс. температура, °C', 'Max temperature, °C'],
  snow: ['Снеговая нагрузка, кПа', 'Snow load, kPa'], wind: ['Ветер, м/с', 'Wind, m/s'],
};
let LANG = 0;
try { LANG = localStorage.getItem('lhm-lang') === 'en' ? 1 : 0; } catch (e) { /* хранилище недоступно */ }
const t = key => (STRINGS[key] || [key, key])[LANG];
function setLang(l) { LANG = l; try { localStorage.setItem('lhm-lang', l ? 'en' : 'ru'); } catch (e) { /* ignore */ } }
