/**
 * The Campfire's question bank: one closing question a class can really answer. Data only.
 * Each entry: [question, follow-up, [sentence starters]]. {word} and {words} are filled with words the
 * class met in the app; an entry that needs a word is left out when there is none.
 * No question claims to know what the coursebook lesson was about.
 *
 * BY_LEAGUE: questions for any evening, one shelf per Quest League.
 * BY_MOMENT: questions about something the app saw happen today, by band (see campfireDay.mjs).
 */
export const BY_LEAGUE = {
    prejunior: [
        ['😊 What made you smile today?', 'Show us with your face!', ['I like…', 'Happy!']],
        ['🤝 Who helped you today?', 'Send them a little wave.', ['My friend…', 'Thank you!']],
        ['🌟 What can we do again next time?', 'Show us with your hands.', ['Let’s…', 'I can…']],
        ['🎵 What was loud today? What was quiet?', 'Make the sound very softly.', ['Loud!', 'Quiet…']],
        ['🎨 What colour was your day?', 'Point to something that colour.', ['It’s yellow!', 'It’s blue!']],
        ['🧸 What did your hands do today?', 'Show us, with no words.', ['Look!', 'I can…']],
        ['🐾 Which animal are you now: a sleepy cat or a busy bee?', 'Show us!', ['I’m a cat!', 'I’m a bee!']],
        ['👋 What English word can you say by the fire?', 'Say it like a mouse, then like a lion.', ['Hello!', 'I can say…']]
    ],
    juniorA: [
        ['What was the most fun part of our lesson?', 'Why did you like it?', ['I liked…', 'It was fun.']],
        ['What little brave thing did you try today?', 'How did it feel?', ['I tried…', 'I felt…']],
        ['Who was kind to you today?', 'What can you say to them?', ['Thank you for…', 'You are…']],
        ['What can you do now in English?', 'Show us or tell us.', ['I can…', 'Look, I can…']],
        ['What did you see in our classroom today?', 'Where is it?', ['I can see…', 'It is on the…']],
        ['Is it easy or hard to speak English today?', 'What helps you?', ['It is easy.', 'My friend helps me.']],
        ['What do you want to do next lesson?', 'Who do you want to do it with?', ['I want to…', 'With my friend…']],
        ['Which part of today would you draw?', 'What colours do you need?', ['I draw…', 'It is red and…']]
    ],
    juniorB: [
        ['How did someone help you learn today?', 'What could you say to them?', ['Thank you for…', 'You helped me…']],
        ['What was new for you today?', 'Can you use it in a sentence?', ['Today I learned…', 'It means…']],
        ['What did you do well today?', 'What do you want to do better?', ['I can…', 'I want to…']],
        ['What will you tell your family about today?', 'Say it in one sentence.', ['Today we…', 'I liked it when…']],
        ['When did you laugh today?', 'Who laughed with you?', ['I laughed when…', 'We…']],
        ['What was difficult today?', 'What did you do about it?', ['It was hard to…', 'I asked…']],
        ['Which three words describe our lesson?', 'Why did you choose them?', ['It was…', 'Because we…']],
        ['Who worked hard today? What did they do?', 'Give them a quiet clap.', ['I saw… working.', 'She helped…']]
    ],
    a: [
        ['What became a little easier today?', 'What helped you take that step?', ['At first…', 'Then I tried…']],
        ['When did our class work well together?', 'What can we carry into our next lesson?', ['We helped by…', 'Next time we could…']],
        ['Which idea from today would you share with a friend?', 'What makes it worth sharing?', ['I would tell them…', 'It is interesting because…']],
        ['If today was a film, what was the best scene?', 'Who was in it?', ['The best scene was when…', 'We were…']],
        ['What did you hear today that you want to remember?', 'Who said it?', ['I want to remember…', 'I heard…']],
        ['What question do you still have?', 'Who could help you with it?', ['I still don’t know why…', 'I could ask…']],
        ['What was harder than you expected?', 'How did you keep going?', ['I thought it was easy, but…', 'I tried again and…']],
        ['Which minute of today would you live again?', 'What happened in it?', ['I would go back to…', 'It was when…']]
    ],
    b: [
        ['What mistake taught you something today?', 'What do you do differently now?', ['I used to write…', 'Now I…']],
        ['Which idea from today would you teach a younger child?', 'Which example would you use?', ['First, I would show…', 'For example,…']],
        ['Who changed the way you think today?', 'What did they say or do?', ['I hadn’t thought about…', 'When… said…']],
        ['How is your English different from September?', 'Give us one example.', ['In September I couldn’t…', 'Now I can…']],
        ['What did our class do better than last week?', 'How did we manage it?', ['We were better at…', 'I think it’s because…']],
        ['If you could do one thing from today again, what would you change?', 'Why that?', ['I would…', 'I would change it because…']],
        ['When did you want to give up today? What kept you going?', 'What would you tell a friend?', ['I nearly stopped when…', 'I would say…']],
        ['Which part of today will be useful outside school?', 'Where will you use it?', ['I could use it when…', 'It will help me to…']]
    ],
    c: [
        ['What useful mistake did you make today?', 'Which strategy helped you fix it?', ['I realised that…', 'A strategy I could reuse is…']],
        ['Which moment changed how you understood something today?', 'What will you try differently next time?', ['I used to think…', 'Now I notice…']],
        ['How did another person’s idea improve yours?', 'How could you return the favour?', ['I hadn’t considered…', 'Building on that,…']],
        ['What did you avoid today because it was difficult?', 'What would be a small first step?', ['I kept putting off…', 'I could begin by…']],
        ['What was worth your effort today, and what wasn’t?', 'What would you do with the time?', ['It was worth…', 'Instead, I would…']],
        ['Which sentence did you say today that you are proud of?', 'How would you make it even better?', ['I managed to say…', 'I could add…']],
        ['What did our class need more of today?', 'What could you bring next time?', ['We needed…', 'I could bring…']],
        ['If you wrote one line about today in ten years, what would it be?', 'What would you leave out?', ['Looking back,…', 'I would leave out…']]
    ],
    d: [
        ['How did another point of view improve your thinking today?', 'How could we invite more voices?', ['I reconsidered…', 'We could make room by…']],
        ['What did you believe this morning that you doubt now?', 'What changed your mind?', ['I was convinced that…', 'What made me doubt was…']],
        ['Which habit helped you most today?', 'Which one would you happily drop?', ['What worked was…', 'I should stop…']],
        ['What is the difference between finishing a task and learning from it?', 'Which did you do today?', ['Finishing means…', 'Today I mostly…']],
        ['When did you choose the harder option today?', 'Was it the right choice?', ['I could have… but I…', 'In hindsight,…']],
        ['What would you like to be asked more often in class?', 'Ask it now to the person next to you.', ['I wish someone asked…', 'What I’d like to discuss is…']],
        ['Which conversation today is not finished yet?', 'How would you continue it?', ['We still haven’t agreed on…', 'I’d argue that…']],
        ['What did someone in this circle do today that deserves more notice?', 'Tell them now.', ['I noticed that…', 'It mattered because…']]
    ]
};

