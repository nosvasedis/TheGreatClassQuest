/** Clickable guidebook terms, search aliases, and live-chrome widgets. */

export const TERMS = [
  {
    id: 'day-planner', chapter: 'quest-calendar', widget: 'none',
    names: { en: 'Day Planner', el: 'Day Planner' },
    aliases: [],
    def: {
      en: 'Open Quest Calendar and select a date. Check which classes meet, then choose the lesson you want to change or add a one-time lesson.',
      el: 'Στο Quest Calendar πάτησε την ημερομηνία που σε ενδιαφέρει. Δες ποια τμήματα έχουν μάθημα και διάλεξε το μάθημα που θέλεις να αλλάξεις ή πρόσθεσε ένα έκτακτο μάθημα.'
    }
  },
  {
    id: 'lesson-change', chapter: 'quest-calendar', widget: 'none',
    names: { en: 'Lesson change', el: 'Lesson change' },
    aliases: [],
    def: {
      en: 'For an upcoming lesson, choose Can’t make it? to move or cancel it. If the lesson time has arrived, choose Didn’t happen. Read the summary before saving, especially if you plan to make up the lesson.',
      el: 'Για μάθημα που έρχεται, πάτησε Can’t make it? για αλλαγή ημέρας ή ακύρωση. Αν έχει φτάσει η ώρα του μαθήματος, πάτησε Didn’t happen. Πριν αποθηκεύσεις, έλεγξε τη σύνοψη και δες αν έχεις δηλώσει αναπλήρωση.'
    }
  },
  {
    id: 'living-hero', chapter: 'settings', widget: 'none',
    names: { en: 'Living Hero', el: 'Living Hero' },
    aliases: ["living heroes"],
    def: {
      en: 'On Elite, open the child’s Adventurer’s Passport and choose Portrait. The Living Hero is the child’s animated character. Its picture also serves as the child’s portrait.',
      el: 'Στο Elite, άνοιξε το Adventurer’s Passport του παιδιού και πάτησε Portrait. Το Living Hero είναι ο χαρακτήρας του παιδιού. Κινείται μέσα στην εφαρμογή και η εικόνα του χρησιμεύει ως πορτρέτο.'
    }
  },
  {
    id: 'hero-seal', chapter: 'heros-challenge', widget: 'none',
    names: { en: 'Hero Seal', el: 'Hero Seal' },
    aliases: ["hero seals","seal book"],
    def: {
      en: 'A wax seal marks a milestone for one child. Open Scholar’s Folio → Seals to see what the child has earned and how to earn the next seal. Seals carry no stars or Gold.',
      el: 'Κάθε κέρινη σφραγίδα δείχνει ένα επίτευγμα του παιδιού. Στο Scholar’s Folio → Seals βλέπεις ποιες σφραγίδες έχει κερδίσει και τι χρειάζεται για την επόμενη. Οι σφραγίδες δεν δίνουν αστέρια ή Gold.'
    }
  },
  {
    id: 'great-rescue', chapter: 'home', widget: 'none',
    names: { en: 'The Great Rescue', el: 'The Great Rescue' },
    aliases: ["winter rescue","carnival rescue","summer rescue"],
    def: {
      en: 'Three times a year, the whole school works towards one goal. Each class contributes a piece by speaking English. Complete at least eight out of every ten pieces by Friday to win together.',
      el: 'Τρεις φορές τον χρόνο όλα τα τμήματα συνεργάζονται για έναν κοινό στόχο. Κάθε τμήμα φτιάχνει ένα κομμάτι μιλώντας αγγλικά. Αν μέχρι την Παρασκευή ολοκληρωθούν τουλάχιστον οκτώ στα δέκα κομμάτια, κερδίζει όλο το σχολείο.'
    }
  },
  {
    id: 'unmarked', chapter: 'scholars-scroll', widget: 'none',
    names: { en: 'Could not be marked', el: 'Could not be marked' },
    aliases: [],
    def: {
      en: 'If you cannot give a score, tap the violet ? beside the grades. The entry counts as reviewed and stays out of averages. Enter a score later to replace the question mark.',
      el: 'Αν δεν μπορείς να βαθμολογήσεις το γραπτό, πάτησε το μοβ ερωτηματικό δίπλα στους βαθμούς. Η καταχώριση μετρά ως ελεγμένη και μένει έξω από τον μέσο όρο. Μόλις βάλεις βαθμό, το ερωτηματικό φεύγει.'
    }
  },
  {
    id: 'growth-starfall', chapter: 'scholars-scroll', widget: 'none',
    names: { en: 'Growth Starfall', el: 'Growth Starfall' },
    aliases: [],
    def: {
      en: 'Look for the sprout beside a child’s name in Starfall. It marks a jump of at least 15 percentage points above their recent average. Press Catch to award the half-star bonus, available once a month.',
      el: 'Στο Starfall αναζήτησε το βλαστάρι δίπλα στο όνομα του παιδιού. Δείχνει βελτίωση τουλάχιστον 15 ποσοστιαίων μονάδων πάνω από τον πρόσφατο μέσο όρο του. Πάτησε Catch για να δώσεις μισό αστέρι. Το παιδί μπορεί να πάρει αυτό το μπόνους μία φορά τον μήνα.'
    }
  },
  {
    id: 'oath-forge', chapter: 'hero-campfire', widget: 'none',
    names: { en: 'Oath Forge', el: 'Oath Forge' },
    aliases: ["oath fire"],
    def: {
      en: 'Use Oath Forge to prepare promises for children to choose from. When it is time for the class to choose, show Oath Fire on the projector.',
      el: 'Στο Oath Forge ετοιμάζεις τις υποσχέσεις που θα προτείνεις στα παιδιά. Όταν έρθει η ώρα να διαλέξουν, πρόβαλε το Oath Fire στην τάξη.'
    }
  },
  {
    id: 'award-stars',
    chapter: 'award-stars',
    widget: 'virtues',
    names: { en: 'Award Stars', el: 'Award Stars' },
    aliases: ['award stars', 'stars tab', 'virtue stars'],
    def: {
      en: 'The lesson tab of floating clouds. Pick a virtue gem (Teamwork, Creativity, Respect, or Focus), then Spark (1), Shine (2), or Supernova (3) stars. This is the heart of the Quest.',
      el: 'Η καρτέλα του μαθήματος με τα σύννεφα. Διαλέγεις πετράδι αρετής (Teamwork, Creativity, Respect ή Focus) και μετά Spark (1), Shine (2) ή Supernova (3) αστέρια. Είναι η καρδιά του Quest.'
    },
    confuse: { en: "Scholar's Scroll (tests), Training Grounds (class game stars)", el: "Scholar's Scroll (διαγωνίσματα), Training Grounds (αστέρια ομαδικών παιχνιδιών)" }
  },
  {
    id: 'team-quest',
    chapter: 'team-quest',
    widget: 'map',
    names: { en: 'Team Quest', el: 'Team Quest' },
    aliases: ['team quest', 'league map', 'class race', 'map race'],
    def: {
      en: 'Class versus class this month, inside the same Quest League, on the parchment map. Progress is monthly stars toward a fair goal — not a lonely high-scorer.',
      el: 'Τμήμα εναντίον τμήματος αυτόν τον μήνα, μέσα στην ίδια Quest League, στον χάρτη. Η πρόοδος είναι τα μηνιαία αστέρια προς έναν δίκαιο στόχο.'
    },
    confuse: { en: 'Guild Hall (year-long houses)', el: 'Guild Hall (σπίτια όλης της χρονιάς)' }
  },
  {
    id: 'heros-challenge',
    chapter: 'heros-challenge',
    widget: 'nav',
    nav: 'purple',
    names: { en: "Hero's Challenge", el: "Hero's Challenge" },
    aliases: ["hero's challenge", 'heros challenge', 'hero challenge', 'student race'],
    def: {
      en: 'Student versus student ranks this month. The monthly crown here is Prodigy of the Month, archived in the Hall of Prodigies.',
      el: 'Μαθητής εναντίον μαθητή αυτόν τον μήνα. Το μηνιαίο στέμμα είναι ο Prodigy of the Month, στο Hall of Prodigies.'
    },
    confuse: { en: 'Guild ranking, Hero of the Day', el: 'Κατάταξη σπιτιών, Hero of the Day' }
  },
  {
    id: 'ceremony-of-the-month',
    chapter: 'ceremony',
    widget: 'ceremony',
    names: { en: 'Ceremony of the Month', el: 'Ceremony of the Month' },
    aliases: ['ceremony of the month', 'monthly ceremony', 'monthly ritual', 'dual ceremony'],
    def: {
      en: 'Run this ceremony once a month for each class. For Pre-Junior, choose Enter the Garden to begin Growth Festival. For other leagues, choose Start Ceremony to begin Classic Arena. The app selects the format for you.',
      el: 'Κάνε την τελετή μία φορά τον μήνα για κάθε τμήμα. Στο Pre-Junior πάτησε Enter the Garden για να ξεκινήσει το Growth Festival. Στις υπόλοιπες κατηγορίες πάτησε Start Ceremony για το Classic Arena. Η εφαρμογή επιλέγει αυτόματα τη μορφή της τελετής.'
    },
    confuse: { en: 'Grand Guild Ceremony (June, houses), Hero of the Day (each logged lesson)', el: 'Grand Guild Ceremony (Ιούνιος, σπίτια), Hero of the Day (κάθε καταγεγραμμένο μάθημα)' }
  },
  {
    id: 'classic-arena',
    chapter: 'ceremony',
    widget: 'classic-arena',
    names: { en: 'Classic Arena', el: 'Classic Arena' },
    aliases: ['classic arena'],
    def: {
      en: 'The automatic Ceremony of the Month for every valid league except Pre-Junior: Team Quest class ranks, a League Duel, then Hero’s Challenge and Prodigy of the Month.',
      el: 'Η αυτόματη Ceremony of the Month για κάθε έγκυρη league εκτός Pre-Junior: κατάταξη τάξεων στο Team Quest, League Duel, μετά Hero’s Challenge και Prodigy of the Month.'
    },
    confuse: { en: 'Growth Festival, Grand Guild Ceremony', el: 'Growth Festival, Grand Guild Ceremony' }
  },
  {
    id: 'great-guild-ceremony',
    chapter: 'guild-hall',
    widget: 'houses',
    names: { en: 'Grand Guild Ceremony', el: 'Grand Guild Ceremony' },
    aliases: ['great guild ceremony', 'grand guild ceremony', 'guild ceremony', 'year-end ceremony', 'june ceremony'],
    def: {
      en: 'The June, end-of-year crowning of houses in Guild Hall. It looks back at the year: the Crown Race, prodigies, and Heroes of the Day. It is not the monthly dual ceremony.',
      el: 'Η Ιουνιατική, τέλος-χρονιάς στέψη των σπιτιών στο Guild Hall. Κοιτά όλη τη χρονιά. Δεν είναι η μηνιαία διπλή τελετή.'
    },
    confuse: { en: 'Ceremony of the Month', el: 'Ceremony of the Month' }
  },
  {
    id: 'prodigy',
    chapter: 'ceremony',
    widget: 'ceremony-hero',
    names: { en: 'Prodigy of the Month', el: 'Prodigy of the Month' },
    aliases: ['prodigy of the month', 'prodigy', 'monthly crown', 'reigning prodigy'],
    def: {
      en: 'The monthly student winner in that class. Classic Arena reveals the crown after its student duel; Growth Festival reveals the same child as Golden Bloom without showing scores or ranks.',
      el: 'Ο μηνιαίος νικητής μαθητής του τμήματος. Το Classic Arena αποκαλύπτει το στέμμα μετά το student duel· το Growth Festival παρουσιάζει το ίδιο παιδί ως Golden Bloom χωρίς σκορ ή θέσεις.'
    },
    confuse: { en: 'Hero of the Day (daily), Guild Champion (inside one house)', el: 'Hero of the Day (ημερήσιος), Guild Champion (μέσα σε ένα σπίτι)' }
  },
  {
    id: 'co-prodigy',
    chapter: 'ceremony',
    widget: 'none',
    names: { en: 'Co-Prodigy', el: 'Co-Prodigy' },
    aliases: ['co-prodigy', 'coprodigy', 'shared prodigy'],
    def: {
      en: 'A shared monthly crown when two children truly match on stars, on their 3-star and 2-star awards, and on how many different reasons they were recognised for. Name both children out loud.',
      el: 'Κοινό μηνιαίο στέμμα όταν δύο παιδιά ταιριάζουν αληθινά στα αστέρια, στις απονομές 3 και 2 αστεριών και στο πόσους διαφορετικούς λόγους αναγνώρισης έχουν.'
    },
    confuse: { en: 'Two Heroes of the Day', el: 'Δύο Hero of the Day' }
  },
  {
    id: 'hall-of-prodigies',
    chapter: 'heros-challenge',
    widget: 'hall-of-prodigies',
    names: { en: 'Hall of Prodigies', el: 'Hall of Prodigies' },
    aliases: ['hall of prodigies', 'prodigy hall', 'prodigies hall'],
    def: {
      en: 'This school year’s archive of monthly Prodigies (and Co-Prodigies). The × count is this year only. Last year’s plaques stay last year.',
      el: 'Το αρχείο των μηνιαίων Prodigy αυτής της σχολικής χρονιάς. Το × μετράει μόνο φέτος. Οι περσινές πλάκες μένουν πέρσι.'
    },
    confuse: { en: 'Hall of Heroes', el: 'Hall of Heroes' }
  },
  {
    id: 'hero-of-the-day',
    chapter: 'adventure-log',
    widget: 'hero-day',
    names: { en: 'Hero of the Day', el: 'Hero of the Day' },
    aliases: ['hero of the day', 'daily hero', 'reigning hero'],
    def: {
      en: 'Crowned automatically when you press Crown Today’s Hero. You do not pick the name by hand. While they reign, their first star award includes an automatic +1 (“Includes Hero’s Boon”). Shop discounts stack with Hall of Heroes wins.',
      el: 'Στέφεται αυτόματα όταν πατάς Crown Today’s Hero. Δεν διαλέγεις το όνομα στο χέρι. Όσο βασιλεύει, το πρώτο του βραβείο αστεριών περιλαμβάνει αυτόματο +1.'
    },
    confuse: { en: 'Prodigy of the Month', el: 'Prodigy of the Month' }
  },
  {
    id: 'hall-of-heroes',
    chapter: 'adventure-log',
    widget: 'hall-of-heroes',
    names: { en: 'Hall of Heroes', el: 'Hall of Heroes' },
    aliases: ['hall of heroes', 'heroes hall', 'hero hall'],
    def: {
      en: 'The castle hall where every child has a stained-glass window. Each Hero of the Day crown this school year lights one pane. Legend ranks at 3 / 5 / 10 crowns bring Market discounts. Last year’s crowns stay in last year’s hall.',
      el: 'Η αίθουσα του κάστρου όπου κάθε παιδί έχει το δικό του βιτρό. Κάθε φετινό στέμμα Hero of the Day φωτίζει ένα τζάμι. Οι βαθμίδες θρύλου στα 3 / 5 / 10 στέμματα δίνουν εκπτώσεις στο Market. Τα περσινά στέμματα μένουν στην περσινή αίθουσα.'
    },
    confuse: { en: 'Hall of Prodigies', el: 'Hall of Prodigies' }
  },
  {
    id: 'heros-boon',
    chapter: 'award-stars',
    widget: 'hero-boon',
    names: { en: "Hero's Boon", el: "Hero's Boon" },
    aliases: ["hero's boon", 'heros boon', 'hero boon', 'peer boon', 'heart button', 'bestow'],
    def: {
      en: 'The heart on a student cloud. A classmate spends 15 Gold to give +0.5 stars (free with Compassion Token). At most 4 per class per day. The receiver must be among the bottom 3 on this month’s stars, or tied with someone. Never to yourself, and never to the same classmate twice in a row. A pink heart with +½ means eligible; a faded heart means not eligible. On Pro, a Patron earns one path point from the first gift each calendar week; extra gifts that week still help the receiver.',
      el: 'Η καρδιά στο σύννεφο. Ένας συμμαθητής ξοδεύει 15 Gold για +0,5 αστέρια (δωρεάν με Compassion Token). Το πολύ 4 ανά τμήμα ανά μέρα. Ο δέκτης πρέπει να είναι ανάμεσα στους 3 τελευταίους στα αστέρια του μήνα ή ισόπαλος με κάποιον. Ποτέ στον εαυτό σου και ποτέ στον ίδιο συμμαθητή δύο φορές στη σειρά. Ροζ καρδιά με +½ σημαίνει ότι δικαιούται· αχνή καρδιά ότι όχι. Στο Pro, το Patron παίρνει ένα path point από το πρώτο δώρο κάθε ημερολογιακής εβδομάδας· τα επιπλέον δώρα εκείνη την εβδομάδα συνεχίζουν να βοηθούν τον δέκτη.'
    },
    confuse: { en: 'Teacher Boon; the automatic +1 on the reigning Hero of the Day’s first award; Patron (the Hero Path class)', el: 'Teacher Boon· το αυτόματο +1 στον reigning Hero of the Day· Patron (η κλάση)' }
  },
  {
    id: 'includes-heros-boon',
    chapter: 'adventure-log',
    widget: 'none',
    names: { en: "Includes Hero's Boon", el: "Includes Hero's Boon" },
    aliases: ["includes hero's boon", 'includes heros boon', '+1 bonus star'],
    def: {
      en: 'Automatic extra star on the reigning Hero of the Day’s first award of the lesson. Not the 15 Gold peer gift.',
      el: 'Αυτόματο έξτρα αστέρι στο πρώτο βραβείο του reigning Hero of the Day. Δεν είναι το δώρο των 15 Gold.'
    },
    confuse: { en: "Hero's Boon (peer heart)", el: "Hero's Boon (καρδιά συμμαθητή)" }
  },
  {
    id: 'teacher-boon',
    chapter: 'award-stars',
    widget: 'teacher-boon',
    names: { en: 'Teacher Boon', el: 'Teacher Boon' },
    aliases: ['teacher boon', "teacher's boon", 'teachers boon', 'gift seal', "month's end gift"],
    def: {
      en: 'Your gift: 2 stars, once per class per month, only in the last 7 days of the month. Opened from the rose-gold gift seal on Award Stars (“Month’s end gift”, +2 ★), which hides once this month’s boon is given. Three steps: Hero, Reason, Bestow. Named reasons (Leadership, Perseverance, Kindness, Bravery, Helping Others, Remarkable Growth, or your own words). Shows as a ribbon in the Ceremony of the Month.',
      el: 'Το δικό σου δώρο: 2 αστέρια, μία φορά ανά τμήμα ανά μήνα, μόνο τις τελευταίες 7 μέρες του μήνα. Ανοίγει από τη ροζ-χρυσή σφραγίδα δώρου στο Award Stars, που κρύβεται μόλις δοθεί το boon του μήνα. Τρία βήματα: Hero, Reason, Bestow. Φαίνεται ως κορδέλα στην Ceremony of the Month.'
    },
    confuse: { en: "Hero's Boon (peer gift)", el: "Hero's Boon (δώρο συμμαθητή)" }
  },
  {
    id: 'welcome-back',
    chapter: 'award-stars',
    widget: 'absence',
    names: { en: 'Welcome Back', el: 'Welcome Back' },
    aliases: ['welcome back', 'welcome-back', 'return bonus'],
    def: {
      en: 'Return bonus after absence. Stars scale with missed lessons (0.5 up to 2.0). Does not lock the cloud — you can still award a virtue the same day.',
      el: 'Μπόνους επιστροφής μετά από απουσία. Τα αστέρια κλιμακώνονται (0,5 έως 2,0). Δεν κλειδώνει το σύννεφο.'
    },
    confuse: { en: 'Nomad path (levels from Welcome Back stars)', el: 'Μονοπάτι Nomad (ανεβαίνει από αυτά τα αστέρια)' }
  },
  {
    id: 'guild-power',
    chapter: 'guild-hall',
    widget: 'guild-power',
    names: { en: 'Crown Race', el: 'Crown Race' },
    aliases: ['crown race', 'unity seal', 'guild power', 'house score', 'fair house score'],
    def: {
      en: 'How Guild Hall ranks the houses — not raw Total Stars. Each school month is a Chapter that every guild starts at 0. The guild whose members earn the most Glory each, on average, wins it. Sealed Chapters pay Crowns: 5, 3, 2 and 1, plus +1 Unity Seal for a guild where at least 4 in 5 members earned 6 Glory (3 stars). Most Crowns in June wins the year; a tie goes to the year’s Glory per member.',
      el: 'Ο τρόπος που το Guild Hall κατατάσσει τα σπίτια — όχι τα ακατέργαστα Total Stars. Κάθε σχολικός μήνας είναι ένα Chapter που κάθε guild ξεκινά από το 0. Το κερδίζει το guild του οποίου τα μέλη κερδίζουν το περισσότερο Glory το καθένα, κατά μέσο όρο. Τα σφραγισμένα Chapters δίνουν Crowns: 5, 3, 2 και 1, συν +1 Unity Seal για guild όπου τουλάχιστον 4 στα 5 μέλη κέρδισαν 6 Glory (3 αστέρια). Τα περισσότερα Crowns τον Ιούνιο κερδίζουν τη χρονιά· στην ισοπαλία μετρά το Glory της χρονιάς ανά μέλος.'
    },
    confuse: { en: 'Guild Glory (ledger from stars), Gold', el: 'Guild Glory (κατάστιχο από αστέρια), Gold' }
  },
  {
    id: 'tailwind',
    chapter: 'guild-hall',
    widget: 'none',
    names: { en: 'Tailwind', el: 'Tailwind' },
    aliases: ['tailwind', 'comeback wind', 'catch-up', 'breeze', 'gale', 'strong wind'],
    def: {
      en: 'The Crown Race’s catch-up. A guild behind in stars per member this school year earns a share more on every Glory its members gain (stars, Quiz, Wheel, Market): two thirds of the gap, in 5% steps, up to +30%. Breeze, Strong wind and Gale are its three levels. It never grows a loss and never closes the whole gap, so effort still decides the race.',
      el: 'Η βοήθεια του Crown Race για όσους είναι πίσω. Ένα guild που είναι πίσω σε αστέρια ανά μέλος αυτή τη σχολική χρονιά κερδίζει ένα ποσοστό περισσότερο σε κάθε Glory που κερδίζουν τα μέλη του (αστέρια, Quiz, Wheel, Market): τα δύο τρίτα της διαφοράς, σε βήματα του 5%, έως +30%. Breeze, Strong wind και Gale είναι τα τρία επίπεδά του. Δεν μεγαλώνει ποτέ μια απώλεια και δεν κλείνει ποτέ όλη τη διαφορά, οπότε η προσπάθεια κρίνει ακόμα τον αγώνα.'
    },
    confuse: { en: 'Whirlwind (a Wheel twist that spins again)', el: 'Whirlwind (twist του τροχού που ξαναγυρίζει)' }
  },
  {
    id: 'guild-glory',
    chapter: 'guild-hall',
    widget: 'none',
    names: { en: 'Guild Glory', el: 'Guild Glory' },
    aliases: ['guild glory'],
    def: {
      en: 'House ledger: 2 Glory per star, plus Wheel / Quiz / artifact gifts. Feeds the Crown Race; it is not Gold.',
      el: 'Κατάστιχο σπιτιού: 2 Glory ανά αστέρι, συν Wheel / Quiz / αντικείμενα. Δεν είναι Gold.'
    },
    confuse: { en: 'Gold, Crowns', el: 'Gold, Crowns' }
  },
  {
    id: 'fortunes-wheel',
    chapter: 'guild-hall',
    widget: 'fortunes-wheel',
    names: { en: "Fortune's Wheel", el: "Fortune's Wheel" },
    aliases: ["fortune's wheel", 'fortunes wheel', 'fortune wheel', 'the wheel'],
    def: {
      en: 'Weekly ritual in Guild Hall on the class’s last lesson of a Monday–Friday week, once per class: each guild takes its turn on its own 20-wedge celestial wheel, then the Final Ledger. Treasure, drama twists, quick English trials and small storms that a guild can brave; its Glory goes to (or comes from) each guildmate in the class, and a storm never takes stars or artifacts. Pro.',
      el: 'Εβδομαδιαίο τελετουργικό στο Guild Hall, στο τελευταίο μάθημα της εβδομάδας Δευτέρα–Παρασκευή, μία φορά ανά τμήμα: κάθε guild γυρίζει τον δικό του ουράνιο τροχό με 20 σφήνες, και μετά το Final Ledger. Θησαυροί, twists με δράμα, σύντομα trials στα Αγγλικά και μικρές καταιγίδες που ένα guild μπορεί να αντιμετωπίσει· το Glory του πηγαίνει σε (ή φεύγει από) κάθε μέλος του guild στο τμήμα, και μια καταιγίδα δεν παίρνει ποτέ αστέρια ή artifacts. Pro.'
    },
    confuse: { en: 'Quiz of the Week', el: 'Quiz of the Week' }
  },
  {
    id: 'fortune-ledger',
    chapter: 'guild-hall',
    widget: 'fortune-ledger',
    names: { en: 'Fortune Ledger', el: 'Fortune Ledger' },
    aliases: ['fortune ledger', 'wheel ledger', 'wheel history'],
    def: {
      en: 'This school year’s collapsible Wheel history on Guild Hall: Glory swings, omens, and which house was hit. Last year’s spins stay in last year.',
      el: 'Το ιστορικό του Fortune’s Wheel για αυτή τη σχολική χρονιά στο Guild Hall: Glory, οιωνοί, ποιο σπίτι χτυπήθηκε. Οι περιστροφές της προηγούμενης χρονιάς μένουν στην προηγούμενη χρονιά.'
    },
    confuse: { en: 'Adventure Log, Fortune’s Wheel relic', el: 'Adventure Log, το relic του Wheel' }
  },
  {
    id: 'guild-champion',
    chapter: 'guild-hall',
    widget: 'none',
    names: { en: 'Guild Champion', el: 'Guild Champion' },
    aliases: ['guild champion', 'house champion'],
    def: {
      en: 'Top earner inside one guild for the month — not Prodigy of the Month for the class.',
      el: 'Ο κορυφαίος μέσα σε ένα σπίτι αυτόν τον μήνα — όχι ο Prodigy of the Month του τμήματος.'
    },
    confuse: { en: 'Prodigy of the Month', el: 'Prodigy of the Month' }
  },
  {
    id: 'quest-league',
    chapter: 'team-quest',
    widget: 'map',
    names: { en: 'Quest League', el: 'Quest League' },
    aliases: ['quest league', 'junior b', 'difficulty band'],
    def: {
      en: 'Age / curriculum band (Pre-Junior through D). Team Quest races happen inside one league. Not a guild. Not a Hero Path class.',
      el: 'Ζώνη ηλικίας / προγράμματος (Pre-Junior έως D). Το Team Quest τρέχει μέσα σε μία league. Δεν είναι guild ούτε Hero Path.'
    },
    confuse: { en: 'Guild, Hero Path / Hero Class, quest difficulty level', el: 'Guild, Hero Path, επίπεδο δυσκολίας χάρτη' }
  },
  {
    id: 'quest-difficulty',
    chapter: 'team-quest',
    widget: 'levels',
    names: { en: 'Quest rank and level', el: 'Βαθμίδα και επίπεδο' },
    aliases: ['quest difficulty', 'difficulty level', 'map level', 'level 1', 'difficulty', 'quest rank', 'rank', 'portal runes', 'runes', 'portal guardian', 'guardian', 'portal spoils', 'wayfinders', 'torchbearers', 'shieldbearers', 'starseekers', 'stormriders', 'dragonhearts', 'sovereigns'],
    def: {
      en: 'Every class starts at Level 1 (Wayfinders) and rises one level each time it steps through the Crystal Portal: Torchbearers, Shieldbearers, Starseekers, Stormriders, Dragonhearts, then Sovereigns from Level 7. Each level above Level 1 adds 2.5 stars per student to the goal, which is then adjusted for holidays (and halved in June). From Level 2 the Portal also asks for runes: the Four Virtues (2), Lanterns (3), the Guardian\'s Riddles (4) and Our Own Light (5). Stars still move the race as before; a class with full stars and a sleeping rune waits at the sealed Portal. Stepping through pays every hero 5 to 10 Gold.',
      el: 'Κάθε τμήμα ξεκινά από το Level 1 (Wayfinders) και ανεβαίνει ένα επίπεδο κάθε φορά που περνά την Crystal Portal: Torchbearers, Shieldbearers, Starseekers, Stormriders, Dragonhearts και Sovereigns από το Level 7. Κάθε επίπεδο πάνω από το Level 1 προσθέτει 2,5 αστέρια ανά μαθητή στον στόχο, που μετά προσαρμόζεται για τις αργίες (και μισώνει τον Ιούνιο). Από το Level 2 η Πύλη ζητά και ρούνους: Τέσσερις Αρετές (2), Φανάρια (3), Γρίφοι του Φύλακα (4), Το Δικό μας Φως (5). Τα αστέρια κινούν τον αγώνα όπως πριν· τμήμα με γεμάτα αστέρια και ρούνο που κοιμάται περιμένει στη σφραγισμένη Πύλη. Το πέρασμα δίνει σε κάθε ήρωα 5 έως 10 Gold.'
    },
    confuse: { en: 'Quest League (who you race)', el: 'Quest League (με ποιον τρέχεις)' }
  },
  {
    id: 'projector',
    chapter: 'classroom-chrome',
    widget: 'projector',
    names: { en: 'Projector Mode', el: 'Projector Mode' },
    aliases: ['projector mode', 'projector', 'classroom tv', 'the director', 'wallpaper mode', 'projector wallpaper', 'sky cards', 'sky deck', 'card cabinet', 'class hourglass'],
    def: {
      en: 'The TV button on the classroom PC. A living wallpaper you can open whenever it helps the lesson: a clock tower over the realm’s hills and castle, with a huge clock, a clock face with the lesson ring, the class banner, words of wisdom, and rotating Sky Cards (about 160 kinds in nine colour families, from the class’s own star trail to word games and wonders). When the times are real, it also shows how long things last: the lesson ring, the Timekeeper, the next lesson and any bounty countdown. A small remote (move the mouse) pins, skips, enlarges or brings back cards and starts a class hourglass, and the Card Cabinet chooses which card families appear and how long each stays. Not available on the teacher phone. Sky Theater is something different.',
      el: 'Το κουμπί TV στον υπολογιστή τάξης. Ζωντανή ταπετσαρία που ανοίγεις όποτε βοηθά το μάθημα: πύργος ρολογιού πάνω από το βασίλειο, ρολόι με δαχτυλίδι μαθήματος, Sky Cards (περίπου 160 είδη, από το star trail του τμήματος ως παιχνίδια λέξεων και θαύματα) σε εννέα οικογένειες, και χρόνοι που απομένουν όταν ισχύουν. Το τηλεχειριστήριο καρφιτσώνει, μεγαλώνει ή αλλάζει καρτέλες και ξεκινά κλεψύδρα για την τάξη· το Card Cabinet διαλέγει οικογένειες και διάρκεια. Όχι στο κινητό. Το Sky Theater είναι άλλο πράγμα.'
    },
    confuse: { en: 'Sky Theater', el: 'Sky Theater' }
  },
  {
    id: 'quiz-of-the-week',
    chapter: 'home',
    widget: 'quiz-week',
    names: { en: 'Quiz of the Week', el: 'Quiz of the Week' },
    aliases: ['quiz of the week', 'weekly quiz', 'qotw'],
    def: {
      en: 'Elite game-show review on Home, first lesson day of the week during lesson time. The number of questions grows with class size (about three-quarters of the class, at least 5 and at most 15). Four kinds of question, all answered with A to D: classic, Listen and choose, Picture question and Fix the sentence.',
      el: 'Elite παιχνίδι επανάληψης στο Home. Ο αριθμός των ερωτήσεων μεγαλώνει με το μέγεθος του τμήματος (περίπου τα τρία τέταρτα της τάξης, τουλάχιστον 5, το πολύ 15). Τέσσερα είδη ερωτήσεων, όλα με απάντηση A έως D: κλασική, Listen and choose, Picture question και Fix the sentence.'
    },
    confuse: { en: "Scholar's Scroll test", el: 'Διαγώνισμα Scholar’s Scroll' }
  },
  {
    id: 'family-portal',
    chapter: 'family-portal',
    widget: 'family',
    names: { en: 'Family Portal', el: 'Family Portal' },
    aliases: ['family portal', 'family access', 'parent portal', 'parents'],
    def: {
      en: 'One login per child, made for phones. The week at a glance, homework and tests, progress, attendance, messages with the school. Pro and Elite.',
      el: 'Μία είσοδος ανά παιδί, φτιαγμένη για κινητά. Η εβδομάδα με μια ματιά, εργασίες και τεστ, πρόοδος, παρουσίες, μηνύματα με το σχολείο. Pro και Elite.'
    },
    confuse: { en: 'Teacher app, School Office', el: 'Εφαρμογή δασκάλου, School Office' }
  },
  {
    id: 'school-office',
    chapter: 'school-office',
    widget: 'office',
    names: { en: 'School Office', el: 'School Office' },
    aliases: ['school office', 'secretary', 'secretary admin', 'students & classes', 'former students'],
    def: {
      en: 'Secretary interface: Students & Classes (enrol, seat returning students, classes, former students), office notes, holidays, school year, grading defaults, family messages. Elite. School-wide holiday ranges that shrink Team Quest goals live here — not in teacher My Planning.',
      el: 'Περιβάλλον γραμματείας: Students & Classes (εγγραφές, επιστροφή μαθητών σε τμήμα, τμήματα, πρώην μαθητές), σημειώσεις γραμματείας, αργίες, σχολική χρονιά, προεπιλογές βαθμών, μηνύματα οικογενειών. Elite. Οι σχολικές αργίες που μικραίνουν τον στόχο Team Quest μπαίνουν εδώ.'
    },
    confuse: { en: 'Teacher Settings, My Planning (class end dates only)', el: 'Teacher Settings, My Planning (μόνο τελευταία μαθήματα)' }
  },
  {
    id: 'adventurers-guide',
    chapter: 'classroom-chrome',
    widget: 'guide',
    names: { en: "Adventurer's Guide", el: "Adventurer's Guide" },
    aliases: ["adventurer's guide", 'adventurers guide', 'game guide', 'in-app guide'],
    def: {
      en: 'The field guide in the app (the i in the header; Game Guide on the phone): an open storybook in Home’s painted village, with picture pages, suggestions for the moment, search, Take me there jumps, and a For the class view in big type for the projector. This Quest Master’s Guidebook is the full teacher handbook.',
      el: 'Ο οδηγός πεδίου μέσα στην εφαρμογή (το i στην κεφαλίδα· Game Guide στο κινητό): ένα ανοιχτό βιβλίο παραμυθιού στο ζωγραφιστό χωριό του Home, με σελίδες από εικόνες, προτάσεις για τη στιγμή, αναζήτηση, άλματα Take me there και όψη For the class με μεγάλα γράμματα για τον projector. Αυτό το βιβλίο είναι ο πλήρης οδηγός δασκάλου.'
    },
    confuse: { en: 'This guidebook', el: 'Αυτόν τον οδηγό' }
  },
  {
    id: 'mystic-market',
    chapter: 'market',
    widget: 'artifacts',
    names: { en: 'Mystic Market', el: 'Mystic Market' },
    aliases: ['mystic market', 'the market', 'shop'],
    def: {
      en: 'Own tab: spend Gold on legendary artifacts, seasonal shelf, and Familiar eggs. Spending Gold does not lower star rank.',
      el: 'Δική της καρτέλα: ξοδεύεις Gold σε artifacts, εποχιακό ράφι και αυγά Familiar. Το Gold δεν κατεβάζει τα αστέρια.'
    },
    confuse: { en: 'A panel inside Hero’s Challenge (there isn’t one)', el: 'Πάνελ μέσα στο Hero’s Challenge (δεν υπάρχει)' }
  },
  {
    id: 'story-weavers',
    chapter: 'story-weavers',
    widget: 'story-weavers',
    names: { en: 'Training Grounds', el: 'Training Grounds' },
    aliases: ['training grounds', 'torn map', 'story weavers', 'story weaver', 'round table', 'vanishing hoard'],
    def: {
      en: 'Elite tab of four class games, one per skill: The Torn Map (Teamwork), Story Weavers (Creativity), The Round Table (Respect) and The Vanishing Hoard (Focus). Milestone stars arrive from this tab — there is no button for them on Award Stars.',
      el: 'Elite καρτέλα με τέσσερα ομαδικά παιχνίδια, ένα ανά δεξιότητα: The Torn Map (Teamwork), Story Weavers (Creativity), The Round Table (Respect) και The Vanishing Hoard (Focus). Τα αστέρια οροσήμου έρχονται από εδώ — όχι από κουμπί στο Award Stars.'
    },
    confuse: { en: 'Five-Sentence Saga (calendar event)', el: 'Five-Sentence Saga (γεγονός ημερολογίου)' }
  },
  {
    id: 'scholars-scroll',
    chapter: 'scholars-scroll',
    widget: 'trial-type',
    names: { en: "Scholar's Scroll", el: "Scholar's Scroll" },
    aliases: ["scholar's scroll", 'scholars scroll'],
    def: {
      en: 'Pro tab for tests and dictations. High scores can grant Scholar’s Bonus via Starfall. Not an Award Stars reason button.',
      el: 'Καρτέλα Pro για διαγωνίσματα και ορθογραφίες. Οι υψηλοί βαθμοί μπορούν να δώσουν Scholar’s Bonus μέσω Starfall.'
    },
    confuse: { en: 'Award Stars, Quiz of the Week', el: 'Award Stars, Quiz of the Week' }
  },
  {
    id: 'starfall',
    chapter: 'scholars-scroll',
    widget: 'starfall',
    names: { en: 'Starfall', el: 'Starfall' },
    aliases: ['starfall bonus'],
    def: {
      en: 'In Scholar’s Scroll, a test score of 95% or higher qualifies for one bonus star. A dictation above 85% can earn half a star once the child has three high dictation scores that month, up to twice a month. Press Catch to confirm the award.',
      el: 'Στο Scholar’s Scroll, με βαθμό τουλάχιστον 95% σε διαγώνισμα το παιδί δικαιούται ένα αστέρι. Με πάνω από 85% στην ορθογραφία μπορεί να κερδίσει μισό αστέρι, εφόσον έχει ήδη τρεις υψηλές επιδόσεις στην ορθογραφία αυτόν τον μήνα. Το μπόνους ορθογραφίας δίνεται έως δύο φορές τον μήνα. Πάτησε Catch για επιβεβαίωση.'
    },
    confuse: { en: 'Award Stars virtue buttons', el: 'Κουμπιά αρετών στο Award Stars' }
  },
  {
    id: 'pathfinders-map',
    chapter: 'market',
    widget: 'none',
    names: { en: "Pathfinder's Map", el: "Pathfinder's Map" },
    aliases: ["pathfinder's map", 'pathfinders map'],
    def: {
      en: 'A Market artifact. Once per class per month it grants +10 Team Quest stars so the class token jumps the map. It does not change a student’s personal rank.',
      el: 'Artifact του Market. Μία φορά ανά τμήμα ανά μήνα δίνει +10 αστέρια Team Quest. Δεν αλλάζει την προσωπική κατάταξη.'
    },
    confuse: { en: 'Quest Calendar map, Hero Path', el: 'Χάρτης ημερολογίου, Hero Path' }
  },
  {
    id: 'mask-of-the-protagonist',
    chapter: 'market',
    widget: 'none',
    names: { en: 'The Mask of the Protagonist', el: 'The Mask of the Protagonist' },
    aliases: ['mask of the protagonist', 'the mask of the protagonist'],
    def: {
      en: 'A Market artifact. 75 Gold. Guarantees Hero of the Day on the next Adventure Log. One buy per student per month. You still do not pick the crown by hand.',
      el: 'Artifact του Market. 75 Gold. Εγγυάται Hero of the Day στο επόμενο στέψιμο. Μία αγορά ανά μαθητή ανά μήνα. Δεν διαλέγεις το στέμμα με το χέρι.'
    },
    confuse: { en: 'Picking Hero of the Day, Prodigy of the Month', el: 'Επιλογή Hero of the Day, Prodigy of the Month' }
  },
  {
    id: 'gold',
    chapter: 'market',
    widget: 'gold',
    names: { en: 'Gold', el: 'Gold' },
    aliases: ['gold coins', 'wallet'],
    def: {
      en: 'The spendable wallet. 1 star granted = 1 Gold. Spending Gold in the Market does not lower star rank or Team Quest progress.',
      el: 'Το πορτοφόλι. 1 αστέρι = 1 Gold. Το ξόδεμα στο Market δεν κατεβάζει αστέρια ούτε το Team Quest.'
    },
    confuse: { en: 'Guild Glory, Crowns', el: 'Guild Glory, Crowns' }
  },
  {
    id: 'my-planning',
    chapter: 'settings',
    widget: 'none',
    names: { en: 'My Planning', el: 'My Planning' },
    aliases: ['my planning', 'class end dates', 'last lesson dates'],
    def: {
      en: 'Teacher Settings: the last lesson dates for your classes. School-wide holidays that shrink Team Quest goals live in School Office, not here.',
      el: 'Teacher Settings: οι τελευταίες μέρες των τμημάτων σου. Οι σχολικές αργίες που μικραίνουν τον στόχο Team Quest είναι στο School Office.'
    },
    confuse: { en: 'School Office holidays, Quest Calendar', el: 'Αργίες School Office, Quest Calendar' }
  },
  {
    id: 'hero-path',
    chapter: 'hero-path',
    widget: 'hero-classes',
    names: { en: 'Hero Path', el: 'Hero Path' },
    aliases: ['hero path', 'hero class', 'guardian sage paladin', 'legend quest'],
    def: {
      en: 'Pro. Eight classroom identities (Guardian, Sage, Paladin, Artificer, Vanguard, Scholar, Nomad, Patron) and a Skill Tree, crowned by a one-time Legend Quest once the path is complete. Not a Quest League and not a guild.',
      el: 'Pro. Οκτώ ταυτότητες τάξης και Skill Tree, με ένα μοναδικό Legend Quest στην κορυφή όταν ολοκληρωθεί το μονοπάτι. Δεν είναι Quest League ούτε guild.'
    },
    confuse: { en: 'Quest League (Junior B, Class C…)', el: 'Quest League (Junior B, C…)' }
  },
  {
    id: 'patron',
    chapter: 'hero-path',
    widget: 'hero-classes',
    names: { en: 'Patron', el: 'Patron' },
    aliases: ['patron class', 'grand patron', 'giver hero class'],
    def: {
      en: 'Hero Path class that levels by giving Hero\'s Boon (10 / 20 / 30 weeks). First successful gift each calendar week = one path point; extra gifts still help classmates. The giver gets +10 Gold and no rank stars; the receiver still gets +0.5.',
      el: 'Hero Path που ανεβαίνει όταν δίνεις Hero\'s Boon (10 / 20 / 30 εβδομάδες). Το πρώτο επιτυχές δώρο κάθε ημερολογιακής εβδομάδας = ένα path point· τα επιπλέον δώρα συνεχίζουν να βοηθούν συμμαθητές. Ο δωρητής παίρνει +10 Gold και όχι αστέρια κατάταξης· ο δέκτης παίρνει +0,5.'
    },
    confuse: { en: "The Hero's Heart relics (Kindness Locket, Compassion Token); receiving a Hero's Boon; Teacher Boon", el: "Τα relics The Hero's Heart (Kindness Locket, Compassion Token)· το να λαμβάνεις Hero's Boon· Teacher Boon" }
  },
  {
    id: 'bounties',
    chapter: 'home',
    widget: 'bounty',
    names: { en: 'Bounties', el: 'Bounties' },
    aliases: ['bounty', 'class bounty', 'group bounty', 'guild bounty', 'star hunt', 'race the clock', 'bounty poster', 'post a bounty'],
    def: {
      en: 'Shared challenges for the whole class, one guild, or chosen heroes (for example one table), pinned from the Bounty button on class Home as a bounty poster: Star Hunt (earn a star target together within two hours for a reward) or Race the Clock (finish a task before a countdown, or until the bell). Not a first-student-to-finish contest.',
      el: 'Κοινές προκλήσεις για όλο το τμήμα, ένα guild ή επιλεγμένους ήρωες (για παράδειγμα ένα θρανίο), από το κουμπί Bounty στο Home, ως αφίσα bounty: Star Hunt (κοινός στόχος αστεριών μέσα σε δύο ώρες για έπαθλο) ή Race the Clock (μια εργασία πριν λήξει η αντίστροφη μέτρηση ή μέχρι το κουδούνι). Όχι αγώνας «ποιος πρώτος».'
    },
    confuse: { en: 'Hero’s Challenge ranks', el: 'Κατάταξη Hero’s Challenge' }
  },
  {
    id: 'quest-assignment',
    chapter: 'adventure-log',
    widget: 'none',
    names: { en: 'Quest Assignment', el: 'Quest Assignment' },
    aliases: ['quest assignment', 'homework quest', 'quest board'],
    def: {
      en: 'Next-lesson homework, written on the Quest Board (the Adventure Log corner button). An optional test can be pinned with it. Not a Quest Event on the calendar.',
      el: 'Εργασία για το επόμενο μάθημα, γραμμένη στο Quest Board (το γωνιακό κουμπί του Adventure Log). Μπορεί να καρφιτσωθεί και διαγώνισμα. Δεν είναι Quest Event του ημερολογίου.'
    },
    confuse: { en: 'Quest Event (2× Star Day, Vault…)', el: 'Quest Event' }
  },
  {
    id: 'quest-event',
    chapter: 'quest-calendar',
    widget: 'quest-event',
    names: { en: 'Quest Event', el: 'Quest Event' },
    aliases: ['quest event'],
    def: {
      en: 'A Quest Calendar booking from the Day Planner: a 2× Star Day or Reason Bonus Day, one of the five Special Quests, or a special day\'s Day Treasure. Not Quiz of the Week and not Quest Assignment.',
      el: 'Κράτηση στο Quest Calendar από το Day Planner: 2× Star Day ή Reason Bonus Day, ή ένα από τα πέντε Special Quests. Όχι Quiz of the Week και όχι Quest Assignment.'
    },
    confuse: { en: 'Quiz of the Week, Quest Assignment', el: 'Quiz of the Week, Quest Assignment' }
  },
  {
    id: 'double-star-day',
    chapter: 'quest-calendar',
    widget: 'quest-event',
    names: { en: '2× Star Day', el: '2× Star Day' },
    aliases: ['2x star day', '2× star day', 'double star day'],
    def: {
      en: 'A standard Quest Event. Every positive Award Stars gift that day is doubled automatically. You do not run a lesson screen.',
      el: 'Κανονικό Quest Event. Κάθε θετικό δώρο στο Award Stars διπλασιάζεται αυτόματα. Δεν ανοίγεις ξεχωριστή οθόνη μαθήματος.'
    },
    confuse: { en: 'Special Quest completion bonus, Reason Bonus Day', el: 'Bonus ολοκλήρωσης Special Quest, Reason Bonus Day' }
  },
  {
    id: 'reason-bonus-day',
    chapter: 'quest-calendar',
    widget: 'quest-event',
    names: { en: 'Reason Bonus Day', el: 'Reason Bonus Day' },
    aliases: ['reason bonus day'],
    def: {
      en: 'A standard Quest Event. Matching Teamwork, Creativity, Respect, or Focus awards get +1 extra star that day. The app applies it on Award Stars.',
      el: 'Κανονικό Quest Event. Τα matching Teamwork, Creativity, Respect ή Focus παίρνουν +1 έξτρα αστέρι. Το εφαρμόζει το Award Stars.'
    },
    confuse: { en: '2× Star Day, Special Quest', el: '2× Star Day, Special Quest' }
  },
  {
    id: 'day-treasure',
    chapter: 'quest-calendar',
    widget: 'quest-event',
    names: { en: 'Day Treasure', el: 'Day Treasure' },
    aliases: ['day treasure', 'treasure chest', 'pumpkin hoard', 'special day chest'],
    def: {
      en: 'A special day\'s own chest (The Pumpkin Hoard for Halloween, Saint Basil\'s Sack for Christmas…), planned once for the school in the Quest Calendar. Each class opens it once from the day\'s chip on Home: every hero finds 10–45 Gold, and one lucky hero may find the Hoard (60–80). No stars.',
      el: 'Το σεντούκι μιας ξεχωριστής μέρας (The Pumpkin Hoard για το Halloween, Saint Basil\'s Sack για τα Χριστούγεννα…), που προγραμματίζεται μία φορά για όλο το σχολείο στο Quest Calendar. Κάθε τμήμα το ανοίγει μία φορά από το chip της μέρας στο Home: κάθε ήρωας βρίσκει 10–45 Gold και ένας τυχερός μπορεί να βρει το Hoard (60–80). Χωρίς αστέρια.'
    },
    confuse: { en: 'Festival Stall (Market), 2× Star Day', el: 'Festival Stall (Market), 2× Star Day' }
  },
  {
    id: 'special-quest',
    chapter: 'quest-calendar',
    widget: 'special-quest',
    names: { en: 'Special Quest', el: 'Special Quest' },
    aliases: ['special quest', 'special quests'],
    def: {
      en: 'A one-lesson class quest from the calendar: Vocabulary Vault, Grammar Guardians, The Unbroken Chain, The Scribe’s Sketch, or Five-Sentence Saga. Progress is remembered. Completion pays Stars and the same Gold once.',
      el: 'Quest ενός μαθήματος από το ημερολόγιο: Vocabulary Vault, Grammar Guardians, The Unbroken Chain, The Scribe’s Sketch ή Five-Sentence Saga. Η πρόοδος θυμάται. Η ολοκλήρωση δίνει Stars και το ίδιο Gold μία φορά.'
    },
    confuse: { en: 'Training Grounds, Quiz of the Week, Quest Assignment', el: 'Training Grounds, Quiz of the Week, Quest Assignment' }
  },
  {
    id: 'vocabulary-vault',
    chapter: 'quest-calendar',
    widget: 'special-quest',
    names: { en: 'Vocabulary Vault', el: 'Vocabulary Vault' },
    aliases: ['vocabulary vault'],
    def: {
      en: 'Special Quest. Default goal 10 valid uses (range 5–30). The teacher screen button is Add Word Gem. Complete Quest stays off until the goal is reached.',
      el: 'Special Quest. Προεπιλεγμένος στόχος 10 έγκυρες χρήσεις (5–30). Το κουμπί είναι Add Word Gem. Το Complete Quest μένει κλειστό μέχρι να πιάσεις τον στόχο.'
    },
    confuse: { en: 'Story Weavers Word of the Day', el: 'Word of the Day στο Story Weavers' }
  },
  {
    id: 'grammar-guardians',
    chapter: 'quest-calendar',
    widget: 'special-quest',
    names: { en: 'Grammar Guardians', el: 'Grammar Guardians' },
    aliases: ['grammar guardians'],
    def: {
      en: 'Special Quest. Default goal 8 rescued sentences (range 3–20). The teacher screen button is Rescued Sentence.',
      el: 'Special Quest. Προεπιλεγμένος στόχος 8 διασωσμένες προτάσεις (3–20). Το κουμπί είναι Rescued Sentence.'
    },
    confuse: { en: 'Scholar’s Scroll tests', el: 'Διαγωνίσματα Scholar’s Scroll' }
  },
  {
    id: 'unbroken-chain',
    chapter: 'quest-calendar',
    widget: 'special-quest',
    names: { en: 'The Unbroken Chain', el: 'The Unbroken Chain' },
    aliases: ['unbroken chain', 'the unbroken chain'],
    def: {
      en: 'Special Quest. Default goal 10 successful turns (range 5–30). Buttons are Successful Turn and Chain Broke. A break starts the current chain again; the best chain remains.',
      el: 'Special Quest. Προεπιλεγμένος στόχος 10 επιτυχημένες turns (5–30). Κουμπιά Successful Turn και Chain Broke. Το σπάσιμο ξεκινά ξανά την τρέχουσα αλυσίδα· η καλύτερη μένει.'
    },
    confuse: { en: 'Training Grounds, Quiz of the Week', el: 'Training Grounds, Quiz of the Week' }
  },
  {
    id: 'scribes-sketch',
    chapter: 'quest-calendar',
    widget: 'special-quest',
    names: { en: "The Scribe's Sketch", el: "The Scribe's Sketch" },
    aliases: ["scribe's sketch", 'scribes sketch', 'the scribes sketch'],
    def: {
      en: 'Special Quest. Four buttons: Step 1: Listen, Step 2: Sketch, Step 3: Add details, Step 4: Reveal & describe. An optional listening prompt (up to 160 characters) appears on the projector only if you choose to show it.',
      el: 'Special Quest. Τέσσερα κουμπιά: Step 1: Listen, Step 2: Sketch, Step 3: Add details, Step 4: Reveal & describe. Προαιρετικό prompt ακρόασης (έως 160 χαρακτήρες) που φαίνεται στον projector μόνο αν το επιλέξεις.'
    },
    confuse: { en: 'Story Weavers, Five-Sentence Saga', el: 'Story Weavers, Five-Sentence Saga' }
  },
  {
    id: 'five-sentence-saga',
    chapter: 'quest-calendar',
    widget: 'special-quest',
    names: { en: 'Five-Sentence Saga', el: 'Five-Sentence Saga' },
    aliases: ['five-sentence saga', 'five sentence saga'],
    def: {
      en: 'Special Quest. Exactly five sentence slots. Submit Sentence closes the previous sentence. Each one is optional and can be up to 240 characters.',
      el: 'Special Quest. Ακριβώς πέντε θέσεις πρότασης. Το Submit Sentence κλείνει την προηγούμενη πρόταση. Κάθε πρόταση είναι προαιρετική, έως 240 χαρακτήρες.'
    },
    confuse: { en: 'Story Weavers class tale', el: 'Το ομαδικό παραμύθι στο Story Weavers' }
  },
  {
    id: 'growth-festival',
    chapter: 'ceremony',
    widget: 'growth-festival',
    names: { en: 'Growth Festival', el: 'Growth Festival' },
    aliases: ['growth festival', 'golden bloom', 'parade of blooms', 'league garden', 'our league garden', 'whole class garden'],
    def: {
      en: 'The automatic Ceremony of the Month for Pre-Junior: a gentle, non-competitive garden celebration with no public ranks, scores, or podium.',
      el: 'Η αυτόματη Ceremony of the Month για Pre-Junior: μια ήπια, μη ανταγωνιστική γιορτή κήπου χωρίς δημόσιες θέσεις, σκορ ή podium.'
    },
    confuse: { en: 'Classic Arena, Grand Guild Ceremony', el: 'Classic Arena, Grand Guild Ceremony' }
  },
  {
    id: 'league-pathfinder',
    chapter: 'ceremony',
    widget: 'league-pathfinder',
    names: { en: 'League Pathfinder', el: 'League Pathfinder' },
    aliases: ['league pathfinder', 'our league pathfinder'],
    def: {
      en: 'The Growth Festival class honour for the class that led the month. Revealed last in Our League Garden. It is not Pathfinder’s Map, the Market artifact.',
      el: 'Η τιμή τάξης στο Growth Festival για την τάξη που ξεχώρισε τον μήνα. Εμφανίζεται τελευταία στο Our League Garden. Δεν είναι το Pathfinder’s Map του Market.'
    },
    confuse: { en: "Pathfinder's Map (Market artifact)", el: "Pathfinder's Map (artifact του Market)" }
  },
  {
    id: 'familiars',
    chapter: 'market',
    widget: 'familiars',
    names: { en: 'Familiars', el: 'Familiars' },
    aliases: ['familiar egg', 'companion egg', 'familiars'],
    def: {
      en: 'Elite companion eggs from the Market (ten kinds). One familiar per hero hatches after 20 stars together, grows through five forms and learns a Quiz of the Week trick. Not an avatar from Avatar Forge.',
      el: 'Elite αυγά συντροφιάς από το Market (δέκα είδη). Ένα Familiar ανά ήρωα εκκολάπτεται μετά από 20 αστέρια μαζί, περνά από πέντε μορφές και μαθαίνει ένα κόλπο για το Quiz of the Week. Δεν είναι avatar του Avatar Forge.'
    },
    confuse: { en: 'Avatar Forge', el: 'Avatar Forge' }
  },
  {
    id: 'attendance-chronicle',
    chapter: 'adventure-log',
    widget: 'attendance',
    names: { en: 'Attendance Chronicle', el: 'Attendance Chronicle' },
    aliases: ['attendance chronicle', 'month matrix', 'attendance grid'],
    def: {
      en: 'Pro class register for the month: tick or cross per lesson, month at a glance and a summary. The absent / Welcome Back buttons on Award Stars clouds are the live-lesson tool.',
      el: 'Pro μητρώο παρουσιών του μήνα: τικ ή σταυρός ανά μάθημα, ο μήνας με μια ματιά και σύνοψη. Τα κουμπιά απουσίας / Welcome Back στο Award Stars είναι το εργαλείο του ζωντανού μαθήματος.'
    },
    confuse: { en: 'Award Stars absence buttons', el: 'Κουμπιά απουσίας στο Award Stars' }
  },
  {
    id: 'hero-campfire',
    chapter: 'hero-campfire',
    widget: 'none',
    names: { en: 'Hero Campfire', el: 'Hero Campfire' },
    aliases: ['hero campfire', 'campfire', 'gather at the campfire', 'word embers', 'look up', 'telescope'],
    def: {
      en: 'Pro 2-minute closing reflection on the projector after Hero of the Day. Words, one question, class glow, Ember Oaths. The telescope zooms the same stars already in the sky. No ranks, no Gold.',
      el: 'Pro δίλεπτος κλείσιμο στον projector μετά τον Hero of the Day. Λέξεις, μία ερώτηση, λάμψη τάξης, Ember Oaths. Χωρίς κατάταξη, χωρίς Gold.'
    },
    confuse: { en: 'Ceremony of the Month; Grand Guild Ceremony; Projector Mode wallpaper', el: 'Ceremony of the Month· Grand Guild Ceremony· ταπετσαρία Projector Mode' }
  },
  {
    id: 'ember-oath',
    chapter: 'hero-campfire',
    widget: 'none',
    names: { en: 'Ember Oath', el: 'Ember Oath' },
    aliases: ['ember oath', 'ember oaths', 'oath board', 'class promise'],
    def: {
      en: 'A small personal promise a child chooses. Check in with 🔥 / 🕯️ / 🌙 (that is today’s mood, not the keep). A promise is ready when all its embers are lit (one per lesson with something to show); then you Keep the promise or Let it rise. Kept oaths become a star in the class sky, a Star-Ember keepsake and a step on the child’s Star Path (a little Gold, ranks, and a rare bonus star at milestones).',
      el: 'Μικρή προσωπική υπόσχεση που διαλέγει το παιδί. Check-in με 🔥 / 🕯️ / 🌙. Οι τηρημένες γίνονται αστέρι στον ουρανό της τάξης, Star-Ember και ένα βήμα στο Star Path του παιδιού (λίγο Gold, τίτλοι και σπάνιο μπόνους αστέρι στα ορόσημα).'
    },
    confuse: { en: 'Quest Assignment (homework); Hero’s Goal (Oracle text)', el: 'Quest Assignment (εργασία)· Hero’s Goal (κείμενο Oracle)' }
  },
  {
    id: 'quest-remote',
    chapter: 'quest-remote',
    widget: 'none',
    names: { en: 'Quest Remote', el: 'Quest Remote' },
    aliases: ['quest remote', 'the wand', 'wand', 'phone remote', 'wake the wand', 'rune circle'],
    def: {
      en: 'Pro: your phone becomes a Wand for the projector. Flick stars to heroes, hold to crown Today’s Hero, pull the lever to spin Fortune’s Wheel, shake for the Fair Picker, start timers, close the Eyes on me curtain, and press any button on the screen from the phone. The classroom computer does every action with its own buttons, so the usual rules apply.',
      el: 'Pro: το κινητό σας γίνεται Ραβδί για τον projector. Πετάτε αστέρια στους ήρωες, κρατάτε το στέμμα για τον Hero of the Day, τραβάτε τον μοχλό του Fortune’s Wheel, κουνάτε το κινητό για το Fair Picker, βάζετε χρονόμετρα και πατάτε οποιοδήποτε κουμπί της οθόνης. Ο υπολογιστής της τάξης κάνει κάθε ενέργεια με τα δικά του κουμπιά, οπότε ισχύουν οι συνήθεις κανόνες.'
    },
    confuse: { en: 'Projector Mode’s on-screen remote (the pin/skip buttons on the wallpaper)', el: 'Το τηλεχειριστήριο μέσα στο Projector Mode (κουμπιά pin/skip στην ταπετσαρία)' }
  },
  {
    id: 'showdown-arena',
    chapter: 'quest-remote',
    widget: 'none',
    names: { en: 'Showdown Arena', el: 'Showdown Arena' },
    aliases: ['showdown arena', 'showdown', 'team race', 'garden showdown'],
    def: {
      en: 'A team game on the projector run from the Wand. The Team Forge builds the teams (never a guild change) and picks the game: Race, Tug of War, Survivor or Treasure. You ask out loud or let the arena bring past-quiz and book-word questions, then give the point to the team that answered. Optional Teamwork stars for the winners (the usual one award a day). Nursery and Pre-Junior grow flowers instead: no numbers, everyone blooms.',
      el: 'Παιχνίδι ομάδων στον projector από το Ραβδί. Το Team Forge φτιάχνει τις ομάδες (ποτέ αλλαγή guild) και διαλέγει το παιχνίδι: Race, Tug of War, Survivor ή Treasure. Ρωτάτε προφορικά ή αφήνετε την αρένα να φέρει ερωτήσεις από παλιά quiz και λέξεις βιβλίου, και δίνετε τον πόντο στην ομάδα που απάντησε. Προαιρετικά αστέρια Teamwork για τους νικητές (ο συνηθισμένος κανόνας ενός βραβείου τη μέρα). Στα Nursery και Pre-Junior μεγαλώνουν λουλούδια: χωρίς αριθμούς, ανθίζουν όλοι.'
    },
    confuse: { en: 'Quiz of the Week (Elite, one hero answers at a time); Bounties (class star-vs-timer)', el: 'Quiz of the Week (Elite, ένας ήρωας τη φορά)· Bounties (αστέρια τάξης κόντρα στον χρόνο)' }
  },
  {
    id: 'hero-duels',
    chapter: 'home',
    widget: 'none',
    names: { en: 'Hero Duels', el: 'Hero Duels' },
    aliases: ['hero duels', 'duels', 'duel', 'face off', 'individual game', 'every hero on their own', 'big teams'],
    def: {
      en: 'A projector game from Class Actions where every hero plays on their own: pick 2 to 6 heroes, give them points, crown the winner and pick the next ones. Optional big teams collect every duel’s points. Optional Showdown stars at the finale. Also playable from the Wand (Show → Hero Duels).',
      el: 'Παιχνίδι στον προβολέα από τις ενέργειες τμήματος όπου κάθε ήρωας παίζει μόνος του: διαλέγεις 2 έως 6 ήρωες, δίνεις πόντους, στέφεις τον νικητή και διαλέγεις τους επόμενους. Προαιρετικές μεγάλες ομάδες μαζεύουν τους πόντους κάθε μονομαχίας. Προαιρετικά αστέρια Showdown στο τέλος. Παίζεται και από το Ραβδί (Show → Hero Duels).'
    },
    confuse: { en: 'Showdown Arena (teams only); Fair Picker (one child answers)', el: 'Showdown Arena (μόνο ομάδες)· Fair Picker (ένα παιδί απαντά)' }
  },
  {
    id: 'class-greenhouse',
    chapter: 'settings',
    widget: 'none',
    names: { en: 'Class Chronicle', el: 'Class Chronicle' },
    aliases: ['class chronicle', 'class greenhouse', 'greenhouse', 'growth map', 'gardener’s almanac', 'gardeners almanac', 'almanac', 'seed shelf'],
    def: {
      en: 'Your private view of the whole class, beside each child’s Chronicle: a lantern for every child, who needs you first, the plan for the next lesson, 66 classroom ideas, and (Elite) the Oracle’s pages for the class. In English or Greek. Worked out on your computer from stars, papers, attendance, Chronicle notes and Ember Oaths. No ranks, and it never changes a guild.',
      el: 'Η ιδιωτική σου εικόνα ολόκληρου του τμήματος, δίπλα στο Chronicle κάθε παιδιού: ένα φανάρι για κάθε παιδί, ποιο σε χρειάζεται πρώτο, το σχέδιο για το επόμενο μάθημα, 66 ιδέες για την τάξη και (Elite) οι σελίδες του Oracle για το τμήμα. Στα αγγλικά ή στα ελληνικά. Υπολογίζεται στον υπολογιστή σου από αστέρια, γραπτά, παρουσίες, σημειώσεις Chronicle και Ember Oaths. Χωρίς κατατάξεις και χωρίς αλλαγή guild.'
    },
    confuse: { en: 'Hero’s Chronicle (one child); Team Quest (class vs class); the Weekly report', el: 'Hero’s Chronicle (ένα παιδί)· Team Quest (τμήμα απέναντι σε τμήμα)· Weekly report' }
  },
  {
    id: 'team-forge',
    chapter: 'quest-remote',
    widget: 'none',
    names: { en: 'Team Forge', el: 'Team Forge' },
    aliases: ['team forge', 'tug of war', 'survivor', 'treasure', 'book words', 'golden question', 'hot seat'],
    def: {
      en: 'The setup page the Wand opens before a Showdown: split the class six ways (Fair, Mixed, Luck, Guilds, Today, Dragon), choose the game, the answer clock and the questions. Nothing is saved until the show starts.',
      el: 'Η σελίδα ρύθμισης που ανοίγει το Ραβδί πριν από ένα Showdown: χωρίστε την τάξη με έξι τρόπους (Fair, Mixed, Luck, Guilds, Today, Dragon) και διαλέξτε παιχνίδι, ρολόι απάντησης και ερωτήσεις. Τίποτα δεν αποθηκεύεται μέχρι να ξεκινήσει το show.'
    },
    confuse: { en: 'Team Maker (the Home tool, kept for the class)', el: 'Team Maker (εργαλείο του Home, κρατιέται για το τμήμα)' }
  },
  {
    id: 'keepers-parcel',
    chapter: 'market',
    widget: 'none',
    names: { en: 'Keeper’s Parcel', el: 'Keeper’s Parcel' },
    aliases: ['keeper’s parcel', 'keepers parcel', 'parcel', 'receipt', 'paid stamp'],
    def: {
      en: 'The wrapped parcel, torn receipt and PAID stamp that close a Market purchase. Tap to skip; Esc closes it; reduced motion shows the finished scene.',
      el: 'Το τυλιγμένο δέμα, η σκισμένη απόδειξη και η σφραγίδα PAID που κλείνουν μια αγορά στο Market. Πάτα για να το προσπεράσεις· το Esc το κλείνει· με μειωμένη κίνηση βλέπεις αμέσως την ολοκληρωμένη σκηνή.'
    },
    confuse: { en: 'Trophy Room (where the ware is kept)', el: 'Trophy Room (όπου φυλάσσεται το εμπόρευμα)' }
  },
  {
    id: 'sky-theater',
    chapter: 'classroom-chrome',
    widget: 'none',
    names: { en: 'Sky Theater', el: 'Sky Theater' },
    aliases: ['sky theater', 'emoji flights', 'header flights', 'sky visitors'],
    def: {
      en: 'Decorative visitors in the header sky: each weekday has its own (a rocket on Monday, a dragon on Saturday…), and others come with the season and the weather, like autumn leaves or a duck with an umbrella. About twice an hour. Press one for a trick. Fun, not Projector Mode (the classroom TV).',
      el: 'Διακοσμητικοί επισκέπτες στον ουρανό της κεφαλίδας: κάθε μέρα έχει τους δικούς της, και άλλοι έρχονται με την εποχή και τον καιρό (φύλλα, νιφάδες, παπάκι με ομπρέλα). Πάτησε έναν για ένα κόλπο. Δεν είναι Projector Mode.'
    },
    confuse: { en: 'Projector Mode', el: 'Projector Mode' }
  },
  {
    id: 'guild-hall',
    chapter: 'guild-hall',
    widget: 'houses',
    names: { en: 'Guild Hall', el: 'Guild Hall' },
    aliases: ['guild hall', 'the guilds', 'four houses'],
    def: {
      en: 'The year-long house tab (Pro). Four houses for life, ranked by Crowns in the Crown Race. Fortune’s Wheel lives here. June’s Grand Guild Ceremony is here — not the monthly dual ceremony.',
      el: 'Η καρτέλα των σπιτιών όλης της χρονιάς (Pro). Τέσσερα σπίτια για ζωή, κατάταξη με Crowns στο Crown Race. Η Grand Guild Ceremony του Ιουνίου είναι εδώ.'
    },
    confuse: { en: 'Team Quest (monthly class map)', el: 'Team Quest (μηνιαίος χάρτης τμημάτων)' }
  },
  {
    id: 'skill-tree',
    chapter: 'hero-path',
    widget: 'skill-tree',
    names: { en: 'Skill Tree', el: 'Skill Tree' },
    aliases: ['skill tree', 'skill branch', 'pending skill'],
    def: {
      en: 'Pro. At each Hero Path level the child picks one of two permanent branches. The purple sitemap on Manage Students pulses when a choice is waiting. Bonus stars move ranks; bonus Gold does not. Matching virtue only.',
      el: 'Pro. Σε κάθε επίπεδο Hero Path διαλέγουν ένα από δύο μόνιμα κλαδιά. Το μωβ κουμπί στο Manage Students πάλλεται όταν περιμένει επιλογή.'
    },
    confuse: { en: 'Quest League, Guild Hall', el: 'Quest League, Guild Hall' }
  },
  {
    id: 'heros-chronicle',
    chapter: 'settings',
    widget: 'chronicle',
    names: { en: "Hero's Chronicle", el: "Hero's Chronicle" },
    aliases: ["hero's chronicle", 'heros chronicle', 'chronicle notes', 'oracle'],
    def: {
      en: 'The hero’s bound book, opened from Chronicle on Manage Students or the Adventurer’s Passport: private Notes (General, Academic, Behavior, Social, Goals), Oaths, and The Oracle (a reading of your own notes on every plan; on Elite also Teaching Plan, Deep Reading, Hero’s Goal and Parent Summary). Its cover ribbon links to the Class Chronicle. Families only see an Oracle summary you publish.',
      el: 'Το δεμένο βιβλίο του ήρωα, από το Chronicle στο Manage Students ή από το Adventurer’s Passport: ιδιωτικές Notes (General, Academic, Behavior, Social, Goals), Oaths και The Oracle (ανάγνωση των σημειώσεών σου σε κάθε πλάνο· στο Elite και συμβουλές AI). Η κορδέλα του εξωφύλλου οδηγεί στο Class Chronicle. Οι οικογένειες βλέπουν μόνο μια σύνοψη Oracle που δημοσιεύεις.'
    },
    confuse: { en: 'Adventure Log (the class story)', el: 'Adventure Log (η ιστορία της τάξης)' }
  },
  {
    id: 'cloud-dock',
    chapter: 'classroom-chrome',
    widget: 'none',
    names: { en: 'Cloud dock', el: 'Cloud dock' },
    aliases: ['cloud dock', 'bottom navigation', 'bottom nav', 'dock'],
    def: {
      en: 'The ten classroom tabs as clouds along the bottom of the teacher screen. On a mouse PC they sink away when idle and float back when the pointer reaches the bottom edge. Settings is the header cog.',
      el: 'Οι δέκα καρτέλες της τάξης ως σύννεφα στο κάτω μέρος της οθόνης. Σε υπολογιστή με ποντίκι βυθίζονται όταν δεν τις χρησιμοποιείς και ξαναβγαίνουν όταν ο δείκτης φτάσει στο κάτω άκρο. Οι ρυθμίσεις είναι το γρανάζι της κεφαλίδας.'
    },
    confuse: { en: 'Tab titles', el: 'Τίτλοι καρτελών' }
  },
  {
    id: 'adventurers-passport',
    chapter: 'settings',
    widget: 'none',
    names: { en: 'Adventurer’s Passport', el: 'Adventurer’s Passport' },
    aliases: ["adventurer's passport", 'adventurers passport', 'passport', 'student profile', 'edit student'],
    def: {
      en: 'The student’s profile, opened with Edit on the roster: identity and quest record, shortcuts, Birthday and Nameday stamps, and the Hero path visa. In the School Office it opens as the office desk instead.',
      el: 'Το προφίλ του μαθητή, από το Edit στο μαθητολόγιο: ταυτότητα και πορεία, συντομεύσεις, σφραγίδες Birthday και Nameday, και η «βίζα» του Hero path. Στη γραμματεία ανοίγει ως γραφείο της γραμματείας.'
    },
    confuse: { en: 'Hero’s Chronicle', el: 'Hero’s Chronicle' }
  },
  {
    id: 'avatar-forge',
    chapter: 'settings',
    widget: 'none',
    names: { en: 'Avatar Forge', el: 'Avatar Forge' },
    aliases: ['avatar forge', 'living heroes', 'living hero', 'enchanted portraits', 'avatar maker', 'portrait', 'forge'],
    def: {
      en: 'Elite. The place where a student gets a Living Hero (a small character who moves and has feelings) or an Enchanted Portrait (a painted picture from a creature, a colour and a relic).',
      el: 'Elite. Εκεί ο μαθητής αποκτά έναν Living Hero (μικρό χαρακτήρα που κινείται και έχει συναισθήματα) ή ένα Enchanted Portrait (ζωγραφισμένη εικόνα από ένα πλάσμα, ένα χρώμα και ένα κειμήλιο).'
    },
    confuse: { en: 'Familiars', el: 'Familiars' }
  },
  {
    id: 'guild-banner',
    chapter: 'guild-hall',
    widget: 'none',
    names: { en: 'Guild banner', el: 'Guild banner' },
    aliases: ['guild banner', 'crest', 'guild lore'],
    def: {
      en: 'The guild’s hanging banner that unfurls when you tap its emblem in Guild Hall: crest, motto, traits, Crowns and this Chapter’s Glory. The music-note button sings the anthem in a torch-lit alcove, and Watch the music video plays it full screen as an animated karaoke music video.',
      el: 'Το κρεμαστό λάβαρο του guild που ξετυλίγεται όταν πατάς το έμβλημά του στο Guild Hall: θυρεός, σύνθημα, χαρακτηριστικά, Crowns και το Glory του Chapter. Το κουμπί με τη νότα παίζει τον ύμνο σε μια κόγχη με πυρσούς και το Watch the music video τον παίζει σε πλήρη οθόνη ως κινούμενο karaoke μουσικό βίντεο.'
    },
    confuse: { en: 'Crown Race', el: 'Crown Race' }
  },
  {
    id: 'former-students',
    chapter: 'school-office',
    widget: 'none',
    names: { en: 'Former students', el: 'Former students' },
    aliases: ['former students', 'left school', 'leaves school', 'bring back'],
    def: {
      en: 'Students who left the school. Every record is kept and nothing is deleted automatically. The School Office can Bring back a student, or Delete forever after typing their name.',
      el: 'Μαθητές που έφυγαν από το σχολείο. Όλα τα στοιχεία κρατιούνται και τίποτα δεν σβήνεται αυτόματα. Η γραμματεία μπορεί να τους φέρει πίσω (Bring back) ή να τους διαγράψει οριστικά (Delete forever) γράφοντας το όνομα.'
    },
    confuse: { en: 'Delete on the roster', el: 'Delete στο μαθητολόγιο' }
  },
  {
    id: 'office-notes',
    chapter: 'school-office',
    widget: 'none',
    names: { en: 'Office notes', el: 'Office notes' },
    aliases: ['office notes', 'office desk', 'student file'],
    def: {
      en: 'Notes the School Office keeps on a student’s file (Family, Health, Fees & forms, General). Private to the Office: teachers never see them.',
      el: 'Σημειώσεις της γραμματείας στον φάκελο του μαθητή (Family, Health, Fees & forms, General). Μόνο για τη γραμματεία: οι δάσκαλοι δεν τις βλέπουν ποτέ.'
    },
    confuse: { en: 'Hero’s Chronicle notes', el: 'Σημειώσεις Hero’s Chronicle' }
  },
  {
    id: 'hero-certificate',
    chapter: 'heros-challenge',
    widget: 'none',
    names: { en: 'Hero Certificate', el: 'Hero Certificate' },
    aliases: ['certificate', 'hero certificate', 'herald'],
    def: {
      en: 'An illuminated A4 certificate from Certificate on Manage Students: Monthly Quest (this calendar month) or Legend’s Journey (the school year). Elite’s Oracle writes the citation, and Seal & Download PDF appears once there is one.',
      el: 'Φωτισμένο πιστοποιητικό A4 από το Certificate στο Manage Students: Monthly Quest (τρέχων μήνας) ή Legend’s Journey (σχολική χρονιά). Το Oracle (Elite) γράφει το κείμενο και μετά εμφανίζεται το Seal & Download PDF.'
    },
    confuse: { en: 'Hall of Prodigies', el: 'Hall of Prodigies' }
  },
  {
    id: 'manage-students',
    chapter: 'settings',
    widget: 'roster',
    names: { en: 'Manage Students', el: 'Manage Students' },
    aliases: ['manage students', 'student roster', 'roster buttons'],
    def: {
      en: 'The class roster from a class’s Students button. Every row has the same tools in three groups: Hero path (Sort, Class, Skills), Records (Chronicle, Parents, Avatar, Certificate), Manage (Move, Edit, Delete). Sort only appears before a student has a guild — guilds are for life.',
      el: 'Το μαθητολόγιο από το κουμπί Students ενός τμήματος. Κάθε γραμμή έχει τα ίδια εργαλεία σε τρεις ομάδες: Hero path (Sort, Class, Skills), Records (Chronicle, Parents, Avatar, Certificate), Manage (Move, Edit, Delete). Το Sort εμφανίζεται μόνο πριν ο μαθητής πάρει guild — το guild είναι για πάντα.'
    },
    confuse: { en: 'Hero’s Challenge ranks (not a roster editor)', el: 'Κατάταξη Hero’s Challenge (δεν είναι μαθητολόγιο)' }
  }
];

