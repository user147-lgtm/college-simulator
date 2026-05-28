'use strict';

const CONFIG = {
  MAX_DAY: 120,

  SLOTS: ['Morning', 'Classes', 'Lunch', 'Evening', 'Night'],

  SLOT_LABELS: {
    Morning: 'Утро',
    Classes: 'Занятия',
    Lunch:   'Обед',
    Evening: 'Вечер',
    Night:   'Ночь',
  },

  INITIAL_STATE: {
    day: 1,
    slotIndex: 0,
    energy: 80,
    hunger: 20,
    mood: 70,
    money: 12000,
    rating: 3.0,
    knowledge: 10,
    activityLog: [],
    actionTaken: false,
    isGameOver: false,
    isWin: false,
    gameOverReason: null,
    relationships: { friend: 30, teacher: 20, headman: 25, classmate: 20 },
    inventory: [],
    actionStreaks: {},
    examsDone: {},
    notesPrepared: false,
    semesterStart: { rating: 3.0, money: 12000, knowledge: 10, day: 1 },
    semestersSeen: {},
    pendingSemester: null,
  },

  STATS_CONFIG: {
    energy:    { min: 0,      max: 100,    label: 'Энергия',    format: 'percent',
                 hint: 'Силы на день. На 0 — проигрыш. Восстанавливается сном и отдыхом.' },
    hunger:    { min: 0,      max: 100,    label: 'Голод',      format: 'percent', inverted: true,
                 hint: 'Чем выше, тем хуже. На 100 — проигрыш. Снижается едой.' },
    mood:      { min: 0,      max: 100,    label: 'Настроение', format: 'percent',
                 hint: 'Внутренний баланс. На 0 — выгорание. Растёт от отдыха и общения.' },
    money:     { min: -20000, max: 999999, label: 'Деньги',     format: 'money',
                 hint: 'Запас денег. Минус 20000 — банкротство и проигрыш.' },
    rating:    { min: 0,      max: 5,      label: 'Рейтинг',    format: 'rating',
                 hint: 'Средний балл. Падение ниже 1.0 в конце семестра — отчисление.' },
    knowledge: { min: 0,      max: 100,    label: 'Знания',     format: 'percent',
                 hint: 'Подготовка. Даёт бонусы на экзаменах (от 50 — +1 вопрос, от 80 — +2).' },
  },

  ACTIONS: {
    Morning: [
      {
        id: 'breakfast',
        label: 'Позавтракать',
        description: 'Начать день с полноценного завтрака.',
        effects: { hunger: -30, energy: +10, mood: +5, money: -100 },
      },
      {
        id: 'sleep_in',
        label: 'Поспать подольше',
        description: 'Получить чуть больше отдыха перед началом дня.',
        effects: { energy: +20, mood: +8, hunger: +10 },
      },
      {
        id: 'study_early',
        label: 'Утренняя учёба',
        description: 'Поработать над материалом до занятий.',
        effects: { knowledge: +8, energy: -15, mood: -5, hunger: +10 },
      },
    ],

    Classes: [
      {
        id: 'attend',
        label: 'Посетить занятия',
        description: 'Прийти, конспектировать и быть вовлечённым.',
        effects: { knowledge: +12, rating: +0.1, energy: -20, hunger: +15, mood: -5 },
        relationships: { teacher: +2, headman: +1 },
      },
      {
        id: 'skip',
        label: 'Прогулять занятия',
        description: 'Пропустить пары. Рискованно, но даёт передышку.',
        effects: { rating: -0.25, mood: +8, energy: +8, hunger: +5 },
        relationships: { teacher: -3, headman: -2 },
      },
    ],

    Lunch: [
      {
        id: 'eat',
        label: 'Пообедать',
        description: 'Нормально поесть в столовой.',
        effects: { hunger: -40, mood: +5, energy: +10, money: -150 },
      },
      {
        id: 'socialize',
        label: 'Пообщаться',
        description: 'Потусоваться с однокурсниками и пропустить обед.',
        effects: { mood: +15, hunger: +5, energy: -5 },
        relationships: { friend: +3, headman: +1 },
      },
      {
        id: 'lunch_with_classmate',
        label: 'Пообедать с Соней',
        description: 'Сесть с однокурсницей из соседней группы — спокойный разговор и нормальная еда.',
        effects: { hunger: -30, mood: +12, energy: +3, money: -150 },
        relationships: { classmate: +4, friend: +1 },
      },
    ],

    Evening: [
      {
        id: 'study_evening',
        label: 'Учиться',
        description: 'Серьёзно поработать над предметами этим вечером.',
        effects: { knowledge: +10, rating: +0.05, energy: -20, mood: -10, hunger: +10 },
        relationships: { teacher: +1 },
        itemRoll: { item: 'notes', chance: 0.22 },
      },
      {
        id: 'work',
        label: 'Подработка',
        description: 'Отработать смену и заработать денег.',
        effects: { money: +500, energy: -25, mood: -10, hunger: +15 },
        relationships: { friend: -1 },
        itemRoll: { item: 'energy_drink', chance: 0.28 },
      },
      {
        id: 'relax',
        label: 'Отдохнуть',
        description: 'Расслабиться и восстановиться перед завтрашним днём.',
        effects: { mood: +14, energy: +10, hunger: +5 },
      },
    ],

    Night: [
      {
        id: 'sleep',
        label: 'Спать',
        description: 'Хорошенько выспаться ночью.',
        effects: { energy: +40, mood: +10, hunger: +15 },
      },
    ],
  },

  GAME_OVER_CONDITIONS: [
    {
      stat: 'energy',
      check: (v) => v <= 0,
      title: 'Истощение',
      message: 'Вы потеряли сознание от переутомления.',
      narrative:
        'Несколько дней подряд вы шли на пределе: учёба, работа, недосып. Тело не справилось и просто выключилось. ' +
        'В следующий раз попробуйте чаще высыпаться, отдыхать вечером и не превращать каждый слот в напряжённую задачу.',
    },
    {
      stat: 'mood',
      check: (v) => v <= 0,
      title: 'Выгорание',
      message: 'Вы близки к эмоциональному дну — продолжать невозможно.',
      narrative:
        'Стресс копился незаметно. Учёба перестала радовать, общение — утомлять, а отдыха было слишком мало. ' +
        'Берегите настроение: общение с друзьями, прогулки и иногда «забить» — это не лень, а защита от выгорания.',
    },
    {
      stat: 'hunger',
      check: (v) => v >= 100,
      title: 'Истощение от голода',
      message: 'Ваше состояние здоровья стало критическим.',
      narrative:
        'Завтраки и обеды пропускались слишком часто. Организм не машина — на одних энергетиках долго не протянуть. ' +
        'В следующий раз держите голод хотя бы ниже 60. Завтрак и обед — не роскошь, а часть стратегии.',
    },
    {
      stat: 'money',
      check: (v) => v <= -20000,
      title: 'Банкротство',
      message: 'Долги вышли из-под контроля.',
      narrative:
        'Расходы росли, доходы — нет. В какой-то момент кредитные звонки стали важнее лекций. ' +
        'Подработка по вечерам — самый надёжный источник денег. Не игнорируйте её, особенно если хочется тратить.',
    },
  ],

  EVENT_TRIGGER_CHANCE: 0.25,

  LOG_MAX_ENTRIES: 50,

  STORAGE_KEY: 'college_sim_v1',

  NPCS: {
    friend:    { label: 'Друг',     description: 'Ваш ближайший друг в колледже.'   },
    teacher:   { label: 'Препод',   description: 'Главный преподаватель курса.'     },
    headman:   { label: 'Староста', description: 'Староста группы и представитель.' },
    classmate: { label: 'Соня',     description: 'Студентка из соседней группы. Часто пересекаетесь.' },
  },

  RELATIONSHIP_RANGE: { min: 0, max: 100 },

  ITEMS: {
    energy_drink: {
      label: 'Энергетик',
      description: 'Заряд кофеина. +25 к энергии.',
      use: function () {
        return {
          effects: { energy: 25, hunger: 8, mood: 3 },
          message: 'Вы открыли энергетик и тут же почувствовали бодрящую волну.',
          consume: true,
        };
      },
    },
    notes: {
      label: 'Конспекты',
      description: 'Бонус на следующем экзамене (+1 правильный вопрос).',
      use: function () {
        return {
          flag: 'notesPrepared',
          message: 'Конспекты подготовлены \u2014 пригодятся на следующем экзамене.',
          consume: true,
        };
      },
    },
  },

  EXAM_DAYS: [30, 60, 90, 120],
  EXAM_DURATION: 75,
  EXAM_QUESTIONS_PER_RUN: 5,

  EXAM_QUESTIONS: [
    {
      q: 'Как расшифровывается HTML?',
      choices: [
        'HyperText Markup Language',
        'Home Tool Markup Language',
        'Hyperlink Transfer Markup Layout',
        'High-Text Machine Layout',
      ],
      correct: 0,
    },
    {
      q: 'Какое ключевое слово объявляет константу в современном JavaScript?',
      choices: ['var', 'let', 'const', 'final'],
      correct: 2,
    },
    {
      q: 'Как расшифровывается CSS?',
      choices: [
        'Computed Styling Syntax',
        'Cascading Style Sheets',
        'Coded Style System',
        'Centralized Style Source',
      ],
      correct: 1,
    },
    {
      q: 'Каков результат выражения 2 + "2" в JavaScript?',
      choices: ['4', '"22"', 'NaN', 'undefined'],
      correct: 1,
    },
    {
      q: 'Что НЕ является циклом?',
      choices: ['for', 'while', 'do...while', 'if'],
      correct: 3,
    },
    {
      q: 'Как расшифровывается HTTP?',
      choices: [
        'High Transfer Text Protocol',
        'HyperText Transfer Protocol',
        'Hyper Transmission Tool Protocol',
        'Host Text Transfer Pipeline',
      ],
      correct: 1,
    },
    {
      q: 'Что такое рекурсия?',
      choices: [
        'Функция вызывает саму себя',
        'Бесконечный цикл',
        'Тип переменной',
        'Очистка памяти',
      ],
      correct: 0,
    },
    {
      q: 'Какова сложность бинарного поиска по времени?',
      choices: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n^2)'],
      correct: 2,
    },
    {
      q: 'Какое из значений считается "falsy" в JavaScript?',
      choices: ['"0"', '[]', '0', '"false"'],
      correct: 2,
    },
    {
      q: 'Какой метод добавляет элемент в конец массива?',
      choices: ['shift()', 'push()', 'pop()', 'unshift()'],
      correct: 1,
    },
    {
      q: 'Каков булев результат выражения !!"" ?',
      choices: ['true', 'false', 'undefined', 'ошибка'],
      correct: 1,
    },
    {
      q: 'Какой протокол обеспечивает защищённое HTTP-соединение?',
      choices: ['TCP', 'SSH', 'TLS', 'FTP'],
      correct: 2,
    },
  ],

  ATMOSPHERE: {
    morning: [
      'Новый день в колледже начинается.',
      'Утро. Аудитория уже зовёт.',
      'Кофе ещё горячий — день в самом начале.',
      'Понедельник, вторник или какой там... главное — вперёд.',
      'Голова немного гудит, но день ждать не будет.',
      'За окном гул кампуса. Пора собираться.',
      'Ещё один день, ещё один шаг к выпуску.',
    ],
    examWeek: [
      'Напряжение перед экзаменами растёт.',
      'Экзамен уже близко. Соберитесь.',
      'Студенты тихо шуршат конспектами по углам.',
      'В коридорах слышен сдержанный гул повторений.',
    ],
    burnout: [
      'Вы чувствуете эмоциональную усталость.',
      'Внутри как-то пусто. Береги себя.',
      'Силы закончились раньше, чем день.',
      'Глаза смотрят сквозь страницы.',
    ],
    motivated: [
      'Сегодня вы чувствуете подъём.',
      'Кажется, всё под контролем.',
      'Внутренний баланс на месте — действуй.',
      'Голова ясная. Хороший день для дел.',
    ],
  },

  STREAK_THRESHOLD: 3,
  STREAK_STEP: 0.2,
  STREAK_MAX_MULTIPLIER: 1.7,

  SEMESTER_DAYS:        [30, 60, 90],
  SEMESTER_TOTAL:       4,
  PROBATION_THRESHOLD:  2.0,
  EXPULSION_THRESHOLD:  1.0,

  ENDINGS: [
    {
      id: 'excellent',
      title: 'Образцовый выпускник',
      condition: (s, h) => s.rating >= 4.0 && h.avgRel >= 50 && s.mood >= 40,
      narrative:
        'Вы прошли по сцене с высоко поднятой головой. Высокие оценки, хорошие люди рядом ' +
        'и силы насладиться самим днём выпуска. Большего и желать сложно.',
    },
    {
      id: 'scholar',
      title: 'Отличник учёбы',
      condition: (s) => s.rating >= 4.0,
      narrative:
        'Вы честно заработали каждую десятую балла. Такой диплом откроет двери \u2014 ' +
        'даже если выходные в библиотеке стоили вам какой-то части социальной жизни.',
    },
    {
      id: 'social',
      title: 'Душа компании',
      condition: (s, h) => h.avgRel >= 70,
      narrative:
        'Ваш средний балл ничем не выделялся, но ваше имя помнит весь поток. ' +
        'Вы уходите с друзьями, контактами и историями, которые стоит рассказывать.',
    },
    {
      id: 'career',
      title: 'Практичный карьерист',
      condition: (s) => s.money >= 30000 && s.rating >= 2.5,
      narrative:
        'Вы относились к колледжу как к средству — и получили достойный баланс на счету. ' +
        'Практично, пусть и без особой романтики. Старт уже обеспечен.',
    },
    {
      id: 'connected',
      title: 'Тёплая встреча',
      condition: (s) => (s.relationships && s.relationships.classmate >= 70) && s.rating >= 2.5,
      narrative:
        'Вы прошли эти 120 дней не в одиночку. Соня шла рядом — на лекциях, в столовой, ' +
        'на бесконечных вечерах подготовки. Диплом важен, но именно эта связь делает ' +
        'выпуск тёплым воспоминанием.',
    },
    {
      id: 'burnout',
      title: 'Выживший в выгорании',
      condition: (s) => s.mood < 30 && s.rating >= 2.0,
      narrative:
        'Диплом получен. Едва-едва. Цена была высокой \u2014 сон, дружба, душевный покой. ' +
        'Дайте себе время прийти в себя, прежде чем решать, что дальше.',
    },
    {
      id: 'quiet_pass',
      title: 'Тихий проход',
      condition: (s) => s.rating >= 2.0,
      narrative:
        'Без фанфар, без шумихи. Вы прошли путь и ушли с дипломом. ' +
        'Иногда этого ровно столько, сколько нужно.',
    },
    {
      id: 'below_line',
      title: 'Ниже черты',
      condition: () => true,
      narrative:
        'Вы дотянули 120 дней, но академическая ведомость выглядит грустно. ' +
        'Подумайте, перегруппируйтесь и решите, что для вас по-настоящему важно.',
    },
  ],
};