export const BY_MOMENT = {
    trial: {
        junior: [['What helped you get ready for today’s test?', 'What will you do the same next time?', ['I practised…', 'Next time I will…']]],
        mid: [['What helped you prepare for today’s test?', 'What would you change for the next one?', ['The best help was…', 'I will change…']],
            ['Which part of today’s test were you ready for?', 'And which part surprised you?', ['I was ready for…', 'I didn’t expect…']]],
        upper: [['Which preparation strategy paid off today?', 'Which one will you drop?', ['What worked was…', 'I will stop…']],
            ['What would you tell yourself the evening before a test like today’s?', 'Would you have listened?', ['I would say…', 'Honestly,…']]]
    },
    quiz: {
        junior: [['Which quiz question made you think the most?', 'What helped you find the answer?', ['The question about…', 'I remembered…']]],
        mid: [['Which quiz question made you think the most?', 'What would help you next time?', ['The hardest one was…', 'Next time I will…']],
            ['Which quiz answer could you explain to a friend now?', 'Explain it in one sentence.', ['The answer is… because…', 'You say… when…']]],
        upper: [['Which quiz answer surprised you?', 'What does it tell you about how you learn?', ['I was surprised that…', 'It shows I…']],
            ['Which wrong answer in the quiz was tempting?', 'Why did it look right?', ['I nearly chose…', 'It looked right because…']]]
    },
    story: {
        early: [['📖 What happened in our story?', 'Show us with your hands!', ['Look!', 'The…']]],
        junior: [['What should happen next in our story?', 'Who will be brave?', ['Next,…', 'Suddenly,…']]],
        mid: [['What should happen next in our story, and why?', 'Which new word could be in it?', ['I think… because…', 'The next scene…']]],
        upper: [['What should our story’s next chapter reveal?', 'How could it surprise the reader?', ['Little did they know…', 'The twist could be…']]]
    },
    game: {
        early: [['🎲 Did you like our game?', 'Show us your favourite part!', ['Yes!', 'I like…']]],
        junior: [['What did your team do well in our game?', 'What was the best moment?', ['We…', 'The best moment was…']]],
        mid: [['What did your team learn from today’s game?', 'What would you do differently?', ['We learned to…', 'Next time we would…']]],
        upper: [['What decided today’s game: luck, knowledge or teamwork?', 'What makes you say that?', ['I’d say it was…', 'The turning point was…']]]
    },
    quest: {
        junior: [['What did you do for our quest today?', 'Who helped you?', ['I…', 'We did it together.']]],
        mid: [['What did our class quest need from you today?', 'What does it need next?', ['I helped by…', 'Next we need…']]],
        upper: [['What was your real contribution to today’s quest?', 'What would you hand on to the next team?', ['My part was…', 'I’d tell them…']]]
    },
    Teamwork: {
        early: [['🤝 Who did you help today?', 'Give them a high five.', ['I helped…', 'My friend…']]],
        junior: [['Who was a good team today?', 'What did they do?', ['They helped…', 'We worked…']]],
        mid: [['How did your team solve something together today?', 'Who had the first idea?', ['Together we…', 'It started when…']]],
        upper: [['When did working together beat working alone today?', 'When didn’t it?', ['Together we managed…', 'Alone I would have…']]]
    },
    Creativity: {
        early: [['🎨 What did you make today?', 'Show us its shape in the air.', ['It’s a…', 'Look!']]],
        junior: [['Who had a surprising idea today?', 'What was it?', ['The idea was…', 'I liked it because…']]],
        mid: [['Which idea today was completely new?', 'Where could we take it next?', ['I had never thought of…', 'We could…']]],
        upper: [['Which unusual idea today deserved more time?', 'How would you develop it?', ['I’d like to go back to…', 'We could take it further by…']]]
    },
    Respect: {
        early: [['👂 Who listened to you today?', 'Say thank you to them.', ['Thank you!', 'My friend…']]],
        junior: [['What kind words did you hear today?', 'Say them again to someone.', ['I heard…', 'You are…']]],
        mid: [['When did someone listen to you well today?', 'How did you know?', ['I felt heard when…', 'They looked at…']]],
        upper: [['When did we disagree well today?', 'What made it respectful?', ['We didn’t agree about…', 'It stayed kind because…']]]
    },
    Focus: {
        early: [['👀 When were we very, very quiet today?', 'Can we do it now for five seconds?', ['Shhh…', 'Now!']]],
        junior: [['When did you work really hard today?', 'What helped you?', ['I worked hard when…', 'It was quiet.']]],
        mid: [['When did you forget about the clock today?', 'What were you doing?', ['Time flew when…', 'I was…']]],
        upper: [['What broke your concentration today, and what brought it back?', 'What will you try tomorrow?', ['I lost focus when…', 'It helped to…']]]
    },
    words: {
        early: [['🔤 Can you say these words with us: {words}?', 'Say them loudly, then quietly!', ['{word}!', 'I can say…']]],
        junior: [['Which word would you take on an adventure: {words}?', 'Can you put it in a sentence?', ['My word is…', 'I can see…']],
            ['Can you make a sentence with “{word}”?', 'Can a partner make a different one?', ['I have got…', 'There is…']]],
        mid: [['Which of our words will you keep: {words}?', 'Use it in a sentence about your life.', ['I will keep… because…', 'Yesterday I…']],
            ['How would you explain “{word}” without translating it?', 'Can you give an example?', ['It means something like…', 'For example,…']]],
        upper: [['Use “{word}” in a sentence that is true for you.', 'Which other word could follow it?', ['Personally,…', 'In my experience,…']],
            ['Which of these words is hardest to use well: {words}?', 'What would help you remember it?', ['The tricky part is…', 'I will remember it by…']]]
    }
};

