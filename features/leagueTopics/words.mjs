// features/leagueTopics/words.mjs — everyday English words by Quest League and topic.
// Data only, written for this app (nothing is copied from a schoolbook); see index.mjs.
//
// One topic: [id, icon, label, lines]. One line: word | meaning in Greek | example with the word in it
// | part of speech when it is not a noun (v = verb, a = adjective, x = other). Pre-Junior lines have no
// example: those children do not read yet.

const PRE_JUNIOR = [
    ['colours', '🎨', 'Colours', `
red|κόκκινο||a
blue|μπλε||a
yellow|κίτρινο||a
green|πράσινο||a
orange|πορτοκαλί||a
pink|ροζ||a
black|μαύρο||a
white|άσπρο||a`],
    ['animals', '🐶', 'Animals', `
cat|γάτα
dog|σκύλος
bird|πουλί
fish|ψάρι
rabbit|κουνέλι
frog|βάτραχος
lion|λιοντάρι
elephant|ελέφαντας`],
    ['numbers', '🔢', 'Numbers', `
one|ένα||x
two|δύο||x
three|τρία||x
four|τέσσερα||x
five|πέντε||x
six|έξι||x
seven|επτά||x
ten|δέκα||x`],
    ['family', '👨‍👩‍👧', 'Family', `
mummy|μαμά
daddy|μπαμπάς
brother|αδερφός
sister|αδερφή
baby|μωρό
grandma|γιαγιά
grandpa|παππούς
friend|φίλος, φίλη`],
    ['body', '👋', 'My body', `
head|κεφάλι
eyes|μάτια
nose|μύτη
mouth|στόμα
ears|αυτιά
hand|χέρι
leg|πόδι
hair|μαλλιά`],
    ['toys', '🧸', 'Toys', `
ball|μπάλα
doll|κούκλα
car|αυτοκίνητο
kite|χαρταετός
teddy|αρκουδάκι
bike|ποδήλατο
train|τρένο
puzzle|παζλ`],
    ['food', '🍎', 'Food', `
apple|μήλο
banana|μπανάνα
milk|γάλα
water|νερό
bread|ψωμί
cheese|τυρί
cake|κέικ
egg|αυγό`],
    ['school', '🎒', 'Our classroom', `
book|βιβλίο
pencil|μολύβι
bag|τσάντα
chair|καρέκλα
table|τραπέζι
door|πόρτα
teacher|δάσκαλος, δασκάλα
window|παράθυρο`]
];