/** Font Awesome icons that match the classroom UI for guidebook term chips. */
export const TERM_ICONS = {
  'day-planner': 'fa-calendar-day',
  'lesson-change': 'fa-calendar-check',
  'living-hero': 'fa-user-astronaut',
  'hero-seal': 'fa-certificate',
  'great-rescue': 'fa-hands-helping',
  'unmarked': 'fa-question-circle',
  'growth-starfall': 'fa-seedling',
  'oath-forge': 'fa-fire',
  'award-stars': 'fa-star',
  'team-quest': 'fa-route',
  'heros-challenge': 'fa-user-graduate',
  'ceremony-of-the-month': 'fa-trophy',
  'classic-arena': 'fa-wand-magic-sparkles',
  'growth-festival': 'fa-seedling',
  'league-pathfinder': 'fa-leaf',
  'great-guild-ceremony': 'fa-shield-alt',
  prodigy: 'fa-trophy',
  'co-prodigy': 'fa-trophy',
  'hall-of-prodigies': 'fa-landmark',
  'hero-of-the-day': 'fa-crown',
  'hall-of-heroes': 'fa-crown',
  'heros-boon': 'fa-heart',
  'includes-heros-boon': 'fa-star',
  'teacher-boon': 'fa-gift',
  'welcome-back': 'fa-hand-sparkles',
  'guild-power': 'fa-bolt',
  'guild-glory': 'fa-sun',
  'fortunes-wheel': 'fa-dharmachakra',
  'fortune-ledger': 'fa-scroll',
  'guild-champion': 'fa-medal',
  'quest-league': 'fa-layer-group',
  'quest-difficulty': 'fa-shield-halved',
  projector: 'fa-tv',
  'quiz-of-the-week': 'fa-question',
  'family-portal': 'fa-house-user',
  'school-office': 'fa-building-shield',
  'adventurers-guide': 'fa-info',
  'mystic-market': 'fa-store',
  'story-weavers': 'fa-feather-alt',
  'scholars-scroll': 'fa-scroll',
  starfall: 'fa-meteor',
  'pathfinders-map': 'fa-map',
  'mask-of-the-protagonist': 'fa-theater-masks',
  'my-planning': 'fa-calendar-check',
  'hero-path': 'fa-hat-wizard',
  bounties: 'fa-bullseye',
  'quest-assignment': 'fa-clipboard-list',
  'quest-event': 'fa-calendar-days',
  'double-star-day': 'fa-star',
  'reason-bonus-day': 'fa-lightbulb',
  'day-treasure': 'fa-box-open',
  'special-quest': 'fa-wand-magic-sparkles',
  'vocabulary-vault': 'fa-book',
  'grammar-guardians': 'fa-shield-alt',
  'unbroken-chain': 'fa-link',
  'scribes-sketch': 'fa-pencil-alt',
  'five-sentence-saga': 'fa-align-left',
  familiars: 'fa-egg',
  'attendance-chronicle': 'fa-user-check',
  'sky-theater': 'fa-cloud-sun',
  'guild-hall': 'fa-shield-alt',
  'skill-tree': 'fa-sitemap',
  'heros-chronicle': 'fa-book-reader',
  'manage-students': 'fa-users',
  'cloud-dock': 'fa-cloud',
  'adventurers-passport': 'fa-passport',
  'avatar-forge': 'fa-hammer',
  'guild-banner': 'fa-flag',
  'former-students': 'fa-box-archive',
  'office-notes': 'fa-folder-open',
  'hero-certificate': 'fa-award',
  patron: 'fa-gift',
  gold: 'fa-coins',
  'hero-campfire': 'fa-fire',
  'ember-oath': 'fa-scroll',
  'quest-remote': 'fa-wand-magic-sparkles',
  'showdown-arena': 'fa-bolt',
  'class-greenhouse': 'fa-lightbulb',
  'team-forge': 'fa-people-group',
  'keepers-parcel': 'fa-box-open'
};