/** The goodnight line about next time: an invitation, never a claim about the next lesson. */
export const NEXT_TIME = {
    early: ['Bring your kind hands and curious eyes. 🌟', 'Next time, a new little adventure! ✨', 'Sleep well, little heroes. See you soon! 🌙'],
    junior: ['Bring one new word you hear this week.', 'Find one English word outside class and bring it to the fire.', 'Next time, tell us one thing you did in English.', 'Teach one word to someone at home.'],
    mid: ['Bring one question you would like to ask.', 'Notice one English word outside class and bring it back to the fire.', 'Next time, surprise us with one sentence you made yourself.', 'Listen to one English song and bring us a line you like.'],
    upper: ['Bring one question worth arguing about.', 'Notice how somebody says no politely in English this week.', 'Next time, bring a sentence you wish you had written.', 'Find one thing in English this week that nobody asked you to read.']
};

/** Said as the fire is lit, and as it goes to sleep: the same quiet world, different evenings. */
export const FIRE_TALES = [
    'Every small effort leaves a little light. Tonight, we gather ours.',
    'A fire needs many small branches. We brought them today.',
    'The day is over. Its light is still here with us.',
    'Come close. The best part of a journey is telling it.'
];
export const CLOSING_LINES = [
    'Our fire rests. What we learned stays with us.',
    'The embers sleep. Our light goes home with us.',
    'Good night, fire. Thank you for this day.',
    'The flames are quiet now. We were good company.'
];
