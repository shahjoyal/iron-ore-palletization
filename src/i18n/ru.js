// Hardcoded Russian text, one "English|Russian" pair per line.
// To use a translation API later, replace this lookup inside translator.js.
const PAIRS = `
Abhitech|Абхитех
Abhitech Energycon home|Главная страница Abhitech Energycon
Pelletization simulator|Симулятор окомкования
Plant|Завод
Select plant|Выберите завод
Ore type|Тип руды
Hematite|Гематит
Magnetite|Магнетит
Machine|Машина
Machine type|Тип машины
Select machine|Выберите машину
Induration furnace|Обжиговая машина
Grate kiln|Решётка – трубчатая печь
Furnace|Обжиговая машина
Furnace + OB|Обжиговая машина + OB
Kiln + OB|Печь + OB
Capacity|Производительность
Add|Задать
Home|Главная
Reset|Сбросить
Models|Модели
Sign out|Выйти
Language|Язык
Select…|Выберите…
Iron ore feed|Подача железной руды
Ore chemistry and coal|Химия руды и уголь
Grinding|Измельчение
Fineness of the ground ore|Тонина помола руды
Filter cake|Кек фильтрации
Moisture left in the cake|Остаточная влажность кека
Additive building|Ввод добавок
Bentonite, flux, OB and mix moisture|Бентонит, флюс, OB и влажность шихты
Green ball|Сырой окатыш
Induration|Обжиг
Ore|Руда
Mix materials|Компоненты шихты
Mix material carbon|Углерод шихты
LD slag|LD-шлак
Mill scale|Прокатная окалина
Blaine number|Удельная поверхность по Блейну
LOI|ППП
Filter cake moisture|Влажность кека
Bentonite|Бентонит
Current bentonite|Текущий бентонит
Activated bentonite|Активированный бентонит
Natural bentonite|Природный бентонит
Treated to swell more|Обработан для большего набухания
Change type|Изменить тип
Bentonite type|Тип бентонита
Typical chemistry of each type|Типичный химический состав каждого типа
Swelling index|Индекс набухания
Montmorillonite|Монтмориллонит
Moisture|Влажность
Close|Закрыть
In use|Используется
Use this type|Выбрать этот тип
Bentonite dosage|Дозировка бентонита
Flux|Флюс
Limestone|Известняк
Dolomite|Доломит
Pyroxenite|Пироксенит
Mix material moisture|Влажность шихты
OB option|Режим OB
Without OB|Без OB
With OB|С OB
OB consumption|Расход OB
Apply|Применить
Applied|Применено
With|При
PSD|Гранулометрический состав
Depends on grinding and ore chemistry|Зависит от измельчения и химии руды
Disc parameters|Параметры гранулятора
Balling disc|Чашевый гранулятор
Disc inclination angle|Угол наклона чаши
Disc speed|Скорость вращения чаши
Machine parameters|Параметры машины
Bed level|Высота слоя
DRM temp|Температура в зоне DRM
Burn through temp|Температура прожига слоя
Brought through temp|Температура прожига слоя
Exhaust flue pressure|Давление в газоходе отходящих газов
Multi cyclone temp|Температура мультициклона
Cooler temp|Температура охладителя
Exhaust hood pressure|Давление под колпаком отходящих газов
Travelling grate|Колосниковая решётка
Straight grate|Прямолинейная решётка
Predictions appear here as you fill in the inputs.|Прогнозы появятся здесь по мере ввода данных.
Still needed:|Осталось ввести:
Could not reach the model.|Не удалось связаться с моделью.
Predicting green ball properties…|Расчёт свойств сырых окатышей…
Predicting finished pellet quality…|Расчёт качества готовых окатышей…
Green Ball Properties|Свойства сырых окатышей
Finished Pellets|Готовые окатыши
Updating|Обновление
Live prediction|Прогноз в реальном времени
Model predicted|Прогноз модели
Green ball moisture|Влажность сырых окатышей
GCS|Прочность на сжатие
GCS per green pellet|Прочность сырого окатыша
GCS (green compressive strength)|Прочность сырых окатышей на сжатие
Drop number|Число сбрасываний
Use model value|Взять значение модели
Enter by hand|Ввести вручную
Type a measured value instead of the model's|Введите измеренное значение вместо расчётного
By hand|Вручную
Entered by hand|Введено вручную
Cross-validated accuracy (1.00 = perfect)|Точность по перекрёстной проверке (1.00 = идеально)
Cross-validated accuracy of this prediction (1.00 = perfect)|Точность этого прогноза по перекрёстной проверке (1.00 = идеально)
Cold crushing strength|Прочность на холодное раздавливание
Tumbler index|Барабанный индекс
Fe content|Содержание Fe
Abrasion index|Индекс истираемости
Cracked pellets|Треснувшие окатыши
Porosity|Пористость
Fines (<5 mm)|Мелочь (<5 мм)
Recycle material|Возврат
Coal|Уголь
Flux (limestone / dolomite)|Флюс (известняк / доломит)
Low confidence|Низкая достоверность
Typical|Норма
Unusual|Отклонение
Outside the trained range, so less reliable:|Вне диапазона обучения, поэтому менее надёжно:
Outside trained range:|Вне диапазона обучения:
Low confidence (close to the training average, indicative only):|Низкая достоверность (близко к среднему по обучающим данным, только ориентировочно):
Check Al₂O₃|Проверьте Al₂O₃
Silica and alumina|Кремнезём и глинозём
Silica and alumina move in opposite directions|Кремнезём и глинозём меняются в противоположных направлениях
When SiO₂ goes above|Когда SiO₂ превышает
%, Al₂O₃ has to come down to around|%, Al₂O₃ нужно снизить примерно до
Got it|Понятно
Everything was reset|Всё сброшено
Undo|Отменить
Unit|Единица
Predicted from your inputs|Рассчитано по вашим данным
Waiting for inputs|Ожидание данных
Enter these first and the three values are predicted for you:|Сначала введите эти данные, и три значения будут рассчитаны:
Predicting|Расчёт
Running the model on your inputs…|Модель обрабатывает ваши данные…
Calculated from the earlier stages and updated whenever they change. Drag a slider to enter a measured value instead.|Рассчитано по предыдущим этапам и обновляется при их изменении. Передвиньте ползунок, чтобы задать измеренное значение.
Model unavailable|Модель недоступна
Try again|Повторить
Outside the range the model was trained on:|Вне диапазона обучения модели:
. Treat the prediction as less reliable.|. Считайте прогноз менее надёжным.
Circulating cooling zone|Кольцевая зона охлаждения
Straight cooling zone|Прямолинейная зона охлаждения
Add cooling zone|Добавить зону охлаждения
Combustion|Горение
UDD upper draft|UDD, восходящее дутьё
DD1 down draft|DD1, нисходящее дутьё
Exit|Выход
Prediction models|Прогнозные модели
One model per technology. Retrain on new data and test it here.|Отдельная модель для каждой технологии. Здесь её можно переобучить на новых данных и проверить.
Something needs attention|Требуется внимание
Loading model…|Загрузка модели…
training rows|строк обучения
Trained|Обучена
Data|Данные
row(s) left out as clear typos:|строк исключено как явные опечатки:
Accuracy (5-fold cross-validation)|Точность (5-кратная перекрёстная проверка)
Result|Показатель
Typical error|Типичная ошибка
Model|Модель
R² is 1.0 for a perfect model and about 0 for one that just predicts the average. Typical error is in the unit of each result. Green-ball values come first because they feed the final results.|R² равен 1.0 у идеальной модели и около 0 у модели, предсказывающей только среднее. Типичная ошибка указана в единицах показателя. Свойства сырых окатышей идут первыми, так как влияют на итоговые результаты.
Retrain|Переобучение
Training…|Обучение…
Retrain on current data|Переобучить на текущих данных
Re-fits the model to the data it already has.|Заново обучает модель на имеющихся данных.
Training data file|Файл обучающих данных
How to use the file|Как использовать файл
Replace the training data|Заменить обучающие данные
Add to the existing data|Добавить к имеющимся данным
Retrain with this file|Переобучить по этому файлу
Excel or CSV with the same columns as the original sheet.|Excel или CSV с теми же столбцами, что и в исходной таблице.
Download column template|Скачать шаблон столбцов
Download current training data|Скачать текущие обучающие данные
Test|Проверка
Test data file|Файл тестовых данных
Testing…|Проверка…
Test the model on this file|Проверить модель на этом файле
Scores the saved model on the file without changing it. Use data the model was not trained on for an honest result.|Оценивает сохранённую модель по файлу, не изменяя её. Для честной оценки берите данные, не использованные при обучении.
rows tested|строк проверено
Cannot reach the model server. Start it with "python backend/app.py" and try again.|Сервер моделей недоступен. Запустите его командой "python backend/app.py" и повторите.
Upload an Excel (.xlsx) or CSV file.|Загрузите файл Excel (.xlsx) или CSV.
Upload a file to test the model on.|Загрузите файл для проверки модели.
The file needs at least 2 complete rows.|В файле нужно не менее 2 полных строк.
Unknown technology.|Неизвестная технология.
Every input must be a number.|Все входные значения должны быть числами.
JSW - Jharsugda|JSW – Джхарсугуда
Chaliyama Steel - Chaibasa|Chaliyama Steel – Чайбаса
Dhenkanal Steel - Dhenkanal|Dhenkanal Steel – Дхенканал
Kamanada Steel - Koira|Kamanada Steel – Коира
Gallent Ispat - Gorkhpur|Gallent Ispat – Горакхпур
GR Integrate - Raipur|GR Integrate – Райпур
Shree Jagnath Steel - Barbil|Shree Jagnath Steel – Барбил
Envirocare - Rourkela|Envirocare – Руркела
Shree Mahaveer - Rourkel|Shree Mahaveer – Руркела
Orissa Metalic Pvt. Ltd - Khargpur|Orissa Metalic Pvt. Ltd – Кхарагпур
Shyam Metalics - Samblpur|Shyam Metalics – Самбалпур
Super Smelter - Jamuria|Super Smelter – Джамурия
Shyam Sel & Power Ltd. - Jamuria|Shyam Sel & Power Ltd. – Джамурия
JSW - Bellary|JSW – Беллари
Minera Steel - Bellary|Minera Steel – Беллари
MSPL - Baldota|MSPL – Балдота
Prakash Spong - Chitradurga|Prakash Spong – Читрадурга
BMM Ispat - Hospet|BMM Ispat – Хоспет
Lloyds Metalics Energy Ltd. - Konsari|Lloyds Metalics Energy Ltd. – Консари
Shree Bajrang Power & Ispat Ltd. - Tilda|Shree Bajrang Power & Ispat Ltd. – Тилда
Russia|Россия
Fe content (output)|Содержание Fe (на выходе)
`
export const RU = new Map(PAIRS.trim().split('\n').map((l) => l.split('|')))

export const UNITS = { TPH: 'т/ч', 'Kg/P': 'кг/ок.', 'Kg/Pellet': 'кг/окатыш', 'Kg/T': 'кг/т', 'G/T': 'г/т', Kg: 'кг', drops: 'раз', 'kg/t': 'кг/т', 'g/t': 'г/т', 'kg/pellet': 'кг/окатыш', mm: 'мм', mmWC: 'мм вод. ст.', 'ml/2g': 'мл/2 г', 'cm²/g': 'см²/г', rpm: 'об/мин', 'µm': 'мкм' }
