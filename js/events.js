'use strict';

const EVENTS = [
  {
    id: 'scholarship',
    title: 'Предложение стипендии',
    description:
      'Из деканата позвонили \u2014 ваша академическая успеваемость не осталась незамеченной. Вам предлагают частичную стипендию.',
    condition: (state) => state.rating >= 3.5,
    choices: [
      {
        label: 'Принять',
        description: 'Взять и деньги, и признание.',
        effects: { money: 2500, mood: 6 },
        relationships: { teacher: 4 },
      },
      {
        label: 'Отказаться',
        description: 'Уступить тому, кому она нужнее.',
        effects: { mood: 2 },
        relationships: { friend: 2 },
      },
    ],
  },

  {
    id: 'dorm_party',
    title: 'Вечеринка в общаге',
    description:
      'Соседи устроили вечеринку. Бас стучит сквозь стены, в дверь то и дело кто-то стучит.',
    choices: [
      {
        label: 'Присоединиться',
        description: 'Дать себе оторваться на один вечер.',
        effects: { mood: 20, energy: -15, knowledge: -5 },
        relationships: { friend: 3 },
      },
      {
        label: 'Заниматься через шум',
        description: 'Сжать зубы и работать.',
        effects: { knowledge: 8, mood: -5 },
        relationships: { teacher: 1 },
      },
      {
        label: 'Надеть наушники',
        description: 'Маленькая, но победа.',
        effects: { mood: 5 },
      },
    ],
  },

  {
    id: 'friend_invite',
    title: 'Друг зовёт прогуляться',
    description:
      'Сообщение от друга: «Давай хоть поедим где-нибудь. Ты неделю не вылезаешь из учебников».',
    condition: (state) => (state.relationships?.friend || 0) >= 40,
    choices: [
      {
        label: 'Пойти с ним',
        description: 'Потратить денег, восстановить настроение.',
        effects: { money: -300, mood: 18, hunger: -25, energy: -5 },
        relationships: { friend: 5 },
      },
      {
        label: 'Вежливо отказаться',
        description: 'Остаться сосредоточенным на учёбе.',
        effects: { knowledge: 3 },
        relationships: { friend: -3 },
      },
    ],
  },

  {
    id: 'teacher_compliment',
    title: 'Препод заметил ваши старания',
    description:
      'После пары преподаватель отзывает вас в сторону: «Ваше участие на семинарах на отличном уровне. Продолжайте в том же духе».',
    condition: (state) => state.rating >= 3.3 && (state.relationships?.teacher || 0) >= 30,
    choices: [
      {
        label: 'Искренне поблагодарить',
        description: 'Хорошее профессиональное впечатление.',
        effects: { mood: 8 },
        relationships: { teacher: 5 },
      },
      {
        label: 'Сдержанно ответить',
        description: 'Вежливо, но без эмоций.',
        effects: { mood: 5 },
        relationships: { teacher: 3 },
      },
    ],
  },

  {
    id: 'overslept',
    title: 'Вы проспали',
    description:
      'Будильник вас подвёл. Солнце уже бьёт в окна, а первая пара началась 20 минут назад.',
    condition: (state) => state.energy < 50,
    choices: [
      {
        label: 'Бежать на пару и извиняться',
        description: 'Лучше опоздать, чем пропустить.',
        effects: { energy: -10, mood: -5 },
        relationships: { teacher: -2, headman: -1 },
      },
      {
        label: 'Забить и поспать ещё',
        description: 'Отдых вам был нужен, если честно.',
        effects: { energy: 15, mood: 5 },
        relationships: { teacher: -5, headman: -3 },
      },
    ],
  },

  {
    id: 'unexpected_expense',
    title: 'Внезапные траты',
    description:
      'Сломались наушники. Нормальная замена стоит недёшево, а дешёвые не проживут и недели.',
    choices: [
      {
        label: 'Купить хорошие',
        description: 'Дорого, но того стоит.',
        effects: { money: -1500, mood: 6 },
      },
      {
        label: 'Купить дешёвые',
        description: 'Хоть что-то.',
        effects: { money: -400, mood: -2 },
      },
      {
        label: 'Одолжить у друга',
        description: 'У него есть запасные.',
        effects: { mood: 2 },
        relationships: { friend: -2 },
      },
    ],
  },

  {
    id: 'found_notes',
    title: 'Удачная находка',
    description:
      'На столе в библиотеке вы натыкаетесь на стопку аккуратно составленных конспектов.',
    choices: [
      {
        label: 'Забрать себе',
        description: 'Кто нашёл, того и тапки.',
        effects: { knowledge: 5 },
        grantItem: 'notes',
      },
      {
        label: 'Отнести в бюро находок',
        description: 'Поступить порядочно.',
        effects: { mood: 5 },
        relationships: { teacher: 1, headman: 1 },
      },
    ],
  },

  {
    id: 'group_project',
    title: 'Возможность взять групповой проект',
    description:
      'Староста спрашивает, не хотите ли вы возглавить групповой проект. Шанс проявить себя \u2014 или выгореть.',
    choices: [
      {
        label: 'Возглавить проект',
        description: 'Взять ответственность на себя.',
        effects: { knowledge: 8, energy: -20, mood: -5, rating: 0.15 },
        relationships: { teacher: 5, headman: 8 },
      },
      {
        label: 'Помогать, но не вести',
        description: 'Тянуть свою часть, не больше.',
        effects: { knowledge: 4, energy: -10 },
        relationships: { headman: 3 },
      },
      {
        label: 'Отказаться',
        description: 'Не в этом семестре.',
        effects: { mood: 2 },
        relationships: { headman: -4 },
      },
    ],
  },

  {
    id: 'headman_help',
    title: 'Староста заглянул',
    description:
      'Староста занёс копии конспектов с прошлой лекции: «Подумал, тебе пригодятся».',
    condition: (state) => (state.relationships?.headman || 0) >= 40,
    choices: [
      {
        label: 'Поблагодарить',
        description: 'Искренне.',
        effects: { mood: 5, knowledge: 3 },
        relationships: { headman: 3 },
        grantItem: 'notes',
      },
      {
        label: 'Отмахнуться',
        description: 'Сделать вид, что не нуждаетесь.',
        relationships: { headman: -5 },
      },
    ],
  },

  {
    id: 'tutoring_gig',
    title: 'Подработка репетитором',
    description:
      'Первокурсник просит позаниматься с ним пару часов. Готов нормально заплатить.',
    condition: (state) => state.knowledge >= 40,
    choices: [
      {
        label: 'Согласиться',
        description: 'Знания в обмен на деньги.',
        effects: { money: 800, energy: -15, mood: 3, knowledge: 2 },
      },
      {
        label: 'Вежливо отказаться',
        description: 'В сутках просто нет столько часов.',
      },
    ],
  },

  {
    id: 'library_find',
    title: 'Найден энергетик',
    description:
      'На вашем привычном месте в библиотеке стоит полупустой энергетик. На вид свежий.',
    choices: [
      {
        label: 'Забрать',
        description: 'Маленькая удача.',
        effects: { mood: 2 },
        grantItem: 'energy_drink',
      },
      {
        label: 'Оставить',
        description: 'Не ваш стиль.',
      },
    ],
  },

  {
    id: 'friend_struggling',
    title: 'Другу плохо',
    description:
      'Сообщение от друга: «Можем поговорить? Мне сейчас не очень».',
    condition: (state) => (state.relationships?.friend || 0) >= 30,
    choices: [
      {
        label: 'Бросить всё и выслушать',
        description: 'Ему это было нужно.',
        effects: { mood: 6, energy: -10 },
        relationships: { friend: 8 },
      },
      {
        label: 'Перенести на завтра',
        description: 'Вы и сами перегружены.',
        effects: { mood: -2 },
        relationships: { friend: -2 },
      },
      {
        label: 'Найти отговорку',
        description: 'Сейчас вы не справитесь.',
        effects: { mood: -8 },
        relationships: { friend: -8 },
      },
    ],
  },

  {
    id: 'classmate_hallway',
    title: 'Встреча в коридоре',
    description:
      'Соня выходит из аудитории с дымящимся стаканом кофе и останавливается рядом: «Привет. Как ты вообще?»',
    choices: [
      {
        label: 'Поговорить пару минут',
        description: 'Маленький, человеческий перерыв.',
        effects: { mood: 6 },
        relationships: { classmate: 3 },
      },
      {
        label: 'Сделать вид, что спешу',
        description: 'Сейчас не до разговоров.',
        effects: { mood: -2 },
        relationships: { classmate: -3 },
      },
    ],
  },

  {
    id: 'classmate_walk',
    title: 'Прогуляться после пар',
    description:
      'Сообщение от Сони: «После пар свободен? Голова после третьей не варит. Можем просто пройтись».',
    condition: (state) => (state.relationships?.classmate || 0) >= 30,
    choices: [
      {
        label: 'Согласиться',
        description: 'Спокойная прогулка вечером лишней не бывает.',
        effects: { mood: 14, energy: -5, hunger: 5 },
        relationships: { classmate: 5 },
      },
      {
        label: 'Сегодня не получится',
        description: 'Нужно успеть с делами.',
        effects: { mood: -2 },
        relationships: { classmate: -2 },
      },
    ],
  },

  {
    id: 'classmate_study',
    title: 'Подготовиться вместе',
    description:
      'Соня зовёт позаниматься в библиотеке: «Вдвоём проще не залипнуть в телефоне».',
    condition: (state) =>
      (state.relationships?.classmate || 0) >= 25 && state.knowledge < 85,
    choices: [
      {
        label: 'Пойти заниматься',
        description: 'Тихо, спокойно, по делу.',
        effects: { knowledge: 8, energy: -10, mood: 4 },
        relationships: { classmate: 3 },
      },
      {
        label: 'Лучше в одиночку',
        description: 'Иногда нужно сосредоточиться одному.',
        effects: { knowledge: 4, mood: -3 },
        relationships: { classmate: -2 },
      },
    ],
  },

  {
    id: 'classmate_support',
    title: 'Поддержка перед экзаменами',
    description:
      'Соня пишет: «Не накручивай. У тебя получится. Я знаю».',
    condition: (state) => {
      if ((state.relationships?.classmate || 0) < 45) return false;
      return CONFIG.EXAM_DAYS.some((d) => d - state.day >= 0 && d - state.day <= 4);
    },
    choices: [
      {
        label: 'Искренне поблагодарить',
        description: 'Сейчас это было нужно.',
        effects: { mood: 12, energy: 4 },
        relationships: { classmate: 4 },
      },
      {
        label: 'Сухо ответить',
        description: 'Голова занята другим.',
        effects: { mood: -2 },
        relationships: { classmate: -3 },
      },
    ],
  },

  {
    id: 'cafeteria_discount',
    title: 'Скидка в столовой',
    description:
      'На обеде сегодня акция — половину чека списали. Маленькая, но приятная мелочь.',
    choices: [
      {
        label: 'Не упустить шанс',
        description: 'Деньги и обед сразу.',
        effects: { money: 250, hunger: -10, mood: 5 },
      },
    ],
  },

  {
    id: 'class_canceled',
    title: 'Преподаватель отменил пару',
    description:
      'В коридоре висит объявление: «Лекция переносится». Внезапные свободные два часа.',
    choices: [
      {
        label: 'Прогуляться',
        description: 'Глоток свежего воздуха.',
        effects: { mood: 12, energy: 6 },
      },
      {
        label: 'Подучить',
        description: 'Использовать время с умом.',
        effects: { knowledge: 6, mood: 3 },
      },
      {
        label: 'Сходить нормально поесть',
        description: 'Не до конспектов сейчас.',
        effects: { hunger: -15, mood: 5 },
      },
    ],
  },

  {
    id: 'notes_from_friend',
    title: 'Друг прислал конспекты',
    description:
      'В чате появилось сообщение: «Глянь, может пригодится». Файл прикреплён.',
    condition: (state) => (state.relationships?.friend || 0) >= 30,
    choices: [
      {
        label: 'Поблагодарить и изучить',
        description: 'Будет проще на экзамене.',
        effects: { knowledge: 5, mood: 4 },
        relationships: { friend: 2 },
        grantItem: 'notes',
      },
      {
        label: 'Глянуть позже',
        description: 'Сейчас не до этого.',
        effects: { mood: -1 },
      },
    ],
  },

  {
    id: 'odd_job',
    title: 'Неожиданная подработка',
    description:
      'Знакомый просит помочь с переездом сегодня вечером. Готов заплатить наличными.',
    choices: [
      {
        label: 'Согласиться',
        description: 'Лёгкие деньги, но устанете.',
        effects: { money: 700, energy: -20, mood: -3 },
      },
      {
        label: 'Отказаться',
        description: 'Сегодня нет ни сил, ни желания.',
        effects: { mood: 2 },
      },
    ],
  },

  {
    id: 'lucky_day',
    title: 'Удачный день',
    description:
      'Маленькие радости одна за другой: автобус подъехал, очередь рассосалась, аудитория свободна.',
    choices: [
      {
        label: 'Поймать момент',
        description: 'Бывает же.',
        effects: { mood: 12, energy: 5 },
      },
    ],
  },

  {
    id: 'noisy_neighbors',
    title: 'Соседи шумят',
    description:
      'За стенкой опять праздник до полуночи. Уснуть невозможно.',
    choices: [
      {
        label: 'Постучать в дверь',
        description: 'Иногда помогает.',
        effects: { mood: -3, energy: -3 },
      },
      {
        label: 'Надеть наушники и работать',
        description: 'Раз уж не спать.',
        effects: { knowledge: 4, mood: -5, energy: -5 },
      },
      {
        label: 'Лечь и терпеть',
        description: 'Утром будет тяжело.',
        effects: { energy: -10, mood: -8 },
      },
    ],
  },

  {
    id: 'coffee_spill',
    title: 'Кофе на конспектах',
    description:
      'Стаканчик опрокинулся прямо на тетрадь. Половина страниц размазалась.',
    choices: [
      {
        label: 'Восстановить по памяти',
        description: 'Долго, но честно.',
        effects: { knowledge: -3, energy: -10, mood: -4 },
      },
      {
        label: 'Махнуть рукой',
        description: 'Авось пронесёт.',
        effects: { knowledge: -6, mood: -6 },
      },
    ],
  },

  {
    id: 'rainy_morning',
    title: 'Дождь с утра',
    description:
      'Зонт остался дома, а ливень не прекращается. Кеды промокли уже на подходе к корпусу.',
    choices: [
      {
        label: 'Бежать через лужи',
        description: 'Главное — успеть.',
        effects: { mood: -4, energy: -5 },
      },
      {
        label: 'Подождать в подъезде',
        description: 'Опоздать не страшно.',
        effects: { mood: -2, energy: -2 },
      },
    ],
  },

  {
    id: 'phone_dead',
    title: 'Телефон разрядился',
    description:
      'Сел телефон, зарядки нет. Полдня без чатов и расписания.',
    choices: [
      {
        label: 'Прожить день оффлайн',
        description: 'Даже как-то спокойнее.',
        effects: { mood: -4 },
        relationships: { friend: -2 },
      },
      {
        label: 'Найти, у кого подзарядиться',
        description: 'На это уйдёт время.',
        effects: { mood: -2, energy: -3 },
      },
    ],
  },

  {
    id: 'sudden_quiz',
    title: 'Внезапный опрос',
    description:
      'Преподаватель решил проверить, кто читал к лекции. Вызвал вас первым.',
    choices: [
      {
        label: 'Попытаться ответить',
        description: 'Лучше что-то, чем молчание.',
        effects: { knowledge: 3, mood: -2, rating: 0.05 },
        relationships: { teacher: 1 },
      },
      {
        label: 'Сослаться, что не готов',
        description: 'Честно, но болезненно.',
        effects: { mood: -5, rating: -0.1 },
        relationships: { teacher: -3 },
      },
    ],
  },

  {
    id: 'group_chat_panic',
    title: 'Паника в чате группы',
    description:
      'В чате обсуждают: «Завтра сдача проекта. Все забыли». Паника лавиной.',
    choices: [
      {
        label: 'Включиться и помочь',
        description: 'Группа запомнит.',
        effects: { knowledge: 5, energy: -10, mood: -3 },
        relationships: { headman: 3, friend: 1 },
      },
      {
        label: 'Тихо отойти от чата',
        description: 'Сами справятся.',
        effects: { mood: -2 },
        relationships: { friend: -1, headman: -1 },
      },
    ],
  },

  {
    id: 'surprise_quiz',
    title: 'Внеплановая контрольная',
    description:
      'Преподаватель раздаёт листы: «Десять минут. Без учебников». В аудитории шуршит бумага и нервный смех.',
    condition: (state) => state.day >= 5,
    choices: [
      {
        label: 'Постараться вспомнить материал',
        description: 'Тот случай, когда любой ответ лучше нуля.',
        effects: { knowledge: 4, mood: -3, energy: -5, rating: 0.05 },
        relationships: { teacher: 1 },
      },
      {
        label: 'Сдать пустой лист',
        description: 'Иногда сил не остаётся.',
        effects: { mood: -6, rating: -0.1 },
        relationships: { teacher: -2, headman: -1 },
      },
    ],
  },

  {
    id: 'lost_wallet',
    title: 'Где-то потерял кошелёк',
    description:
      'В рюкзаке пусто. Карта, мелочь, проездной — всё было там. Может, в столовой? А может, кто-то поднял.',
    choices: [
      {
        label: 'Обзвонить, обыскать корпуса',
        description: 'Шанс есть, но потратите весь вечер.',
        effects: { money: -200, energy: -15, mood: -5 },
      },
      {
        label: 'Заблокировать карту и забыть',
        description: 'Меньше нервов \u2014 больше потерь.',
        effects: { money: -1500, mood: -3 },
      },
    ],
  },

  {
    id: 'library_closed',
    title: 'Библиотека закрыта',
    description:
      'На двери записка от руки: «Технические работы. До завтра». А весь план на вечер был построен на ней.',
    choices: [
      {
        label: 'Перебраться в кафе с ноутбуком',
        description: 'Дороже, но тише.',
        effects: { money: -250, knowledge: 5, mood: -2 },
      },
      {
        label: 'Заниматься дома',
        description: 'Дома сложнее сосредоточиться.',
        effects: { knowledge: 2, mood: -4 },
      },
      {
        label: 'Сдаться и отдохнуть',
        description: 'Не каждый вечер обязан быть продуктивным.',
        effects: { mood: 5, energy: 4 },
      },
    ],
  },

  {
    id: 'midnight_call',
    title: 'Звонок поздно вечером',
    description:
      'Звонит друг, у которого что-то случилось. Голос дрожит. Разговор обещает быть долгим.',
    condition: (state) => (state.relationships?.friend || 0) >= 25,
    choices: [
      {
        label: 'Слушать, сколько нужно',
        description: 'Так делают друзья.',
        effects: { mood: -3, energy: -10 },
        relationships: { friend: 7 },
      },
      {
        label: 'Поддержать коротко',
        description: 'Деликатно, но без жертв.',
        effects: { energy: -3 },
        relationships: { friend: 2 },
      },
      {
        label: 'Перенести на утро',
        description: 'Сегодня сил нет.',
        effects: { mood: -2 },
        relationships: { friend: -4 },
      },
    ],
  },

  {
    id: 'gym_invite',
    title: 'Зовут в спортзал',
    description:
      'Знакомый из общаги предлагает сходить вместе: «Голову проветришь, потом уроки лучше зайдут».',
    condition: (state) => state.energy >= 35,
    choices: [
      {
        label: 'Согласиться',
        description: 'Активность поднимает настроение.',
        effects: { energy: -15, mood: 14, hunger: 12 },
        relationships: { friend: 2 },
      },
      {
        label: 'Не сегодня',
        description: 'Есть дела поважнее.',
        effects: { mood: -2 },
      },
    ],
  },

  {
    id: 'exam_week_prep_circle',
    title: 'Кружок подготовки',
    description:
      'Староста собирает желающих позаниматься перед экзаменом: «Втроём проще, чем поодиночке».',
    condition: (state) =>
      (state.relationships?.headman || 0) >= 25 &&
      CONFIG.EXAM_DAYS.some((d) => d - state.day >= 0 && d - state.day <= 5),
    choices: [
      {
        label: 'Присоединиться',
        description: 'Совместный разбор материалов.',
        effects: { knowledge: 9, energy: -10, mood: 4 },
        relationships: { headman: 3, friend: 1 },
      },
      {
        label: 'Сегодня в одиночку',
        description: 'Иногда нужна тишина.',
        effects: { knowledge: 4 },
      },
    ],
  },

  {
    id: 'forgotten_homework',
    title: 'Дома осталась тетрадь',
    description:
      'Заходите в аудиторию и понимаете: распечатка дома. Преподаватель уже смотрит в вашу сторону.',
    condition: (state) => state.day >= 3,
    choices: [
      {
        label: 'Извиниться и обещать к следующей паре',
        description: 'Открыто, но неприятно.',
        effects: { mood: -5, rating: -0.05 },
        relationships: { teacher: -1 },
      },
      {
        label: 'Списать у соседа на коленке',
        description: 'Старая школьная классика.',
        effects: { knowledge: 1, mood: -2 },
        relationships: { friend: -1 },
      },
    ],
  },

  {
    id: 'morning_coffee_chat',
    title: 'Случайный разговор в очереди',
    description:
      'У кофейного автомата разговорились с однокурсником из параллельной группы. Простой человеческий обмен парой фраз.',
    choices: [
      {
        label: 'Поддержать разговор',
        description: 'Маленькая социальная разрядка.',
        effects: { mood: 6, energy: 2 },
        relationships: { friend: 1, classmate: 1 },
      },
      {
        label: 'Кивнуть и отвернуться',
        description: 'Утром лишний разговор тяжело.',
        effects: { mood: -2 },
      },
    ],
  },
];

function getEligibleEvents(state) {
  return EVENTS.filter((ev) => !ev.condition || ev.condition(state));
}

function maybeFireEvent(state) {
  if (Math.random() > CONFIG.EVENT_TRIGGER_CHANCE) return null;
  const eligible = getEligibleEvents(state);
  if (eligible.length === 0) return null;
  return eligible[Math.floor(Math.random() * eligible.length)];
}
