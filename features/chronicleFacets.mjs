// features/chronicleFacets.mjs
// The finer reading of a language note. "Grammar is weak" names a skill; "he says he go" names the
// exact thing to teach. A facet is that exact thing, found in the teacher's own Greek or English,
// with why it happens to a Greek speaker and one small move for it.
//
//   theme   the lexicon theme it belongs to (features/noteLexicon.mjs)
//   en/gr   wording, in the lexicon's own pattern language ("\<" marks a word start; Greek is
//           written without accents and matched by sound, so typos and Greeklish match too)
//   whole   read on the whole sentence, because "but / αλλά" sits in the middle of it
//   why     why this happens (first language, age, or how it was learned)
//   move    one move of a few minutes
//
// Sounds follow the known contrast between the two languages. Note that Greek DOES have the
// "th" sounds (θ, δ), so they are not listed as a difficulty; the spelling "th" can still be.
// Pure data. Read by features/classGreenhouseNotes.mjs#readNote.

import { tr } from './adviceLanguage.mjs';

export const FACETS = [
    // ---------------------------------------------------------------- grammar
    { id: 'third-s', theme: 'grammar', label: 'The -s in "he goes"', labelEl: 'Το -s στο «he goes»',
        en: ['third person', '\\<(he|she|it) (go|play|like|have|want|eat|live|do|say|watch|read)\\b(?=["\' .,!?)]|$)', '(forgets?|drops?|misses|leaves out) (the )?(final |third person )?-?s\\b'],
        gr: ['τριτο προσωπο', '(ξεχναει|τρωει|παραλειπει|δεν βαζει) το (τελικο )?-?s\\b', 'το s στο τριτο'],
        why: ['Greek changes every verb ending, so one lonely -s that adds no meaning is easy to skip.', 'Στα ελληνικά αλλάζει κάθε κατάληξη. Ένα μόνο -s που δεν προσθέτει νόημα περνάει απαρατήρητο.'],
        move: ['Talk about a hero, not about "I": five true sentences on what Messi or a pet does every day.', 'Μιλήστε για έναν ήρωα και όχι για το «εγώ»: πέντε αληθινές προτάσεις για το τι κάνει κάθε μέρα ο Μέσι ή ένα κατοικίδιο.'] },
    { id: 'articles', theme: 'grammar', label: 'a, an, the', labelEl: 'Άρθρα a, an, the',
        en: ['\\<articles?\\b', '(forgets?|misses|drops?|no|without) (the )?["\']?(a|an|the)["\']?( and ["\']?(a|an|the)["\']?)?(?= (before|in front|with nouns)|[.,!]|$)', '"the" (everywhere|with names|before names)'],
        gr: ['αρθρα', '(ξεχναει|δεν βαζει|τρωει|παραλειπει) το ["\'«]?(a|an|the)\\b', 'βαζει (παντου )?["\'«]?the\\b'],
        why: ['Greek puts an article before names and general ideas (ο Νίκος, η αγάπη) and often none where English needs "a" (είμαι μαθητής).', 'Τα ελληνικά βάζουν άρθρο σε ονόματα και γενικές έννοιες (ο Νίκος, η αγάπη) και συχνά κανένα εκεί που τα αγγλικά θέλουν «a» (είμαι μαθητής).'],
        move: ['Teach it as one block, "a dog", never "dog": new words go on the wall with their article.', 'Διδάξτε το σαν μία λέξη, «a dog» και ποτέ σκέτο «dog»: οι νέες λέξεις μπαίνουν στον τοίχο με το άρθρο τους.'] },
    { id: 'no-subject', theme: 'grammar', label: 'Missing he, she, it', labelEl: 'Λείπει το he, she, it',
        en: ['(no|without|forgets?( the)?|drops?( the)?|misses( the)?|missing) (subject|pronouns?|personal pronouns?|"?it"?(?= (is|at|before)))', '\\<says "?is (raining|cold|hot|big|nice)'],
        gr: ['(χωρις|ξεχναει (το|τα)|δεν βαζει|παραλειπει (το|τα)|τρωει (το|τα)) (υποκειμενο|προσωπικες αντωνυμιες|αντωνυμιες)', 'λεει ["\'«]?is (raining|cold|hot|big)'],
        why: ['The Greek verb already says who (βρέχει, παίζει), so "Is raining" feels complete.', 'Το ελληνικό ρήμα λέει ήδη ποιος (βρέχει, παίζει), οπότε το «Is raining» μοιάζει ολόκληρο.'],
        move: ['Clap the sentence: every English sentence needs a "who" clap before the verb clap.', 'Χτυπήστε την πρόταση με παλαμάκια: κάθε αγγλική πρόταση θέλει ένα «ποιος» πριν από το ρήμα.'] },
    { id: 'questions', theme: 'grammar', label: 'Questions with do and does', labelEl: 'Ερωτήσεις με do και does',
        en: ['(forming|form|making|make|asking|word order in|mistakes in|forgets? (do|does|did) in|trouble with) (the )?questions?\\b(?! (about|from))', '\\<you like\\?', '(forgets?|without|no) (do|does|did)(/| and | or |\\b)', '\\<auxiliar'],
        gr: ['(ερωτησεις (με|χωρις) (το )?(do|does|did))', '(ξεχναει|χωρις|δεν βαζει) (το |τα )?(do|does|did)\\b', 'βοηθητικ\\p{L}* ρημα', 'δεν (μπορει να )?(σχηματιζ|φτιαχν)\\p{L}* ερωτησ'],
        why: ['Greek asks with the voice alone (Σ\' αρέσει;), so "You like it?" sounds like a full question.', 'Στα ελληνικά η ερώτηση γίνεται μόνο με τη φωνή (Σ\' αρέσει;), οπότε το «You like it?» μοιάζει σωστό.'],
        move: ['Play "Find someone who": the child must ask "Do you…?" ten times for a real reason.', 'Παίξτε «Find someone who»: πρέπει να ρωτήσει «Do you…?» δέκα φορές για πραγματικό λόγο.'] },
    { id: 'present-perfect', theme: 'grammar', label: 'Present perfect', labelEl: 'Present perfect',
        en: ['present perfect', 'perfect tenses?', '\\<have (done|been|gone)\\b', '(for|since) and (for|since)'],
        gr: ['present perfect', 'παρακειμεν', '(μπερδευει|μπλεκει) (το )?(for|since)'],
        why: ['Greek has a perfect too (έχω πάει) but uses the past for news and the present with "for three years".', 'Έχουμε κι εμείς παρακείμενο (έχω πάει), αλλά λέμε τα νέα με αόριστο και το «τρία χρόνια τώρα» με ενεστώτα.'],
        move: ['A time line on the floor: step on "then" for the past, stand across "then to now" for the perfect.', 'Μια γραμμή του χρόνου στο πάτωμα: πατάμε στο «τότε» για τον past, στεκόμαστε από το «τότε» ως το «τώρα» για τον perfect.'] },
    { id: 'tense-mix', theme: 'grammar', label: 'Mixing the tenses', labelEl: 'Μπερδεύει τους χρόνους',
        en: ['(mix(es|ing)?( up)?|confus(es|ing)|muddles?) (the |his |her |their )?(tenses|past|present|verb)', 'present (simple|continuous) (and|with|or) present', '(irregular|past) (verbs|forms)', '\\<goed\\b'],
        gr: ['(μπερδευει|μπλεκει|συγχεει) (τους |τον )?(χρον|ενεστωτα|αοριστο)', 'ανωμαλα ρηματα', 'χρονους'],
        why: ['Greek uses one present for "I play" and "I am playing", so two English presents look like a trick.', 'Τα ελληνικά έχουν έναν ενεστώτα για το «I play» και το «I am playing», οπότε οι δύο αγγλικοί μοιάζουν με παγίδα.'],
        move: ['Tie each tense to one word on the wall ("every day", "now", "yesterday") and choose the word first.', 'Δέστε κάθε χρόνο με μία λέξη στον τοίχο («every day», «now», «yesterday») και διαλέγετε πρώτα τη λέξη.'] },
    { id: 'prepositions', theme: 'grammar', label: 'in, on, at', labelEl: 'Προθέσεις in, on, at',
        en: ['preposition', '\\<(in|on|at)(,| and | or |/) ?(in|on|at)\\b'], gr: ['προθεσ\\p{L}*', '(μπερδευει|μπλεκει) (το |τα )?(in|on|at)\\b'],
        why: ['One Greek word, σε, covers in, on, at and to.', 'Ένα ελληνικό «σε» κάνει τη δουλειά των in, on, at και to.'],
        move: ['Hide the toy: ask where it is with a box, a table and a door, and answer with the whole phrase.', 'Κρύψε το παιχνίδι: πού είναι; Με κουτί, τραπέζι και πόρτα, και απάντηση με ολόκληρη τη φράση.'] },
    { id: 'plural', theme: 'grammar', label: 'Plurals', labelEl: 'Πληθυντικός',
        en: ['plurals?\\b', '\\<(childrens|mans|foots|informations|homeworks|furnitures)\\b', 'uncountable', '\\<(bigs|reds|beautifuls)\\b', 'much and many'], gr: ['πληθυντικ', 'μη αριθμησιμ', 'much (και|με) many'],
        why: ['Greek adjectives take a plural and words like information and hair can be counted, so "reds cars" and "informations" are logical.', 'Στα ελληνικά βάζουμε πληθυντικό και στο επίθετο, και μετράμε «πληροφορίες» και «μαλλιά», άρα τα «reds cars» και «informations» έχουν λογική.'],
        move: ['Sort ten picture cards into "I can count it" and "I cannot", then say each one.', 'Χωρίστε δέκα εικόνες σε «μετριέται» και «δεν μετριέται» και μετά πείτε την καθεμία.'] },
    { id: 'word-order', theme: 'writing', label: 'Word order', labelEl: 'Σειρά λέξεων',
        en: ['word order', '(order|sequence) of (the )?words', 'words in the wrong order'], gr: ['σειρα (των )?λεξεων', 'συντακτικ', '(μπερδευει|αλλαζει) τη σειρα'],
        why: ['Greek endings show who does what, so its words can move. In English the place of the word is its meaning.', 'Στα ελληνικά οι καταλήξεις δείχνουν ποιος κάνει τι, οπότε οι λέξεις μετακινούνται. Στα αγγλικά η θέση είναι το νόημα.'],
        move: ['Human sentence: each child holds one word card and the class moves them into order.', 'Ζωντανή πρόταση: κάθε παιδί κρατάει μία λέξη και η τάξη τα βάζει στη σειρά.'] },
    { id: 'word-by-word', theme: 'writing', label: 'Translates word by word', labelEl: 'Μεταφράζει λέξη λέξη',
        en: ['translat(es|ing) (word (by|for) word|literally|from greek|every word)', 'greek (sentences|syntax) (in|with) english', '\\<(make|makes) (a )?(bath|shower|homework)\\b', '\\<have (\\d+|ten|nine|eight) years\\b'], gr: ['μεταφραζει (λεξη (προς |με )?λεξη|κατα λεξη|απο τα ελληνικα)', 'κατα λεξη', 'σκεφτεται στα ελληνικα'],
        why: ['Many everyday phrases do not match (κάνω μπάνιο is "have a bath", είμαι δέκα χρονών has no "have").', 'Πολλές καθημερινές φράσεις δεν ταιριάζουν (κάνω μπάνιο = have a bath, κάνω λάθος = make a mistake).'],
        move: ['Collect whole phrases, not words: a "phrase of the day" with a gesture.', 'Μαζέψτε φράσεις και όχι λέξεις: η «φράση της ημέρας» με μια κίνηση.'] },

    // ---------------------------------------------------------------- spelling and writing
    { id: 'by-sound', theme: 'spelling', label: 'Spells by sound', labelEl: 'Γράφει όπως ακούγεται',
        en: ['(the way|as|how) (they|it|he|she|words?) sounds?', 'by (the )?sound', 'phonetic(ally| spelling)', 'sounds? (the words? )?out'], gr: ['(οπως|καταπως) (τα |το |τις |την )?(ακου|προφερ)', 'φωνητικα'],
        why: ['It is a clever strategy, and it works for reading Greek. English vowels need patterns on top of it.', 'Είναι έξυπνη στρατηγική και δουλεύει στην ανάγνωση των ελληνικών. Τα αγγλικά φωνήεντα θέλουν και μοτίβα.'],
        move: ['Take one pattern a week (-ight, -ee-, magic e) and hunt it in the reading text.', 'Ένα μοτίβο την εβδομάδα (-ight, -ee-, magic e) και κυνήγι μέσα στο κείμενο.'] },
    { id: 'silent-double', theme: 'spelling', label: 'Silent and double letters', labelEl: 'Άηχα και διπλά γράμματα',
        en: ['silent (letters?|e|k)', 'double (letters?|consonants?)', 'magic e'], gr: ['αηχα', 'διπλα (γραμματα|συμφωνα)', 'αφωνα γραμματα'],
        why: ['They cannot be heard, so the ear is no help. The eye has to learn them.', 'Δεν ακούγονται, άρα το αυτί δεν βοηθάει. Πρέπει να τα μάθει το μάτι.'],
        move: ['Colour only the letter that hides: k in knife, the second p in happy.', 'Χρωματίστε μόνο το γράμμα που κρύβεται: το k στο knife, το δεύτερο p στο happy.'] },
    { id: 'letter-mix', theme: 'spelling', label: 'Turns or swaps letters', labelEl: 'Αντιστρέφει ή μπερδεύει γράμματα',
        en: ['(mix(es)?( up)?|confus(es|ing)|revers(es|ed|ing)|swaps?|flips?) (the )?(letters?|b and d|b/d|d and b|p and q)', 'b (and|/|with) d\\b', 'mirror (writing|letters)', 'letters? (backwards|reversed|in the wrong order)'], gr: ['(αντιστρεφει|μπερδευει|αναποδογυριζει|μπλεκει) (τα )?γραμματα', 'καθρεφτικ', '(το )?b (και|με) (το )?d\\b', '(παραλειπει|τρωει|ξεχναει) γραμματα'],
        why: ['Common and normal in the first years of English, when a second alphabet meets the first. Later on it is worth watching.', 'Συχνό και φυσιολογικό στα πρώτα χρόνια, όταν ένα δεύτερο αλφάβητο συναντά το πρώτο. Αργότερα θέλει παρατήρηση.'],
        move: ['One letter at a time: trace it big in the air while saying its sound, then write one word with it.', 'Ένα γράμμα τη φορά: μεγάλο στον αέρα λέγοντας τον ήχο του, μετά μία λέξη με αυτό.'] },
    { id: 'greek-letters', theme: 'spelling', label: 'Greek letters in English words', labelEl: 'Ελληνικά γράμματα στα αγγλικά',
        en: ['greek letters?', '(mix(es)?( up)?|confus(es|ing)) (the )?(two |greek and english )?alphabets?', 'greek and english letters'], gr: ['ελληνικα γραμματα', '(μπερδευει|μπλεκει|ανακατευει) (τα )?(δυο )?αλφαβητ', 'ελληνικα και αγγλικα γραμματα'],
        why: ['P, H, B, X, v and n look the same in both alphabets and sound different.', 'Τα P, H, B, X, v και n μοιάζουν ίδια στα δύο αλφάβητα και ακούγονται αλλιώς.'],
        move: ['A "false twins" card on the desk with only those letters and a picture for each.', 'Μια κάρτα «ψεύτικοι δίδυμοι» στο θρανίο, μόνο με αυτά τα γράμματα και μια εικόνα στο καθένα.'] },
    { id: 'short-texts', theme: 'writing', label: 'Writes very little', labelEl: 'Γράφει πολύ λίγα',
        en: ['writes? (very |too |only )?(little|few|one|two|a few|short)', '(one|two)[- ]word (answers|sentences)', '(blank|empty) (page|paper)', 'doesn\'?t know what to write'], gr: ['γραφει (πολυ |μονο )?(λιγ|ελαχιστ|μια|δυο|μονολεκτικ)', 'λευκη (σελιδα|κολλα)', 'δεν ξερει τι να γραψει'],
        why: ['Ideas, spelling and grammar all at once is too much to hold.', 'Ιδέες, ορθογραφία και γραμματική μαζί είναι πολλά για να τα κρατήσει.'],
        move: ['Split it: first four quick drawings, then one sentence under each.', 'Σπάστε το: πρώτα τέσσερα γρήγορα σκίτσα, μετά μία πρόταση κάτω από το καθένα.'] },
    { id: 'joining', theme: 'writing', label: 'Only short, separate sentences', labelEl: 'Μόνο μικρές, κοφτές προτάσεις',
        en: ['(doesn\'?t|never|can\'?t) (link|join|connect)', '(linking|joining) words', 'connectors?', 'run-on'], gr: ['(δεν )?συνδε\\p{L}* (τις |τα )?(προτασ|ιδεες)', 'συνδετικ', 'συνδεσμ'],
        why: ['Joining ideas grows after single sentences feel safe.', 'Η σύνδεση έρχεται αφού οι απλές προτάσεις γίνουν σίγουρες.'],
        move: ['Give three cards, and, but, because: one must appear in every second sentence.', 'Τρεις κάρτες, and, but, because: μία πρέπει να υπάρχει σε κάθε δεύτερη πρόταση.'] },
    { id: 'handwriting', theme: 'writing', label: 'Handwriting', labelEl: 'Γραφικός χαρακτήρας',
        en: ['handwriting', '(illegible|unreadable)', 'can\'?t read (his|her|their) writing'], gr: ['γραφικ\\p{L}* χαρακτηρ', 'δυσαναγνωστ', 'δεν διαβαζονται τα γραμματα', '(ασχημα|κακα) γραμματα'],
        why: ['Forming new letter shapes takes attention away from the words.', 'Ο σχηματισμός νέων γραμμάτων παίρνει προσοχή από τις λέξεις.'],
        move: ['Wider lines and half the amount. Judge the English, not the lines.', 'Πιο φαρδιές γραμμές και η μισή ποσότητα. Κρίνε τα αγγλικά, όχι τις γραμμές.'] },

    // ---------------------------------------------------------------- reading and understanding
    { id: 'word-by-word-reading', theme: 'reading', label: 'Reads word by word', labelEl: 'Διαβάζει συλλαβιστά',
        en: ['word[- ]by[- ]word(?! (from|into))(?<!translates word by word)', 'reads? (very )?slow', 'syllable by syllable', 'decod(es|ing)', 'stumbles?', 'sounding out every'], gr: ['συλλαβιστ', 'συλλαβιζ', 'κομπιαζ', 'διαβαζει (πολυ |παρα πολυ )?αργα', 'κολλαει (στις λεξεις|στην αναγνωσ)'],
        except: { en: ['translat'], gr: ['μεταφραζ'] },
        why: ['The energy goes into the letters, so little is left for the meaning.', 'Η ενέργεια πάει στα γράμματα και μένει λίγη για το νόημα.'],
        move: ['The same short text three days running: with you, with a partner, alone.', 'Το ίδιο μικρό κείμενο τρεις μέρες στη σειρά: μαζί σου, με ζευγάρι, χωρίς βοήθεια.'] },
    { id: 'reads-no-meaning', theme: 'listening', whole: true, label: 'Reads well, misses the meaning', labelEl: 'Διαβάζει αλλά δεν καταλαβαίνει',
        en: ['reads? (well |fluently |nicely |aloud )?but (doesn\'?t|does not|can\'?t|cannot) (understand|get|answer|explain)', '(reading )?comprehension', 'doesn\'?t understand what (he|she|they) reads?'], gr: ['διαβαζει .{0,24}(δεν|χωρις να) (καταλαβ|κατανο)', 'κατανοηση κειμεν', 'δεν καταλαβαινει (αυτο που |οτι |τι )?διαβαζ'],
        why: ['Good sounds can hide missing words. Greek trains children to read aloud perfectly without knowing a word.', 'Η καλή ανάγνωση κρύβει τις άγνωστες λέξεις. Στα ελληνικά μπορείς να διαβάσεις τέλεια κάτι που δεν ξέρεις.'],
        move: ['Before reading, one question to answer. After reading, draw what happened in one minute.', 'Πριν την ανάγνωση, μία ερώτηση. Μετά, ένα σκίτσο του τι έγινε σε ένα λεπτό.'] },
    { id: 'guesses', theme: 'reading', label: 'Guesses from the first letter', labelEl: 'Μαντεύει από το πρώτο γράμμα',
        en: ['guess(es|ing) (the )?(words?|from|instead)', 'first letter'], gr: ['μαντευει', 'απο το πρωτο γραμμα', 'στην τυχη'],
        why: ['Guessing is quicker than looking to the end of the word.', 'Το μάντεμα είναι πιο γρήγορο από το να κοιτάξεις ως το τέλος της λέξης.'],
        move: ['Cover the start of the word and read the ending first: -ing, -ook, -ight.', 'Κρύψε την αρχή και διαβάστε πρώτα το τέλος της λέξης: -ing, -ook, -ight.'] },
    { id: 'instructions', theme: 'listening', label: 'Lost in the instructions', labelEl: 'Χάνεται στις οδηγίες',
        en: ['(doesn\'?t|didn\'?t|does not|can\'?t) (understand|follow|get) (the |my |oral |english )?instructions? in english', '(doesn\'?t|didn\'?t|does not|can\'?t) understand (the |my |oral |english )?instructions?', 'asks? what to do', 'what do (we|i) do\\?', 'waits? for the greek'], gr: ['δεν καταλαβαιν\\p{L}* (τις |την )?(οδηγι|εκφωνησ)', 'ρωταει (συνεχεια )?τι (πρεπει να |να )?κανει', 'εκφωνησεις', 'περιμενει τα ελληνικα'],
        why: ['Classroom English is its own vocabulary, and nobody tests it.', 'Τα αγγλικά της τάξης είναι ξεχωριστό λεξιλόγιο που δεν το εξετάζει κανείς.'],
        move: ['Always the same ten phrases, each with the same gesture. A helper shows the first step.', 'Πάντα οι ίδιες δέκα φράσεις, η καθεμία με την ίδια κίνηση. Ένα παιδί δείχνει το πρώτο βήμα.'] },

    // ---------------------------------------------------------------- speaking and sounds
    { id: 'single-words', theme: 'speaking', label: 'Answers with one word', labelEl: 'Απαντά με μία λέξη',
        en: ['(one|single)[- ]words?( answers?)?\\b(?! sentences)', 'only (single )?words', 'yes (or|and|/) no answers', '(no|without|not in) full sentences'], gr: ['μονολεκτικ', 'μια λεξη', '(με )?μονο λεξεις', '(δεν|χωρις) (απαντα\\p{L}* (με )?)?(ολοκληρωμεν|πληρεις) (προτασ|απαντησ)'],
        why: ['One word is a real step: it shows understanding. The next step is a frame, not a demand.', 'Η μία λέξη είναι ένα αληθινό σκαλί: δείχνει ότι κατάλαβε. Το επόμενο είναι ένα πλαίσιο, όχι μια απαίτηση.'],
        move: ['Give the start: "I can see a…". Ten seconds with a partner, then you ask.', 'Δώσε την αρχή: «I can see a…». Δέκα δευτερόλεπτα με ζευγάρι και μετά ρωτάς.'] },
    { id: 'vowel-pairs', theme: 'pronunciation', label: 'ship or sheep, cat or cut', labelEl: 'ship ή sheep, cat ή cut',
        en: ['ship (and|or|/|with) sheep', '(long|short) (and (long|short) )?(vowels?|i|sounds?)', 'vowel sounds?', 'vowels?', '\\<cat (and|or|/) cut'], gr: ['φωνηεντα', 'μακρ\\p{L}* (και|φωνηεν|ι)', 'ship (και|με) sheep'],
        why: ['Greek has five vowels, English about twelve. ship/sheep and cat/cut fall into one Greek box.', 'Τα ελληνικά έχουν πέντε φωνήεντα, τα αγγλικά περίπου δώδεκα. Τα ship/sheep και cat/cut πέφτουν στο ίδιο ελληνικό κουτί.'],
        move: ['Two corners of the room, "ship" and "sheep": you say a word, they run to its corner.', 'Δύο γωνίες στην τάξη, «ship» και «sheep»: λες μια λέξη και τρέχουν στη σωστή.'] },
    { id: 'sh-s', theme: 'pronunciation', label: 'see or she, chip or tsip', labelEl: 'see ή she, chip ή τσιπ',
        en: ['\\<sh\\b', '\\<(ch|j)\\b( sound)?', '(s|see) (and|or|/|for|instead of) (sh|she)\\b', '(sh|she) (and|or|/|as) (s|see)\\b'], gr: ['(το|τον ηχο) (sh|ch|j)\\b', 'παχυ (σ|s)', '(σ|s) αντι (για )?(sh|σ)'],
        why: ['Greek has one "s", made between English see and she, and τσ, τζ instead of ch, j.', 'Το ελληνικό «σ» είναι ανάμεσα στο see και το she, και έχουμε τσ, τζ αντί για ch, j.'],
        move: ['Finger on lips for sh, a snake for s: "She sells sea shells", slowly, then fast.', 'Δάχτυλο στα χείλη για το sh, φίδι για το s: «She sells sea shells», αργά και μετά γρήγορα.'] },
    { id: 'h-r', theme: 'pronunciation', label: 'The h and the r', labelEl: 'Το h και το r',
        en: ['(the |letter |sound )["\']?(h|r)["\']? (sound|like|too|as)', '\\<(rolls?|rolled|trills?) (the |his |her |their )?r', 'r sound', 'h sound'], gr: ['(το )(h|r) (σαν|πολυ|βαρυ|ελληνικ)', 'σαν (χ|ρ)\\b'],
        why: ['Greek χ is stronger than h, and Greek ρ taps the tongue.', 'Το ελληνικό χ είναι πιο δυνατό από το h, και στο ρ η γλώσσα χτυπάει.'],
        move: ['h is only breath: fog a small mirror with "hat, hot, happy". For r, the tongue touches nothing.', 'Το h είναι μόνο ανάσα: θάμπωσε έναν καθρέφτη με «hat, hot, happy». Στο r η γλώσσα δεν αγγίζει τίποτα.'] },

    // ---------------------------------------------------------------- words and memory
    { id: 'forgets-words', theme: 'vocabulary', label: 'Learns words, then loses them', labelEl: 'Μαθαίνει λέξεις και τις ξεχνά',
        en: ['forgets? (the |all the |old )?(new )?words', '(doesn\'?t|can\'?t|cannot) remember (the |old )?(new )?words', 'forgets? (everything|them|it) (after|by|the next)', 'learns? .{0,20}(but|then|and) forgets?'], gr: ['ξεχναει (τις |τα |ευκολα |ολες )?(λεξ|παντα|ολα|γρηγορα|αμεσως)', 'δεν θυμαται (τις )?(λεξ|παλι)', 'τα μαθαινει και τα ξεχν'],
        why: ['Memory needs to be asked, not told. One evening of study fades within days.', 'Η μνήμη θέλει ερώτηση, όχι επανάληψη. Το διάβασμα ενός βραδιού σβήνει σε λίγες μέρες.'],
        move: ['Ask the same five words today, in two days and in a week. Tick them when they come back alone.', 'Ρώτα τις ίδιες πέντε λέξεις σήμερα, σε δύο μέρες και σε μία εβδομάδα. Τικ όταν έρχονται χωρίς βοήθεια.'] },
    { id: 'rote', theme: 'vocabulary', label: 'Learns by heart only', labelEl: 'Παπαγαλία',
        en: ['by heart', 'parrot', 'rote', 'memori[sz]es? (without|but|everything)'], gr: ['παπαγαλ', 'μαθαινει απ\'? ?εξω', 'αποστηθιζ'],
        why: ['Learning by heart is a habit school rewards. The word is stored without a use.', 'Η αποστήθιση είναι συνήθεια που το σχολείο ανταμείβει. Η λέξη μπαίνει χωρίς χρήση.'],
        move: ['Change one thing: the same word in a question, in a silly sentence, about someone in the class.', 'Άλλαξε ένα πράγμα: η ίδια λέξη σε ερώτηση, σε αστεία πρόταση, για κάποιον από την τάξη.'] },
    { id: 'false-friends', theme: 'vocabulary', label: 'False friends', labelEl: 'Ψευδόφιλες λέξεις',
        en: ['false friends?'], gr: ['ψευδοφιλ', 'ψευτοφιλ'],
        why: ['Hundreds of English words come from Greek, and some changed their meaning on the way (sympathetic is not συμπαθητικός).', 'Εκατοντάδες αγγλικές λέξεις είναι ελληνικές, και κάποιες άλλαξαν νόημα στον δρόμο (sympathetic δεν σημαίνει συμπαθητικός).'],
        move: ['Two lists on the wall: "true friends" (idea, music) and "false friends" (sympathetic, agenda).', 'Δύο λίστες στον τοίχο: «αληθινοί φίλοι» (idea, music) και «ψεύτικοι φίλοι» (sympathetic, agenda).'] },

    // ---------------------------------------------------------------- moments that explain a worry
    { id: 'test-nerves', theme: 'worry', label: 'Mostly before tests', labelEl: 'Κυρίως πριν από τεστ',
        en: ['(before|during|in|about) (the |a |every )?(tests?|exams?|dictations?)(?=.{0,30}(cr(y|ied|ies)|anxi|nerv|panic|stress|worr|blank))', '(cr(y|ied|ies)|anxi|nerv|panic|stress|worr|freez|afraid|scared|blank)\\p{L}*.{0,30}(before|during|in|about|of) (the |a |every )?(tests?|exams?|dictations?)'],
        gr: ['(αγχ|φοβ|κλαι|εκλαψ|πανικ|νευρικ|παγων|κολλα)\\p{L}*.{0,30}(τεστ|διαγωνισμ|ορθογραφια|εξετασ)', '(τεστ|διαγωνισμ|εξετασ)\\p{L}*.{0,30}(αγχ|φοβ|κλαι|εκλαψ|πανικ|παγων)'],
        why: ['The knowledge may be there and hidden by the moment.', 'Η γνώση μπορεί να υπάρχει και να την κρύβει η στιγμή.'],
        move: ['A practice paper with no mark, in the same seat and the same time, a lesson before the real one.', 'Ένα δοκιμαστικό χωρίς βαθμό, στην ίδια θέση και με τον ίδιο χρόνο, ένα μάθημα πριν το κανονικό.'] }
];

const BY_ID = new Map(FACETS.map((f) => [f.id, f]));

/** One facet in the teacher's language: { id, theme, label, why, move }. */
export function facetText(id) {
    const f = BY_ID.get(id);
    return f ? { id: f.id, theme: f.theme, label: tr(f.label, f.labelEl), why: tr(...f.why), move: tr(...f.move) } : null;
}