/** Icons on Starter / Pro / Elite plan chips (labels may be longer than a single term). */
export const PLAN_CHIP_ICONS = {
  'Award Stars': 'fa-star',
  'Team Quest': 'fa-route',
  "Hero's Challenge": 'fa-user-graduate',
  'Ceremony of the Month': 'fa-trophy',
  'Quest Assignment & attendance': 'fa-clipboard-list',
  Bounties: 'fa-bullseye',
  'Market artifacts': 'fa-gem',
  "Hero's Boon": 'fa-heart',
  'Teacher Boon': 'fa-wand-magic-sparkles',
  'Projector Mode': 'fa-tv',
  'Guild Hall': 'fa-shield-alt',
  'Hero Path': 'fa-hat-wizard',
  "Scholar's Scroll": 'fa-scroll',
  'Adventure Log diary': 'fa-book-open',
  'Family Access': 'fa-house-user',
  'Story Weavers': 'fa-feather-alt',
  'School Office': 'fa-building-shield',
  'Everything in Starter': 'fa-check',
  'Guild Hall, Wheel, Ledger, sorting quiz': 'fa-dharmachakra',
  'Hero Path / Skill Tree': 'fa-sitemap',
  'Quest Calendar / Day Planner': 'fa-calendar-alt',
  "Scholar's Scroll, Starfall, make-ups": 'fa-meteor',
  'Adventure Log, Hero of the Day, Hall of Heroes': 'fa-crown',
  'Hero Campfire & Ember Oaths': 'fa-fire',
  'Quest Remote & Showdown Arena': 'fa-wand-magic-sparkles',
  'Attendance Chronicle': 'fa-user-check',
  'My Planning': 'fa-calendar-check',
  'Class grading override': 'fa-sliders-h',
  'Everything in Pro': 'fa-check',
  Familiars: 'fa-egg',
  'Quiz of the Week': 'fa-question',
  'AI: Oracle, Avatar Forge, Restock, nameday, certificates, chronicler, images': 'fa-wand-magic-sparkles',
  'AI chronicler & images': 'fa-feather-alt'
};

