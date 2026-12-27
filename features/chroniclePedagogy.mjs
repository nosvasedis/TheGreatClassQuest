// features/chroniclePedagogy.mjs
// What an experienced adviser would say next to each thing a teacher writes in a Chronicle.
// The lexicon (features/noteLexicon.mjs) knows WHAT a note is about; this file knows what to
// think and do about it, in English and in Greek:
//
//   under   what may lie beneath it: possibilities to keep in mind, never a verdict on the child
//   check   a quick, kind way to find out which one it is, inside a normal lesson
//   say     words the teacher can use tomorrow
//   avoid   the natural reaction that usually makes it worse
//   help    only where it applies: when to bring in the family or the school
//
// Built on: EEF "Improving Behaviour in Schools" (know the pupil, teach learning behaviours);
// behaviour read by what it gets the child (attention, escape, movement, company); young-learner
// EFL practice (rehearsal before performance, recasts, retrieval, scaffolds); and the contrast
// between Greek and English (Greek spelling is far more regular for reading; Greek verbs carry the
// subject). Nothing here diagnoses. Greek speaks of "το παιδί", so no gender is assumed.
//
// Pure data. Read by ui/modals/heroOracle.js and the AI brief (features/chronicleReadingCore.mjs).

import { adviceLanguage } from './adviceLanguage.mjs';