const JUNIOR_A = [
    ['animals', '🐾', 'Animals', `
horse|άλογο|The horse is brown.
sheep|πρόβατο|The sheep is white.
duck|πάπια|The duck can swim.
monkey|μαϊμού|The monkey is in the tree.
tiger|τίγρης|The tiger has got stripes.
mouse|ποντίκι|The mouse is very small.
snake|φίδι|The snake is long.
turtle|χελώνα|The turtle is slow.`],
    ['colours', '🔺', 'Colours and shapes', `
purple|μωβ|My bag is purple.|a
brown|καφέ|The bear is brown.|a
grey|γκρι|The elephant is grey.|a
circle|κύκλος|A ball looks like a circle.
square|τετράγωνο|A square has got four sides.
triangle|τρίγωνο|A triangle has got three sides.
star|αστέρι|I can see a star in the sky.
heart|καρδιά|Draw a red heart.`],
    ['body', '🙌', 'Body', `
arm|χέρι (μπράτσο)|This is my arm.
foot|πόδι (πατούσα)|I stand on one foot.
finger|δάχτυλο|Show me one finger.
tooth|δόντι|I have got a new tooth.
face|πρόσωπο|Wash your face.
knee|γόνατο|Touch your knee.
tail|ουρά|The dog has got a long tail.
shoulder|ώμος|The bird is on my shoulder.`],
    ['classroom', '✏️', 'In the classroom', `
ruler|χάρακας|I have got a long ruler.
rubber|γόμα|Can I have your rubber?
crayon|κηρομπογιά|This crayon is yellow.
desk|θρανίο|My book is on the desk.
board|πίνακας|Look at the board.
scissors|ψαλίδι|Cut the paper with the scissors.
glue|κόλλα|I need some glue.
notebook|τετράδιο|Open your notebook.`],
    ['food', '🍓', 'Food', `
chicken|κοτόπουλο|I like chicken and rice.
carrot|καρότο|The rabbit eats a carrot.
juice|χυμός|I drink orange juice.
rice|ρύζι|There is rice on my plate.
strawberry|φράουλα|A strawberry is red.
sandwich|σάντουιτς|I eat a sandwich at school.
ice cream|παγωτό|Ice cream is cold.
tomato|ντομάτα|A tomato is red.`],
    ['clothes', '👕', 'Clothes', `
hat|καπέλο|I wear a hat in the sun.
shoes|παπούτσια|My shoes are new.
dress|φόρεμα|Her dress is blue.
jacket|μπουφάν|Put on your jacket.
socks|κάλτσες|My socks are green.
trousers|παντελόνι|His trousers are black.
skirt|φούστα|The skirt is pink.
gloves|γάντια|I wear gloves in the snow.`],
    ['actions', '🏃', 'Action words', `
run|τρέχω|I can run fast.|v
jump|πηδάω|The frog can jump.|v
swim|κολυμπάω|Fish swim in the sea.|v
sing|τραγουδάω|We sing a song.|v
draw|ζωγραφίζω|I draw a house.|v
climb|σκαρφαλώνω|Monkeys climb trees.|v
sleep|κοιμάμαι|Cats sleep a lot.|v
dance|χορεύω|We dance to the music.|v`],
    ['home', '🏠', 'My home', `
kitchen|κουζίνα|Mum is in the kitchen.
bedroom|υπνοδωμάτιο|My toys are in my bedroom.
bathroom|μπάνιο|I wash my hands in the bathroom.
garden|κήπος|There is a tree in the garden.
bed|κρεβάτι|The cat is under the bed.
lamp|λάμπα|The lamp is on the table.
sofa|καναπές|We sit on the sofa.
clock|ρολόι|The clock is on the wall.`]
];