export const PLAN_EXPLORER = {
  starter: {
    cap: { teachers: '3', classes: '6' },
    has: [
      'Award Stars', 'Team Quest', "Hero's Challenge", 'Ceremony of the Month',
      'Quest Assignment & attendance', 'Bounties', 'Market artifacts',
      "Hero's Boon", 'Teacher Boon', 'Projector Mode'
    ],
    later: ['Guild Hall', 'Hero Path', "Scholar's Scroll", 'Adventure Log diary', 'Family Access', 'Training Grounds', 'School Office']
  },
  pro: {
    cap: { teachers: '6', classes: '10' },
    has: [
      'Everything in Starter', 'Guild Hall, Wheel, Ledger, sorting quiz',
      'Hero Path / Skill Tree', 'Quest Calendar / Day Planner', "Scholar's Scroll, Starfall, make-ups",
      'Adventure Log, Hero of the Day, Hall of Heroes', 'Hero Campfire & Ember Oaths', 'Quest Remote & Showdown Arena', 'Attendance Chronicle',
      'Family Access', 'My Planning', 'Class grading override'
    ],
    later: ['Training Grounds', 'Familiars', 'Quiz of the Week', 'School Office', 'AI chronicler & images']
  },
  elite: {
    cap: { teachers: 'Unlimited', classes: 'Unlimited' },
    has: [
      'Everything in Pro', 'Training Grounds', 'Familiars', 'Quiz of the Week',
      'School Office', 'AI: Oracle, Avatar Forge, Restock, nameday, certificates, chronicler, images'
    ],
    later: []
  }
};

