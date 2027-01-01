/* Game flow: city meta layer, levels, input, cascades, special effects, finale. Uses M3 (core.js) and FX (fx.js). */
(function () {
  'use strict';
  const M = window.M3, F = window.FX;
  const $ = (id) => document.getElementById(id);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

  /* ---------------- data ---------------- */
  const LEVELS = window.M3L;
  const RIG = 0; // no hidden bias: the refill is always fair
  const MERCY = { losses: 3, moves: 2 }; // after 3 losses on a level not yet won, start it with 2 extra moves
  const COIN_START = 30, COIN_WIN = 10, COIN_3STAR = 5, COIN_DAILY = 10;
  const BUILD = ['garden', 'bakery', 'cafe', 'library'];
  const COST = { garden: 4, bakery: 8, cafe: 12, library: 16 };
  const OLD_COST = { garden: 2, bakery: 4, cafe: 6, library: 8 };
    const SKINS = [{ id: 'mine', need: null }, { id: 'jelly', need: null }, { id: 'crystal', need: null }, { id: 'pastel', need: 'library' }];
  const FACES = ['happy', 'excited', 'surprised', 'sad', 'wink', 'celebrate'];

  const T = {
    ar: {
      cityName: 'مدينتي', proto: 'نموذج أولي · الأرقام تجريبية', levels: 'المراحل', city: 'المدينة', moves: 'حركات',
      note: 'نموذج تجريبي: الأرقام والتوازن مو نهائيين', pick: 'اختر مرحلة', close: 'إغلاق',
      play: (n) => 'العب · مرحلة ' + n, level: (n) => 'مرحلة ' + n,
      bakery: 'المخبز', library: 'المكتبة', cafe: 'المقهى', garden: 'الحديقة',
      win: 'ممتاز!', lose: 'خلصت الحركات', again: 'جرب مرة ثانية', next: 'التالي', toCity: 'للمدينة',
      starsNew: (n) => 'كسبت ' + n + (n === 1 ? ' نجمة ⭐' : ' نجوم ⭐'),
      loseText: 'قريب! جرب مرة ثانية.',
      start: 'المدينة خربانة. العب مراحل واجمع نجوم وأنا أرممها معك.',
      can: (n) => 'نجومك تكفي! اضغط على ' + n + ' وخله يرجع حي.',
      need: (k, n) => 'ناقصك ' + k + (k === 1 ? ' نجمة' : ' نجوم') + ' عشان ترمم ' + n + '.',
      all: 'رجعنا المدينة كلها! النموذج يوقف هنا، بس الفكرة واضحة.',
      done: (n) => n + ' شغال من قبل!',
      custom: '🎨 تخصيص', customSub: 'غيّر شكل القطع والصوت', skinTitle: 'شكل القطع', audioTitle: 'الصوت', sndOn: 'المؤثرات: شغّال', sndOff: 'المؤثرات: مطفي', musOn: 'الموسيقى: شغّالة', musOff: 'الموسيقى: مطفية', skip: 'تخطي',
      bg_navy: 'الأزرق', bg_forest: 'الغابة', bg_sunset: 'الغروب', bg_night: 'الليل', skin_mine: 'خاصة ✨', skin_jelly: 'جيلي', skin_crystal: 'كريستال', skin_pastel: 'باستيل',
      locked: (n) => 'يفتح مع ' + n,
      perk_garden: 'الحديقة تجمّل مدينتك', perk_library: 'المكتبة تعطيك ٥ عملات زيادة كل ما تفوز', perk_bakery: 'المخبز يعطيك ماسح جاهز بأول كل مرحلة', perk_cafe: 'المقهى يزيد ٢ حركة بكل مرحلة',
      sweetInfo: 'الحركات الباقية تتحول مفرقعات وتنفجر لك!',
      livesNone: 'خلصت أرواحك 💔', livesNext: (t) => 'روح جديدة بعد ' + t, livesRefill: (n) => 'عبّي الأرواح · ' + n + ' 🪙', livesWait: 'أنتظر', livesLeft: (n) => 'باقي لك ' + n + ' ❤️', livesFull: 'الأرواح كاملة ❤️', lifeBack: 'رجعت لك روح ❤️ تقدر تلعب', livesHow: 'تخسر روح بس لما تخسر مرحلة، وترجع لك روح كل دقيقتين. تحدي ٦٠ ثانية مجاني دايم.',
      preSub: 'تبي مساعدة قبل ما تبدأ؟ اختياري', preKeep: 'اختيارك يبقى للمراحل الجاية، وتقدر تلغيه بضغطة', preHave: (n) => 'عندك ' + n, preFree: (s) => 'مجاني ⏱ ' + s, roomOf: (n, N) => 'غرفة ' + n + ' من ' + N, roundN: (n) => 'جولة ' + n, newRound: (n) => 'خلّصت المدينة كلها! نبدأ الجولة ' + n + ' والجوائز ترجع من جديد', backTo: (p) => '↩ رجوع لـ' + p, placeDoneSay: (p) => 'تم! ' + p + ' صار يجنن ✨', taskCan: (k) => 'نجومك تكفي! اضغط «' + k + '»', taskNeed: (n, k) => 'باقي لك ' + n + ' ⭐ عشان «' + k + '». العب مراحل واجمع نجوم', taskDone: (k) => 'حلو! خلّصنا «' + k + '»', nextPlace: (p) => 'يلا نروح لـ' + p + '!', placeReward: (p) => 'خلّصت ' + p + '! هذي جائزتك', houseGift: 'خلّصت البيت كامل! هدية كبيرة لك', rwOk: 'استلم', freeFor: (ic, m) => ic + ' مجاني ' + m + ' دقيقة', tutTask: 'عندك نجوم تكفي! اضغط هنا وصلّح أول شي', pre_line: 'ماسح جاهز', pre_bomb: 'قنبلة جاهزة', pre_hammer: 'مطرقة', preStart: 'ابدأ', hammerTip: 'اضغط على أي قطعة وتنكسر، بدون ما تخسر حركة', back: 'رجوع',
      starRule: (a, b) => '٣ نجوم: يبقى لك ' + a + ' حركات أو أكثر · نجمتين: ' + b + ' أو أكثر',
      allDone: 'خلصت كل المراحل! 🎉', allDoneText: 'شكراً من قلبي على اللعب! المراحل الجاية تتولد لك بلا نهاية وكل دورة أصعب. رأيك يفرق معي، اكتب لي ملاحظاتك.',
      contOffer: (n) => 'كمّل بخمس حركات · ' + n + ' 🪙', noCoins: 'ما عندك عملات كفاية، تجيك من الفوز والهدية اليومية', coinsGot: (n) => '+' + n + ' عملة 🪙', mercy: 'مساعدة صغيرة: حركتين زيادة لهالمرحلة', bMoves: 'خمس حركات', bShuffle: 'خلط', bPower: 'عنصر مميز', noStars: 'ما عندك نجوم كفاية', noShuffle: 'ما قدرت أخلط اللوحة، ما انخصم شي',
      diff: ['سهل', 'متوسط', 'صعب', 'صعب جداً'],
      iosNoteSite: '📱 أضف اللعبة للشاشة الرئيسية (زر المشاركة ثم «إضافة إلى الشاشة الرئيسية») عشان يثبت حفظك، واحتفظ بكود حفظك احتياط.',
      iosNote: '📱 على الآيفون ممكن ينمسح تقدمك لما تقفل اللعبة. انسخ كود حفظك واحتفظ فيه في الملاحظات.', copySave: '📋 انسخ كود الحفظ', saveCopiedLong: 'انسخ الكود ✅ الصقه في الملاحظات أو أرسله لنفسك',
      restoreT: 'لعبت قبل؟ 👋', restoreP: 'إذا عندك كود حفظ من قبل، الصقه هنا ويرجع تقدمك كامل.', restoreBtn: 'استرجع تقدمي', newBtn: 'أول مرة ألعب',
      install: '📲 حطها على شاشتك مثل التطبيق', installT: 'حط اللعبة على شاشتك 📲', iosS1: 'افتح الرابط في Safari (المتصفح الأزرق).', iosS2: 'اضغط زر المشاركة تحت:', iosS3: 'انزل واختر «إضافة إلى الشاشة الرئيسية».', iosS4: 'اضغط «إضافة» فوق، وتطلع أيقونة الجيلي على شاشتك.', andS1: 'اضغط النقاط الثلاث ⋮ فوق في كروم.', andS2: 'اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».', andS3: 'اضغط «تثبيت»، وتطلع أيقونة الجيلي على شاشتك.', installWhy: 'كذا تفتح اللعبة بملء الشاشة، وحفظك يثبت أكثر.', gotIt: 'تمام', installed: 'انضافت اللعبة لشاشتك 🎉',
      saveCode: 'كود الحفظ', saveTitle: 'كود حفظ التقدم', saveHint: 'انسخ الكود واحتفظ فيه. لو ضاع تقدمك، الصقه هنا واضغط استرجاع.', saveLoad: 'استرجاع', saveCopied: 'اننسخ الكود', saveBad: 'الكود غير صحيح', saveLoaded: 'رجع تقدمك',
      bombLose: 'انفجرت قنبلة العداد! جرب مرة ثانية.', stuck: 'ما ينحرك',
      tip_jelly: 'الجيلي تحت القطع: طابق فوقه عشان ينكسر.', tip_blk: 'المربعات المغلفة ثابتة: طابق جنبها أو فجّرها وتنكسر طبقة طبقة.',
      tip_shape: 'شكل لوحة جديد: القطع ما تنزل في الفراغات.', tip_item: 'نزّل الكرز لتحت اللوحة عشان تجمعه.',
      tip_lock: 'القطعة المسلسلة ثابتة: طابق معها أو جنبها عشان تنفك السلاسل.', tip_slime: 'العجينة تزحف كل حركة! طابق جنبها عشان تنظفها.', tip_choc: 'الشوكولاتة تكبر كل حركة ما تلمسها! طابق جنبها مرتين عشان تكسرها.', tip_belt: 'السير يحرّك القطع اللي فوقه خطوة كل حركة، ويمكن يسوي لك مطابقات.', tip_portal: 'البوابة: اللي يطيح فيها يطلع من البوابة اللي بنفس لونها.',
      tip_cd: 'القطع اللي عليها عداد: صفّها قبل ما يوصل صفر وإلا تخسر!',
      pauseTitle: 'توقف مؤقت', pauseGoals: 'هدف المرحلة', pauseHow: 'كيف تنجزها', pauseResume: 'كمّل اللعب', pauseRestart: 'أعد المرحلة',
      gd_c: (n) => 'اجمع ' + n + ' قطعة من هذا اللون', gd_s: (n) => 'وصّل نقاطك إلى ' + n, gd_jelly: (n) => 'اكسر ' + n + ' طبقة جيلي: طابق فوقها',
      gd_blk: (n) => 'فك ' + n + ' طبقة من المربعات المغلفة: طابق جنبها أو فجّرها', gd_lock: (n) => 'فك ' + n + ' سلسلة: طابق جنب القطعة المسلسلة أو معها',
      gd_slime: (n) => 'نظّف ' + n + ' من العجينة: طابق جنبها', gd_choc: (n) => 'اكسر ' + n + ' شوكولاتة: طابق جنبها', gd_item: (n) => 'نزّل ' + n + ' كرز لتحت اللوحة',
      tutSwipe: 'اسحب القطعة مكان اليد 👆 عشان يصير ٣ من نفس اللون بخط واحد',
      tutGoal: 'هنا هدف المرحلة 🎯 وعدد حركاتك. خلّص الهدف قبل ما تخلص الحركات!', tutGo: 'يلا نلعب', tutOk: 'فهمت',
      tutPlay: 'اضغط هنا وابدأ أول مرحلة',
      tut_rocket: 'ماسح ↔️ يطلع لما تصف ٤ بخط. اضغط عليه أو حركه ويمسح الصف أو العمود كله على حسب اتجاه السهم!',
      tut_bomb: 'قنبلة 💣 تطلع لما تصف ٥ على شكل L أو T. اضغط عليها وتفجر اللي حولها!',
      tut_rainbow: 'قوس قزح 🌈 يطلع لما تصف ٥ بخط. بدّله مع أي لون ويمسح كل القطع اللي بنفس اللون!',
      tut_plane: 'صاروخ 🚀 يطلع لما تصف مربع ٢×٢. اضغط عليه ويطير يضرب قطعة يحتاجها هدفك!',
      how1: 'بدّل قطعتين متجاورتين عشان يصير ٣ أو أكثر من نفس اللون بصف أو عمود.',
      how2: '٤ قطع تسوي قطعة تمسح صف أو عمود، و٥ تسوي قوس قزح، وشكل L أو T يسوي قنبلة، ومربع ٢×٢ يسوي صاروخ.',
      how3: 'عدد الحركات محدود، حقق كل الأهداف قبل ما تخلص. إذا علقت استخدم زر الخلط أو الأدوات اللي تحت.',
      fb: 'ملاحظات', fbTitle: 'ملاحظاتك', fbSub: 'جاوب اللي تبغى وأرسلها', dailyTitle: 'هدية اليوم', dailyDay: (n) => 'اليوم ' + n + ' من ٧', dailyBtn: 'استلم', dailyGot: (n) => 'استلمت ' + n + ' عملة، ارجع بكرة لهدية أكبر', dailyBack: 'كل يوم تدخل فيه تزيد الهدية، ويوم ٧ هو الأكبر.',
      fbCopy: 'انسخ', fbSend: 'أرسل', fbNote: 'التقرير مجهول: فيه أرقام مراحلك فقط، بدون اسم أو بيانات شخصية، وأنت اللي تقرر ترسله. انسخه وأرسله لسلمان.',
      fbQ1: 'كم تعطيها من ١٠؟', fbQ2: 'كم مرحلة لعبت وين وقفت؟ وليش؟', fbQ3: 'فيه لحظة ما فهمت فيها إيش يصير؟', fbQ4: 'المباني تستاهل النجوم؟ وفيه مرحلة سهلة أو صعبة زيادة؟', fbQ5: 'إيش ينقصها لتصير ١٠؟',
      fbCopied: 'تم نسخ الملاحظات', fbSent: 'وصلت ملاحظاتك، يعطيك العافية', fbHead: 'ملاحظات على لعبة الماتش-3', fbRate: 'التقييم', fbStats: 'إحصائيات اللعب',
      rushBtn: 'تحدي ٦٠ ثانية', rushTitle: '⚡ تحدي ٦٠ ثانية', rushLocked: 'التحدي ⚡ يفتح بعد ما تفوز في مرحلة ٣', rushLockBtn: '🔒 التحدي بعد مرحلة ٣',
      rushHow: 'عندك ٦٠ ثانية! الكومبو والقطع المميزة تزيد وقتك، والحركات السريعة ورا بعض تشعل الحماس لين ×٥', rushGo: 'يلا!',
      rushTip: 'حرّك بسرعة ورا بعض عشان يشتعل الحماس 🔥', fever: 'حماس!', feverOn: (m) => '🔥 حماس ×' + m + ': كل نقاطك مضروبة في ' + m, sec: 'ثانية',
      timeUp: 'خلص الوقت!', rushRecord: 'رقم قياسي جديد! 🏆', rushFirst: 'أول رقم لك! 🏆', rushFirstSub: 'حاول تكسره الجولة الجاية', rushClose: 'كانت قريبة! 😱',
      rushBeat: (p) => 'كسرت رقمك القديم ' + p, rushNeed: (k, p) => 'ناقصك ' + k + ' نقطة بس عشان تكسر رقمك (' + p + ')', rushAgain: '⚡ مرة ثانية', share: '📤 تحدى صاحبك',
      shareTxt: (s, r) => 'جبت ' + s + ' نقطة في تحدي ٦٠ ثانية ⚡ ورتبتي ' + r + '. تقدر تغلبني؟', shareCopied: 'انسخت النتيجة مع الرابط، أرسلها لصاحبك', rushTop: 'أحسن جولاتك',
      ranks: ['برونز', 'فضة', 'ذهب', 'ماس', 'أسطورة'], lvl: (n) => 'مستوى ' + n, lvUp: (n) => '⬆️ طلعت مستوى ' + n + '!', rankUpT: 'رتبة جديدة!', rankUpP: (r) => 'صرت ' + r + '. كمّل لين توصل الأسطورة 👑', upOk: 'يلا!', xpGot: (n) => '+' + n + ' XP',
      missions: '🎯 مهام', missionsT: 'مهام اليوم', missionsSub: 'تتجدد كل يوم. كل مهمة: ١٥ 🪙 و٣٠ XP', msClaim: 'استلم', msDone: '✅ خلصت مهمة! استلمها من 🎯 مهام', msBonus: '🎁 خلّص الثلاث: +٢٥ 🪙',
      ms_win: () => 'افز في مرحلتين', ms_stars3: () => 'خذ ٣ نجوم في مرحلة', ms_special: (n) => 'سوِّ ' + n + ' قطع مميزة', ms_boom: (n) => 'فجّر ' + n + ' قطع مميزة',
      ms_combo: (n) => 'سوِّ سلسلة ٣ ضربات ورا بعض ' + n + ' مرات', ms_clear: (n) => 'امسح ' + n + ' قطعة', ms_rushPlay: (n) => 'العب التحدي ⚡ ' + n + ' مرات', ms_rushScore: (n) => 'جيب ' + n + ' نقطة في جولة تحدي وحدة',
      tutRush: 'جديد! ⚡ تحدي ٦٠ ثانية: اجمع أكبر نقاط قبل ما يخلص الوقت واكسر رقمك',
      shuffle: 'ما بقى حركات، خلطت القطع', combo: ['حلو!', 'رائع!', 'مذهل!', 'خرافي!'], sweet: 'مكافأة الحركات!'
    },
    en: {
      cityName: 'My Town', proto: 'Prototype · numbers are placeholders', levels: 'Levels', city: 'Town', moves: 'Moves',
      note: 'Prototype: numbers and balance are not final', pick: 'Pick a level', close: 'Close',
      play: (n) => 'Play · Level ' + n, level: (n) => 'Level ' + n,
      bakery: 'Bakery', library: 'Library', cafe: 'Cafe', garden: 'Garden',
      win: 'Nice one!', lose: 'Out of moves', again: 'Try again', next: 'Next', toCity: 'To town',
      starsNew: (n) => 'You earned ' + n + (n === 1 ? ' star ⭐' : ' stars ⭐'),
      loseText: 'So close! Give it another go.',
      start: 'The town is a mess. Play levels, collect stars, and we will fix it up together.',
      can: (n) => 'You have enough stars! Tap the ' + n + ' to restore it.',
      need: (k, n) => 'You need ' + k + ' more ' + (k === 1 ? 'star' : 'stars') + ' to restore the ' + n + '.',
      all: 'The whole town is back! The prototype ends here, but you get the idea.',
      done: (n) => 'The ' + n + ' is already restored!',
      custom: '🎨 Customize', customSub: 'Change the piece style and sound', skinTitle: 'Piece style', audioTitle: 'Sound', sndOn: 'Effects: on', sndOff: 'Effects: off', musOn: 'Music: on', musOff: 'Music: off', skip: 'Skip',
      bg_navy: 'Navy', bg_forest: 'Forest', bg_sunset: 'Sunset', bg_night: 'Night', skin_mine: 'Signature ✨', skin_jelly: 'Jelly', skin_crystal: 'Crystal', skin_pastel: 'Pastel',
      locked: (n) => 'Unlocks with ' + n,
      perk_garden: 'The Garden beautifies your town', perk_library: 'The Library gives you 5 extra coins every win', perk_bakery: 'The Bakery gives you a line clearer at the start of every level', perk_cafe: 'The Cafe adds 2 moves to every level',
      sweetInfo: 'Your leftover moves turn into blasters and go off!',
      livesNone: 'Out of lives 💔', livesNext: (t) => 'Next life in ' + t, livesRefill: (n) => 'Refill lives · ' + n + ' 🪙', livesWait: 'I\'ll wait', livesLeft: (n) => n + ' ❤️ left', livesFull: 'Lives full ❤️', lifeBack: 'A life is back ❤️ you can play', livesHow: 'You only lose a life when you lose a level, and one comes back every 2 minutes. The 60-second challenge is always free.',
      preSub: 'Want some help before you start? Optional', preKeep: 'Your picks stay for the next levels. Tap to unpick', preHave: (n) => 'You have ' + n, preFree: (s) => 'Free ⏱ ' + s, roomOf: (n, N) => 'Room ' + n + ' of ' + N, roundN: (n) => 'Round ' + n, newRound: (n) => 'You finished the whole town! Round ' + n + ' starts, and the rewards come back', backTo: (p) => '↩ Back to ' + p, placeDoneSay: (p) => 'Done! ' + p + ' looks amazing ✨', taskCan: (k) => 'You have enough stars! Tap “' + k + '”', taskNeed: (n, k) => n + ' more ⭐ for “' + k + '”. Play levels to earn stars', taskDone: (k) => 'Nice! “' + k + '” is done', nextPlace: (p) => 'On to ' + p + '!', placeReward: (p) => p + ' is finished! Here is your reward', houseGift: 'The whole house is finished! A big gift for you', rwOk: 'Collect', freeFor: (ic, m) => ic + ' free for ' + m + ' min', tutTask: 'You have enough stars! Tap here to fix the first thing', pre_line: 'Line clearer', pre_bomb: 'Bomb', pre_hammer: 'Hammer', preStart: 'Start', hammerTip: 'Tap any piece to smash it, without using a move', back: 'Back',
      starRule: (a, b) => '3 stars: ' + a + ' or more moves left · 2 stars: ' + b + ' or more',
      allDone: 'You finished every level! 🎉', allDoneText: 'Thank you so much for playing! New levels keep coming without end, each round a bit harder. Your opinion matters, please share your feedback.',
      contOffer: (n) => 'Keep going: 5 moves · ' + n + ' 🪙', noCoins: 'Not enough coins. Win levels and claim the daily gift to earn more', coinsGot: (n) => '+' + n + ' coins 🪙', mercy: 'A little help: 2 extra moves for this level', bMoves: '+5 moves', bShuffle: 'Shuffle', bPower: 'Power-up', noStars: 'Not enough stars', noShuffle: 'Could not shuffle, nothing was charged',
      diff: ['Easy', 'Medium', 'Hard', 'Very hard'],
      iosNoteSite: '📱 Add the game to your home screen (Share, then “Add to Home Screen”) so your progress stays, and keep your save code as a backup.',
      iosNote: '📱 On iPhone your progress can be wiped when you close the game. Copy your save code and keep it in your notes.', copySave: '📋 Copy save code', saveCopiedLong: 'Code copied ✅ paste it in your notes or send it to yourself',
      restoreT: 'Played before? 👋', restoreP: 'If you have a save code, paste it here and all your progress comes back.', restoreBtn: 'Restore my progress', newBtn: 'First time playing',
      install: '📲 Add it to your home screen', installT: 'Put the game on your home screen 📲', iosS1: 'Open the link in Safari.', iosS2: 'Tap the Share button at the bottom:', iosS3: 'Scroll down and choose “Add to Home Screen”.', iosS4: 'Tap “Add” and the jelly icon appears on your home screen.', andS1: 'Tap the three dots ⋮ at the top of Chrome.', andS2: 'Choose “Add to Home screen” or “Install app”.', andS3: 'Tap “Install” and the jelly icon appears on your home screen.', installWhy: 'The game then opens full screen and your progress stays safer.', gotIt: 'Got it', installed: 'The game is on your home screen 🎉',
      saveCode: 'Save code', saveTitle: 'Progress save code', saveHint: 'Copy the code and keep it. If your progress is lost, paste it here and press Restore.', saveLoad: 'Restore', saveCopied: 'Code copied', saveBad: 'Invalid code', saveLoaded: 'Progress restored',
      bombLose: 'A countdown bomb went off! Try again.', stuck: 'It will not move',
      tip_jelly: 'Jelly sits under the pieces: match on top of it to crack it.', tip_blk: 'Wrapped blocks stay put: match next to them or blast them, one layer at a time.',
      tip_shape: 'New board shape: pieces do not fall through the gaps.', tip_item: 'Bring the cherries down to the bottom of the board to collect them.',
      tip_lock: 'Chained pieces stay put: match with them or next to them to break the chains.', tip_slime: 'Slime creeps every move! Match next to it to clean it up.', tip_choc: 'Chocolate grows every move you leave it alone! Match next to it twice to break it.', tip_belt: 'The belt moves the pieces on it one step every move, and can make matches for you.', tip_portal: 'Portals: what falls into one comes out of the portal with the same colour.',
      tip_cd: 'Pieces with a counter: clear them before they hit zero or you lose!',
      pauseTitle: 'Paused', pauseGoals: 'Level goal', pauseHow: 'How to clear it', pauseResume: 'Resume', pauseRestart: 'Restart level',
      gd_c: (n) => 'Collect ' + n + ' pieces of this colour', gd_s: (n) => 'Reach ' + n + ' points', gd_jelly: (n) => 'Crack ' + n + ' jelly layers: match on top of them',
      gd_blk: (n) => 'Break ' + n + ' wrapped-block layers: match next to them or blast them', gd_lock: (n) => 'Break ' + n + ' chains: match next to or with the chained piece',
      gd_slime: (n) => 'Clean up ' + n + ' slime: match next to it', gd_choc: (n) => 'Break ' + n + ' chocolate: match next to it', gd_item: (n) => 'Bring ' + n + ' cherries down to the bottom',
      tutSwipe: 'Drag the piece under the hand 👆 to line up 3 of the same colour',
      tutGoal: 'This is the level goal 🎯 and your moves. Finish the goal before the moves run out!', tutGo: "Let's play", tutOk: 'Got it',
      tutPlay: 'Tap here to start your first level',
      tut_rocket: 'Line clearer ↔️: you get it by lining up 4. Tap it or move it to clear the whole row or column, the way its arrow points!',
      tut_bomb: 'Bomb 💣: you get it by matching 5 in an L or T. Tap it to blast everything around it!',
      tut_rainbow: 'Rainbow 🌈: you get it by lining up 5. Swap it with any colour to clear every piece of that colour!',
      tut_plane: 'Rocket 🚀: you get it by matching a 2×2 square. Tap it and it flies to hit a piece your goal needs!',
      how1: 'Swap two neighbouring pieces to line up 3 or more of the same colour in a row or column.',
      how2: '4 in a line makes a piece that clears a row or column, 5 makes a rainbow, an L or T shape makes a bomb and a 2x2 square makes a rocket.',
      how3: 'You have a limited number of moves: reach every goal before they run out. If you get stuck, use the shuffle or the boosters below.',
      fb: 'Feedback', fbTitle: 'Your feedback', fbSub: 'Answer what you like, then send', dailyTitle: 'Daily gift', dailyDay: (n) => 'Day ' + n + ' of 7', dailyBtn: 'Claim', dailyGot: (n) => 'You got ' + n + ' coins. Come back tomorrow for a bigger gift', dailyBack: 'Every day you visit the gift grows, and day 7 is the biggest.',
      fbCopy: 'Copy', fbSend: 'Send', fbNote: 'The report is anonymous: only your level numbers, no name or personal data, and you decide whether to send it. Copy it and send it to Salman.',
      fbQ1: 'Score it out of 10?', fbQ2: 'How many levels did you play, and where did you stop? Why?', fbQ3: 'Any moment you did not get what was happening?', fbQ4: 'Are the buildings worth the stars? Any level too easy or too hard?', fbQ5: 'What would make it a 10?',
      fbCopied: 'Feedback copied', fbSent: 'Got your feedback, thanks!', fbHead: 'Match-3 prototype feedback', fbRate: 'Rating', fbStats: 'Play stats',
      rushBtn: '60-second Rush', rushTitle: '⚡ 60-second Rush', rushLocked: 'Rush ⚡ unlocks after you win level 3', rushLockBtn: '🔒 Rush after level 3',
      rushHow: 'You have 60 seconds! Combos and special pieces add time, and quick moves in a row build Fever up to ×5', rushGo: 'Go!',
      rushTip: 'Move fast, one after another, to fire up the Fever 🔥', fever: 'Fever!', feverOn: (m) => '🔥 Fever ×' + m + ': every point is multiplied by ' + m, sec: 'sec',
      timeUp: "Time's up!", rushRecord: 'New record! 🏆', rushFirst: 'Your first record! 🏆', rushFirstSub: 'Try to beat it next round', rushClose: 'So close! 😱',
      rushBeat: (p) => 'You beat your old record of ' + p, rushNeed: (k, p) => 'Just ' + k + ' more points to beat your record (' + p + ')', rushAgain: '⚡ Again', share: '📤 Challenge a friend',
      shareTxt: (s, r) => 'I scored ' + s + ' in the 60-second Rush ⚡ and my rank is ' + r + '. Can you beat me?', shareCopied: 'Score and link copied, send it to a friend', rushTop: 'Your best runs',
      ranks: ['Bronze', 'Silver', 'Gold', 'Diamond', 'Legend'], lvl: (n) => 'Level ' + n, lvUp: (n) => '⬆️ You reached level ' + n + '!', rankUpT: 'New rank!', rankUpP: (r) => 'You are now ' + r + '. Keep going until you reach Legend 👑', upOk: "Let's go!", xpGot: (n) => '+' + n + ' XP',
      missions: '🎯 Missions', missionsT: "Today's missions", missionsSub: 'New ones every day. Each mission: 15 🪙 and 30 XP', msClaim: 'Claim', msDone: '✅ Mission done! Claim it in 🎯 Missions', msBonus: '🎁 Finish all three: +25 🪙',
      ms_win: () => 'Win 2 levels', ms_stars3: () => 'Get 3 stars on a level', ms_special: (n) => 'Make ' + n + ' special pieces', ms_boom: (n) => 'Set off ' + n + ' special pieces',
      ms_combo: (n) => 'Get a chain of 3 hits in a row ' + n + ' times', ms_clear: (n) => 'Clear ' + n + ' pieces', ms_rushPlay: (n) => 'Play Rush ⚡ ' + n + ' times', ms_rushScore: (n) => 'Score ' + n + ' in a single Rush',
      tutRush: 'New! ⚡ 60-second Rush: score as much as you can before time runs out and beat your record',
      shuffle: 'No moves left, shuffled the board', combo: ['Nice!', 'Great!', 'Amazing!', 'Epic!'], sweet: 'Move bonus!'
    }
  };

  /* ---------------- save ---------------- */
  let save = { best: {}, restored: {}, paid: {}, lang: 'ar', sound: true, cur: 0, bg: 'navy', skin: 'jelly' };
  // progress lives in several places (browser storage can come back empty); the copy with the most progress wins
  const progressOf = (s) => (s ? Object.values(s.best || {}).reduce((a, b) => a + b, 0) * 1000 + (s.cur || 0) : -1);
  const encode = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  const decode = (t) => JSON.parse(decodeURIComponent(escape(atob(t.trim()))));
  (function loadBest() {
    const cands = [];
    try { cands.push(JSON.parse(localStorage.getItem('m3proto') || 'null')); } catch (e) {}
    try { cands.push(JSON.parse(sessionStorage.getItem('m3proto') || 'null')); } catch (e) {}
    try { const m = document.cookie.match(/(?:^|; )m3p=([^;]*)/); if (m) cands.push(decode(decodeURIComponent(m[1]))); } catch (e) {}
    try { if (window.name && window.name.indexOf('m3p:') === 0) cands.push(decode(window.name.slice(4))); } catch (e) {}
    let best = null;
    cands.forEach((c) => { if (c && progressOf(c) > progressOf(best)) best = c; });
    if (best) save = Object.assign(save, best);
  })();
  save.stats = save.stats || { played: 0, won: 0, lost: 0 };
  save.skin = 'mine'; // one look for everyone: the signature picture pieces (no piece-style picker)
  save.paid = save.paid || {};
  if (typeof save.coins !== 'number') save.coins = COIN_START;
  const coins = () => save.coins || 0;
  function renderCoins() { $$('.coinsNum').forEach((el) => { el.textContent = coins(); }); }
  const persist = () => {
    const js = JSON.stringify(save);
    try { localStorage.setItem('m3proto', js); } catch (e) {}
    try { sessionStorage.setItem('m3proto', js); } catch (e) {}
    try { const small = Object.assign({}, save); delete small.tips; const enc = encode(small); document.cookie = 'm3p=' + encodeURIComponent(enc) + ';max-age=31536000;path=/;SameSite=None;Secure'; window.name = 'm3p:' + enc; } catch (e) {}
  };
  const L = () => T[save.lang];
  const earned = () => Object.values(save.best).reduce((a, b) => a + b, 0);
  const spent = () => BUILD.reduce((a, id) => a + (save.restored[id] ? (save.paid && save.paid[id] !== undefined ? save.paid[id] : OLD_COST[id]) : 0), 0) + (save.wpPaid || 0);
  save.inv = save.inv || { line: 0, bomb: 0, hammer: 0 }; save.prePick = save.prePick || {};
  const diffOf = (i) => (i >= LEVELS.length ? ((i - LEVELS.length) % 10 < 5 ? 2 : 3) : i >= 50 ? ([64, 74, 84, 94].includes(i) ? 0 : (i + 1) % 10 === 0 ? 3 : (i + 1) % 10 >= 7 || (i + 1) % 10 === 5 ? 2 : 1) : i < 10 ? 0 : i < 20 ? 1 : i < 25 ? 2 : i < 30 ? 3 : i < 35 ? 2 : i < 40 ? 3 : i < 45 ? 2 : 3);
  const DIFF_COLORS = ['#2fb56a', '#3b82f6', '#f08a1c', '#e0264a'];
  const diffBadge = (i) => '<span class="dbadge" style="background:' + DIFF_COLORS[diffOf(i)] + '">' + L().diff[diffOf(i)] + '</span>';
  const BOOST = { moves: 20, shuffle: 10, power: 20 }; // paid in coins; stars only rebuild the town
  // after running out of moves: 5 more cost 25, and 5 more each time again in the same level (the in-level button stays 20)
  const CONT_BASE = 25, CONT_STEP = 5;
  const contPrice = () => CONT_BASE + CONT_STEP * ((state && state.conts) || 0);
  const balance = () => earned() - spent() - (save.boostSpent || 0) + (save.gift || 0) - (save.starsOff || 0) + (save.starsX || 0);
  // v67: everyone starts the town from zero, in a fixed order: places back to ruined, star balance back to 0.
  // Stars won from here on (new levels, better results) count as usual.
  if (!save.wv2) {
    save.restored = {}; save.paid = {}; save.wp = {}; save.wpPaid = 0; save.houseGift = 0;
    save.starsOff = 0; save.starsOff = Math.max(0, balance());
    save.wv2 = 1; persist();
  }
  // v68: coins start again from 0 too, and the stock of boosters earned from the old town goes with it. Levels stay as they are.
  if (!save.wv3) {
    save.coins = 0; save.inv = { line: 0, bomb: 0, hammer: 0 }; save.prePick = {}; save.free = {};
    save.wv3 = 1; persist();
  }
  const BASE_N = LEVELS.length;
  const unlocked = () => { let u = 0; while (save.best[u]) u++; return u; };
  // endless levels after the last hand-made one: a remix of levels 11-50 (mirrored, colours swapped, goals a little bigger each round)
  const mirror = (a) => a.map((row) => row.split('').reverse().join(''));
  function lvDef(i) {
    if (i < BASE_N) return LEVELS[i];
    const span = BASE_N - 10, k = i - BASE_N, round = Math.floor(k / span) + 1, src = LEVELS[10 + ((k * 7) % span)]; // remixes of levels 11..BASE_N
    const d = JSON.parse(JSON.stringify(src)); delete d.tip;
    let seed = (i * 9301 + 49297) % 2147483647; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const perm = [0, 1, 2, 3, 4]; for (let j = 4; j > 0; j--) { const q = Math.floor(rnd() * (j + 1)); [perm[j], perm[q]] = [perm[q], perm[j]]; }
    if (k % 2) {
      ['shape', 'jelly', 'blk', 'lock', 'slime', 'choc'].forEach((f) => { if (d[f]) d[f] = mirror(d[f]); });
      if (d.belt) d.belt = d.belt.map(([r, c]) => [r, 7 - c]);
      if (d.portals) d.portals = d.portals.map(([r1, c1, r2, c2]) => [r1, 7 - c1, r2, 7 - c2]);
    }
    d.g.forEach((g) => { if (g.k === 'c') g.c = perm[g.c]; if (g.n !== undefined && (g.k === 'c' || g.k === 's')) g.n = Math.round(g.n * (1 + 0.04 * round)); });
    return d;
  }

  /* ---------------- audio ---------------- */
  let AC = null, MG = null, NB = null;
  const wantMusic = () => save.music !== false;
  function ensureAudio() {
    if (!AC && (save.sound || wantMusic())) {
      try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
      if (AC) { MG = AC.createGain(); MG.gain.value = 0.9; MG.connect(AC.destination); }
    }
    if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }
    if (AC) syncMusic();
  }
  const lastAt = {};
  const gate = (k, ms) => { const n = Date.now(); if (lastAt[k] && n - lastAt[k] < ms) return false; lastAt[k] = n; return true; };
  function tone(f, dur, type, vol, slide, delay) {
    if (!AC || !save.sound) return;
    try {
      const t0 = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  // filtered noise burst: hits, whooshes, clanks
  function noise(dur, vol, ftype, f0, f1, delay) {
    if (!AC || !save.sound) return;
    try {
      if (!NB) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t0 = AC.currentTime + (delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      s.buffer = NB; s.loop = true; f.type = ftype || 'bandpass'; f.Q.value = 1.1;
      f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1 || f0), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t0); s.stop(t0 + dur + 0.05);
    } catch (e) {}
  }
  const sfx = {
    pop: (c) => { tone(420 * Math.pow(1.0595, Math.min(14, c * 2)), 0.16, 'sine', 0.13, 1.5); noise(0.05, 0.05, 'highpass', 3000, 5000); },
    swap: () => { tone(260, 0.09, 'triangle', 0.1, 1.3); noise(0.07, 0.03, 'bandpass', 900, 1600); },
    bad: () => { tone(190, 0.12, 'square', 0.05, 0.75); tone(150, 0.16, 'square', 0.05, 0.7, 0.09); },
    boom: () => { tone(110, 0.45, 'sawtooth', 0.14, 0.4); tone(70, 0.55, 'sine', 0.22, 0.5); noise(0.5, 0.2, 'lowpass', 1400, 120); },
    zap: () => { tone(900, 0.28, 'sawtooth', 0.07, 0.25); [0, 1, 2, 3, 4].forEach((i) => tone(1400 + i * 260, 0.18, 'sine', 0.05, 1.4, i * 0.05)); },
    make: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.13, 'triangle', 0.1, 1.2, i * 0.055)); },
    whoosh: () => { if (gate('wh', 90)) noise(0.38, 0.16, 'bandpass', 500, 3800); },
    plane: () => { if (gate('pl', 90)) { noise(0.3, 0.09, 'bandpass', 1800, 900); tone(660, 0.22, 'triangle', 0.06, 1.4); } },
    glass: () => { if (!gate('gl', 55)) return; [0, 1, 2].forEach((i) => tone(2200 + Math.random() * 1800, 0.12, 'sine', 0.05, 0.8, i * 0.025)); noise(0.1, 0.05, 'highpass', 4500, 6500); },
    chain: () => { if (!gate('ch', 70)) return; tone(760, 0.12, 'square', 0.05, 0.6); noise(0.14, 0.09, 'highpass', 2500, 4500); tone(1180, 0.08, 'triangle', 0.05, 0.7, 0.05); },
    wood: () => { if (!gate('wd', 70)) return; tone(170, 0.14, 'sine', 0.16, 0.55); noise(0.1, 0.1, 'bandpass', 700, 350); },
    click: () => { if (gate('ck', 40)) tone(640, 0.05, 'triangle', 0.07, 1.2); },
    start: () => { [392, 494, 587].forEach((f, i) => tone(f, 0.16, 'triangle', 0.09, 1, i * 0.08)); },
    win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.26, 'triangle', 0.13, 1, i * 0.1)); [1047, 1319, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.07, 1, 0.55 + i * 0.02)); },
    lose: () => { [330, 262, 196, 165].forEach((f, i) => tone(f, 0.3, 'sine', 0.12, 0.9, i * 0.16)); },
    build: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.12, 1, i * 0.07)); noise(0.3, 0.05, 'highpass', 4000, 7000, 0.3); }
  };

  /* ---------------- music: a soft generated loop, calmer on easy levels, tenser on hard ones ---------------- */
  let mTimer = null, mNext = 0, mStep = 0;
  const midi = (n) => 261.63 * Math.pow(2, n / 12);
  function mtone(f, t0, dur, type, vol) {
    try {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(MG); o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }
  function musicStep() {
    const dark = tier >= 2, hard = tier >= 3;
    const bpm = hard ? 118 : dark ? 108 : tier === 1 ? 100 : 92, sl = 60 / bpm / 2;
    const roots = dark ? [-3, -7, 0, -5] : [0, -3, -7, -5];
    const tri = dark ? [0, 3, 7, 12, 7, 3, 0, 3] : [0, 4, 7, 12, 7, 4, 0, 4];
    const bar = Math.floor(mStep / 8) % 4, k = mStep % 8, root = roots[bar];
    if (k % 2 === 0 || !dark) mtone(midi(root + tri[k] + 12), mNext, sl * 1.8, dark ? 'triangle' : 'sine', dark ? 0.045 : 0.05);
    if (k === 0 || k === 4) mtone(midi(root - 12), mNext, sl * 3.6, 'sine', 0.1);
    if (hard && k % 2 === 0) mtone(midi(root - 12), mNext, sl * 0.8, 'square', 0.025);
    if (k === 0) { mtone(midi(root + 7), mNext, sl * 7, 'sine', 0.025); mtone(midi(root + (dark ? 3 : 4)), mNext, sl * 7, 'sine', 0.025); }
    if (!dark && k === 6 && bar % 2 === 1) mtone(midi(root + 19), mNext, sl * 1.4, 'sine', 0.035);
    mNext += sl; mStep++;
  }
  function syncMusic() {
    if (!AC) return;
    const on = wantMusic() && !document.hidden;
    if (on && !mTimer) {
      mNext = AC.currentTime + 0.1; mStep = 0;
      MG.gain.cancelScheduledValues(AC.currentTime); MG.gain.setTargetAtTime(0.9, AC.currentTime, 0.3);
      mTimer = setInterval(() => { if (!AC) return; while (mNext < AC.currentTime + 0.7) musicStep(); }, 180);
    } else if (!on && mTimer) {
      clearInterval(mTimer); mTimer = null; MG.gain.setTargetAtTime(0.0001, AC.currentTime, 0.1);
    }
  }
  document.addEventListener('pointerdown', () => ensureAudio(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (AC) { document.hidden ? AC.suspend() : AC.resume(); syncMusic(); } });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.btn')) sfx.click(); }, true);

  /* ---------------- i18n ---------------- */
  function applyLang() {
    const t = L();
    document.documentElement.lang = save.lang;
    document.documentElement.dir = save.lang === 'ar' ? 'rtl' : 'ltr';
    $('btnLang').textContent = save.lang === 'ar' ? 'EN' : 'عربي';
    $$('[data-i18n]').forEach((el) => { const v = t[el.dataset.i18n]; if (typeof v === 'string') el.textContent = v; });
    $('btnPlay').textContent = t.play(save.cur + 1);
    $('lvl').innerHTML = t.level(state ? state.idx + 1 : save.cur + 1) + ' ' + diffBadge(state ? state.idx : save.cur);
    $('btnSound').innerHTML = '<svg class="ic"><use href="#' + (save.sound ? 'i-snd' : 'i-mute') + '"/></svg>';
    $('btnMusic').style.opacity = wantMusic() ? 1 : 0.4; $('btnMusic').style.textDecoration = wantMusic() ? 'none' : 'line-through';
    $('btnCustom').hidden = true;
    renderCity(); if (state) { renderGoals(); if (state.rush) { rushUi(true); $('lvl').textContent = t.rushTitle; } }
  }

  /* ---------------- mascot ---------------- */
  const mTimers = new Map();
  let tier = 0;
  const restOf = (el) => (el.id === 'mGame' && worryOn ? 'mood1' : el.id === 'mGame' && tier > 0 ? 'mood' + tier : 'happy');
  function setTier(idx) {
    tier = Math.min(3, Math.floor(idx / 10));
    document.body.classList.remove('t0', 't1', 't2', 't3'); document.body.classList.add('t' + tier);
  }
  function clearTier() { tier = 0; document.body.classList.remove('t0', 't1', 't2', 't3'); }
  function face(el, name, hold) {
    el.src = 'img/mascot_' + name + '.webp?v=45';
    clearTimeout(mTimers.get(el));
    if (name !== restOf(el)) mTimers.set(el, setTimeout(() => { el.src = 'img/mascot_' + restOf(el) + '.webp?v=45'; }, hold || 1600));
  }
  // load every face up front, so a face change shows at once instead of blinking while the picture loads
  ['happy', 'wink', 'excited', 'surprised', 'celebrate', 'sad', 'mood1', 'mood2', 'mood3'].forEach((n) => { const im = new Image(); im.src = 'img/mascot_' + n + '.webp?v=45'; });
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function hop(el) { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }

  /* ---------------- screens ---------------- */
  function show(id) { coachEnd(); if (id === 'city') setTimeout(coachCity, 1100); if (id === 'city') setTimeout(maybeDaily, 500); if (id !== 'game') { clearTier(); document.body.classList.remove('rush'); } $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); if (id === 'game') layout(); window.scrollTo(0, 0); }
  function toast(msg, ms) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms || 2200); }

  /* ---------------- city ---------------- */
  function say(txt) { $('bubble').textContent = txt; }
  /* ---------------- the world: places fixed up one task at a time with stars ----------------
     The fountain first, then the house from outside, then its rooms one by one, then the old street.
     Old saves: a building restored before keeps counting as done (fountain = the old garden). */
  const PLACES = [
    { id: 'fountain', ic: '⛲', img: 'garden', legacy: 'garden', ar: 'النافورة', en: 'The Fountain',
      tasks: [{ c: 3, ic: '⛲', ar: 'شغّل النافورة', en: 'Turn on the fountain' }] },
    { id: 'house', ic: '🏠', img: 'house', ar: 'البيت', en: 'The House', reward: { line: 1, bomb: 1, hammer: 1, coins: 40 },
      tasks: [
        { c: 4, ic: '🧹', ar: 'نظّف الساحة', en: 'Clear the yard', x: 50, y: 84, r: 46 },
        { c: 4, ic: '🪟', ar: 'صلّح الشبابيك', en: 'Fix the windows', x: 36, y: 48, r: 30 },
        { c: 5, ic: '🚪', ar: 'ركّب الباب', en: 'Fit the door', x: 62, y: 62, r: 22 },
        { c: 5, ic: '🧱', ar: 'رمّم الجدران', en: 'Repair the walls', x: 68, y: 48, r: 34 },
        { c: 6, ic: '🏚️', ar: 'صلّح السقف', en: 'Fix the roof', x: 50, y: 20, r: 48 }] },
    { id: 'majlis', ic: '🛋️', img: 'majlis', room: 1, ar: 'المجلس', en: 'The Majlis', reward: { hammer: 1, bomb: 1, coins: 50 },
      tasks: [
        { c: 5, ic: '🧱', ar: 'نظّف الجدران', en: 'Clean the walls', x: 50, y: 26, r: 52 },
        { c: 6, ic: '🪟', ar: 'صلّح الشباك', en: 'Fix the window', x: 72, y: 40, r: 26 },
        { c: 6, ic: '🧶', ar: 'افرش الزولية', en: 'Lay the carpet', x: 50, y: 74, r: 38 },
        { c: 7, ic: '☕', ar: 'رتّب الجلسة والدلّة', en: 'Set the cushions and coffee', x: 56, y: 56, r: 44 }] },
    { id: 'kitchen', ic: '🍳', img: 'kitchen', room: 2, ar: 'المطبخ', en: 'The Kitchen', reward: { line: 2, bomb: 1, coins: 50 },
      tasks: [
        { c: 6, ic: '🔥', ar: 'صلّح الفرن', en: 'Fix the stove', x: 38, y: 62, r: 26 },
        { c: 7, ic: '🧊', ar: 'صلّح الثلاجة', en: 'Fix the fridge', x: 56, y: 50, r: 24 },
        { c: 7, ic: '🫙', ar: 'رتّب الرفوف', en: 'Put up the shelves', x: 30, y: 38, r: 36 },
        { c: 8, ic: '🪑', ar: 'جهّز السفرة', en: 'Set the table', x: 72, y: 72, r: 34 }] },
    { id: 'bedroom', ic: '🛏️', img: 'bedroom', room: 3, ar: 'غرفة النوم', en: 'The Bedroom', reward: { line: 1, hammer: 2, coins: 60 },
      tasks: [
        { c: 7, ic: '🧱', ar: 'رمّم الجدران', en: 'Repair the walls', x: 50, y: 25, r: 55 },
        { c: 8, ic: '🛏️', ar: 'جدّد السرير', en: 'Make a new bed', x: 35, y: 55, r: 32 },
        { c: 8, ic: '🚪', ar: 'صلّح الدولاب والمراية', en: 'Fix the wardrobe and mirror', x: 72, y: 45, r: 30 },
        { c: 9, ic: '🧶', ar: 'افرش الأرضية', en: 'Lay the floor rug', x: 55, y: 78, r: 36 }] },
    { id: 'bath', ic: '🛁', img: 'bath', room: 4, ar: 'الحمّام', en: 'The Bathroom', reward: { bomb: 2, line: 1, coins: 60 },
      tasks: [
        { c: 8, ic: '🧼', ar: 'بدّل البلاط', en: 'Replace the tiles', x: 50, y: 28, r: 55 },
        { c: 9, ic: '🛁', ar: 'صلّح البانيو', en: 'Fix the bathtub', x: 28, y: 55, r: 32 },
        { c: 9, ic: '🪞', ar: 'ركّب المغسلة والمراية', en: 'Fit the sink and mirror', x: 68, y: 48, r: 28 },
        { c: 10, ic: '🧽', ar: 'نظّف الأرضية', en: 'Clean the floor', x: 55, y: 78, r: 36 }] },
    { id: 'kids', ic: '🧸', img: 'kids', room: 5, ar: 'غرفة الأطفال', en: 'The Kids Room', reward: { hammer: 2, bomb: 1, coins: 70 },
      tasks: [
        { c: 9, ic: '🎨', ar: 'لوّن الجدران', en: 'Paint the walls', x: 40, y: 28, r: 48 },
        { c: 10, ic: '🧸', ar: 'رتّب الألعاب', en: 'Tidy the toys', x: 55, y: 50, r: 32 },
        { c: 10, ic: '⛺', ar: 'نصّب الخيمة', en: 'Put up the tent', x: 78, y: 60, r: 26 },
        { c: 12, ic: '🚗', ar: 'صلّح سرير السيارة', en: 'Fix the car bed', x: 35, y: 70, r: 38 }] },
    { id: 'roof', ic: '🌙', img: 'roof', room: 6, ar: 'السطح', en: 'The Rooftop', reward: { line: 2, bomb: 2, hammer: 1, coins: 80 },
      tasks: [
        { c: 10, ic: '⛱️', ar: 'ركّب المظلة', en: 'Put up the canopy', x: 42, y: 25, r: 40 },
        { c: 12, ic: '🛋️', ar: 'رتّب الجلسة', en: 'Set up the seating', x: 45, y: 45, r: 32 },
        { c: 12, ic: '🪴', ar: 'ازرع وعلّق الأنوار', en: 'Plants and lights', x: 70, y: 50, r: 34 },
        { c: 14, ic: '🧱', ar: 'رمّم الجدار والأرضية', en: 'Repair the wall and floor', x: 45, y: 80, r: 42 }] },
    { id: 'bakery', ic: '🥐', img: 'bakery', legacy: 'bakery', ar: 'المخبز', en: 'The Bakery', reward: { line: 2, coins: 60 }, tasks: [{ c: 25, ic: '🥐', ar: 'افتح المخبز', en: 'Open the bakery' }] },
    { id: 'cafe', ic: '☕', img: 'cafe', legacy: 'cafe', ar: 'المقهى', en: 'The Cafe', reward: { bomb: 2, hammer: 1, coins: 80 }, tasks: [{ c: 35, ic: '☕', ar: 'افتح المقهى', en: 'Open the cafe' }] },
    { id: 'library', ic: '📚', img: 'library', legacy: 'library', ar: 'المكتبة', en: 'The Library', reward: { line: 3, bomb: 3, hammer: 3, coins: 200 }, tasks: [{ c: 200, ic: '📚', ar: 'افتح المكتبة', en: 'Open the library' }] }
  ];
  const HOUSE_ROOMS = 6;
  save.wp = save.wp || {};
  const nm = (o) => o[save.lang] || o.ar;
  // v69: one fixed path, no picking. The fountain is done once; after the last place the path starts again
  // (round 2, 3, ...) from the house, ruined again, and every place finished pays its reward again.
  save.round = save.round || 0;
  PLACES.forEach((p) => { if (p.legacy && save.restored[p.legacy] && save.wp[p.id] === undefined && !save.round) save.wp[p.id] = 1; });
  const inRound = (p) => !(save.round && p.id === 'fountain');
  const doneN = (p) => (inRound(p) ? Math.min(p.tasks.length, save.wp[p.id] || 0) : p.tasks.length);
  const placeDone = (p) => doneN(p) >= p.tasks.length;
  const nextRound = () => { save.round++; PLACES.forEach((p) => { if (p.id !== 'fountain') save.wp[p.id] = 0; }); };
  if (PLACES.every(placeDone)) { nextRound(); persist(); }
  const curPlace = () => PLACES.findIndex((p) => !placeDone(p));
  let viewIdx = -1;
  const shownIdx = () => { const c = curPlace(); return viewIdx >= 0 ? viewIdx : (c < 0 ? PLACES.length - 1 : c); };

  function revealMask(p, n, grow) {
    // each finished task uncovers its part of the fixed-up picture; all done = the whole picture
    if (n >= p.tasks.length) return 'none';
    if (p.tasks.length === 1 || !n) return 'linear-gradient(transparent,transparent)';
    const parts = [];
    for (let i = 0; i < n; i++) {
      const k = p.tasks[i], f = i === n - 1 && grow !== undefined ? grow : 1, r = (k.r || 36) * f;
      parts.push('radial-gradient(ellipse ' + r + '% ' + r + '% at ' + (k.x || 50) + '% ' + (k.y || 50) + '%, #000 55%, transparent 100%)');
    }
    return parts.join(',');
  }
  function setMask(el, m) { el.style.webkitMaskImage = m; el.style.maskImage = m; }
  function paintPlace(i, anim) {
    const p = PLACES[i], n = doneN(p), on = $('plOn'), off = $('plOff'), box = $('plImg');
    const src = 'img/' + p.img;
    if (off.dataset.src !== src) {
      box.classList.remove('noimg'); off.dataset.src = src;
      off.onerror = on.onerror = () => box.classList.add('noimg');
      off.src = src + '_off.webp?v=1'; on.src = src + '_on.webp?v=1';
      $('plEmoji').textContent = p.ic;
    }
    box.classList.toggle('done', n >= p.tasks.length);
    if (p.tasks.length === 1) { setMask(on, 'none'); on.style.opacity = n ? 1 : 0; }
    else { on.style.opacity = 1; if (!anim) setMask(on, revealMask(p, n)); }
    $('plName').textContent = p.ic + ' ' + nm(p) + (p.room ? ' · ' + L().roomOf(p.room, HOUSE_ROOMS) : '') + (save.round ? ' · ' + L().roundN(save.round + 1) : '');
    $('plProg').textContent = n + '/' + p.tasks.length;
    $('plBar').style.width = (100 * n) / p.tasks.length + '%';
  }
  function growReveal(i) {
    const p = PLACES[i], n = doneN(p), on = $('plOn'), t0 = performance.now();
    if (p.tasks.length === 1 || n >= p.tasks.length) { setMask(on, 'none'); on.style.opacity = 1; return; }
    const step = (now) => {
      const f = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - f, 3);
      setMask(on, revealMask(p, n, e));
      if (f < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function renderMap() { const m = $('pmap'); m.innerHTML = ''; m.style.display = 'none'; }
  function renderCity() {
    const t = L(), bal = balance();
    $('bal').textContent = bal; renderCoins(); renderLives();
    const c = curPlace(), si = shownIdx();
    paintPlace(si);
    renderMap();
    const tb = $('plTask');
    if (c < 0) { tb.hidden = true; say(t.all); }
    else if (si !== c) { tb.hidden = false; tb.classList.remove('can'); tb.innerHTML = t.backTo(nm(PLACES[c])); say(t.placeDoneSay(nm(PLACES[si]))); }
    else {
      const p = PLACES[c], k = p.tasks[doneN(p)];
      tb.hidden = false; tb.classList.toggle('can', bal >= k.c);
      tb.innerHTML = '<span>' + k.ic + ' ' + nm(k) + '</span><b>⭐ ' + k.c + '</b>';
      if (bal >= k.c) say(t.taskCan(nm(k)));
      else if (!earned()) say(t.start);
      else say(t.taskNeed(k.c - bal, nm(k)));
    }
    $('btnPlay').textContent = t.play(save.cur + 1);
    renderRank(); msBadge();
    const rb = $('btnRush'), open = rushOpen();
    rb.classList.toggle('lock', !open);
    rb.textContent = open ? '⚡ ' + t.rushBtn + (save.rushBest ? ' · 🏆 ' + save.rushBest : '') : t.rushLockBtn;
  }
  function giveReward(r) {
    const inv = save.inv;
    ['line', 'bomb', 'hammer'].forEach((k) => { if (r[k]) inv[k] = (inv[k] || 0) + r[k]; });
    if (r.coins) save.coins = coins() + r.coins;
    if (r.free) { save.free = save.free || {}; Object.keys(r.free).forEach((k) => { save.free[k] = Math.max(Date.now(), save.free[k] || 0) + r.free[k] * 60000; }); }
  }
  function rewardText(r) {
    const t = L(), out = [];
    ['line', 'bomb', 'hammer'].forEach((k) => { if (r[k]) out.push(PRE_ICON[k] + ' ×' + r[k]); });
    if (r.coins) out.push('🪙 ' + r.coins);
    if (r.free) Object.keys(r.free).forEach((k) => out.push(t.freeFor(k === 'lives' ? '❤️ ∞' : PRE_ICON[k], r.free[k])));
    return out.join('  ·  ');
  }
  function showReward(title, r, then) {
    $('rwTitle').textContent = title; $('rwList').textContent = rewardText(r); $('rwOk').textContent = L().rwOk;
    $('rwOverlay').classList.add('show'); confetti(50); sfx.make();
    $('rwOk').onclick = () => { $('rwOverlay').classList.remove('show'); if (then) then(); };
  }
  function onTask() {
    ensureAudio();
    const t = L(), c = curPlace();
    if (c < 0) return;
    if (shownIdx() !== c) { viewIdx = -1; renderCity(); return; }
    const p = PLACES[c], k = p.tasks[doneN(p)];
    if (balance() < k.c) { say(t.taskNeed(k.c - balance(), nm(k))); face($('mCity'), 'sad', 1500); hop($('mCity')); return; }
    if (p.legacy && !save.restored[p.legacy]) { save.restored[p.legacy] = true; if (save.paid[p.legacy] === undefined) save.paid[p.legacy] = 0; }
    save.wp[p.id] = doneN(p) + 1; save.wpPaid = (save.wpPaid || 0) + k.c;
    const finished = placeDone(p);
    let houseDone = false;
    if (finished && p.reward) giveReward(p.reward);
    if (finished && p.room) {
      const rooms = PLACES.filter((q) => q.room && placeDone(q)).length;
      if (rooms >= HOUSE_ROOMS && (save.houseGift || 0) <= save.round) { save.houseGift = save.round + 1; houseDone = true; giveReward(HOUSE_GIFT); }
    }
    let newRound = false;
    if (finished && curPlace() < 0) { nextRound(); newRound = true; }
    persist();
    sfx.build(); sparkle($('plImg'), 26);
    paintPlace(c, true); growReveal(c);
    const bx = $('plImg'); bx.classList.remove('pop'); void bx.offsetWidth; bx.classList.add('pop'); setTimeout(() => bx.classList.remove('pop'), 1000);
    face($('mCity'), 'celebrate', 2400); hop($('mCity'));
    const bp = $('starPill'); bp.classList.remove('bump'); void bp.offsetWidth; bp.classList.add('bump');
    renderCity();
    if (!finished) { say(t.taskDone(nm(k))); return; }
    confetti(40);
    say(t.placeDoneSay(nm(p)) + (p.legacy && t['perk_' + p.legacy] ? ' ' + t['perk_' + p.legacy] : ''));
    viewIdx = c; paintPlace(c); $('plProg').textContent = p.tasks.length + '/' + p.tasks.length; $('plBar').style.width = '100%'; $('plImg').classList.add('done'); setMask($('plOn'), 'none'); $('plOn').style.opacity = 1; $('plTask').hidden = true;
    const next = () => setTimeout(() => {
      viewIdx = -1; const n = curPlace();
      const sc = $('scene'); sc.classList.remove('slide'); void sc.offsetWidth; sc.classList.add('slide');
      renderCity(); if (n >= 0) say(newRound ? t.newRound(save.round + 1) : t.nextPlace(nm(PLACES[n])));
    }, 1400);
    const after = () => { if (houseDone) showReward(t.houseGift, HOUSE_GIFT, next); else next(); };
    if (p.reward) setTimeout(() => showReward(t.placeReward(nm(p)), p.reward, after), 1100); else after();
  }
  const HOUSE_GIFT = { free: { lives: 20, bomb: 15, line: 15 } };
  function sparkle(el, n) {
    const fxl = $('fxl'), sr = $('scene').getBoundingClientRect(), br = el.getBoundingClientRect();
    const cx = br.left - sr.left + br.width / 2, cy = br.top - sr.top + br.height * 0.55;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('div'); s.className = 'spk'; s.style.left = cx + 'px'; s.style.top = cy + 'px';
      fxl.appendChild(s);
      const a = Math.random() * 6.283, d = br.width * (0.3 + Math.random() * 0.6);
      s.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d - 20) + 'px) scale(1.6)', opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)', delay: Math.random() * 200 }).onfinish = () => s.remove();
    }
  }
  function confetti(n) {
    const cols = F.RAINBOW;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div'); c.className = 'conf'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % 5];
      document.body.appendChild(c);
      c.animate([{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translate(' + (Math.random() * 120 - 60) + 'px,' + (innerHeight + 40) + 'px) rotate(' + (Math.random() * 720) + 'deg)', opacity: 1 }], { duration: 1600 + Math.random() * 1200, delay: Math.random() * 500, easing: 'ease-in' }).onfinish = () => c.remove();
    }
  }
  /* ---------------- stage / layout ---------------- */
  const stage = new F.Stage($('cv'));
  const PANEL_PAD = 6;
  let cellPx = 44;
  function layout() {
    const w = Math.min(window.innerWidth, 480) - 8; // the board reaches past the page padding, nearly edge to edge
    const h = window.innerHeight - 250;
    const cell = Math.max(32, Math.min(58, Math.floor((Math.min(w, h) - PANEL_PAD * 2) / 8)));
    cellPx = cell;
    const wrap = $('boardwrap'), size = cell * 8 + PANEL_PAD * 2;
    wrap.style.width = wrap.style.height = size + 'px';
    stage.resize(cell);
    const cv = $('cv'); cv.style.left = PANEL_PAD - stage.pad + 'px'; cv.style.top = PANEL_PAD - stage.pad + 'px';
    if (state) renderGoals();
  }
  window.addEventListener('resize', () => { if ($('game').classList.contains('on')) layout(); });
  $('boardwrap').style.direction = 'ltr';
  stage.onShake = (dx, dy) => { $('boardwrap').style.transform = dx || dy ? 'translate(' + dx + 'px,' + dy + 'px)' : ''; };

  /* ---------------- game state ---------------- */
  let finaleSkip = false;
  let worryOn = false;
  let state = null, board = null, busy = true, sel = null, hintT = null, hintCells = [], badRun = 0;
  const sleep = (ms) => stage.wait(ms);

  let levelRunId = 0;

  // fills in the goal totals that depend on the board (jelly layers, blocks, chains, slime)
  function resolveLevel(base, b) {
    const tot = M.totals(b);
    const auto = { jelly: tot.jelly, blk: tot.blk, lock: tot.lock, slime: tot.slime, choc: tot.choc };
    return Object.assign({}, base, { g: base.g.map((g) => Object.assign({}, g, { n: g.n !== undefined ? g.n : auto[g.k] || 0 })) });
  }

  function lvStat(i) { save.lv = save.lv || {}; return save.lv[i] || (save.lv[i] = { p: 0, w: 0, l: 0 }); }
  function startLevel(idx, picks) {
    const runId = ++levelRunId;
    coachEnd(); coach_goalNext = false;
    stage.reset();
    idx = Math.max(0, idx); stage.speed = SPEED; rushUi(false);
    save.cur = idx; save.stats.played++; lvStat(idx).p++; worryOn = false; persist();
    const base = lvDef(idx);
    const st = lvStat(idx), mercy = !save.best[idx] && st.l >= MERCY.losses ? MERCY.moves : 0;
    const bonus = (save.restored.cafe ? 2 : 0) + mercy;
    if (mercy) setTimeout(() => { if (runId === levelRunId) toast(L().mercy, 3000); }, 700);
    board = M.newBoard(base.col, base);
    for (let k = 0; k < 40 && M.allMoves(board).length < 8; k++) board = M.newBoard(base.col, base);
    const lv = resolveLevel(base, board);
    state = { idx, lv, moves: lv.m + bonus, total: lv.m + bonus, score: 0, got: lv.g.map(() => 0), shown: lv.g.map(() => 0), over: false, specials: 0, slimeHit: false };
    syncGoals();
    if (save.restored.bakery) {
      const cand = [];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; if (p && p.t >= 0 && !p.lock && !p.cd && !p.s) cand.push(p); }
      if (cand.length) cand[Math.floor(Math.random() * cand.length)].s = Math.random() < 0.5 ? 'row' : 'col';
    }
    // boosters bought before the level: ready specials on the board, and a hammer to use during it
    if (picks) {
      const put = (kind) => {
        const cand = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; if (p && p.t >= 0 && !p.lock && !p.cd && !p.s) cand.push(p); }
        if (cand.length) cand[Math.floor(Math.random() * cand.length)].s = kind;
      };
      if (picks.line) put(Math.random() < 0.5 ? 'row' : 'col');
      if (picks.bomb) put('bomb');
    }
    state.hammer = picks && picks.hammer ? 1 : 0; hammerMode = false;
    stage.skin = save.skin; $('boardwrap').className = 'boardwrap'; setTier(idx);
    stage.setBoard(board);
    sel = null; busy = true; clearHint();
    $('endOverlay').classList.remove('show'); $('levelOverlay').classList.remove('show'); $('pauseOverlay').classList.remove('show');
    $('lvl').innerHTML = L().level(idx + 1) + ' ' + diffBadge(idx);
    show('game'); renderHud(); renderGoals(); sfx.start();
    face($('mGame'), restOf($('mGame')));
    const ps = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = board[r][c]; if (!p) continue;
      stage.add(p, r, c, r - 9);
      ps.push(stage.fall(p, r, c * 35 + (7 - r) * 20));
    }
    Promise.all(ps).then(() => {
      if (runId !== levelRunId || !state || state.over) return;
      busy = false; armHint(); coachLevelStart();
    });
  }

  function renderHud() {
    if (state.rush) { $('boost_hammer').hidden = true; rushHud(); return; }
    $('moves').textContent = state.moves; $('score').textContent = state.score;
    $('movesBox').classList.toggle('low', state.moves <= 5 && !state.over);
    renderBoost();
    if (state.moves <= 3 && state.moves > 0 && !state.over) { if (!worryOn) { worryOn = true; face($('mGame'), 'mood1'); } } else if (worryOn && state.moves > 3) { worryOn = false; face($('mGame'), restOf($('mGame'))); }
    const t3 = Math.ceil(state.total * 0.3), t2 = Math.ceil(state.total * 0.12);
    const cur = state.moves >= t3 ? 3 : state.moves >= t2 ? 2 : 1;
    $('starRule').textContent = L().starRule(t3, t2);
    $('starRule').dataset.cur = cur;
  }
  function miniGem(c) {
    const w = document.createElement('span'); w.className = 'mini'; w.appendChild(stage.iconImg(c)); return w;
  }
  function renderGoals() {
    if (!state) return;
    if (state.rush) { rushGoals(); return; }
    const el = $('goals'); el.innerHTML = '';
    state.lv.g.forEach((g, i) => {
      const ch = document.createElement('span'); ch.className = 'chip'; ch.dataset.i = i;
      const left = leftOf(g, i);
      if (g.k === 'c') ch.appendChild(miniGem(g.c));
      else if (g.k === 's') ch.innerHTML = '<svg class="ic"><use href="#i-star"/></svg>';
      else { const w = document.createElement('span'); w.className = 'mini'; w.appendChild(stage.iconImg(g.k)); ch.appendChild(w); }
      const b = document.createElement('b'); b.textContent = chipText(g, left); ch.appendChild(b);
      if (!left) ch.classList.add('done');
      if (g.k === 's') ch.classList.add('wide');
      el.appendChild(ch);
    });
  }
  function leftOf(g, i) { return g.k === 's' ? Math.max(0, g.n - state.score) : Math.max(0, g.n - state.shown[i]); }
  function chipText(g, left) {
    if (!left) return '✓';
    return g.k === 's' ? Math.min(g.n, state.score) + '/' + g.n : String(left);
  }
  function chipEl(i) { return $('goals').querySelector('[data-i="' + i + '"]'); }
  function goalDone() { return state.lv.g.every((g, i) => (g.k === 's' ? state.score >= g.n : state.got[i] >= g.n)); }

  function flyTo(sprite, goalIdx, color) {
    const wr = $('boardwrap').getBoundingClientRect(), chip = chipEl(goalIdx);
    const done = () => { if (state && state.lv.g[goalIdx]) { state.shown[goalIdx] = Math.min(state.lv.g[goalIdx].n, state.got[goalIdx]); updateChip(goalIdx); } };
    if (!chip) { done(); return; }
    const cr = chip.getBoundingClientRect();
    const x0 = wr.left + PANEL_PAD + sprite.x, y0 = wr.top + PANEL_PAD + sprite.y;
    const x1 = cr.left + 16, y1 = cr.top + cr.height / 2;
    const d = document.createElement('div'); d.className = 'fly'; d.style.left = x0 + 'px'; d.style.top = y0 + 'px';
    d.style.background = typeof color === 'number' ? 'radial-gradient(circle at 35% 30%,#fff 0,' + F.PAL[color].hi + ' 30%,' + F.PAL[color].mid + ' 70%)' : 'radial-gradient(circle at 35% 30%,#fff 0,' + color + ' 60%)';
    document.body.appendChild(d);
    const a = d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + (x1 - x0) * 0.4 + 'px,' + (y1 - y0 - 70) + 'px) scale(1.2)', opacity: 1, offset: 0.4 }, { transform: 'translate(' + (x1 - x0) + 'px,' + (y1 - y0) + 'px) scale(.6)', opacity: 0.9 }], { duration: 620, easing: 'cubic-bezier(.4,0,.6,1)' });
    a.onfinish = () => { d.remove(); done(); };
    setTimeout(() => { if (d.isConnected) { d.remove(); done(); } }, 1200);
  }
  function updateChip(i) {
    const ch = chipEl(i); if (!ch) return;
    const g = state.lv.g[i], left = leftOf(g, i);
    ch.querySelector('b').textContent = chipText(g, left); ch.classList.toggle('done', !left);
    ch.classList.remove('pulse'); void ch.offsetWidth; ch.classList.add('pulse');
  }

  // tell the board which colours the level still needs, so homing pieces aim at them
  function syncGoals() {
    if (!board || !state) return;
    board.goalColors = state.lv.g.filter((g, i) => g.k === 'c' && state.got[i] < g.n).map((g) => g.c);
    board.goalObst = state.lv.g.some((g, i) => (g.k === 'blk' || g.k === 'lock') && state.got[i] < g.n);
    board.goalJelly = state.lv.g.some((g, i) => g.k === 'jelly' && state.got[i] < g.n);
    board.goalSlime = state.lv.g.some((g, i) => g.k === 'slime' && state.got[i] < g.n);
    board.goalChoc = state.lv.g.some((g, i) => g.k === 'choc' && state.got[i] < g.n);
    const ii = state.lv.g.findIndex((g) => g.k === 'item');
    if (ii >= 0) board.itemsLeft = Math.max(0, state.lv.g[ii].n - state.got[ii] - M.countItems(board));
    board.avoid = RIG && state.moves <= 3 && !state.over && goalProgress() >= 0.8 && board.goalColors.length ? { colors: board.goalColors, p: RIG } : null;
  }

  /* ---------------- hint ---------------- */
  function clearHint() { clearTimeout(hintT); if (hintCells.length) { stage.setHint(hintCells, false); hintCells = []; } }
  function armHint() { renderBoost();
    clearHint();
    hintT = setTimeout(() => {
      if (busy || !state || state.over || coach) return;
      const mv = M.allMoves(board); if (!mv.length) return;
      const m = mv[Math.floor(Math.random() * mv.length)];
      hintCells = [board[m[0]][m[1]], board[m[2]][m[3]]]; stage.setHint(hintCells, true);
    }, state && state.rush ? 2500 : 4000);
  }

  /* ---------------- input ---------------- */
  let drag = null;
  function cellAt(e) {
    const r = $('hit').getBoundingClientRect();
    const x = e.clientX - r.left - PANEL_PAD, y = e.clientY - r.top - PANEL_PAD;
    const c = Math.floor(x / cellPx), rr = Math.floor(y / cellPx);
    return rr >= 0 && rr < 8 && c >= 0 && c < 8 ? [rr, c] : null;
  }
  function unsel() { if (sel) { stage.setSel(board[sel[0]][sel[1]], false); sel = null; } }
  $('hit').addEventListener('pointerdown', (e) => {
    ensureAudio();
    if (busy || !state || state.over) return;
    const cell = cellAt(e); if (!cell) return;
    const pc = board[cell[0]][cell[1]];
    if (!pc) return;
    if (hammerMode) { if (pc.item) return; hammerMode = false; useHammer(cell[0], cell[1]); return; }
    if (coach && !coachCellOk(cell[0], cell[1])) { coachNudge(); return; }
    if (pc.blk > 0 || pc.lock > 0) { if (sel) unsel(); stage.wiggle(pc); return; }
    clearHint();
    try { $('hit').setPointerCapture(e.pointerId); } catch (x) {}
    if (sel && Math.abs(sel[0] - cell[0]) + Math.abs(sel[1] - cell[1]) === 1) {
      const a = sel; unsel(); drag = null; trySwap(a[0], a[1], cell[0], cell[1]); return;
    }
    if (sel && sel[0] === cell[0] && sel[1] === cell[1]) { unsel(); drag = null; return; }
    unsel(); sel = cell; stage.setSel(board[cell[0]][cell[1]], true);
    drag = { x: e.clientX, y: e.clientY, cell };
  });
  $('hit').addEventListener('pointermove', (e) => {
    if (!drag || busy) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cellPx * 0.4) return;
    const [r, c] = drag.cell;
    const [r2, c2] = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
    drag = null; unsel();
    if (r2 < 0 || r2 > 7 || c2 < 0 || c2 > 7) { armHint(); return; }
    trySwap(r, c, r2, c2);
  });
  const endDrag = () => { drag = null; };
  $('hit').addEventListener('pointerup', () => {
    // a plain tap on a special piece sets it off by itself
    const d = drag; drag = null;
    if (!d || busy || !state || state.over) return;
    const [r, c] = d.cell, p = board[r][c];
    if (p && p.s) { unsel(); tapFire(r, c); }
  });
  $('hit').addEventListener('pointercancel', endDrag);

  /* ---------------- coach: first-time hands-on tutorial ----------------
     Dims the screen except a "hole", shows a hand and a short line. A move step lets only the shown move through;
     an info step waits for a tap anywhere. Each lesson is shown once (save.tut). */
  let coach = null;
  const coachQ = [];
  function tut() { return save.tut || (save.tut = {}); }
  function coachEl(cls, parent) { const d = document.createElement('div'); d.className = cls; (parent || document.body).appendChild(d); return d; }
  function cellRect(cells) {
    const h = $('hit').getBoundingClientRect();
    let r0 = 9, r1 = -1, c0 = 9, c1 = -1;
    cells.forEach(([r, c]) => { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); });
    const p = 3;
    return { left: h.left + PANEL_PAD + c0 * cellPx - p, top: h.top + PANEL_PAD + r0 * cellPx - p, right: h.left + PANEL_PAD + (c1 + 1) * cellPx + p, bottom: h.top + PANEL_PAD + (r1 + 1) * cellPx + p };
  }
  function cellMid(r, c) { const h = $('hit').getBoundingClientRect(); return [h.left + PANEL_PAD + (c + 0.5) * cellPx, h.top + PANEL_PAD + (r + 0.5) * cellPx]; }
  function elRect(el) { const b = el.getBoundingClientRect(), p = 6; return { left: b.left - p, top: b.top - p, right: b.right + p, bottom: b.bottom + p }; }
  // o: { rect() -> box, text, move:[r1,c1,r2,c2], tap:[r,c], info:true, soft:true, btn, hand:'drag'|'tap'|null, from, to, done() }
  function coachShow(o) {
    coachEnd(true);
    clearHint();
    const root = coachEl('coach'); root.dir = save.lang === 'ar' ? 'rtl' : 'ltr';
    const dims = [0, 1, 2, 3].map(() => coachEl('cdim', root));
    const ring = coachEl('cring', root);
    const tip = coachEl('ctip', root); tip.textContent = o.text;
    if (o.btn) { const b = document.createElement('button'); b.className = 'btn main cgo'; b.textContent = o.btn; tip.appendChild(b); }
    let hand = null;
    if (o.hand) { hand = coachEl('chand', root); const s = document.createElement('span'); s.textContent = '👆'; hand.appendChild(s); s.className = o.hand === 'drag' ? 'drag' : 'tap'; }
    coach = Object.assign({}, o, { root, dims, ring, tip, handEl: hand, t0: performance.now() });
    const blockTap = (e) => { e.preventDefault(); e.stopPropagation(); if (coach && coach.info) { if (performance.now() - coach.t0 > 450) coachNext(); } else if (coach && coach.soft) coachEnd(); else coachNudge(); };
    dims.forEach((d) => d.addEventListener('pointerdown', blockTap));
    if (o.info) { const catcher = coachEl('ccatch', root); catcher.addEventListener('pointerdown', blockTap); }
    coachPlace();
    const loop = () => { if (!coach || coach.root !== root) return; coachPlace(); coach.raf = requestAnimationFrame(loop); };
    coach.raf = requestAnimationFrame(loop);
    if (o.sound !== false) sfx.make();
    return true;
  }
  function coachPlace() {
    const c = coach; if (!c) return;
    const R = c.rect(); if (!R) return;
    const W = window.innerWidth, H = window.innerHeight;
    const set = (el, l, t, w, h) => { el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.width = Math.max(0, w) + 'px'; el.style.height = Math.max(0, h) + 'px'; };
    set(c.dims[0], 0, 0, W, R.top);
    set(c.dims[1], 0, R.bottom, W, H - R.bottom);
    set(c.dims[2], 0, R.top, R.left, R.bottom - R.top);
    set(c.dims[3], R.right, R.top, W - R.right, R.bottom - R.top);
    set(c.ring, R.left, R.top, R.right - R.left, R.bottom - R.top);
    const mid = (R.top + R.bottom) / 2;
    if (mid > H * 0.5) { c.tip.style.top = ''; c.tip.style.bottom = Math.max(8, H - R.top + 14) + 'px'; }
    else { c.tip.style.bottom = ''; c.tip.style.top = Math.min(H - 120, R.bottom + 14) + 'px'; }
    if (c.handEl) {
      let a, b;
      if (c.from) { a = cellMid(c.from[0], c.from[1]); b = cellMid(c.to[0], c.to[1]); }
      else { a = b = [(R.left + R.right) / 2, (R.top + R.bottom) / 2 + 6]; }
      c.handEl.style.left = a[0] + 'px'; c.handEl.style.top = a[1] + 'px';
      c.handEl.style.setProperty('--dx', b[0] - a[0] + 'px'); c.handEl.style.setProperty('--dy', b[1] - a[1] + 'px');
    }
  }
  function coachEnd(quiet) {
    if (!coach) return;
    cancelAnimationFrame(coach.raf); coach.root.remove();
    coach = null;
    if (quiet !== true) coachQ.length = 0;
  }
  function coachNext() { const done = coach && coach.done; coachEnd(true); if (done) done(); coachRun(); }
  function coachRun() { while (!coach && coachQ.length) coachQ.shift()(); if (!coach && state && !state.over && !busy) armHint(); }
  function coachNudge() {
    if (!coach) return;
    sfx.bad && sfx.bad();
    coach.tip.classList.remove('nudge'); void coach.tip.offsetWidth; coach.tip.classList.add('nudge');
  }
  // a guided move step lets only its own cells, its own swap and its own tap through
  function coachCellOk(r, c) {
    if (!coach) return true;
    if (coach.move) return (r === coach.move[0] && c === coach.move[1]) || (r === coach.move[2] && c === coach.move[3]);
    if (coach.tap) return Math.abs(r - coach.tap[0]) + Math.abs(c - coach.tap[1]) <= 1;
    return false;
  }
  function coachSwapOk(r1, c1, r2, c2) {
    if (!coach) return true;
    if (coach.move) { const m = coach.move; return (r1 === m[0] && c1 === m[1] && r2 === m[2] && c2 === m[3]) || (r1 === m[2] && c1 === m[3] && r2 === m[0] && c2 === m[1]); }
    if (coach.tap) return (r1 === coach.tap[0] && c1 === coach.tap[1]) || (r2 === coach.tap[0] && c2 === coach.tap[1]);
    return false;
  }
  function coachTapOk(r, c) { return !coach || (coach.tap && r === coach.tap[0] && c === coach.tap[1]); }
  function coachMoved() { if (coach && (coach.move || coach.tap)) { const d = coach.done; coachEnd(true); if (d) d(); } }

  // cells that a swap would line up (empty if none)
  function matchCells(r1, c1, r2, c2) {
    const A = board[r1][c1], B = board[r2][c2]; if (!A || !B || A.t < 0 || B.t < 0) return [];
    board[r1][c1] = B; board[r2][c2] = A;
    const out = [];
    const t = (r, c) => (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] && board[r][c].t >= 0 && !(board[r][c].blk > 0) ? board[r][c].t : -9);
    [[r1, c1], [r2, c2]].forEach(([r, c]) => {
      const k = t(r, c); if (k < 0) return;
      let a = c, b = c; while (t(r, a - 1) === k) a--; while (t(r, b + 1) === k) b++;
      if (b - a >= 2) for (let x = a; x <= b; x++) out.push([r, x]);
      a = r; b = r; while (t(a - 1, c) === k) a--; while (t(b + 1, c) === k) b++;
      if (b - a >= 2) for (let y = a; y <= b; y++) out.push([y, c]);
    });
    board[r1][c1] = A; board[r2][c2] = B;
    return out;
  }

  function coachBasic() {
    if (tut().basic || !state || state.idx !== 0) return false;
    let best = null;
    M.allMoves(board).forEach((m) => {
      const cells = matchCells(m[0], m[1], m[2], m[3]); if (!cells.length) return;
      const mid = Math.abs(m[0] - 4.5) + Math.abs(m[1] - 3.5) * 0.5;
      const score = cells.length * 10 + mid; // a plain line of 3 near the middle
      if (!best || score < best.score) best = { m, cells, score };
    });
    if (!best) return false;
    const [r1, c1, r2, c2] = best.m;
    const inRun = (r, c) => best.cells.some(([a, b]) => a === r && b === c);
    // the hand drags the piece that slides into the line
    const from = inRun(r2, c2) ? [r1, c1] : [r2, c2], to = inRun(r2, c2) ? [r2, c2] : [r1, c1];
    const cells = best.cells.concat([from]);
    return coachShow({
      rect: () => cellRect(cells), text: L().tutSwipe, move: best.m, hand: 'drag', from, to,
      done: () => { coach_goalNext = true; }
    });
  }
  let coach_goalNext = false;
  function coachGoal() {
    if (!coach_goalNext) return false;
    coach_goalNext = false;
    return coachShow({
      rect: () => elRect(document.querySelector('#game .hud')), text: L().tutGoal, info: true, btn: L().tutGo,
      done: () => { tut().basic = 1; persist(); }
    });
  }
  const SP_KIND = { row: 'rocket', col: 'rocket', bomb: 'bomb', rainbow: 'rainbow', plane: 'plane' };
  function coachSpecial() {
    if (!state || state.over || (state.idx === 0 && !tut().basic)) return false;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = board[r][c]; if (!p || !p.s || p.lock > 0) continue;
      const k = SP_KIND[p.s]; if (!k || tut()['sp_' + k]) continue;
      tut()['sp_' + k] = 1; persist();
      return coachShow({ rect: () => cellRect([[r, c]]), text: L()['tut_' + k], tap: [r, c], hand: 'tap' });
    }
    return false;
  }
  function featureCell(tip) {
    const test = {
      jelly: (p, r, c) => board.jelly && board.jelly[r][c] > 0, blk: (p) => p && p.t === -2, lock: (p) => p && p.lock > 0,
      slime: (p) => p && p.slime, item: (p) => p && p.item, cd: (p) => p && p.cd > 0, choc: (p) => p && p.choc,
      belt: (p, r, c) => (board.belt || []).some((x) => x[0] === r && x[1] === c), portal: (p, r, c) => (board.portals || []).some((x) => x[0] === r && x[1] === c)
    }[tip];
    if (!test) return null;
    let best = null;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      if (!test(board[r][c], r, c)) continue;
      const d = Math.abs(r - 3.5) + Math.abs(c - 3.5);
      if (!best || d < best.d) best = { r, c, d };
    }
    return best;
  }
  function coachTip() {
    const tip = state && state.lv.tip; if (!tip) return false;
    save.tips = save.tips || {};
    if (save.tips[tip] || !L()['tip_' + tip]) return false;
    save.tips[tip] = 1; persist();
    const f = featureCell(tip);
    const rect = f ? () => cellRect([[f.r, f.c]]) : () => elRect($('boardwrap'));
    return coachShow({ rect, text: L()['tip_' + tip], info: true, btn: L().tutOk, hand: f ? 'tap' : null });
  }
  function coachLevelStart() {
    coachQ.length = 0;
    coachQ.push(coachBasic, coachTip, coachSpecial);
    coachRun();
  }
  function coachAfterTurn() {
    coachQ.push(coachGoal, coachSpecial);
    coachRun();
  }
  function coachCity(tries) {
    if (!$('city').classList.contains('on') || coach) return;
    if (document.querySelector('.overlay.show')) { if ((tries || 0) < 20) setTimeout(() => coachCity((tries || 0) + 1), 900); return; }
    const t = L();
    if (!tut().city && !earned()) {
      tut().city = 1; persist();
      coachShow({ rect: () => elRect($('btnPlay')), text: t.tutPlay, soft: true, hand: 'tap' });
      return;
    }
    const can = $('plTask').classList.contains('can') && !$('plTask').hidden ? $('plTask') : null;
    if (can && !tut().build) {
      tut().build = 1; persist();
      coachShow({ rect: () => elRect(can), text: t.tutTask, soft: true, hand: 'tap' });
      return;
    }
    if (rushOpen() && !tut().rush) {
      tut().rush = 1; persist();
      coachShow({ rect: () => elRect($('btnRush')), text: t.tutRush, soft: true, hand: 'tap' });
    }
  }

  /* ---------------- core turn ---------------- */
  async function trySwap(r1, c1, r2, c2) {
    if (busy || state.over || state.timeUp) return;
    const A = board[r1][c1], B = board[r2][c2];
    if (!M.canSwap(A, B)) { if (A) stage.wiggle(A); if (B) stage.wiggle(B); return; }
    if (coach && !coachSwapOk(r1, c1, r2, c2)) { coachNudge(); return; }
    busy = true; clearHint();
    sfx.swap();
    await Promise.all([stage.moveTo(A, r2, c2, 105), stage.moveTo(B, r1, c1, 105)]);
    board[r1][c1] = B; board[r2][c2] = A;
    syncGoals();
    const combo = M.comboSwap(board, [r1, c1], [r2, c2]);
    const info = combo || M.resolveStep(board, [[r1, c1], [r2, c2]]);
    if (!info) {
      sfx.bad();
      board[r1][c1] = A; board[r2][c2] = B;
      await Promise.all([stage.moveTo(A, r1, c1, 105), stage.moveTo(B, r2, c2, 105)]);
      stage.wiggle(A); stage.wiggle(B); face($('mGame'), 'wink', 900);
      busy = false; armHint();
      if (++badRun >= 2) { clearTimeout(hintT); hintT = setTimeout(() => { if (!busy && state && !state.over) { const mv = M.allMoves(board); if (mv.length) { const m = mv[Math.floor(Math.random() * mv.length)]; hintCells = [board[m[0]][m[1]], board[m[2]][m[3]]]; stage.setHint(hintCells, true); } } }, 300); }
      return;
    }
    badRun = 0; state.moves--; state.slimeHit = false; state.chocHit = false; if (state.rush) rushMoved(); renderHud(); coachMoved();
    await cascade(info);
    await afterTurn();
  }

  function renderBoost() {
    const t = L(), bal = coins(); renderCoins();
    [['bMoves', 'moves'], ['bShuffle', 'shuffle'], ['bPower', 'power']].forEach(([k, id]) => {
      const el = $('boost_' + id);
      el.innerHTML = t[k] + '<small>' + BOOST[id] + ' 🪙</small>';
      el.disabled = !state || state.over || busy || bal < BOOST[id];
    });
    const hb = $('boost_hammer');
    hb.hidden = !state || state.rush || !(state.hammer > 0);
    hb.innerHTML = '🔨 ' + t.pre_hammer + '<small>×' + (state ? state.hammer || 0 : 0) + '</small>';
    hb.disabled = !state || state.over || busy; hb.classList.toggle('on', hammerMode);
  }
  async function useBoost(id) {
    if (!state || state.over || busy) return;
    if (coins() < BOOST[id]) { toast(L().noCoins, 3000); return; }
    busy = true; clearHint(); unsel();
    let shuffled = true;
    if (id === 'shuffle') shuffled = M.shuffle(board);
    if (!shuffled) { busy = false; toast(L().noShuffle); armHint(); return; }
    save.coins = coins() - BOOST[id]; persist(); renderCoins();
    sfx.make();
    if (id === 'moves') { state.moves += 5; state.total += 5; renderHud(); face($('mGame'), 'happy', 1200); hop($('mGame')); }
    if (id === 'shuffle') {
      const ps = [];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; const s = stage.get(p); if (s && (s.r !== r || s.c !== c)) ps.push(stage.moveTo(p, r, c, 380)); }
      await Promise.all(ps);
    }
    if (id === 'power') {
      const cand = [];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; if (p && !p.s && p.t >= 0 && !p.lock) cand.push(p); }
      if (cand.length) { const p = cand[Math.floor(Math.random() * cand.length)]; p.s = ['row', 'col', 'bomb', 'plane'][Math.floor(Math.random() * 4)]; stage.morph(p, p.s); }
    }
    busy = false; renderHud(); armHint();
  }
  ['moves', 'shuffle', 'power'].forEach((id) => $('boost_' + id).addEventListener('click', () => useBoost(id)));

  /* ---------------- hammer: smash one piece (or knock a layer off an obstacle) without using a move ---------------- */
  let hammerMode = false;
  $('boost_hammer').addEventListener('click', () => {
    if (!state || state.over || busy || !(state.hammer > 0)) return;
    hammerMode = !hammerMode; clearHint(); unsel();
    if (hammerMode) toast(L().hammerTip, 2600); else armHint();
    renderBoost();
  });
  async function useHammer(r, c) {
    busy = true; clearHint(); unsel(); syncGoals();
    state.hammer = Math.max(0, state.hammer - 1); renderBoost();
    sfx.make(); stage.shake(stage.cell * 0.12, 0.25);
    const fx = { activated: [], type: 'fire', consumeCarry: true };
    await cascade({ clear: M.expand(board, new Set([M.key(r, c)]), fx), creates: [], fx });
    if (!state || state.over) return;
    state.lv.g.forEach((g, i) => updateChip(i));
    if (goalDone()) { await finale(); return; }
    if (!M.hasMoves(board) && M.shuffle(board)) {
      toast(L().shuffle);
      const ps = [];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const p = board[y][x]; const s = stage.get(p); if (s && (s.r !== y || s.c !== x)) ps.push(stage.moveTo(p, y, x, 380)); }
      await Promise.all(ps);
    }
    busy = false; renderHud(); armHint();
  }

  /* ---------------- lives: 5, one lost per lost level, one back every 2 minutes ---------------- */
  const LIVES_MAX = 5, LIFE_MS = 120000, LIFE_REFILL = 30;
  const freeLeft = (k) => Math.max(0, ((save.free || {})[k] || 0) - Date.now());
  const mmss = (ms) => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function lives() {
    const now = Date.now();
    if (freeLeft('lives')) { save.lives = LIVES_MAX; save.livesT = now; return LIVES_MAX; }
    if (typeof save.lives !== 'number') { save.lives = LIVES_MAX; save.livesT = now; }
    if (save.lives >= LIVES_MAX) { save.lives = LIVES_MAX; save.livesT = now; return save.lives; }
    const n = Math.floor((now - (save.livesT || now)) / LIFE_MS);
    if (n > 0) { save.lives = Math.min(LIVES_MAX, save.lives + n); save.livesT = save.lives >= LIVES_MAX ? now : save.livesT + n * LIFE_MS; persist(); }
    return save.lives;
  }
  function lifeWait() {
    const s = Math.ceil(Math.max(0, LIFE_MS - (Date.now() - save.livesT)) / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function loseLife() { if (freeLeft('lives')) return; if (lives() >= LIVES_MAX) save.livesT = Date.now(); save.lives = Math.max(0, save.lives - 1); persist(); renderLives(); }
  function giveLife() { save.lives = Math.min(LIVES_MAX, lives() + 1); persist(); renderLives(); }
  function renderLives() {
    const n = lives();
    const fl = freeLeft('lives');
    $('livesN').textContent = fl ? '∞' : n; $('livesT').textContent = fl ? mmss(fl) : n >= LIVES_MAX ? '' : lifeWait();
    if ($('preOverlay').classList.contains('show') && (freeLeft('bomb') || freeLeft('line') || prePickFree)) renderPre();
    if ($('livesOverlay').classList.contains('show')) {
      if (n > 0) { $('livesOverlay').classList.remove('show'); toast(L().lifeBack, 2600); }
      else $('lvNext').textContent = L().livesNext(lifeWait());
    }
  }
  setInterval(renderLives, 1000);
  function openLives() {
    const t = L();
    $('lvTitle').textContent = t.livesNone; $('lvHow').textContent = t.livesHow;
    $('lvNext').textContent = t.livesNext(lifeWait());
    $('lvRefill').textContent = t.livesRefill(LIFE_REFILL); $('lvWait').textContent = t.livesWait;
    $('livesOverlay').classList.add('show');
  }
  $('lvRefill').addEventListener('click', () => {
    if (coins() < LIFE_REFILL) { toast(L().noCoins, 3000); return; }
    save.coins = coins() - LIFE_REFILL; save.lives = LIVES_MAX; save.livesT = Date.now(); persist(); renderCoins();
    $('livesOverlay').classList.remove('show'); renderLives(); sfx.make(); toast(L().livesFull);
  });
  $('lvWait').addEventListener('click', () => $('livesOverlay').classList.remove('show'));
  $('livesPill').addEventListener('click', () => { const t = L(); toast(lives() >= LIVES_MAX ? t.livesFull : t.livesNext(lifeWait()), 2600); });

  /* ---------------- before a level: optional boosters bought with coins ---------------- */
  const PRE = { line: 15, bomb: 20, hammer: 15 }, PRE_ICON = { line: '↔️', bomb: '💣', hammer: '🔨' };
  var prePickFree = false; let preIdx = 0, prePick = {}; // prePick[k]: 'free' | 'inv' (from stock) | 'coin' (bought now)
  const preCost = () => Object.keys(prePick).reduce((a, k) => a + (prePick[k] === 'coin' ? PRE[k] : 0), 0);
  function playLevel(idx) {
    ensureAudio();
    if (lives() <= 0) { openLives(); return; }
    if (idx < 5) { startLevel(idx); return; } // the first levels start straight away, while players learn
    preIdx = idx; prePick = {};
    // what was picked last time stays picked: from the stock while it lasts, then bought with coins (the price shows on the start button)
    Object.keys(PRE).forEach((k) => { if (freeLeft(k)) prePick[k] = 'free'; else if (save.prePick[k] && save.inv[k] > 0) prePick[k] = 'inv'; else if (save.prePick[k] && coins() >= preCost() + PRE[k]) prePick[k] = 'coin'; });
    renderPre();
    $('endOverlay').classList.remove('show'); $('preOverlay').classList.add('show');
  }
  function renderPre() {
    const t = L();
    $('preTitle').textContent = t.level(preIdx + 1); $('preSub').textContent = t.preSub; $('preBack').textContent = t.back; $('preKeep').textContent = t.preKeep;
    prePickFree = false;
    Object.keys(PRE).forEach((k) => {
      const b = $('pre_' + k), fl = freeLeft(k), n = save.inv[k] || 0;
      if (fl) { prePick[k] = 'free'; prePickFree = true; } else if (prePick[k] === 'free') prePick[k] = false;
      const left = n - (prePick[k] === 'inv' ? 1 : 0);
      const sub = fl ? t.preFree(mmss(fl)) : prePick[k] === 'inv' || n > 0 ? t.preHave(left) : PRE[k] + ' 🪙';
      b.innerHTML = '<span class="pi">' + PRE_ICON[k] + (n > 0 && !fl ? '<i class="cnt">' + n + '</i>' : '') + '</span>' + t['pre_' + k] + '<small>' + sub + '</small>';
      b.classList.toggle('on', !!prePick[k]); b.classList.toggle('free', !!fl);
    });
    const cost = preCost(), icons = Object.keys(PRE).filter((k) => prePick[k]).map((k) => PRE_ICON[k]).join('');
    $('preStart').textContent = t.preStart + (icons ? ' ' + icons : '') + (cost ? ' · ' + cost + ' 🪙' : '');
  }
  Object.keys(PRE).forEach((k) => $('pre_' + k).addEventListener('click', () => {
    if (prePick[k] === 'free') return;
    if (prePick[k]) { save.prePick[k] = false; prePick[k] = false; }
    else if (save.inv[k] > 0) { prePick[k] = 'inv'; save.prePick[k] = true; }
    else if (coins() < preCost() + PRE[k]) { toast(L().noCoins, 3000); return; }
    else { prePick[k] = 'coin'; save.prePick[k] = true; }
    persist(); sfx.click && sfx.click(); renderPre();
  }));
  $('preStart').addEventListener('click', () => {
    const cost = preCost();
    if (coins() < cost) { toast(L().noCoins, 3000); return; }
    if (cost) save.coins = coins() - cost;
    const picks = {};
    Object.keys(PRE).forEach((k) => {
      if (!prePick[k]) return;
      if (prePick[k] === 'inv') { if (!(save.inv[k] > 0)) return; save.inv[k]--; }
      picks[k] = true;
    });
    persist(); renderCoins();
    $('preOverlay').classList.remove('show');
    startLevel(preIdx, picks);
  });
  $('preBack').addEventListener('click', () => {
    $('preOverlay').classList.remove('show');
    if (!$('city').classList.contains('on') && (!state || state.over)) { persist(); stage.flush(); busy = true; renderCity(); show('city'); }
  });

  async function tapFire(r, c) {
    if (busy || state.over || state.timeUp) return;
    if (coach && !coachTapOk(r, c)) { coachNudge(); return; }
    coachMoved();
    busy = true; clearHint(); syncGoals();
    state.moves--; state.slimeHit = false; state.chocHit = false; if (state.rush) rushMoved(); renderHud();
    await cascade(M.fireSpecial(board, r, c));
    await afterTurn();
  }

  /* watchdog: a turn that hangs (the board stops mid-fall and takes no moves) is one where the game still
     says busy but nothing at all is animating or waiting. Only after 5 s of that, redraw the board from the
     game state and hand control back. A normal turn always has an animation or timer pending. */
  let idleSince = 0;
  setInterval(() => {
    const stuck = state && !state.over && !state.ending && !state.timeUp && busy && !coach && document.visibilityState === 'visible' &&
      $('game').classList.contains('on') && !stage.anims.length && !stage.timers.length && (state.rush || !goalDone());
    if (!stuck) { idleSince = 0; return; }
    const now = performance.now();
    if (!idleSince) { idleSince = now; return; }
    if (now - idleSince < 5000) return;
    idleSince = 0;
    try {
      stage.reset();
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; if (p) stage.add(p, r, c); }
      dropAll(M.gravity(board, state.lv.col));
    } catch (e) {}
    busy = false; renderHud(); armHint();
  }, 500);

  async function cascade(info) {
    let chain = 1;
    while (info) {
      await clearStep(info, chain);
      await settle();
      chain++;
      syncGoals();
      info = M.resolveStep(board, null);
    }
    if (chain - 1 >= 3) mission('combo');
    if (state.rush && chain > 2) rushHeat(0.04 * (chain - 2));
  }

  // pieces fall and refill; collectibles that reach the bottom leave (which may let more pieces fall)
  async function settle() {
    for (let g = 0; g < 20; g++) {
      syncGoals();
      await dropAll(M.gravity(board, state.lv.col));
      const out = M.collectItems(board);
      if (!out.length) break;
      await collectAnim(out);
    }
  }

  async function collectAnim(out) {
    const gi = state.lv.g.findIndex((g) => g.k === 'item');
    sfx.make();
    const ps = out.map((o, i) => {
      const s = stage.get(o.piece);
      if (s && gi >= 0) { state.got[gi]++; const sp = { x: s.x, y: s.y }; stage.after(i * 90, () => flyTo(sp, gi, '#ff3f5f')); }
      state.score += 60;
      return stage.pop(o.piece, i * 90);
    });
    renderHud();
    face($('mGame'), 'excited', 1000);
    await Promise.all(ps);
  }

  function dropAll(mv) {
    const ps = [];
    mv.forEach((m) => {
      if (m.tp) { ps.push(portalDrop(m)); return; }
      if (m.isNew && m.appear) { stage.add(m.piece, m.to, m.c, m.to); ps.push(stage.appear(m.piece, m.c * 22)); return; }
      if (m.isNew) stage.add(m.piece, m.to, m.c, m.from);
      ps.push(stage.fall(m.piece, m.to, m.c * 22 + (m.isNew ? 40 : 0)));
    });
    return Promise.all(ps);
  }

  // a piece slips down into a portal, then drops out of its partner and falls into place
  function portalDrop(m) {
    const [r1, c1, r2, c2] = m.tp;
    let s = stage.get(m.piece);
    if (!s) s = stage.add(m.piece, r2 - 1, c2, r2 - 1);
    const into = (r1 + 1) * stage.cell, outY = r2 * stage.cell - stage.cell * 0.3;
    s.busy = true; s.z = 0;
    return stage.tween(s, { y: into, sx: 0.3, sy: 0.3, a: 0.2 }, 160, 'inQuad', m.c * 22).then(() => {
      s.x = (c2 + 0.5) * stage.cell; s.y = outY; s.c = c2;
      return stage.tween(s, { sx: 1, sy: 1, a: 1 }, 120, 'outQuad');
    }).then(() => stage.fall(m.piece, m.to));
  }
  const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

  async function clearStep(info, chain, opts) {
    opts = opts || {};
    const fx = info.fx || { activated: [], type: 'match' };
    const plan = M.planClear(board, info);
    const cells = [...info.clear].map((k) => M.unkey(k));
    const entries = cells.map(([r, c]) => ({ r, c, p: board[r][c] })).filter((x) => x.p);
    const type = fx.type;
    const center = fx.center || (cells.length ? cells[Math.floor(cells.length / 2)] : [4, 4]);
    let pre = 0;

    // rainbow + special: turn that colour into specials first
    if ((type === 'rainbowspecial' || type === 'multi') && fx.convert && fx.convert.length) {
      const cc = stage.center(center[0], center[1]);
      fx.convert.forEach((v, i) => {
        const p = board[v.r][v.c]; if (!p) return;
        stage.after(i * 45, () => { stage.morph(p, v.s); const [x, y] = stage.center(v.r, v.c); stage.lightning(cc[0], cc[1], x, y, '#fff6a0'); });
      });
      sfx.zap(); pre = fx.convert.length * 45 + 420;
    }
    if (type === 'rainbow') {
      const cc = stage.center(center[0], center[1]);
      fx.targets.forEach(([r, c], i) => { const [x, y] = stage.center(r, c); stage.lightning(cc[0], cc[1], x, y, F.RAINBOW[i % 5], i * 35); });
      sfx.zap(); pre = fx.targets.length * 35 + 120;
    }
    if (type === 'rainbowrainbow') { stage.flash('#ffffff', 0.9, 0.7); sfx.zap(); pre = 160; }
    if (pre) await sleep(pre);

    // delays per cleared piece
    const acts = fx.activated || [];
    const tg = type === 'rainbow' ? new Map(fx.targets.map((t, i) => [t[0] * 8 + t[1], i])) : null;
    entries.forEach((it) => {
      let d = 0;
      if (acts.length) {
        d = Infinity;
        acts.forEach((a) => {
          if (a.s === 'rainbow') {
            const i = (a.targets || []).findIndex((t) => t[0] === it.r && t[1] === it.c);
            if (i >= 0) d = Math.min(d, a.depth * 130 + 180 + i * 28);
            else if (it.r === a.r && it.c === a.c) d = Math.min(d, a.depth * 130 + 60);
            return;
          }
          if (a.s === 'rockets') {
            const i = (a.targets || []).findIndex((t) => t[0] === it.r && t[1] === it.c);
            if (i >= 0) d = Math.min(d, 520 + i * 130);
            else d = Math.min(d, 0);
            return;
          }
          if (a.s === 'plane') {
            if (a.tr === undefined) return;
            const dt = near([it.r, it.c], [a.tr, a.tc]);
            if (dt <= 1) d = Math.min(d, a.depth * 130 + (a.extra || 0) + 500);
            else if (it.r === a.r && it.c === a.c) d = Math.min(d, a.depth * 130);
            return;
          }
          d = Math.min(d, a.depth * 130 + (a.extra || 0) + near([it.r, it.c], [a.r, a.c]) * 22);
        });
        if (!isFinite(d)) d = 0;
      }
      if (type === 'rainbowrainbow') d = near([it.r, it.c], center) * 40;
      if (tg && tg.has(it.r * 8 + it.c)) d = 0;
      it.d = d;
    });
    // blocks broken by a neighbouring match are removed too, though they were not in the clear set
    const inClear = new Set(entries.map((x) => M.key(x.r, x.c)));
    plan.remove.forEach((k) => {
      if (inClear.has(k)) return;
      const [r, c] = M.unkey(k); const h = plan.hits.get(k);
      const src = h ? entries.find((x) => M.key(x.r, x.c) === h.src) : null;
      if (board[r][c]) entries.push({ r, c, p: board[r][c], d: (src ? src.d || 0 : 0) + 110 });
    });
    const items = entries.filter((it) => plan.remove.has(M.key(it.r, it.c)));

    // effects for activated specials
    let boom = false;
    acts.forEach((a) => {
      const delay = a.depth * 130 + (a.extra || 0), [x, y] = stage.center(a.r, a.c);
      const col = a.s === 'row' || a.s === 'col' ? '#fff3b0' : '#ffd27a';
      if (a.s === 'row' || a.s === 'col' || a.s === 'cross' || a.s === 'bigcross') sfx.whoosh();
      if (a.s === 'bomb' || a.s === 'megabomb') sfx.boom();
      if (a.s === 'plane' || a.s === 'rockets') sfx.plane();
      if (a.s === 'row') { stage.beam('h', a.r, a.c, '#ffe27a', delay); }
      else if (a.s === 'col') { stage.beam('v', a.c, a.r, '#8fd8ff', delay); }
      else if (a.s === 'bomb') { stage.ring(x, y, stage.cell * 0.3, stage.cell * 2.6, col, 0.5, 9, delay); stage.ring(x, y, stage.cell * 0.2, stage.cell * 1.6, '#fff', 0.4, 5, delay + 40); stage.sparks(x, y, 18, 1.4); boom = true; }
      else if (a.s === 'plane') { if (a.tr !== undefined) { const [tx, ty] = stage.center(a.tr, a.tc); stage.plane(x, y, tx, ty, delay); } }
      else if (a.s === 'rainbow') { (a.targets || []).forEach(([tr, tc], i) => { const [tx, ty] = stage.center(tr, tc); stage.lightning(x, y, tx, ty, F.RAINBOW[i % 5], delay + 60 + i * 28); }); stage.ring(x, y, stage.cell * 0.3, stage.cell * 2.2, '#ffffff', 0.45, 6, delay); sfx.zap(); }
      else if (a.s === 'rockets') { (a.targets || []).forEach(([tr, tc], k) => { const [tx, ty] = stage.center(tr, tc); stage.plane(x, y, tx, ty, delay + k * 130, 'rocket'); }); stage.ring(x, y, stage.cell * 0.3, stage.cell * 1.8, '#ffe27a', 0.4, 7, delay); sfx.zap(); }
      else if (a.s === 'cross') { stage.beam('h', a.r, a.c, '#ffe27a', delay, 1.2); stage.beam('v', a.c, a.r, '#8fd8ff', delay, 1.2); stage.ring(x, y, stage.cell * 0.3, stage.cell * 2, '#fff', 0.4, 7, delay); stage.flash('#fff1b8', 0.4, 0.4); boom = true; sfx.zap(); }
      else if (a.s === 'bigcross') { [-1, 0, 1].forEach((k) => { stage.beam('h', a.r + k, a.c, '#ffe27a', delay, 1.1); stage.beam('v', a.c + k, a.r, '#8fd8ff', delay, 1.1); }); stage.flash('#fff1b8', 0.5, 0.5); boom = true; }
      else if (a.s === 'megabomb') { stage.ring(x, y, stage.cell * 0.4, stage.cell * 5, '#ffd27a', 0.65, 14, delay); stage.ring(x, y, stage.cell * 0.2, stage.cell * 3.4, '#fff', 0.5, 8, delay + 60); stage.flash('#fff1b8', 0.7, 0.6); stage.sparks(x, y, 34, 2); boom = true; }
      else if (a.s === 'rainbowrainbow') { boom = true; }
    });
    if (type === 'rainbowrainbow') { const [x, y] = stage.center(center[0], center[1]); stage.ring(x, y, stage.cell * 0.4, stage.cell * 10, '#fff', 0.9, 16); stage.ring(x, y, stage.cell * 0.3, stage.cell * 7, '#ffd24a', 0.8, 10, 80); }
    if (boom || acts.some((a) => a.s === 'row' || a.s === 'col' || a.s === 'plane')) { stage.shake(boom ? stage.cell * 0.28 : stage.cell * 0.12, boom ? 0.45 : 0.28); if (boom) sfx.boom(); }
    if (acts.length) { face($('mGame'), 'surprised', 1100); hop($('mGame')); }

    // score, goals, flying gems
    let pts = 0, cx = 0, cy = 0;
    items.forEach((it) => { const [x, y] = stage.center(it.r, it.c); cx += x; cy += y; });
    if (items.length) { cx /= items.length; cy /= items.length; }
    const goalIdx = {}; state.lv.g.forEach((g, i) => { if (g.k === 'c') goalIdx[g.c] = i; });
    const flyers = [];
    items.forEach((it) => {
      pts += 10 * Math.min(chain, 6) + (acts.length ? 5 : 0);
      const t = it.p.t, gi = goalIdx[t];
      if (gi !== undefined && t >= 0 && state.got[gi] < state.lv.g[gi].n + 4) { state.got[gi]++; flyers.push([it, gi, t]); }
    });
    if (opts.fire) pts += 40;
    const gained = Math.round(pts * (state.rush ? state.mult : 1));
    if (!opts.fire) { mission('clear', items.length); if (acts.length) mission('boom', acts.length); }
    state.score += gained; renderHud();
    state.lv.g.forEach((g, i) => { if (g.k === 's') updateChip(i); });
    if (gained && items.length) stage.text('+' + gained, cx, cy, { size: stage.cell * (gained > 200 ? 0.8 : 0.6), color: '#fff', color2: '#ffd9a0', rise: stage.cell * 0.9, life: 0.8, delay: 80 });
    if (chain >= 2) {
      const txt = L().combo[Math.min(3, chain - 2)];
      stage.text(txt, stage.cell * 4, stage.cell * (3.2 - Math.min(1, (chain - 2) * 0.2)), { size: stage.cell * (0.8 + Math.min(0.7, chain * 0.12)), life: 1.1, rise: stage.cell * 0.8, tilt: (Math.random() - 0.5) * 0.12 });
      face($('mGame'), chain >= 3 ? 'excited' : 'happy', 1300); if (chain >= 3) hop($('mGame'));
      const cp = Math.min(chain, 6);
      stage.shake(stage.cell * (0.04 + 0.03 * cp), 0.16 + 0.04 * cp);
      if (items.length) { stage.burst(cx, cy, ['#ffffff', '#ffe9a8', '#ffb347'], 0.5 + 0.2 * cp); if (chain >= 3) stage.ring(cx, cy, stage.cell * 0.2, stage.cell * (1.2 + 0.3 * cp), '#fff3b0', 0.4, 5); }
      buzz(chain >= 3 ? 25 : 12);
    } else if (items.length >= 5) { stage.shake(stage.cell * 0.05, 0.14); buzz(10); }
    if (type !== 'match' && type !== 'fire') { const nm = { rockets: '3!', cross: '+', bigcross: 'x3!', megabomb: 'BOOM!', rainbowrainbow: 'WOW!', rainbowspecial: '!!', rainbow: '' }[type]; if (nm) stage.text(nm, stage.cell * 4, stage.cell * 2.2, { size: stage.cell * 1.1, life: 1, color: '#fff', color2: '#ffb347' }); }

    // obstacles: hits, jelly, goal counters
    const dOf = (k) => { const e = entries.find((x) => M.key(x.r, x.c) === k); return e ? e.d || 0 : 0; };
    plan.hits.forEach((h, k) => {
      const hp = board[h.r][h.c]; if (!hp) return;
      const d = h.src === k ? dOf(k) : dOf(h.src) + 110;
      if (h.left > 0 || h.kind === 'lock') { stage.hit(hp, d); setTimeout(() => (h.kind === 'lock' ? sfx.chain() : sfx.wood()), d); }
      else if (h.kind !== 'lock') setTimeout(() => sfx.wood(), d);
    });
    plan.jelly.forEach((j) => {
      stage.after(dOf(M.key(j.r, j.c)) + 60, () => {
        stage.setJelly(j.r, j.c, j.left); sfx.glass();
        const [x, y] = stage.center(j.r, j.c);
        const was = j.left + 1;
        if (j.left > 0) { stage.burst(x, y, ['#ffffff', '#bff3ff', '#7fd3f5'], 0.55); stage.ring(x, y, stage.cell * 0.15, stage.cell * 0.8, '#ffffff', 0.3, 5); }
        else { stage.burst(x, y, ['#ffffff', '#d9f7ff', '#8fdcff', '#5ec2ee'], was > 1 ? 1.1 : 0.9); stage.sparks(x, y, 8, 0.9); stage.ring(x, y, stage.cell * 0.2, stage.cell * 0.95, '#bff3ff', 0.35, 4); }
      });
    });
    const maxD = items.reduce((m, it) => Math.max(m, it.d || 0), 0) + 160;
    state.lv.g.forEach((g, i) => {
      const add = g.k === 'jelly' ? plan.jelly.length : g.k === 'blk' ? plan.nBroken : g.k === 'lock' ? plan.nLock : g.k === 'slime' ? plan.nSlime : g.k === 'choc' ? plan.nChoc : 0;
      if (add) { state.got[i] += add; stage.after(maxD, () => { state.shown[i] = Math.min(g.n, state.got[i]); updateChip(i); }); }
    });
    if (plan.nSlime) state.slimeHit = true;
    if (plan.chocHit) state.chocHit = true;

    // pops
    sfx.pop(chain);
    const pops = items.map((it) => stage.pop(it.p, it.d));
    flyers.forEach(([it, gi, t]) => { const s = stage.get(it.p); if (s) stage.after(it.d + 60, () => flyTo({ x: s.x, y: s.y }, gi, t)); });
    const res = M.applyClear(board, info);
    info.creates.forEach((cr) => {
      const p = board[cr.r][cr.c]; if (!p) return;
      stage.after(260, () => stage.morph(p, cr.kind));
      state.specials++; if (!opts.fire) mission('special');
    });
    if (info.creates.length) { sfx.make(); face($('mGame'), 'excited', 1100); }
    if (state.rush && !opts.fire && !state.timeUp) { const add = (chain >= 2 ? 0.2 * Math.min(3, chain - 1) : 0) + info.creates.length * 0.5 + (acts.length ? 0.2 : 0); if (add) rushTime(add); }
    await Promise.all(pops);
    if (info.creates.length) await sleep(120);
    return res;
  }

  async function afterTurn() {
    if (state.rush) { await rushAfter(); return; }
    state.lv.g.forEach((g, i) => updateChip(i));
    if (goalDone()) { await finale(); return; }
    // creeping slime grows when it was left alone this move
    if (!state.slimeHit) {
      const sp = M.spreadSlime(board);
      if (sp) { stage.pop(sp.old, 0); stage.add(sp.piece, sp.r, sp.c, sp.r); stage.appear(sp.piece, 140); sfx.make(); await sleep(320); }
    }
    // chocolate grows when none of it was hit this move
    if (!state.chocHit) {
      const sp = M.spreadChoc(board);
      if (sp) { stage.pop(sp.old, 0); stage.add(sp.piece, sp.r, sp.c, sp.r); stage.appear(sp.piece, 140); sfx.wood(); await sleep(320); }
    }
    // the conveyor moves its pieces one step; any matches it makes go off
    if (board.belt) {
      const mv = M.beltStep(board);
      if (mv.length) {
        await Promise.all(mv.map((m) => stage.moveTo(m.piece, m.r, m.c, 260)));
        syncGoals();
        const info = M.resolveStep(board, null);
        if (info) { await cascade(info); state.lv.g.forEach((g, i) => updateChip(i)); if (goalDone()) { await finale(); return; } }
      }
    }
    // countdown pieces tick once per move
    const boom = M.tickCd(board);
    board.forEach((row) => row.forEach((q) => { if (q && q.cd !== undefined) stage.sync(q); }));
    if (boom.length) {
      boom.forEach(([r, c]) => { const [x, y] = stage.center(r, c); stage.ring(x, y, stage.cell * 0.3, stage.cell * 3, '#ff5a3c', 0.6, 10); stage.sparks(x, y, 26, 2); });
      stage.flash('#ff3b3b', 0.6, 0.7); stage.shake(stage.cell * 0.3, 0.5); sfx.boom();
      await sleep(750); await endLevel(false, 0, 'bombLose'); return;
    }
    if (state.moves <= 0) { await endLevel(false); return; }
    if (!M.hasMoves(board)) {
      const ok = M.shuffle(board);
      toast(ok ? L().shuffle : L().noMoves || L().shuffle);
      if (ok) {
        const ps = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; const s = stage.get(p); if (s && (s.r !== r || s.c !== c)) ps.push(stage.moveTo(p, r, c, 380)); }
        await Promise.all(ps);
      }
    }
    busy = false; armHint(); coachAfterTurn();
  }

  /* ---------------- finale + end ---------------- */
  async function finale() {
    state.over = true; clearHint(); unsel();
    const movesLeft = state.moves, total = state.total, ratio = movesLeft / total;
    const stars = ratio >= 0.3 ? 3 : ratio >= 0.12 ? 2 : 1;
    face($('mGame'), 'celebrate', 4000); hop($('mGame'));
    finaleSkip = false;
    if (movesLeft > 0) {
      const info = $('toast2'); info.textContent = L().sweetInfo; info.classList.add('show'); setTimeout(() => info.classList.remove('show'), 2600);
      $('btnSkip').hidden = false;
      stage.text(L().sweet, stage.cell * 4, stage.cell * 3.5, { size: stage.cell * 0.9, life: 1.3, rise: stage.cell * 0.6 });
      const n = Math.min(movesLeft, 9);
      const kinds = ['row', 'plane', 'bomb', 'col', 'plane'];
      for (let i = 0; i < n; i++) {
        if (finaleSkip) break;
        const cand = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; if (p && !p.s && p.t >= 0 && !p.lock) cand.push(p); }
        if (!cand.length) break;
        const p = cand[Math.floor(Math.random() * cand.length)];
        p.s = kinds[i % kinds.length]; stage.morph(p, p.s);
        state.moves--; renderHud(); sfx.make();
        await sleep(150);
      }
      state.moves = 0; renderHud();
      if (!finaleSkip) await sleep(450);
      for (let guard = 0; guard < 40 && !finaleSkip; guard++) {
        let hit = null;
        for (let r = 0; r < 8 && !hit; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; if (p && p.s && p.s !== 'rainbow') { hit = [r, c]; break; } }
        if (!hit) break;
        syncGoals();
        const info = M.fireSpecial(board, hit[0], hit[1]);
        await clearStep(info, 3, { fire: true });
        if (finaleSkip) break;
        await settle();
        let nx = M.resolveStep(board, null), g2 = 0;
        while (nx && g2++ < 6 && !finaleSkip) { await clearStep(nx, 2, { fire: true }); await settle(); nx = M.resolveStep(board, null); }
        if (!finaleSkip) await sleep(120);
      }
    }
    $('btnSkip').hidden = true;
    await endLevel(true, stars);
  }

  function goalProgress() {
    if (!state) return 0;
    const parts = state.lv.g.map((g, i) => Math.min(1, (g.k === 's' ? state.score : state.got[i]) / g.n));
    return parts.reduce((a, b) => a + b, 0) / parts.length;
  }
  $('btnContinue').addEventListener('click', () => {
    const price = contPrice();
    if (!state || !state.over || coins() < price) return;
    state.conts = (state.conts || 0) + 1;
    save.coins = coins() - price; renderCoins(); save.stats.lost = Math.max(0, save.stats.lost - 1); { const s = lvStat(state.idx); s.l = Math.max(0, s.l - 1); } persist();
    state.moves += 5; state.total += 5; state.over = false; busy = false; giveLife();
    $('endOverlay').classList.remove('show'); $('btnContinue').hidden = true;
    sfx.make(); renderHud(); face($('mGame'), 'happy', 1200); armHint();
  });

  async function endLevel(win, stars, why) {
    state.over = true; busy = true; clearHint(); worryOn = false;
    const t = L();
    const prev = save.best[state.idx] || 0;
    let gain = 0, coinGain = 0;
    if (win) {
      if (stars > prev) { gain = stars - prev; save.best[state.idx] = stars; }
      save.starsX = (save.starsX || 0) + stars - gain; gain = stars; // v69: every win pays all its stars
      coinGain = COIN_WIN + (stars === 3 ? COIN_3STAR : 0) + (save.restored.library ? 5 : 0); save.coins = coins() + coinGain;
      save.stats.won++; lvStat(state.idx).w++;
      save.cur = state.idx + 1;
      mission('win'); if (stars === 3) mission('stars3');
      persist(); sfx.win(); confetti(40);
    } else {
      save.stats.lost++; lvStat(state.idx).l++; loseLife();
      persist(); sfx.lose(); face($('mGame'), 'sad', 3000);
    }
    const xg = win ? 30 + stars * 10 : 8, up = addXp(xg);
    if (up) setTimeout(() => showLevelUp(up), 1300);
    await sleep(win ? 500 : 700);
    const lastDone = win && state.idx === BASE_N - 1 && !save.fbAsked;
    $('endTitle').textContent = lastDone ? t.allDone : (win ? t.win : t.lose);
    $('endText').textContent = lastDone ? t.allDoneText + ' ' + t.starsNew(gain) : (win ? t.starsNew(gain) + ' · ' + t.coinsGot(coinGain) + ' · ' + t.xpGot(xg) : (why ? t[why] : t.loseText) + ' · ' + t.xpGot(xg) + ' · ' + t.livesLeft(lives()));
    const sEl = $('endStars'); sEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('viewBox', '0 0 24 24');
      sv.innerHTML = '<use href="#i-star"/>';
      if (win && i < stars) { sv.classList.add('on'); sv.style.animationDelay = 0.25 + i * 0.3 + 's'; }
      sEl.appendChild(sv);
    }
    sEl.style.display = win ? 'flex' : 'none';
    $('mEnd').src = 'img/mascot_' + (win ? 'celebrate' : 'sad') + '.webp?v=45';
    $('btnEndCity').textContent = t.toCity;
    $('btnEndMain').textContent = win ? t.next : t.again;
    $('btnEndMain').dataset.act = win ? 'next' : 'again';
    const offer = !win && !why && goalProgress() >= 0.75 && coins() >= contPrice();
    $('btnContinue').hidden = !offer;
    if (offer) $('btnContinue').textContent = t.contOffer(contPrice());
    if (lastDone) {
      // finished every level: straight to the feedback window with a thank-you on top (no "try again")
      save.fbAsked = true; persist();
      $('fbThanksT').textContent = t.allDone; $('fbThanksP').textContent = t.allDoneText;
      $('fbThanks').hidden = false; finishedFb = true;
      buildRate(); $('fbOut').hidden = true; $('fbOverlay').classList.add('show');
      return;
    }
    $('endSave').hidden = !(win && saveNoteDue());
    $('endOverlay').classList.add('show');
  }

  /* ---------------- buttons ---------------- */
  $('plTask').addEventListener('click', onTask);
  
  $('btnPlay').addEventListener('click', () => playLevel(save.cur));

  /* ---------------- pause ---------------- */
  function openPause() {
    if (!state || state.over || busy) return;
    clearHint(); unsel();
    const t = L();
    const gl = $('pauseGoals'); gl.innerHTML = '';
    if (state.rush) { gl.textContent = t.rushHow; const ul = $('pauseHow'); ul.innerHTML = ''; [t.how1, t.how2].forEach((s) => { const li = document.createElement('li'); li.textContent = s; ul.appendChild(li); }); $('pauseOverlay').classList.add('show'); return; }
    state.lv.g.forEach((g) => {
      const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:10px;margin:6px 0';
      const ic = document.createElement('span'); ic.className = 'mini'; ic.style.cssText = 'flex:none;display:inline-flex;width:34px;height:34px';
      if (g.k === 'c') ic.appendChild(miniGem(g.c));
      else if (g.k === 's') ic.innerHTML = '<svg class="ic"><use href="#i-star"/></svg>';
      else ic.appendChild(stage.iconImg(g.k));
      const tx = document.createElement('span'); tx.textContent = t['gd_' + g.k](g.n);
      row.appendChild(ic); row.appendChild(tx); gl.appendChild(row);
    });
    const ul = $('pauseHow'); ul.innerHTML = '';
    const lines = [t.how1, t.how2, t.how3];
    const tip = lvDef(state.idx).tip; if (tip && t['tip_' + tip]) lines.splice(2, 0, t['tip_' + tip]);
    lines.forEach((s) => { const li = document.createElement('li'); li.textContent = s; ul.appendChild(li); });
    $('pauseOverlay').classList.add('show');
  }
  function closePause() { $('pauseOverlay').classList.remove('show'); if (state && !state.over && !busy) armHint(); }
  $('btnPause').addEventListener('click', openPause);
  $('pauseResume').addEventListener('click', closePause);
  $('pauseRestart').addEventListener('click', () => { $('pauseOverlay').classList.remove('show'); if (state && state.rush) { state.over = true; startRush(); } else startLevel(state ? state.idx : save.cur); });
  $('btnBack').addEventListener('click', () => { persist(); stage.flush(); busy = true; state && (state.over = true); clearHint(); $('endOverlay').classList.remove('show'); renderCity(); show('city'); });
  $('btnEndCity').addEventListener('click', () => { $('endOverlay').classList.remove('show'); renderCity(); show('city'); const m = $('mCity'); face(m, 'happy'); hop(m); });
  $('btnEndMain').addEventListener('click', (e) => { playLevel(e.currentTarget.dataset.act === 'next' ? state.idx + 1 : state.idx); });
  $('btnLang').addEventListener('click', () => { save.lang = save.lang === 'ar' ? 'en' : 'ar'; persist(); applyLang(); });
  $('btnSound').addEventListener('click', () => { save.sound = !save.sound; persist(); ensureAudio(); applyLang(); });
  $('btnMusic').addEventListener('click', () => { save.music = !wantMusic(); persist(); ensureAudio(); syncMusic(); applyLang(); });
  $('btnLevels').addEventListener('click', () => {
    const g = $('levelGrid'); g.innerHTML = ''; const u = unlocked();
    Array.from({ length: Math.max(BASE_N, u + 1) }).forEach((lv, i) => {
      const b = document.createElement('button'); b.disabled = i > u; if (state && i === state.idx) b.classList.add('cur');
      b.innerHTML = (i + 1) + '<small>' + '★'.repeat(save.best[i] || 0) + '</small><em class="dtag" style="background:' + DIFF_COLORS[diffOf(i)] + '">' + L().diff[diffOf(i)] + '</em>';
      b.style.borderBottom = '5px solid ' + DIFF_COLORS[diffOf(i)];
      b.addEventListener('click', () => { $('levelOverlay').classList.remove('show'); playLevel(i); }); g.appendChild(b);
    });
    $('levelOverlay').classList.add('show');
    const all = g.querySelectorAll('button:not(:disabled)'); if (all.length) all[all.length - 1].scrollIntoView({ block: 'center' });
  });
  $('btnClose').addEventListener('click', () => $('levelOverlay').classList.remove('show'));
  // the level list is hidden from players (no "how far is the end" feeling). Owner's way in: tap the town name 5 times quickly
  let secretTaps = 0, secretT = 0;
  document.querySelector('#city .ttl .name').addEventListener('click', () => {
    const now = Date.now(); secretTaps = now - secretT < 700 ? secretTaps + 1 : 1; secretT = now;
    if (secretTaps >= 5) { secretTaps = 0; $('btnLevels').click(); }
  });

  /* ---------------- customize ---------------- */
  $('btnSkip').addEventListener('click', () => { finaleSkip = true; $('btnSkip').hidden = true; });
  function buildCustom() {
    const t = L();
    const fill = (el, list, key, cur, apply) => {
      el.innerHTML = '';
      list.forEach((o) => {
        const open = !o.need || save.restored[o.need];
        const b = document.createElement('button'); b.disabled = !open; if (o.id === cur) b.classList.add('on');
        b.innerHTML = t[key + '_' + o.id] + (open ? '' : '<small>' + t.locked(t[o.need]) + '</small>');
        b.addEventListener('click', () => { apply(o.id); buildCustom(); }); el.appendChild(b);
      });
    };
    const au = $('audioList'); au.innerHTML = '';
    [[save.sound, 'sndOn', 'sndOff', () => { save.sound = !save.sound; }], [wantMusic(), 'musOn', 'musOff', () => { save.music = !wantMusic(); }]].forEach(([on, a, b2, fn]) => {
      const bt = document.createElement('button'); if (on) bt.classList.add('on'); bt.textContent = t[on ? a : b2];
      bt.addEventListener('click', () => { fn(); persist(); ensureAudio(); syncMusic(); applyLang(); buildCustom(); }); au.appendChild(bt);
    });
    fill($('skinList'), SKINS, 'skin', save.skin, (id) => {
      save.skin = id; persist();
      stage.setSkin(id);
    });
  }
  $('btnCustom').addEventListener('click', () => { save.seenCustom = true; persist(); $('btnCustom').classList.remove('pulse'); buildCustom(); $('customOverlay').classList.add('show'); });
  $('customClose').addEventListener('click', () => $('customOverlay').classList.remove('show'));

  /* ---------------- feedback ---------------- */
  let fbScore = 0, finishedFb = false;
  function buildRate() {
    const el = $('fbRate'); el.innerHTML = '';
    for (let i = 1; i <= 10; i++) {
      const b = document.createElement('button'); b.textContent = i; if (i === fbScore) b.classList.add('on');
      b.addEventListener('click', () => { fbScore = i; buildRate(); }); el.appendChild(b);
    }
  }
  function fbText() {
    const t = L(), best = Object.keys(save.best).length, st = save.stats;
    const lines = [t.fbHead, '', t.fbRate + ': ' + (fbScore || '-') + '/10'];
    [['fb2', 'fbQ2'], ['fb3', 'fbQ3'], ['fb4', 'fbQ4'], ['fb5', 'fbQ5']].forEach(([id, q]) => { const v = $(id).value.trim(); if (v) lines.push('', t[q], v); });
    const ar = save.lang === 'ar';
    lines.push('', t.fbStats + ': ' + (ar
      ? 'أنهى ' + best + ' مراحل، ' + earned() + ' نجمة، ' + BUILD.filter((i) => save.restored[i]).length + '/4 مباني، محاولات ' + st.played + ' (فوز ' + st.won + '، خسارة ' + st.lost + ')'
      : best + ' levels cleared, ' + earned() + ' stars, ' + BUILD.filter((i) => save.restored[i]).length + '/4 buildings, ' + st.played + ' attempts (' + st.won + ' wins, ' + st.lost + ' losses)'));
    const lv = save.lv || {}, keys = Object.keys(lv).map(Number);
    if (keys.length) {
      const reach = Math.max.apply(null, keys) + 1;
      const hard = keys.filter((k) => lv[k].l > 0).sort((a, b) => lv[b].l - lv[a].l || a - b).slice(0, 6)
        .map((k) => (ar ? 'م' : 'L') + (k + 1) + ' (' + (ar ? 'خسر ' : 'lost ') + lv[k].l + '/' + lv[k].p + ')');
      lines.push((ar ? 'أبعد مرحلة وصلها: ' : 'Furthest level: ') + reach);
      if (hard.length) lines.push((ar ? 'مراحل خسر فيها: ' : 'Levels lost: ') + hard.join('، '));
    }
    const dev = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ? (ar ? 'جوال' : 'phone') : (ar ? 'كمبيوتر' : 'computer');
    lines.push((ar ? 'الجهاز: ' : 'Device: ') + dev + ' · v47');
    return lines.join('\n');
  }
  async function copyText(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) {}
    try { const o = $('fbOut'); o.hidden = false; o.value = txt; o.select(); const ok = document.execCommand('copy'); if (ok) { o.hidden = true; return true; } } catch (e) {}
    const o = $('fbOut'); o.hidden = false; o.value = txt; o.focus(); o.select(); return false;
  }
  $('btnSave').addEventListener('click', () => { const small = Object.assign({}, save); $('saveBox').value = encode(small); $('saveOverlay').classList.add('show'); });
  $('saveClose').addEventListener('click', () => $('saveOverlay').classList.remove('show'));
  $('saveCopy').addEventListener('click', () => { const b = $('saveBox'); b.focus(); b.select(); try { navigator.clipboard.writeText(b.value); } catch (e) { try { document.execCommand('copy'); } catch (e2) {} } toast(L().saveCopied); });
  // iPhone/iPad (every browser there is WebKit) and desktop Safari limit storage inside the embedded page: remind players to keep their code
  const UA = navigator.userAgent;
  const APPLE = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || (/Safari/.test(UA) && !/Chrome|Chromium|Edg|Android|Firefox/.test(UA)) || /[?&]ios=1/.test(location.search);
  const HOME_APP = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  const ON_OWN_SITE = !(window.top !== window.self);
  // embedded (the Claude link): storage can vanish on Apple browsers. On the game's own site it stays, except Safari may clear it after a week away, unless the game is on the home screen
  const WEAK_SAVE = APPLE && !HOME_APP;
  // the copy-your-code reminder comes once every 3 finished rounds (level wins and Rush runs), not every time
  const SAVE_NOTE_EVERY = ON_OWN_SITE ? 8 : 3;
  function saveNoteDue() { if (!WEAK_SAVE) return false; save.noteN = (save.noteN || 0) + 1; persist(); return save.noteN % SAVE_NOTE_EVERY === 0; }
  async function copySave() {
    const code = encode(Object.assign({}, save));
    try { await navigator.clipboard.writeText(code); toast(L().saveCopiedLong, 3200); return; } catch (e) {}
    $('saveBox').value = code; $('saveOverlay').classList.add('show'); const b = $('saveBox'); b.focus(); b.select();
    try { if (document.execCommand('copy')) toast(L().saveCopiedLong, 3200); } catch (e) {}
  }
  $$('.savenote .btn').forEach((b) => b.addEventListener('click', copySave));
  // "add to home screen": on the game's own site only, and not when it is already opened from the home screen
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  window.addEventListener('appinstalled', () => { $('installRow').hidden = true; toast(L().installed, 2600); });
  if (ON_OWN_SITE && !HOME_APP) $('installRow').hidden = false;
  $('btnInstall').addEventListener('click', async () => {
    if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) {} installEvt = null; return; } // Android Chrome: the real install sheet
    $('instIOS').hidden = !APPLE; $('instAnd').hidden = APPLE; $('installOverlay').classList.add('show');
  });
  $('installClose').addEventListener('click', () => $('installOverlay').classList.remove('show'));
  if (ON_OWN_SITE) $$('.savenote span').forEach((el) => { el.dataset.i18n = 'iosNoteSite'; });
  function restoreFrom(txt) {
    try { const o = decode(txt); if (!o || typeof o !== 'object' || !o.best) throw 0; save = Object.assign({ best: {}, restored: {}, paid: {}, lang: 'ar', sound: true, cur: 0, bg: 'navy', skin: 'mine' }, o); save.stats = save.stats || { played: 0, won: 0, lost: 0 }; persist(); toast(L().saveLoaded); setTimeout(() => location.reload(), 700); return true; }
    catch (e) { toast(L().saveBad); return false; }
  }
  $('restoreGo').addEventListener('click', () => restoreFrom($('restoreBox').value));
  $('restoreNew').addEventListener('click', () => { save.askedRestore = true; persist(); $('restoreOverlay').classList.remove('show'); });
  function maybeRestore() {
    if (!WEAK_SAVE || save.askedRestore || earned() > 0 || (save.stats && save.stats.played > 0)) return;
    $('restoreOverlay').classList.add('show');
  }
  $('saveLoad').addEventListener('click', () => {
    try { const o = decode($('saveBox').value); if (!o || typeof o !== 'object' || !o.best) throw 0; save = Object.assign({ best: {}, restored: {}, paid: {}, lang: 'ar', sound: true, cur: 0, bg: 'navy', skin: 'jelly' }, o); save.stats = save.stats || { played: 0, won: 0, lost: 0 }; persist(); toast(L().saveLoaded); setTimeout(() => location.reload(), 700); }
    catch (e) { toast(L().saveBad); }
  });
  $('btnFb').addEventListener('click', () => { $('fbThanks').hidden = true; finishedFb = false; buildRate(); $('fbOut').hidden = true; $('fbOverlay').classList.add('show'); });
  const closeFb = () => {
    $('fbOverlay').classList.remove('show');
    if (finishedFb) { finishedFb = false; $('fbThanks').hidden = true; renderCity(); show('city'); const m = $('mCity'); face(m, 'celebrate', 2400); hop(m); }
  };
  $('fbClose').addEventListener('click', closeFb);
  $('fbCopy').addEventListener('click', async () => { const ok = await copyText(fbText()); if (ok) toast(L().fbCopied); });
  async function saveToDb() {
    if (!(window.claude && window.claude.use)) return false;
    try {
      const db = await Promise.race([window.claude.use('db'), new Promise((r) => setTimeout(() => r(null), 8000))]);
      if (!db) return false;
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      await Promise.race([
        db.doc('feedback/' + id).set({ at: new Date().toISOString(), rating: fbScore || null, a2: $('fb2').value.trim(), a3: $('fb3').value.trim(), a4: $('fb4').value.trim(), a5: $('fb5').value.trim(), cleared: Object.keys(save.best).length, stars: earned(), buildings: BUILD.filter((i) => save.restored[i]).length, played: save.stats.played, won: save.stats.won, lost: save.stats.lost, lang: save.lang }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))
      ]);
      return true;
    } catch (e) { return false; }
  }
  $('fbSend').addEventListener('click', async () => {
    const txt = fbText();
    if (await saveToDb()) { toast(L().fbSent); closeFb(); return; }
    if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const ok = await copyText(txt); if (ok) toast(L().fbCopied);
  });

  /* ---------------- daily gift ---------------- */
  const DAILY = [1, 1, 2, 2, 3, 3, 5];
  const dayStr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function dailyInfo() {
    const d = save.daily || { last: '', streak: 0 }, today = dayStr(new Date());
    if (d.last === today) return null;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const streak = d.last === dayStr(y) ? (d.streak % 7) + 1 : 1;
    return { today, streak, n: DAILY[streak - 1] };
  }
  function maybeDaily() {
    if (!$('city').classList.contains('on') || $('dailyOverlay').classList.contains('show')) return;
    if (!(save.stats && save.stats.played > 0)) return;
    const info = dailyInfo(); if (!info) return;
    const t = L(), row = $('dailyDays'); row.innerHTML = '';
    DAILY.forEach((n, i) => { const c = document.createElement('div'); c.className = 'dd' + (i + 1 < info.streak ? ' done' : '') + (i + 1 === info.streak ? ' now' : ''); c.innerHTML = '<b>' + n * COIN_DAILY + '</b><small>🪙</small>'; row.appendChild(c); });
    $('dailyDay').textContent = t.dailyDay(info.streak); $('dailyAmt').textContent = '+' + info.n * COIN_DAILY + ' 🪙';
    $('dailyOverlay').classList.add('show');
  }
  $('dailyBtn').addEventListener('click', () => {
    const info = dailyInfo(); $('dailyOverlay').classList.remove('show'); if (!info) return;
    { const y = new Date(); y.setDate(y.getDate() - 1); save.fire = save.daily && save.daily.last === dayStr(y) ? (save.fire || 1) + 1 : 1; }
    save.coins = coins() + info.n * COIN_DAILY; save.daily = { last: info.today, streak: info.streak }; persist();
    sfx.win(); renderCity(); const m = $('mCity'); face(m, 'celebrate', 2200); hop(m); sparkle(m, 14); toast(L().dailyGot(info.n * COIN_DAILY), 3200);
  });

  /* ---------------- XP and ranks ---------------- */
  const xpNeed = (lv) => 60 + lv * 40;
  function xpInfo() { let lv = 1, x = save.xp || 0; while (x >= xpNeed(lv)) { x -= xpNeed(lv); lv++; } return { lv, x, need: xpNeed(lv) }; }
  const RANKS = [{ at: 1, i: '🥉' }, { at: 5, i: '🥈' }, { at: 10, i: '🥇' }, { at: 16, i: '💎' }, { at: 25, i: '👑' }];
  const rankIdx = (lv) => { let r = 0; RANKS.forEach((k, i) => { if (lv >= k.at) r = i; }); return r; };
  const rankName = () => { const i = rankIdx(xpInfo().lv); return RANKS[i].i + ' ' + L().ranks[i]; };
  function addXp(n) { const a = xpInfo().lv; save.xp = (save.xp || 0) + n; persist(); const b = xpInfo().lv; return b > a ? { from: a, to: b } : null; }
  function renderRank() {
    const t = L(), x = xpInfo(), ri = rankIdx(x.lv);
    $('rkIcon').textContent = RANKS[ri].i; $('rkName').textContent = t.ranks[ri];
    $('rkLv').textContent = t.lvl(x.lv) + ' · ' + x.x + '/' + x.need + ' XP';
    $('xpFill').style.width = Math.round((x.x / x.need) * 100) + '%';
    const f = save.fire || 0; $('fireBox').hidden = f < 2; $('fireN').textContent = f;
  }
  function showLevelUp(up) {
    if (!up) return;
    const t = L(), r0 = rankIdx(up.from), r1 = rankIdx(up.to);
    renderCity();
    if (r1 > r0) {
      $('upIcon').textContent = RANKS[r1].i; $('upTitle').textContent = t.rankUpT; $('upText').textContent = t.rankUpP(t.ranks[r1]);
      $('upOverlay').classList.add('show'); sfx.build(); confetti(90); buzz(40);
    } else { toast(t.lvUp(up.to), 3000); sfx.make(); confetti(26); }
  }
  $('upOk').addEventListener('click', () => $('upOverlay').classList.remove('show'));
  $('rankRow').addEventListener('click', () => { const x = xpInfo(); toast(rankName() + ' · ' + L().lvl(x.lv) + ' · ' + (x.need - x.x) + ' XP ⬆️', 2600); });

  /* ---------------- daily missions ---------------- */
  const MS_N = { win: 2, stars3: 1, special: 6, boom: 8, combo: 3, clear: 250, rushPlay: 3, rushScore: 15000 };
  const MS_COIN = 15, MS_XP = 30, MS_BONUS = 25;
  function missions() {
    const today = dayStr(new Date());
    if (!save.ms || save.ms.day !== today) {
      let h = 7; for (const ch of today) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
      const pick = (arr) => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return arr.splice(h % arr.length, 1)[0]; };
      const a = ['rushPlay', 'rushScore'], b = ['win', 'stars3', 'special', 'boom', 'combo', 'clear'];
      const ids = [pick(rushOpen() ? a : b), pick(b), pick(b)];
      save.ms = { day: today, bonus: false, list: ids.map((id) => ({ id, n: MS_N[id], got: 0, claimed: false })) };
    }
    return save.ms;
  }
  function msGot(q, v) { const was = q.got < q.n; q.got = Math.min(q.n, v); if (was && q.got >= q.n) { toast(L().msDone, 2600); sfx.make(); } }
  function mission(id, amt) { missions().list.forEach((q) => { if (q.id === id && q.got < q.n) msGot(q, q.got + (amt || 1)); }); msBadge(); }
  function missionMax(id, v) { missions().list.forEach((q) => { if (q.id === id && q.got < q.n) msGot(q, Math.max(q.got, v)); }); msBadge(); }
  function msBadge() {
    const m = missions(); let k = m.list.filter((q) => q.got >= q.n && !q.claimed).length;
    if (!m.bonus && m.list.every((q) => q.claimed)) k++;
    const b = $('msBadge'); b.hidden = !k; b.textContent = k;
  }
  function buildMissions() {
    const t = L(), m = missions(), box = $('msList'); box.innerHTML = '';
    m.list.forEach((q) => {
      const row = document.createElement('div'); row.className = 'mrow' + (q.claimed ? ' claimed' : '');
      const mid = document.createElement('div'); mid.className = 'mt';
      const tx = document.createElement('div'); tx.textContent = t['ms_' + q.id](q.n);
      const sm = document.createElement('small'); sm.textContent = (q.id === 'rushScore' ? Math.min(q.got, q.n) : q.got) + ' / ' + q.n;
      const bar = document.createElement('div'); bar.className = 'xpbar'; const fill = document.createElement('i'); fill.style.width = Math.round((Math.min(q.got, q.n) / q.n) * 100) + '%'; bar.appendChild(fill);
      mid.appendChild(tx); mid.appendChild(sm); mid.appendChild(bar); row.appendChild(mid);
      const btn = document.createElement('button'); btn.className = 'btn' + (q.got >= q.n && !q.claimed ? ' main' : '');
      btn.textContent = q.claimed ? '✓' : q.got >= q.n ? t.msClaim : '+' + MS_COIN + ' 🪙'; btn.disabled = q.claimed || q.got < q.n;
      btn.addEventListener('click', () => {
        if (q.claimed || q.got < q.n) return;
        q.claimed = true; save.coins = coins() + MS_COIN; const up = addXp(MS_XP); persist();
        sfx.win(); confetti(24); toast(t.coinsGot(MS_COIN) + ' · ' + t.xpGot(MS_XP));
        buildMissions(); renderCity(); if (up) setTimeout(() => showLevelUp(up), 700);
      });
      row.appendChild(btn); box.appendChild(row);
    });
    const done = m.list.every((q) => q.claimed);
    const row = document.createElement('div'); row.className = 'mrow' + (m.bonus ? ' claimed' : '');
    const tx = document.createElement('div'); tx.className = 'mt'; tx.textContent = t.msBonus; row.appendChild(tx);
    const btn = document.createElement('button'); btn.className = 'btn' + (done && !m.bonus ? ' main' : ''); btn.textContent = m.bonus ? '✓' : t.msClaim; btn.disabled = !done || m.bonus;
    btn.addEventListener('click', () => { if (!done || m.bonus) return; m.bonus = true; save.coins = coins() + MS_BONUS; persist(); sfx.build(); confetti(50); toast(t.coinsGot(MS_BONUS)); buildMissions(); renderCity(); });
    row.appendChild(btn); box.appendChild(row);
  }
  $('btnMissions').addEventListener('click', () => { ensureAudio(); buildMissions(); $('msOverlay').classList.add('show'); });
  $('msClose').addEventListener('click', () => $('msOverlay').classList.remove('show'));

  /* ---------------- rush: 60-second score attack ----------------
     No move limit. Combos and specials add time; quick moves in a row build heat, which sets a x2-x5 score multiplier. */
  const RUSH_T = 60, SPEED = 1.3, RUSH_SPEED = 1.5;
  const HEAT = [0, 0.22, 0.45, 0.66, 0.86]; // heat needed for x2..x5
  const IN_FRAME = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
  // the share link: this page's own address on the game's own site, the Claude link when it runs embedded there
  const GAME_URL = IN_FRAME || !/^https:/.test(location.protocol) ? 'https://claude.ai/artifact/UQcHmppm3Ge133JF8X5gmk' : location.origin + location.pathname;
  const rushOpen = () => !!save.best[2];
  const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function rushUi(on) {
    document.body.classList.toggle('rush', on);
    $('movesBox').querySelector('span').textContent = on ? L().sec : L().moves;
    if (!on) $('movesBox').classList.remove('plus');
  }
  function startRush() {
    if (!rushOpen()) { toast(L().rushLocked, 2600); return; }
    const runId = ++levelRunId;
    coachEnd(); stage.reset(); stage.speed = RUSH_SPEED;
    save.stats.rush = (save.stats.rush || 0) + 1; persist();
    const lv = { m: 999, col: 5, g: [{ k: 's', n: 1e9 }] };
    board = M.newBoard(5, lv);
    for (let k = 0; k < 40 && M.allMoves(board).length < 10; k++) board = M.newBoard(5, lv);
    state = { idx: save.cur, rush: true, lv, moves: 99999, total: 99999, score: 0, got: [0], shown: [0], over: false, specials: 0, slimeHit: false,
      time: RUSH_T, el: 0, heat: 0, mult: 1, last: 0, live: false, timeUp: false, hudSec: -1 };
    syncGoals();
    stage.skin = save.skin; $('boardwrap').className = 'boardwrap'; clearTier();
    stage.setBoard(board);
    sel = null; busy = true; clearHint(); worryOn = false;
    $$('.overlay').forEach((o) => o.classList.remove('show'));
    show('game'); rushUi(true); $('lvl').textContent = L().rushTitle;
    renderHud(); renderGoals(); sfx.start(); face($('mGame'), 'excited', 2000);
    const ps = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; if (!p) continue; stage.add(p, r, c, r - 9); ps.push(stage.fall(p, r, c * 20 + (7 - r) * 12)); }
    Promise.all(ps).then(async () => {
      const alive = () => runId === levelRunId && state && state.rush && !state.over;
      if (!alive()) return;
      if (!save.rushSeen) { save.rushSeen = 1; persist(); const t2 = $('toast2'); t2.textContent = L().rushHow; t2.classList.add('show'); await realSleep(3200); t2.classList.remove('show'); }
      for (const n of ['3', '2', '1']) {
        if (!alive()) return;
        stage.text(n, stage.cell * 4, stage.cell * 4.2, { size: stage.cell * 2.2, life: 0.9, rise: stage.cell * 0.4, color: '#fff', color2: '#c4a5ff' }); sfx.click(); buzz(8);
        await realSleep(600);
      }
      if (!alive()) return;
      stage.text(L().rushGo, stage.cell * 4, stage.cell * 4, { size: stage.cell * 1.6, life: 1, color: '#fff', color2: '#ffb347' }); sfx.start();
      state.live = true; state.last = state.freeAt = performance.now(); busy = false; armHint();
    });
  }
  stage.onFrame = (dt) => {
    if (!state || !state.rush || state.over || !state.live) return;
    if (state.timeUp) { if (!busy) rushEnd(); return; }
    if ($('pauseOverlay').classList.contains('show')) return;
    state.time -= dt; state.el += dt;
    if (!busy) { const idle = (performance.now() - state.freeAt) / 1000; state.heat = Math.max(0, state.heat - dt * (idle > 2 ? 0.35 : 0.1)); }
    rushMult();
    if (state.time <= 0) {
      state.time = 0; state.timeUp = true; clearHint(); unsel(); drag = null;
      stage.text(L().timeUp, stage.cell * 4, stage.cell * 3.6, { size: stage.cell * 1.1, life: 1.4, color: '#fff', color2: '#ff5a3c' }); sfx.whoosh(); buzz(30);
    }
    rushHud();
  };
  function rushMult() {
    let m = 1; HEAT.forEach((h, i) => { if (i && state.heat >= h) m = i + 1; });
    if (m === state.mult) return;
    const up = m > state.mult; state.mult = m;
    if (up) {
      stage.text('×' + m + ' ' + L().fever, stage.cell * 4, stage.cell * 1.5, { size: stage.cell * (0.75 + m * 0.12), life: 1, rise: stage.cell * 0.5, color: '#fff', color2: '#ff6a3d', tilt: (Math.random() - 0.5) * 0.15 });
      [0, 1, 2].forEach((i) => tone(700 + m * 120 + i * 160, 0.12, 'triangle', 0.08, 1.3, i * 0.05)); buzz(15);
      if (m >= 4) stage.flash('#ff8a3d', 0.25, 0.35);
    }
  }
  // heat grows with how fast the player moves once the board is free again
  function rushMoved() { const now = performance.now(), gap = (now - (state.freeAt || state.last)) / 1000; state.last = now; rushHeat(gap < 0.7 ? 0.14 : gap < 1.4 ? 0.09 : gap < 2.2 ? 0.04 : 0); }
  function rushHeat(x) { state.heat = Math.min(1, state.heat + x); rushMult(); }
  function rushTime(s) {
    s = Math.round(s * Math.max(0.2, 1 - state.el / 90) * 10) / 10; if (s <= 0) return;
    state.time = Math.min(RUSH_T, state.time + s);
    const el = $('movesBox'); el.classList.remove('plus'); void el.offsetWidth; el.classList.add('plus');
    stage.text('+' + s + 's', stage.cell * 6.7, stage.cell * 0.7, { size: stage.cell * 0.55, life: 0.9, rise: stage.cell * 0.6, color: '#d9ffe3', color2: '#2fb56a' });
  }
  function rushHud() {
    const sec = Math.ceil(state.time);
    if (sec !== state.hudSec) {
      state.hudSec = sec; $('moves').textContent = sec;
      $('movesBox').classList.toggle('low', sec <= 10 && !state.over);
      if (sec <= 5 && sec > 0 && state.live && !state.timeUp) { tone(sec <= 3 ? 1180 : 880, 0.07, 'square', 0.05, 1); buzz(6); }
    }
    $('score').textContent = state.score;
    const f = $('heatFill'); if (f) f.style.width = Math.round(state.heat * 100) + '%';
    const mx = $('heatX'); if (mx && mx.textContent !== '×' + state.mult) { mx.textContent = '×' + state.mult; mx.parentNode.dataset.m = state.mult; }
    const tip = state.mult > 1 ? L().feverOn(state.mult) : L().rushTip; if ($('starRule').textContent !== tip) $('starRule').textContent = tip;
    $('starRule').dataset.cur = state.mult > 2 ? 3 : 2;
  }
  function rushGoals() {
    const el = $('goals'); el.innerHTML = '';
    const best = document.createElement('span'); best.className = 'chip wide'; best.textContent = '🏆 '; const b = document.createElement('b'); b.textContent = save.rushBest || 0; best.appendChild(b);
    const heat = document.createElement('span'); heat.className = 'heat'; heat.dataset.m = state.mult;
    heat.innerHTML = '<i id="heatFill"></i><em id="heatX">×' + state.mult + '</em>';
    el.appendChild(best); el.appendChild(heat);
  }
  async function rushAfter() {
    if (!M.hasMoves(board)) {
      if (M.shuffle(board)) {
        const ps = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; const s = stage.get(p); if (s && (s.r !== r || s.c !== c)) ps.push(stage.moveTo(p, r, c, 300)); }
        await Promise.all(ps);
      }
    }
    busy = false; state.freeAt = performance.now(); if (!state.timeUp) armHint();
  }
  async function rushEnd() {
    if (!state || state.over || !state.rush || state.ending) return;
    state.ending = true; busy = true; clearHint(); unsel();
    const runId = levelRunId;
    await sleep(500);
    // leftover specials go off as a quick bonus, still with the multiplier
    stage.speed = 2.2;
    for (let guard = 0; guard < 6; guard++) {
      if (runId !== levelRunId || state.over) return;
      let hit = null;
      for (let r = 0; r < 8 && !hit; r++) for (let c = 0; c < 8; c++) { const p = board[r][c]; if (p && p.s && p.s !== 'rainbow') { hit = [r, c]; break; } }
      if (!hit) break;
      await clearStep(M.fireSpecial(board, hit[0], hit[1]), 2, { fire: true }); await settle();
      let nx = M.resolveStep(board, null), g2 = 0;
      while (nx && g2++ < 4) { await clearStep(nx, 2, { fire: true }); await settle(); nx = M.resolveStep(board, null); }
    }
    if (runId !== levelRunId || !state.rush || state.over) return;
    state.over = true;
    rushResult();
  }
  function rushResult() {
    const t = L(), sc = state.score, prev = save.rushBest || 0, rec = sc > prev;
    if (rec) save.rushBest = sc;
    save.rushTop = (save.rushTop || []).concat([{ s: sc, d: dayStr(new Date()), at: Date.now() }]).sort((a, b) => b.s - a.s).slice(0, 10);
    const me = save.rushTop.findIndex((x) => x.s === sc);
    const cg = Math.min(25, Math.floor(sc / 1500)); save.coins = coins() + cg;
    mission('rushPlay'); missionMax('rushScore', sc);
    const xg = Math.max(5, Math.min(120, Math.floor(sc / 250))), up = addXp(xg);
    persist();
    $('rTitle').textContent = rec ? (prev ? t.rushRecord : t.rushFirst) : prev - sc <= prev * 0.2 ? t.rushClose : t.timeUp;
    $('rSub').textContent = rec ? (prev ? t.rushBeat(prev) : t.rushFirstSub) : t.rushNeed(prev - sc + 1, prev);
    $('rGain').textContent = t.coinsGot(cg) + ' · ' + t.xpGot(xg);
    const x = xpInfo(); $('rXp').style.width = '0%'; setTimeout(() => { $('rXp').style.width = Math.round((x.x / x.need) * 100) + '%'; }, 200);
    $('rRank').textContent = rankName() + ' · ' + t.lvl(x.lv);
    const top = $('rTop'); top.innerHTML = '';
    save.rushTop.slice(0, 5).forEach((r, i) => { const d = document.createElement('div'); if (i === me) d.className = 'me'; const a = document.createElement('span'); a.textContent = '#' + (i + 1) + '  ' + r.d; const b = document.createElement('b'); b.textContent = r.s; d.appendChild(a); d.appendChild(b); top.appendChild(d); });
    const el = $('rScore'), t0 = performance.now();
    const tick = (now) => { const k = Math.min(1, (now - t0) / 1100); el.textContent = Math.round(sc * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    $('rushSave').hidden = !saveNoteDue();
    $('rushOverlay').classList.add('show');
    if (rec) { sfx.win(); confetti(70); face($('mGame'), 'celebrate', 3000); } else { sfx.start(); face($('mGame'), prev - sc <= prev * 0.2 ? 'surprised' : 'wink', 2000); }
    if (up) setTimeout(() => showLevelUp(up), 1500);
  }
  async function shareScore() {
    const sc = state && state.rush ? state.score : save.rushBest || 0;
    const txt = L().shareTxt(sc, rankName()) + '\n' + GAME_URL;
    if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (await copyText(txt)) toast(L().shareCopied, 2600);
  }
  $('btnRush').addEventListener('click', () => { ensureAudio(); startRush(); });
  $('rAgain').addEventListener('click', () => { $('rushOverlay').classList.remove('show'); startRush(); });
  $('rCity').addEventListener('click', () => { $('rushOverlay').classList.remove('show'); renderCity(); show('city'); const m = $('mCity'); face(m, 'happy'); hop(m); });
  $('rShare').addEventListener('click', shareScore);

  /* ---------------- boot ---------------- */
  save.cur = Math.min(save.cur || 0, unlocked());
  applyLang();
  stage.start();
  layout();
  F.loadSkinImgs('img/', () => { stage.skin = save.skin; if (stage.cell) stage.resize(stage.cell, true); if (state) renderGoals(); });
  maybeRestore();
  setTimeout(coachCity, 1300);
  window.__m3 = { startRush, rushEnd, addXp, missions, get rushState() { return state; }, get coach() { return coach; }, get board() { return board; }, get state() { return state; }, get busy() { return busy; }, trySwap, startLevel, tapFire, save: () => save, stage };
})();