const JUNIOR_B = [
    ['animals', '🦒', 'Farm and wild animals', `
giraffe|καμηλοπάρδαλη|A giraffe has got a long neck.
crocodile|κροκόδειλος|The crocodile has got big teeth.
goat|κατσίκα|The goat eats grass.
penguin|πιγκουίνος|A penguin cannot fly.
wing|φτερό|The bird has got a broken wing.
parrot|παπαγάλος|The parrot can say hello.
bee|μέλισσα|The bee is on the flower.
farm|φάρμα|There are cows on the farm.`],
    ['food', '🥪', 'Food and drink', `
breakfast|πρωινό|I have milk for breakfast.
soup|σούπα|The soup is hot.
potato|πατάτα|I like a hot potato with cheese.
butter|βούτυρο|Put some butter on the bread.
honey|μέλι|Bears love honey.
grapes|σταφύλια|These grapes are green.
biscuit|μπισκότο|Can I have a biscuit?
thirsty|διψασμένος|I am thirsty. I want some water.|a`],
    ['family', '👪', 'Family and friends', `
parents|γονείς|My parents are at work.
cousin|ξάδερφος, ξαδέρφη|My cousin lives in Athens.
aunt|θεία|My aunt makes nice cakes.
uncle|θείος|My uncle has got a boat.
twins|δίδυμοι|The twins look the same.
young|νέος|My brother is very young.|a
neighbour|γείτονας|Our neighbour has got a dog.
together|μαζί|We play together.|x`],
    ['weather', '☔', 'Weather and seasons', `
cloudy|συννεφιασμένος|It is cloudy today.|a
windy|με αέρα|It is windy, so we fly our kites.|a
rain|βροχή|I don't like the rain.
snow|χιόνι|We play in the snow.
spring|άνοιξη|Flowers grow in spring.
autumn|φθινόπωρο|Leaves fall in autumn.
umbrella|ομπρέλα|Take your umbrella. It is wet.
warm|ζεστός|It is warm in May.|a`],
    ['day', '⏰', 'My day', `
wake up|ξυπνάω|I wake up at seven.|v
get dressed|ντύνομαι|I get dressed before school.|v
brush|βουρτσίζω|I brush my teeth every morning.|v
homework|εργασίες για το σπίτι|I do my homework after lunch.
lunch|μεσημεριανό|We have lunch at two.
evening|βράδυ|I read a book in the evening.
shower|ντους|I have a shower at night.
early|νωρίς|I go to bed early.|x`],
    ['town', '🏙️', 'In my town', `
street|δρόμος|Our street is quiet.
shop|μαγαζί|The shop is next to the park.
hospital|νοσοκομείο|Doctors work in a hospital.
bridge|γέφυρα|The bridge goes over the river.
bus stop|στάση λεωφορείου|I wait at the bus stop.
cinema|κινηματογράφος|We watch films at the cinema.
market|αγορά|We buy fruit at the market.
library|βιβλιοθήκη|There are many books in the library.`],
    ['jobs', '👩‍🚒', 'Jobs', `
farmer|αγρότης|The farmer has got ten cows.
nurse|νοσοκόμα|The nurse helps sick people.
cook|μάγειρας|The cook makes pizza.
pilot|πιλότος|A pilot flies a plane.
driver|οδηγός|The bus driver is friendly.
singer|τραγουδιστής|She is a famous singer.
vet|κτηνίατρος|The vet looks at my cat.
fireman|πυροσβέστης|The fireman has got a red helmet.`],
    ['hobbies', '⚽', 'Games and hobbies', `
football|ποδόσφαιρο|We play football on Sunday.
guitar|κιθάρα|He plays the guitar.
team|ομάδα|Our team is the best.
win|κερδίζω|We want to win the game.|v
paint|ζωγραφίζω με χρώματα|I paint a big picture.|v
skate|κάνω πατίνι|I can skate in the park.|v
chess|σκάκι|Dad and I play chess.
photo|φωτογραφία|This is a photo of my dog.`]
];