const G = {
    chatty: {
        en: { under: 'Finished early, unsure what to do, sitting beside a best friend, or thinking out loud.', check: 'Note when it starts: during your explanation, or once the task is done?', say: '"Hold that thought. Tell your partner in one minute."', avoid: 'Calling the name across the room again and again: it is attention too.' },
        el: { under: 'Τελείωσε νωρίς, δεν κατάλαβε τι να κάνει, κάθεται δίπλα στον κολλητό φίλο ή σκέφτεται φωναχτά.', check: 'Πρόσεξε πότε αρχίζει: την ώρα που εξηγείς ή όταν έχει τελειώσει η άσκηση;', say: '«Κράτα το. Θα το πεις στο διπλανό θρανίο σε ένα λεπτό.»', avoid: 'Να φωνάζεις το όνομα ξανά και ξανά: κι αυτό προσοχή είναι.' }
    },
    energetic: {
        en: { under: 'A real need to move, a long stretch of sitting, a task that is too easy or too hard, or a tiring day before the lesson.', check: 'Compare the first ten minutes with the last ten, and a game with a page of exercises.', say: '"I need a pair of fast hands. Can you give these out?"', avoid: 'Taking away the break or the game: it removes the very thing that helps.', help: 'If it is the same in every lesson and at home for months, share what you see with the family. Describe it; do not name it.' },
        el: { under: 'Πραγματική ανάγκη για κίνηση, πολλή ώρα καθιστής δουλειάς, άσκηση πολύ εύκολη ή πολύ δύσκολη, ή μια κουραστική μέρα πριν το μάθημα.', check: 'Σύγκρινε τα πρώτα δέκα λεπτά με τα τελευταία δέκα, κι ένα παιχνίδι με μια σελίδα ασκήσεις.', say: '«Χρειάζομαι γρήγορα χέρια. Μοιράζεις αυτά;»', avoid: 'Να κόβεις το διάλειμμα ή το παιχνίδι: αφαιρείς ακριβώς αυτό που βοηθάει.', help: 'Αν είναι το ίδιο σε κάθε μάθημα και στο σπίτι για μήνες, πες στην οικογένεια τι βλέπεις. Περιέγραψέ το, μην του δώσεις όνομα.' }
    },
    clowning: {
        en: { under: 'Wants to be seen, is covering up "I don\'t understand", or has learned that a laugh is the quickest way to belong.', check: 'Does the joke come just before a hard question or a reading turn?', say: '"Save the best one for the role play. I want you in it."', avoid: 'Answering jokes in front of the audience: the show goes on.' },
        el: { under: 'Θέλει να το δουν, κρύβει ένα «δεν κατάλαβα» ή έμαθε ότι το γέλιο είναι ο πιο γρήγορος τρόπος να ανήκει στην παρέα.', check: 'Έρχεται το αστείο λίγο πριν από μια δύσκολη ερώτηση ή τη σειρά του στην ανάγνωση;', say: '«Κράτα το καλύτερο για το θεατρικό. Σε θέλω μέσα.»', avoid: 'Να απαντάς στα αστεία μπροστά στο κοινό: η παράσταση συνεχίζεται.' }
    },
    rules: {
        en: { under: 'The instruction was long or only in English, the task feels impossible, or saying "no" is a way to keep some control.', check: 'Give one step, with a gesture. If it is done at once, the trouble was the instruction.', say: '"First the title, then you choose: exercise 2 or 3?"', avoid: 'A public "do it now" that leaves only two doors: win or lose.', help: 'If refusing is the rule in most lessons, agree one common line with the school and the family.' },
        el: { under: 'Η οδηγία ήταν μεγάλη ή μόνο στα αγγλικά, η άσκηση μοιάζει αδύνατη, ή το «όχι» είναι ένας τρόπος να κρατήσει λίγο έλεγχο.', check: 'Δώσε ένα βήμα, με χειρονομία. Αν γίνει αμέσως, το πρόβλημα ήταν η οδηγία.', say: '«Πρώτα ο τίτλος, μετά διαλέγεις: άσκηση 2 ή 3;»', avoid: 'Ένα δημόσιο «κάν\' το τώρα» που αφήνει μόνο δύο πόρτες: νίκη ή ήττα.', help: 'Αν η άρνηση είναι ο κανόνας στα περισσότερα μαθήματα, συμφωνήστε μια κοινή γραμμή με το σχολείο και την οικογένεια.' }
    },
    respect: {
        en: { under: 'Embarrassed and hitting back, copying the way others speak, or testing whether you still like them after a mistake.', check: 'Ask privately, later, when it is calm: "What was happening just before?"', say: '"I speak to you with respect and I ask for the same. We start again."', avoid: 'Sarcasm, or settling it in front of the class.' },
        el: { under: 'Ντράπηκε και αντεπιτίθεται, μιμείται τον τρόπο που μιλούν άλλοι ή δοκιμάζει αν το συμπαθείς ακόμη μετά από ένα λάθος.', check: 'Ρώτα ιδιαιτέρως, αργότερα, με ηρεμία: «Τι έγινε ακριβώς πριν;»', say: '«Σου μιλάω με σεβασμό και ζητάω το ίδιο. Ξαναρχίζουμε.»', avoid: 'Την ειρωνεία, ή να το λύσεις μπροστά στην τάξη.' }
    },
    focus: {
        en: { under: 'Tired, hungry or thirsty, lost since step one, a seat with too much to look at, or something on their mind.', check: 'Does focus return with a shorter task, a front seat, or a topic they love?', say: '"Show me with your finger where we are. Great, two more."', avoid: '"Pay attention!" from far away: it does not say what to do.', help: 'If it is the same with every task, seat and hour for months, share examples with the family and the school.' },
        el: { under: 'Κούραση, πείνα ή δίψα, χάθηκε από το πρώτο βήμα, κάθεται σε θέση με πολλά ερεθίσματα ή κάτι έχει στο μυαλό του.', check: 'Επιστρέφει η προσοχή με μικρότερη άσκηση, μπροστινή θέση ή ένα θέμα που λατρεύει;', say: '«Δείξε μου με το δάχτυλο πού είμαστε. Τέλεια, άλλες δύο.»', avoid: 'Το «πρόσεχε!» από μακριά: δεν λέει τι να κάνει.', help: 'Αν είναι ίδιο με κάθε άσκηση, θέση και ώρα για μήνες, μοιράσου παραδείγματα με την οικογένεια και το σχολείο.' }
    },
    homework: {
        en: { under: 'Did not understand what to do, has no quiet hour among other activities, needs help nobody at home can give in English, or avoids failing.', check: 'Ask for one exercise to be started in front of you. Can it be done alone?', say: '"Show me the first one. Now you know how the rest go."', avoid: 'More homework as a punishment for missing homework.', help: 'Two lines to the family about WHAT to do and HOW LONG it takes help more than "did not do homework".' },
        el: { under: 'Δεν κατάλαβε τι να κάνει, δεν έχει ήσυχη ώρα ανάμεσα στις δραστηριότητες, χρειάζεται βοήθεια που στο σπίτι δεν μπορούν να δώσουν στα αγγλικά, ή αποφεύγει την αποτυχία.', check: 'Ζήτα να ξεκινήσει μία άσκηση μπροστά σου. Μπορεί να την κάνει χωρίς βοήθεια;', say: '«Δείξε μου την πρώτη. Τώρα ξέρεις πώς πάνε και οι άλλες.»', avoid: 'Περισσότερες εργασίες για τιμωρία επειδή έλειπαν οι εργασίες.', help: 'Δύο γραμμές στην οικογένεια για το ΤΙ και το ΠΟΣΗ ΩΡΑ βοηθούν περισσότερο από το «δεν έκανε εργασία».' }
    },
    materials: {
        en: { under: 'Packs the bag alone and too late, moves between two homes, or the book is lost and nobody has said so.', check: 'Ask quietly: "Is the book at home, or is it lost?"', say: '"Here is the spare one. It goes back in the box at the end."', avoid: 'Leaving the child without a book as a lesson: it is a lesson lost.' },
        el: { under: 'Ετοιμάζει την τσάντα μόνο του και τελευταία στιγμή, μένει σε δύο σπίτια, ή το βιβλίο χάθηκε και δεν το έχει πει κανείς.', check: 'Ρώτα χαμηλόφωνα: «Είναι στο σπίτι ή έχει χαθεί;»', say: '«Ορίστε το εφεδρικό. Στο τέλος γυρίζει στο κουτί.»', avoid: 'Να μείνει χωρίς βιβλίο «για να μάθει»: είναι ένα μάθημα χαμένο.' }
    },
    late: {
        en: { under: 'Another activity ends at the same time, or it depends on the grown-up who drives.', check: 'Is it always the same day?', say: '"Good to see you. Start with the board, I am coming to you."', avoid: 'Blaming the child for a grown-up\'s timetable.', help: 'Ask the family about that day before you ask for "more care".' },
        el: { under: 'Μια άλλη δραστηριότητα τελειώνει την ίδια ώρα, ή εξαρτάται από τον μεγάλο που οδηγεί.', check: 'Είναι πάντα η ίδια μέρα;', say: '«Χαίρομαι που ήρθες. Ξεκίνα από τον πίνακα, έρχομαι.»', avoid: 'Να χρεώνεις στο παιδί το πρόγραμμα των μεγάλων.', help: 'Ρώτα την οικογένεια για εκείνη τη μέρα, πριν ζητήσεις «περισσότερη προσοχή».' }
    },
    attendance: {
        en: { under: 'Illness, a clash with another activity, or feeling lost and finding reasons not to come.', check: 'What did the class do on the days that were missed: always a test?', say: '"We kept your place. You missed one thing, and here it is."', avoid: 'Starting with everything that must be made up.', help: 'After three absences in a row, a friendly call home.' },
        el: { under: 'Αρρώστια, σύγκρουση με άλλη δραστηριότητα, ή νιώθει ότι χάθηκε και βρίσκει λόγους να μην έρθει.', check: 'Τι έκανε η τάξη τις μέρες που έλειπε: πάντα τεστ;', say: '«Σου κρατήσαμε τη θέση. Έχασες ένα πράγμα, και να το.»', avoid: 'Να αρχίσεις με όλα όσα πρέπει να αναπληρωθούν.', help: 'Μετά από τρεις απουσίες στη σειρά, ένα φιλικό τηλεφώνημα στο σπίτι.' }
    },
    effort: {
        en: { under: '"Not trying" often means "sure it will not work", or that the task is far too easy or too hard.', check: 'Give one task a step easier. If the effort comes back, it was the level.', say: '"Do the first two. I only want to see how you think."', avoid: 'The word "lazy", spoken or written: it describes the child, not the moment.' },
        el: { under: 'Το «δεν προσπαθεί» συχνά σημαίνει «είναι σίγουρο ότι δεν θα τα καταφέρει», ή ότι η άσκηση είναι πολύ εύκολη ή πολύ δύσκολη.', check: 'Δώσε κάτι ένα σκαλί πιο εύκολο. Αν γυρίσει η προσπάθεια, έφταιγε το επίπεδο.', say: '«Κάνε τις δύο πρώτες. Θέλω μόνο να δω πώς σκέφτεσαι.»', avoid: 'Τη λέξη «τεμπέλης», στα λόγια ή στις σημειώσεις: περιγράφει το παιδί, όχι τη στιγμή.' }
    },
    careless: {
        en: { under: 'Finishing first feels like winning, or there is no routine for checking.', check: 'Return the page with "there are three to find". Found alone? Then the knowledge is there.', say: '"You are fast. Now be the detective: find two."', avoid: 'Marking every slip yourself: the checking is the skill to teach.' },
        el: { under: 'Το να τελειώσει πρώτο μοιάζει με νίκη, ή δεν έχει μάθει τρόπο να ελέγχει.', check: 'Γύρισε το χαρτί με ένα «υπάρχουν τρία, βρες τα». Τα βρήκε χωρίς βοήθεια; Τότε το ξέρει.', say: '«Είσαι γρήγορο μυαλό. Τώρα ντετέκτιβ: βρες δύο.»', avoid: 'Να διορθώνεις εσύ κάθε λαθάκι: αυτό που διδάσκεται είναι ο έλεγχος.' }
    },
    organisation: {
        en: { under: 'Planning ahead is still growing at this age, and many children were never shown how.', check: 'Watch the first two minutes: what is on the desk, and in what order?', say: '"Book, pencil, page. Tell me when all three are ready."', avoid: '"Tidy up your things" without showing what tidy looks like.' },
        el: { under: 'Η οργάνωση ωριμάζει ακόμη σε αυτή την ηλικία, και σε πολλά παιδιά κανείς δεν έδειξε το πώς.', check: 'Κοίτα τα δύο πρώτα λεπτά: τι βγαίνει στο θρανίο και με ποια σειρά;', say: '«Βιβλίο, μολύβι, σελίδα. Πες μου όταν είναι και τα τρία έτοιμα.»', avoid: 'Το «μάζεψε τα πράγματά σου» χωρίς να δείξεις πώς μοιάζει το μαζεμένο.' }
    },
    independence: {
        en: { under: 'Wants to be sure before starting, is used to an adult alongside, or did not follow the instruction.', check: 'Ask "What do you think comes first?". A right answer means the need is reassurance, not help.', say: '"Try number one. I will be back in two minutes to see it."', avoid: 'Answering at once every time: waiting is how they learn they can.' },
        el: { under: 'Θέλει σιγουριά πριν ξεκινήσει, έχει συνηθίσει έναν μεγάλο δίπλα, ή δεν κατάλαβε την οδηγία.', check: 'Ρώτα «Τι λες να κάνουμε πρώτα;». Αν απαντήσει σωστά, χρειάζεται επιβεβαίωση, όχι βοήθεια.', say: '«Δοκίμασε την πρώτη. Γυρίζω σε δύο λεπτά να τη δω.»', avoid: 'Να απαντάς αμέσως κάθε φορά: στην αναμονή μαθαίνει ότι μπορεί.' }
    },
    copying: {
        en: { under: 'Afraid of a bad mark, or truly does not know how to begin.', check: 'Ask the same thing out loud, privately, the next day.', say: '"I would rather have three answers of yours than ten of someone else\'s."', avoid: 'Announcing it to the class.' },
        el: { under: 'Φοβάται τον κακό βαθμό, ή πραγματικά δεν ξέρει πώς να ξεκινήσει.', check: 'Ρώτα το ίδιο πράγμα προφορικά, ιδιαιτέρως, την επόμενη μέρα.', say: '«Προτιμώ τρεις δικές σου απαντήσεις παρά δέκα κάποιου άλλου.»', avoid: 'Να το ανακοινώσεις στην τάξη.' }
    },
    conflict: {
        en: { under: 'A quarrel that began at break or online, competition over a friend, or never having learned how to stop a joke.', check: 'Who, where and when: is it always the same two, or the same moment (lining up, games)?', say: '"What happened? Who was hurt by it? How do we put it right?"', avoid: 'Forcing a quick "say sorry" and moving on.', help: 'If one child is the target again and again, it is not a quarrel. Write down dates and tell the school head.' },
        el: { under: 'Ένας καβγάς που άρχισε στο διάλειμμα ή στο κινητό, ανταγωνισμός για έναν φίλο, ή δεν έμαθε ποτέ πώς σταματάει ένα πείραγμα.', check: 'Ποιοι, πού, πότε: είναι πάντα οι ίδιοι δύο ή η ίδια στιγμή (στη γραμμή, στο παιχνίδι);', say: '«Τι έγινε; Ποιος πληγώθηκε; Πώς το διορθώνουμε;»', avoid: 'Ένα γρήγορο, αναγκαστικό «ζήτα συγγνώμη» και συνεχίζουμε.', help: 'Αν στόχος είναι ξανά και ξανά το ίδιο παιδί, δεν είναι καβγάς. Γράψε ημερομηνίες και μίλησε με τη διεύθυνση.' }
    },
    bossy: {
        en: { under: 'Has ideas and no other way to offer them, or losing feels unbearable.', check: 'Give a role with rules. Does it calm down when the job is clear?', say: '"Your job is to make sure everyone speaks. That is what a leader does."', avoid: 'Taking away every role.' },
        el: { under: 'Έχει ιδέες και δεν ξέρει άλλον τρόπο να τις δώσει, ή η ήττα τού φαίνεται αβάσταχτη.', check: 'Δώσε έναν ρόλο με κανόνες. Ηρεμεί όταν η δουλειά του είναι ξεκάθαρη;', say: '«Η δουλειά σου είναι να μιλήσουν όλοι. Αυτό κάνει ένας αρχηγός.»', avoid: 'Να του αφαιρείς κάθε ρόλο.' }
    },
    isolated: {
        en: { under: 'New here, does not know how to join a game, or is being left out on purpose. Some children simply like a quiet break.', check: 'Watch one break: does the child look for company, or look content?', say: '"I need two people for this job. You and Maria, please."', avoid: '"Go and play with the others": the child would, if they knew how.', help: 'If others are shutting the child out, tell the school head and the class teacher.' },
        el: { under: 'Είναι καινούργιο, δεν ξέρει πώς να μπει σε ένα παιχνίδι, ή το αφήνουν έξω επίτηδες. Κάποια παιδιά απλώς χαίρονται ένα ήσυχο διάλειμμα.', check: 'Παρατήρησε ένα διάλειμμα: ψάχνει παρέα ή είναι ευχαριστημένο;', say: '«Θέλω δύο άτομα για μια δουλειά. Εσένα και τη Μαρία, παρακαλώ.»', avoid: 'Το «πήγαινε να παίξεις με τους άλλους»: θα το έκανε, αν ήξερε πώς.', help: 'Αν το αποκλείουν οι άλλοι, μίλησε με τη διεύθυνση και με όποιον έχει το τμήμα στο σχολείο.' }
    },
    shy: {
        en: { under: 'Needs more time, fears a mistake in front of others, or is in the silent period: many learners understand long before they speak.', check: 'Listen in during pair work. Does the English come out with one partner?', say: '"Tell your partner first. I will ask you third, not first."', avoid: '"Speak up!", or praising the voice in front of everyone.', help: 'If the child does not speak at all to anyone at school for more than a month, share it with the family and the school.' },
        el: { under: 'Θέλει περισσότερο χρόνο, φοβάται το λάθος μπροστά στους άλλους, ή είναι στη σιωπηλή περίοδο: πολλά παιδιά καταλαβαίνουν πολύ πριν μιλήσουν.', check: 'Άκουσε στη δουλειά σε ζευγάρια. Βγαίνουν τα αγγλικά με έναν μόνο συμμαθητή;', say: '«Πες το πρώτα στο ζευγάρι σου. Θα έρθω σε σένα τρίτο, όχι πρώτο.»', avoid: 'Το «πιο δυνατά!», ή έπαινο για τη φωνή μπροστά σε όλους.', help: 'Αν δεν μιλάει καθόλου σε κανέναν στο σχολείο για πάνω από έναν μήνα, μοιράσου το με την οικογένεια και το σχολείο.' }
    },
    worry: {
        en: { under: 'A test, a mark that matters at home, a friendship, or something far from English.', check: 'A quiet "How are you today, from one to five?" at the door.', say: '"This one is only for me, to see what to teach next. It cannot go wrong."', avoid: '"There is nothing to worry about": it closes the conversation.', help: 'If it lasts more than two or three weeks, or the child stops eating, sleeping or coming, talk to the family and the school.' },
        el: { under: 'Ένα τεστ, ένας βαθμός που μετράει στο σπίτι, μια φιλία, ή κάτι πολύ μακριά από τα αγγλικά.', check: 'Ένα ήσυχο «Πώς είσαι σήμερα, από το ένα ως το πέντε;» στην πόρτα.', say: '«Αυτό είναι μόνο για μένα, να δω τι θα διδάξω μετά. Δεν γίνεται να πάει στραβά.»', avoid: 'Το «δεν είναι τίποτα»: κλείνει την κουβέντα.', help: 'Αν κρατάει πάνω από δύο ή τρεις εβδομάδες, ή το παιδί δεν τρώει, δεν κοιμάται, δεν θέλει να έρθει, μίλησε με την οικογένεια και το σχολείο.' }
    },
    selftalk: {
        en: { under: 'Too many red marks in a row, comparing with a sibling or a friend, or believing that good learners never make mistakes.', check: 'Offer a task that cannot be failed (match, colour, choose). Does the "I can\'t" disappear?', say: '"Not yet. Last month you could not do this one either, and look."', avoid: '"It\'s easy!": failing something easy hurts more.' },
        el: { under: 'Πολλά κόκκινα στη σειρά, σύγκριση με αδέλφια ή φίλους, ή η πεποίθηση ότι οι καλοί μαθητές δεν κάνουν λάθη.', check: 'Δώσε κάτι που δεν χάνεται (αντιστοίχισε, χρωμάτισε, διάλεξε). Εξαφανίζεται το «δεν μπορώ»;', say: '«Όχι ακόμη. Ούτε αυτό μπορούσες πριν έναν μήνα, και κοίτα.»', avoid: 'Το «είναι εύκολο!»: το να αποτύχεις στο εύκολο πονάει πιο πολύ.' }
    },
    temper: {
        en: { under: 'Losing in front of others, a sudden change, tiredness, or words that do not come fast enough.', check: 'What happened in the two minutes before? Write that down, not only the storm.', say: '"You are very angry. Take a minute at the window. I am here."', avoid: 'Reasoning in the middle of the storm: first calm, then talk.', help: 'If someone could get hurt, or it happens every week, plan together with the family and the school.' },
        el: { under: 'Μια ήττα μπροστά σε άλλους, μια ξαφνική αλλαγή, κούραση, ή λέξεις που δεν βγαίνουν αρκετά γρήγορα.', check: 'Τι έγινε στα δύο λεπτά πριν; Γράψε αυτό, όχι μόνο το ξέσπασμα.', say: '«Έχεις θυμώσει πολύ. Πάρε ένα λεπτό στο παράθυρο. Είμαι εδώ.»', avoid: 'Τα επιχειρήματα πάνω στην ένταση: πρώτα ηρεμία, μετά κουβέντα.', help: 'Αν μπορεί να χτυπήσει κάποιος, ή συμβαίνει κάθε εβδομάδα, κάντε σχέδιο μαζί με την οικογένεια και το σχολείο.' }
    },
    tired: {
        en: { under: 'A long day, late nights, screens, or the third activity of the afternoon.', check: 'Is it the hour, the weekday, or every time?', say: '"Stand up with me, we do this one on our feet."', avoid: 'Reading it as boredom.', help: 'If it is every lesson, ask the family gently about sleep and the weekly programme.' },
        el: { under: 'Μεγάλη μέρα, αργός ύπνος, οθόνες, ή η τρίτη δραστηριότητα του απογεύματος.', check: 'Είναι η ώρα, η μέρα της εβδομάδας ή κάθε φορά;', say: '«Σήκω μαζί μου, αυτό το κάνουμε όρθιοι.»', avoid: 'Να το διαβάζεις ως βαρεμάρα.', help: 'Αν είναι σε κάθε μάθημα, ρώτα με διακριτικότητα για τον ύπνο και το εβδομαδιαίο πρόγραμμα.' }
    },
    newcomer: {
        en: { under: 'Learning the names, the rules and the room before the English.', check: 'Ask the child to show you where things are. What is still a mystery?', say: '"Today you only need to know two names. I will ask you at the end."', avoid: 'A public "tell us about yourself" on day one.' },
        el: { under: 'Μαθαίνει τα ονόματα, τους κανόνες και τον χώρο πριν από τα αγγλικά.', check: 'Ζήτα του να σου δείξει πού είναι τα πράγματα. Τι παραμένει μυστήριο;', say: '«Σήμερα χρειάζεσαι μόνο δύο ονόματα. Θα σε ρωτήσω στο τέλος.»', avoid: 'Ένα δημόσιο «πες μας για σένα» την πρώτη μέρα.' }
    },
    support: {
        en: { under: 'The page can be the obstacle while the English is there.', check: 'Ask for the same answer out loud. Is it better than on paper?', say: '"Same exercise, fewer questions. Start where you like."', avoid: 'Reading aloud without warning, or marking every spelling slip.', help: 'Ask the family which adjustments already work at school, and use the same ones.' },
        el: { under: 'Το χαρτί μπορεί να είναι το εμπόδιο, ενώ τα αγγλικά υπάρχουν.', check: 'Ζήτα την ίδια απάντηση προφορικά. Είναι καλύτερη απ\' ό,τι στο χαρτί;', say: '«Ίδια άσκηση, λιγότερες ερωτήσεις. Ξεκίνα από όπου θέλεις.»', avoid: 'Ανάγνωση μπροστά σε όλους χωρίς προειδοποίηση, ή να μετράς κάθε ορθογραφικό.', help: 'Ρώτα την οικογένεια ποιες προσαρμογές βοηθούν ήδη στο σχολείο και κάνε τις ίδιες.' }
    },
    home: {
        en: { under: 'Attention and mood follow what happens at home, sometimes weeks later.', check: 'No questions about it. Offer a normal, warm lesson and notice.', say: '"I am glad you are here today."', avoid: 'Asking for details, or explaining to the class.', help: 'Speak with the family, or with the school, about what helps right now.' },
        el: { under: 'Η προσοχή και η διάθεση ακολουθούν ό,τι γίνεται στο σπίτι, καμιά φορά εβδομάδες μετά.', check: 'Καμία ερώτηση γι\' αυτό. Δώσε ένα κανονικό, ζεστό μάθημα και παρατήρησε.', say: '«Χαίρομαι που είσαι εδώ σήμερα.»', avoid: 'Να ζητάς λεπτομέρειες, ή να εξηγείς στην τάξη.', help: 'Μίλησε με την οικογένεια, ή με το σχολείο, για το τι βοηθάει τώρα.' }
    },
    spelling: {
        en: { under: 'Writing English by sound, as Greek almost allows for reading. English needs patterns, not only sounds.', check: 'Sort the mistakes from one dictation: vowels, silent letters or double letters?', say: '"You heard every sound. This word has a trick, let\'s find it."', avoid: 'Copying each wrong word ten times: the hand works, the eye does not.', help: 'If spelling is far behind the spoken English for many months, and Greek spelling is hard too, tell the family what you see.' },
        el: { under: 'Γράφει τα αγγλικά όπως ακούγονται. Στα ελληνικά η ανάγνωση είναι σχεδόν πάντα προβλέψιμη· τα αγγλικά θέλουν μοτίβα, όχι μόνο ήχους.', check: 'Ταξινόμησε τα λάθη μιας ορθογραφίας: φωνήεντα, άηχα γράμματα ή διπλά;', say: '«Άκουσες όλους τους ήχους. Η λέξη έχει ένα κόλπο, πάμε να το βρούμε.»', avoid: 'Δέκα φορές αντιγραφή για κάθε λάθος: δουλεύει το χέρι, όχι το μάτι.', help: 'Αν η ορθογραφία μένει πολύ πίσω από τα προφορικά για πολλούς μήνες, και δυσκολεύει και στα ελληνικά, πες στην οικογένεια τι βλέπεις.' }
    },
    reading: {
        en: { under: 'English letters do not keep one sound, so a fluent Greek reader can still stumble. Or the words are new, not the letters.', check: 'Give the same length in very easy words. Smooth now? Then it is vocabulary.', say: '"Read it to me with your eyes first, then with your voice."', avoid: 'A cold reading turn in front of everyone.', help: 'If reading is slow and tiring in Greek as well, tell the family what you see.' },
        el: { under: 'Τα αγγλικά γράμματα αλλάζουν ήχο, οπότε ακόμη κι όποιος διαβάζει άνετα ελληνικά σκοντάφτει. Ή είναι καινούργιες οι λέξεις, όχι τα γράμματα.', check: 'Δώσε ίδιο μήκος με πολύ εύκολες λέξεις. Κυλάει τώρα; Τότε είναι θέμα λεξιλογίου.', say: '«Διάβασέ το πρώτα με τα μάτια και μετά με τη φωνή.»', avoid: 'Ξαφνική ανάγνωση μπροστά σε όλους.', help: 'Αν η ανάγνωση είναι αργή και κουραστική και στα ελληνικά, πες στην οικογένεια τι βλέπεις.' }
    },
    writing: {
        en: { under: 'Has ideas in Greek and translates word by word, or does not know how a text begins.', check: 'Let the child say it first. If the spoken sentence is there, the help needed is with the page.', say: '"Tell me one sentence. Good. Now write exactly that."', avoid: 'A blank page with "write 60 words".' },
        el: { under: 'Έχει ιδέες στα ελληνικά και μεταφράζει λέξη λέξη, ή δεν ξέρει πώς αρχίζει ένα κείμενο.', check: 'Άφησέ το να το πει πρώτα. Αν η πρόταση υπάρχει προφορικά, η βοήθεια χρειάζεται στο χαρτί.', say: '«Πες μου μία πρόταση. Ωραία. Τώρα γράψε ακριβώς αυτό.»', avoid: 'Μια λευκή σελίδα με «γράψε 60 λέξεις».' }
    },
    speaking: {
        en: { under: 'Too little rehearsal time, fear of mistakes, or answering is always quicker for someone else.', check: 'Count to five after your question. Does something come?', say: '"Think, whisper it to your partner, then tell me."', avoid: 'Correcting in the middle of the sentence.' },
        el: { under: 'Λίγος χρόνος για πρόβα, φόβος για το λάθος, ή κάποιος άλλος απαντάει πάντα πιο γρήγορα.', check: 'Μέτρα ως το πέντε μετά την ερώτηση. Έρχεται κάτι;', say: '«Σκέψου, ψιθύρισέ το δίπλα σου και μετά πες το σε μένα.»', avoid: 'Διόρθωση στη μέση της πρότασης.' }
    },
    pronunciation: {
        en: { under: 'Greek has five clear vowels and one kind of "s", so ship/sheep, cat/cut and see/she sound the same at first.', check: 'Can the child HEAR the difference? Say two words and ask "same or different?".', say: '"Look at my mouth: smile for sheep, relax for ship."', avoid: 'Chasing an accent. Being understood is the goal.' },
        el: { under: 'Τα ελληνικά έχουν πέντε καθαρά φωνήεντα και ένα «σ», οπότε ship/sheep, cat/cut και see/she στην αρχή ακούγονται ίδια.', check: 'ΑΚΟΥΕΙ τη διαφορά; Πες δύο λέξεις και ρώτα «ίδιο ή διαφορετικό;».', say: '«Κοίτα το στόμα μου: χαμόγελο στο sheep, χαλαρά στο ship.»', avoid: 'Το κυνήγι της τέλειας προφοράς. Στόχος είναι να γίνεται κατανοητό.' }
    },
    grammar: {
        en: { under: 'The rule is known but not yet automatic, or the sentence is Greek with English words.', check: 'Right in the exercise and wrong when speaking? It needs use, not another explanation.', say: '"Say it again and listen for the little s."', avoid: 'Explaining the rule a third time.' },
        el: { under: 'Ξέρει τον κανόνα αλλά δεν βγαίνει ακόμη αυθόρμητα, ή η πρόταση είναι ελληνική με αγγλικές λέξεις.', check: 'Σωστό στην άσκηση και λάθος στην ομιλία; Θέλει χρήση, όχι άλλη εξήγηση.', say: '«Ξαναπές το και άκου το μικρό s.»', avoid: 'Να εξηγήσεις τον κανόνα τρίτη φορά.' }
    },
    vocabulary: {
        en: { under: 'Learned the list the night before and never met the words again.', check: 'Ask five words from three units ago. That is the real vocabulary.', say: '"Give me the word, then a true sentence about you."', avoid: 'Longer lists. Fewer words, met more often.' },
        el: { under: 'Έμαθε τη λίστα το προηγούμενο βράδυ και δεν ξανασυνάντησε τις λέξεις.', check: 'Ρώτα πέντε λέξεις από τρεις ενότητες πριν. Αυτό είναι το πραγματικό λεξιλόγιο.', say: '«Πες τη λέξη και μετά μια αληθινή πρόταση για σένα.»', avoid: 'Μεγαλύτερες λίστες. Λιγότερες λέξεις, πιο συχνά.' }
    },
    listening: {
        en: { under: 'Tries to catch every word and loses the sentence, or waits for the Greek that always follows.', check: 'Give an instruction with a gesture and no Greek. Is it followed?', say: '"You do not need every word. Catch three."', avoid: 'Repeating it at once in Greek: they learn to wait.', help: 'If the child often asks "what?" in Greek as well, suggest a hearing check to the family.' },
        el: { under: 'Προσπαθεί να πιάσει κάθε λέξη και χάνει την πρόταση, ή περιμένει τα ελληνικά που πάντα ακολουθούν.', check: 'Δώσε μια οδηγία με χειρονομία, χωρίς ελληνικά. Την ακολουθεί;', say: '«Δεν χρειάζεσαι όλες τις λέξεις. Πιάσε τρεις.»', avoid: 'Να το επαναλαμβάνεις αμέσως στα ελληνικά: μαθαίνει να περιμένει.', help: 'Αν ρωτάει συχνά «τι;» και στα ελληνικά, πρότεινε στην οικογένεια έναν έλεγχο ακοής.' }
    },
    greek: {
        en: { under: 'Greek is quicker, safer, or simply what friends speak. It also shows the child understood.', check: 'Which three sentences are said in Greek most often? Teach exactly those.', say: '"Good idea! Now in English: Can I…"', avoid: 'A ban on Greek: the quiet ones go silent.' },
        el: { under: 'Τα ελληνικά είναι πιο γρήγορα, πιο ασφαλή, ή απλώς η γλώσσα της παρέας. Δείχνουν κιόλας ότι κατάλαβε.', check: 'Ποιες τρεις φράσεις λέει πιο συχνά στα ελληνικά; Δίδαξε ακριβώς αυτές.', say: '«Καλή ιδέα! Τώρα στα αγγλικά: Can I…»', avoid: 'Την απαγόρευση των ελληνικών: τα ήσυχα παιδιά σωπαίνουν.' }
    }
};

/** Everything the adviser knows about one theme, in the teacher's language; null when there is nothing. */
export function guidanceFor(themeId, language = adviceLanguage()) {
    const g = G[themeId];
    return g ? g[language] || g.en : null;
}

export const GUIDED_THEMES = Object.keys(G);

/** The names of the parts, as the pages show them. */
export const GUIDANCE_PARTS = [
    { id: 'under', icon: 'glass', label: 'What may be under it', labelEl: 'Τι μπορεί να κρύβεται' },
    { id: 'check', icon: 'eye', label: 'A quick check', labelEl: 'Γρήγορος έλεγχος' },
    { id: 'say', icon: 'speech', label: 'Words to say', labelEl: 'Τι να πεις' },
    { id: 'avoid', icon: 'hand', label: 'Better not', labelEl: 'Καλύτερα όχι' },
    { id: 'help', icon: 'house', label: 'When to ask for help', labelEl: 'Πότε να ζητήσεις βοήθεια' }
];
