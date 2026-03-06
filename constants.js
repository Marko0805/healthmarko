export const HABITS = [
  { id:1, emoji:'🧴', label:'Skincare AM',   category:'morning', xp:10, desc:'Glow up starts here' },
  { id:2, emoji:'🥣', label:'Eat Breakfast', category:'morning', xp:10, desc:'Fuel the machine' },
  { id:3, emoji:'💊', label:'Magnesium',      category:'morning', xp:10, desc:'Deep sleep unlocked' },
  { id:4, emoji:'👟', label:'10k Steps',      category:'day',     xp:20, desc:'Move or decay' },
  { id:5, emoji:'💧', label:'Drink 2L Water', category:'day',     xp:15, desc:'Hydrate or diedrate' },
  { id:6, emoji:'🧘', label:'Yoga Exercise',  category:'day',     xp:20, desc:'Flex on the past you' },
  { id:7, emoji:'💪', label:'Workout',         category:'evening', xp:25, desc:'Build the body' },
  { id:8, emoji:'🌙', label:'Skincare PM',    category:'evening', xp:10, desc:'Night repair activated' },
  { id:9, emoji:'🛏️', label:'Sleep by 2am',  category:'night',   xp:15, desc:'Recovery is gains' },
];

export const DAYS = ['MON','TUE','WED','THU','FRI','SAT','SUN'];
export const MAX_DAILY_XP  = HABITS.reduce((a,h) => a+h.xp, 0);
export const MAX_WEEKLY_XP = MAX_DAILY_XP * 7;

export const LEVELS = [
  { level:1, title:'ROOKIE',    min:0,              color:'#94a3b8', glow:'rgba(148,163,184,0.4)' },
  { level:2, title:'GRINDER',   min:200,            color:'#4ade80', glow:'rgba(74,222,128,0.4)'  },
  { level:3, title:'WARRIOR',   min:400,            color:'#38bdf8', glow:'rgba(56,189,248,0.4)'  },
  { level:4, title:'BEAST',     min:600,            color:'#c084fc', glow:'rgba(192,132,252,0.4)' },
  { level:5, title:'LEGEND',    min:800,            color:'#fb923c', glow:'rgba(251,146,60,0.4)'  },
  { level:6, title:'GOD MODE',  min:MAX_WEEKLY_XP,  color:'#F5C842', glow:'rgba(245,200,66,0.5)'  },
];

export const CAT_STYLE = {
  morning: { accent:'#fb923c', glow:'rgba(251,146,60,0.3)',  label:'MORNING', icon:'☀️' },
  day:     { accent:'#38bdf8', glow:'rgba(56,189,248,0.3)',  label:'DAY',     icon:'⚡' },
  evening: { accent:'#c084fc', glow:'rgba(192,132,252,0.3)', label:'EVENING', icon:'🌆' },
  night:   { accent:'#4ade80', glow:'rgba(74,222,128,0.3)',  label:'NIGHT',   icon:'🌙' },
};

export const DUKE_QUOTES = [
  "Haha, you sexy fucker — keep going.",
  "Come get some... discipline. Now.",
  "Nobody messes with a guy who does his skincare.",
  "Balls of steel. Also excellent bone structure.",
  "Your future self just texted — he said you're his hero.",
  "That's one small tick for man, one giant glow-up for mankind.",
  "Hydrate or diedrate, king. Literal facts.",
  "NPC behavior? Never heard of her.",
  "No cap, you're genuinely built different rn.",
  "The gym called. It misses you. You showed up. Legend.",
  "Your skin is about to be so smooth they'll call it plot armor.",
  "Sigma grindset activated. Unironically this time.",
  "What are you waiting for? The gains aren't gonna build themselves.",
  "I should've been a model... wait, that's you now.",
  "Day by day, inch by inch, you're becoming him.",
  "Even Duke takes his magnesium. Don't be a clown.",
  "That's it. That's the check. That's the move. LFG.",
  "Your jawline is loading... please complete more habits.",
  "Another one bites the dust. That dust being your laziness.",
  "You absolute unit. Certified glowup behavior.",
];

export const STORAGE_KEY = 'godmode_v2';