const A = [
    ['animals', '🐺', 'Animals and nature', `
forest|δάσος|Wolves live in the forest.
wolf|λύκος|The wolf howls at the moon.
insect|έντομο|A bee is an insect.
feather|φτερό (πούπουλο)|I found a blue feather.
nest|φωλιά|There are three eggs in the nest.
river|ποτάμι|We swam in the river.
wild|άγριος|Lions are wild animals.|a
leaf|φύλλο|A leaf fell from the tree.`],
    ['food', '🍕', 'Food and cooking', `
recipe|συνταγή|This recipe is from my grandma.
flour|αλεύρι|We need flour to make bread.
spoon|κουτάλι|Eat your soup with a spoon.
delicious|πεντανόστιμος|The cake was delicious.|a
slice|φέτα|Can I have a slice of pizza?
vegetables|λαχανικά|Vegetables are good for you.
hungry|πεινασμένος|I was hungry after school.|a
mix|ανακατεύω|Mix the eggs and the milk.|v`],
    ['weather', '🌦️', 'Weather and seasons', `
storm|καταιγίδα|The storm broke our window.
thunder|βροντή|The dog is afraid of thunder.
rainbow|ουράνιο τόξο|We saw a rainbow after the rain.
foggy|με ομίχλη|It was foggy this morning.|a
temperature|θερμοκρασία|The temperature is ten degrees.
freezing|παγωμένος|Wear a coat, it is freezing.|a
sunrise|ανατολή|The sunrise was orange.
season|εποχή|Summer is my favourite season.`],
    ['sports', '🏀', 'Sports and hobbies', `
match|αγώνας|We watched the match on TV.
score|σκοράρω|She can score from far away.|v
swimming pool|πισίνα|There is a swimming pool in our town.
practise|εξασκούμαι|I practise the piano every day.|v
collect|συλλέγω|I collect old coins.|v
medal|μετάλλιο|He won a gold medal.
race|αγώνας δρόμου|She came first in the race.
climbing|αναρρίχηση|Climbing is an exciting sport.`],
    ['house', '🛋️', 'House and rooms', `
upstairs|πάνω όροφος|My room is upstairs.|x
roof|στέγη|The cat is on the roof.
stairs|σκάλες|Don't run on the stairs.
curtain|κουρτίνα|Close the curtain, please.
shelf|ράφι|Put the books on the shelf.
fridge|ψυγείο|The milk is in the fridge.
carpet|χαλί|There is a red carpet in the hall.
tidy|τακτοποιημένος|My room is always tidy.|a`],
    ['transport', '🚲', 'Getting around', `
station|σταθμός|The train leaves from the station.
ticket|εισιτήριο|I need a ticket for the bus.
helicopter|ελικόπτερο|The helicopter is very loud.
underground|μετρό|We went to the museum on the underground.
ship|πλοίο|The ship goes to the island.
traffic|κίνηση|There is a lot of traffic today.
cross|διασχίζω|Cross the road here.|v
helmet|κράνος|Wear a helmet on your bike.`],
    ['feelings', '😊', 'Feelings', `
excited|ενθουσιασμένος|I am excited about the trip.|a
worried|ανήσυχος|Mum was worried because I was late.|a
bored|βαριεστημένος|He was bored, so he went out.|a
proud|περήφανος|Dad is proud of me.|a
scared|φοβισμένος|She is scared of spiders.|a
surprised|έκπληκτος|We were surprised by the present.|a
brave|γενναίος|The brave girl saved the kitten.|a
lonely|μόνος (νιώθω μοναξιά)|The new boy felt lonely.|a`],
    ['time', '📅', 'Days, months and time', `
calendar|ημερολόγιο|The test is on the calendar.
midnight|μεσάνυχτα|The bell rang at midnight.
weekend|Σαββατοκύριακο|What do you do at the weekend?
quarter|τέταρτο|It is a quarter past six.
yesterday|χθες|I saw my cousins yesterday.|x
minute|λεπτό|Wait a minute, please.
birthday|γενέθλια|My birthday is in June.
late|αργά|He is always late for school.|a`]
];