export const CHAPTER_SEARCH = {
  'why-we-quest': ['philosophy', 'ethos', 'pedagogy', 'why', 'virtues', 'belonging', 'quest master'],
  'the-quest': ['orientation', 'daily loop', 'three interfaces', 'ten tabs'],
  'year-journey': ['year plan', 'timeline', 'roadmap', 'introduce', 'first month', 'when to start', 'step by step', 'χρονοδιάγραμμα', 'πλάνο χρονιάς', 'σειρά εισαγωγής'],
  'classroom-chrome': ['header', 'cloud dock', 'bottom navigation', 'tab titles', 'projector', 'wallpaper', 'weather', 'sky theater', 'mobile', 'wisdom dock', 'the director', 'timekeeper'],
  'home': ['quiz of the week', 'bounties', 'dashboard', 'bounty poster', 'star hunt', 'race the clock'],
  'team-quest': ['map', 'league', 'difficulty', 'holidays', 'june', 'bronze', 'goal', 'pathfinder'],
  'heros-challenge': ['prodigy', 'trophy', 'hall of prodigies', 'certificate'],
  'ceremony': ['monthly ritual', 'dual', 'teacher boon ribbon', 'co-prodigy', 'league duel', 'hero duel', 'growth festival', 'classic arena', 'golden bloom'],
  'quest-calendar': ['holidays', 'day planner', 'quest event', 'special quest', 'vocabulary vault'],
  'market': ['gold', 'artifacts', 'familiars', 'eggs', 'mask', 'keeper’s parcel', 'receipt'],
  'guild-hall': ['tailwind', 'guild banner', 'anthem', 'guild ceremony', 'great guild ceremony', 'grand guild ceremony', 'wheel', 'glory', 'crown race', 'crowns', 'unity seal', 'guild power', 'fortune ledger'],
  'award-stars': ['boon', 'teacher boon', 'hero boon', 'welcome back', 'virtues', 'heart'],
  'adventure-log': ['hero of the day', 'hall of heroes', 'diary', 'quest board', 'attendance chronicle', 'campfire', 'ember oaths'],
  'hero-campfire': ['campfire', 'ember oath', 'oath board', 'star-ember', 'word embers', 'gather at the campfire', 'telescope', 'oath fire', 'oath forge', 'moon phase', 'choosing ceremony'],
  'quest-remote': ['quest remote', 'wand', 'showdown', 'team forge', 'tug of war', 'survivor', 'treasure', 'book words', 'lesson mode', 'sound charms', 'look here', 'spotlight', 'timers', 'eyes on me', 'disconnect'],
  'scholars-scroll': ['starfall', 'tests', 'dictation', 'make-up', 'could not be marked', 'unmarkable'],
  'story-weavers': ['writing', 'elite'],
  'settings': ['my classes', 'roster', 'quiz setup', 'manage students', "hero's chronicle", 'oracle', 'class chronicle', 'class greenhouse', 'gardener’s almanac', 'growth map', 'passport', 'avatar forge', 'class charter', 'emblem'],
  'hero-path': ['guardian', 'skill tree', 'nomad', 'paladin', 'sage', 'weaver', 'scholar', 'artificer', 'patron', "hero's boon"],
  'school-office': ['secretary', 'holidays', 'school details', 'new student', 'student placement', 'students & classes', 'former students', 'office notes'],
  'family-portal': ['parents', 'family access'],
  'glossary': ['names', 'confuse'],
  'plans': ['starter', 'pro', 'elite', 'at a glance', 'caps', 'prices', 'billing', 'yearly', 'monthly', 'vat']
};