const B = [
    ['nature', '🌋', 'Nature and places', `
mountain|βουνό|They climbed the highest mountain.
island|νησί|We spent a week on an island.
desert|έρημος|It hardly ever rains in the desert.
waterfall|καταρράκτης|You can hear the waterfall from here.
volcano|ηφαίστειο|The volcano is not active now.
cave|σπηλιά|Bats live in this cave.
coast|ακτή|Our hotel is on the coast.
explore|εξερευνώ|We wanted to explore the old castle.|v`],
    ['food', '🥗', 'Food and health', `
healthy|υγιεινός|Eat healthy food every day.|a
ingredient|υλικό|The main ingredient is rice.
fresh|φρέσκος|The fish is fresh.|a
meal|γεύμα|Dinner is our biggest meal.
fry|τηγανίζω|Fry the onions for five minutes.|v
sugar|ζάχαρη|There is too much sugar in cola.
taste|γεύση|I love the taste of lemon.
diet|διατροφή|Fruit is part of a good diet.`],
    ['jobs', '👷', 'Jobs', `
engineer|μηχανικός|An engineer designed the bridge.
journalist|δημοσιογράφος|The journalist asked many questions.
scientist|επιστήμονας|The scientist works in a lab.
lawyer|δικηγόρος|Her mother is a lawyer.
hairdresser|κομμωτής|The hairdresser cut my hair.
builder|χτίστης|The builder is fixing the wall.
earn|κερδίζω χρήματα|Pilots earn a lot of money.|v
office|γραφείο|Dad works in an office.`],
    ['travel', '✈️', 'Travel', `
suitcase|βαλίτσα|I packed my suitcase last night.
passport|διαβατήριο|You need a passport to go there.
airport|αεροδρόμιο|We arrived at the airport early.
journey|ταξίδι (διαδρομή)|The journey takes three hours.
abroad|στο εξωτερικό|My aunt lives abroad.|x
map|χάρτης|We used a map to find the museum.
guide|ξεναγός|Our guide told us an old story.
luggage|αποσκευές|Our luggage was very heavy.`],
    ['body', '🩺', 'Health and body', `
headache|πονοκέφαλος|I have a headache.
medicine|φάρμακο|Take your medicine after lunch.
stomach|στομάχι|My stomach hurts.
cough|βήχας|He has a bad cough.
broken|σπασμένος|Her arm is broken.|a
fever|πυρετός|She has a fever, so she is in bed.
muscle|μυς|You use every muscle when you swim.
rest|ξεκουράζομαι|You should rest at home.|v`],
    ['technology', '💻', 'Technology', `
screen|οθόνη|The screen is too bright.
message|μήνυμα|I sent you a message.
password|κωδικός|Never tell anyone your password.
download|κατεβάζω|You can download the game.|v
keyboard|πληκτρολόγιο|I spilt juice on the keyboard.
search|ψάχνω|Search for the answer online.|v
invent|εφευρίσκω|Who will invent a flying car?|v
machine|μηχάνημα|This machine makes coffee.`],
    ['celebrations', '🎉', 'Celebrations', `
invitation|πρόσκληση|I got an invitation to her party.
decorate|στολίζω|We decorate the tree in December.|v
fireworks|πυροτεχνήματα|The fireworks started at midnight.
costume|στολή|My costume was a pirate.
guest|καλεσμένος|Every guest brought a present.
tradition|παράδοση|It is a tradition in our family.
candle|κερί|She lit a candle.
celebrate|γιορτάζω|We celebrate Easter with our grandparents.|v`],
    ['shopping', '🛍️', 'Shopping and money', `
price|τιμή|The price is on the label.
cheap|φτηνός|These trainers are cheap.|a
expensive|ακριβός|That phone is too expensive.|a
customer|πελάτης|The customer paid by card.
pocket money|χαρτζιλίκι|I save my pocket money.
change|ρέστα|The shop assistant gave me my change.
borrow|δανείζομαι|Can I borrow your pen?|v
queue|ουρά (αναμονής)|There was a long queue at the bakery.`],
    ['character', '🙂', 'Personality', `
honest|ειλικρινής|An honest friend tells you the truth.|a
generous|γενναιόδωρος|She is generous with her sweets.|a
polite|ευγενικός|It is polite to say thank you.|a
shy|ντροπαλός|He is shy with new people.|a
lazy|τεμπέλης|My cat is very lazy.|a
patient|υπομονετικός|Our teacher is always patient.|a
cheerful|χαρούμενος|She has a cheerful smile.|a
selfish|εγωιστής|It is selfish not to share.|a`]
];

const C = [
    ['environment', '🌍', 'Environment', `
pollution|ρύπανση|Pollution is bad for the sea.
recycle|ανακυκλώνω|We recycle paper and glass.|v
endangered|υπό εξαφάνιση|Pandas were an endangered species.|a
waste|σπατάλη|Leaving the lights on is a waste of energy.
protect|προστατεύω|We must protect the forests.|v
climate|κλίμα|The climate is changing.
rubbish|σκουπίδια|Volunteers picked up the rubbish.
planet|πλανήτης|We have only one planet.`],
    ['technology', '📱', 'Technology and media', `
device|συσκευή|Turn off your device before the test.
headline|τίτλος είδησης|The headline surprised everyone.
broadcast|μεταδίδω|They broadcast the match live.|v
reliable|αξιόπιστος|Is this website reliable?|a
advertisement|διαφήμιση|The advertisement was very funny.
upload|ανεβάζω|I will upload the photos tonight.|v
privacy|ιδιωτικότητα|Privacy matters on social media.
record|ηχογραφώ|We will record a short podcast.|v`],
    ['travel', '🧳', 'Travel and tourism', `
destination|προορισμός|Greece is a popular destination.
accommodation|διαμονή|Our accommodation was near the beach.
delay|καθυστέρηση|There was a two-hour delay.
sightseeing|επίσκεψη αξιοθέατων|We went sightseeing in Rome.
souvenir|αναμνηστικό|I bought a small souvenir.
crowded|γεμάτος κόσμο|The beach was crowded in August.|a
reservation|κράτηση|We made a reservation for four.
voyage|θαλασσινό ταξίδι|The voyage lasted three weeks.`],
    ['health', '🏥', 'Health and fitness', `
injury|τραυματισμός|He missed the game because of an injury.
treatment|θεραπεία|The treatment worked quickly.
allergic|αλλεργικός|I am allergic to nuts.|a
exhausted|εξαντλημένος|After the race we were exhausted.|a
recover|αναρρώνω|It took her a month to recover.|v
symptom|σύμπτωμα|A high fever is a common symptom.
balanced|ισορροπημένος|Try to eat a balanced diet.|a
strength|δύναμη|You need strength to climb.`],
    ['work', '💼', 'Work and careers', `
career|καριέρα|She wants a career in music.
interview|συνέντευξη|He was nervous before the interview.
salary|μισθός|The salary is not very high.
employer|εργοδότης|Her employer gave her a day off.
experience|εμπειρία|You need experience for this job.
skill|δεξιότητα|Listening is an important skill.
apply|κάνω αίτηση|You can apply online.|v
retire|συνταξιοδοτούμαι|My grandfather will retire in May.|v`],
    ['character', '🎭', 'Feelings and character', `
ambitious|φιλόδοξος|She is ambitious and works hard.|a
disappointed|απογοητευμένος|They were disappointed with the result.|a
stubborn|πεισματάρης|My little brother is stubborn.|a
grateful|ευγνώμων|I am grateful for your help.|a
embarrassed|αμήχανος (ντροπιασμένος)|He was embarrassed when he forgot her name.|a
confident|με αυτοπεποίθηση|She felt confident before the exam.|a
curious|περίεργος|Curious children ask many questions.|a
jealous|ζηλιάρης|Don't be jealous of your sister.|a`],
    ['culture', '🏛️', 'Culture and traditions', `
ancient|αρχαίος|We visited an ancient theatre.|a
custom|έθιμο|It is an old custom in our village.
exhibition|έκθεση|The exhibition opens on Friday.
sculpture|γλυπτό|The sculpture is made of marble.
audience|κοινό|The audience clapped for ten minutes.
performance|παράσταση|The performance starts at eight.
ancestor|πρόγονος|My ancestor was a sailor.
heritage|κληρονομιά|These temples are part of our heritage.`],
    ['science', '🔭', 'Science and discovery', `
experiment|πείραμα|The experiment went wrong.
discover|ανακαλύπτω|They hope to discover new planets.|v
telescope|τηλεσκόπιο|You can see Saturn through a telescope.
evidence|αποδείξεις|There is no evidence of life on Mars.
gravity|βαρύτητα|Gravity keeps us on the ground.
research|έρευνα|Her research is about sharks.
prove|αποδεικνύω|Can you prove your theory?|v
astronaut|αστροναύτης|The astronaut spent a year in space.`]
];

const D = [
    ['environment', '♻️', 'Environment and climate', `
sustainable|βιώσιμος|We need sustainable ways to travel.|a
drought|ξηρασία|The drought destroyed the crops.
renewable|ανανεώσιμος|Wind is a renewable source of energy.|a
habitat|βιότοπος|The bears are losing their habitat.
threat|απειλή|Plastic is a threat to sea life.
reduce|μειώνω|We should reduce the plastic we use.|v
flood|πλημμύρα|The flood covered the whole village.
conserve|εξοικονομώ, διατηρώ|Take short showers to conserve water.|v`],
    ['society', '🤲', 'Society and everyday life', `
volunteer|εθελοντής|Every volunteer planted a tree.
community|κοινότητα|The whole community helped.
equality|ισότητα|They fought for equality.
citizen|πολίτης|Every citizen has rights.
poverty|φτώχεια|The charity fights poverty.
responsible|υπεύθυνος|We are all responsible for our actions.|a
influence|επηρεάζω|Friends often influence our choices.|v
charity|φιλανθρωπικός οργανισμός|They gave the money to charity.`],
    ['media', '📰', 'Media and communication', `
source|πηγή|Always check the source of a story.
opinion|γνώμη|In my opinion, the film was too long.
persuade|πείθω|They tried to persuade us to join.|v
misunderstanding|παρεξήγηση|It was only a misunderstanding.
argument|επιχείρημα|Your strongest argument comes first.
article|άρθρο|She wrote an article about bullying.
biased|προκατειλημμένος|The report was clearly biased.|a
announce|ανακοινώνω|They will announce the winner tomorrow.|v`],
    ['science', '🧬', 'Science and innovation', `
breakthrough|σημαντική ανακάλυψη|The vaccine was a medical breakthrough.
artificial|τεχνητός|The lake is artificial.|a
invention|εφεύρεση|The wheel is a very old invention.
laboratory|εργαστήριο|Nobody may enter the laboratory.
develop|αναπτύσσω|They want to develop a new engine.|v
efficient|αποδοτικός|The new system is more efficient.|a
universe|σύμπαν|Nobody knows how big the universe is.
cure|θεραπεία|Doctors are looking for a cure.`],
    ['arts', '🎬', 'Arts and entertainment', `
plot|πλοκή|The plot was hard to follow.
review|κριτική|The film got a terrible review.
rehearsal|πρόβα|The last rehearsal is tonight.
talented|ταλαντούχος|He is a talented musician.|a
scene|σκηνή|The final scene made me cry.
masterpiece|αριστούργημα|Critics called it a masterpiece.
inspire|εμπνέω|Great teachers inspire their students.|v
stage|σκηνή θεάτρου|She walked onto the stage.`],
    ['idioms', '💬', 'Phrasal verbs', `
give up|παρατάω|Don't give up now.|v
look after|φροντίζω|Can you look after my dog?|v
run out of|ξεμένω από|We might run out of time.|v
put off|αναβάλλω|Never put off your homework.|v
turn down|απορρίπτω|She had to turn down the offer.|v
get along with|τα πηγαίνω καλά με|I get along with my cousins.|v
find out|ανακαλύπτω|I want to find out the truth.|v
carry on|συνεχίζω|Please carry on with your work.|v`],
    ['academic', '🎓', 'Exam and essay words', `
although|αν και|Although it was late, we stayed.|x
furthermore|επιπλέον|Furthermore, it saves money.|x
advantage|πλεονέκτημα|One advantage is the low cost.
however|ωστόσο|However, not everyone agrees.|x
consequence|συνέπεια|Every choice has a consequence.
improve|βελτιώνω|Reading will improve your writing.|v
suggest|προτείνω|I suggest starting with a plan.|v
conclusion|συμπέρασμα|In conclusion, both sides are right.`],
    ['feelings', '💭', 'Feelings and choices', `
regret|μετανιώνω|You will regret this later.|v
overwhelmed|κατακλυσμένος|I felt overwhelmed by the noise.|a
determined|αποφασισμένος|She was determined to finish.|a
relieved|ανακουφισμένος|We were relieved when he called.|a
reluctant|απρόθυμος|He was reluctant to speak.|a
courage|θάρρος|It takes courage to say sorry.
hesitate|διστάζω|Don't hesitate to ask.|v
trust|εμπιστοσύνη|Trust is built slowly.`]
];

export const LEAGUE_WORD_TOPICS = { prejunior: PRE_JUNIOR, juniorA: JUNIOR_A, juniorB: JUNIOR_B, a: A, b: B, c: C, d: D };
