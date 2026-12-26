// features/rescue/bank/guide.mjs — "Guide by voice". One line: Eldhorn's (or the captain's) note | the right way | wrong | wrong.
// A way is what the class says, @ the picture that stands there (assets/rescue/ways/<name>.webp).
export const WAY_PICTURES = ['tree', 'bridge', 'cave', 'rock', 'hut', 'gate', 'ladder', 'snowman', 'campfire', 'flag', 'boat', 'barrel', 'net', 'anchor', 'lighthouse', 'lamp', 'crab', 'shell'];
export const GUIDE = {
    winter: {
        prejunior: `
I am near something green.|To the tree!@tree|To the rock!@rock|To the hut!@hut
I am near something hot!|To the fire!@campfire|To the snowman!@snowman|To the flag!@flag
He has got a carrot nose!|To the snowman!@snowman|To the tree!@tree|To the bridge!@bridge
It is a small house.|To the hut!@hut|To the cave!@cave|To the rock!@rock
Up, up, up!|To the ladder!@ladder|To the gate!@gate|To the snowman!@snowman
It is dark inside.|To the cave!@cave|To the fire!@campfire|To the flag!@flag
Walk over the water.|To the bridge!@bridge|To the tree!@tree|To the hut!@hut`,
        juniorA: `
I am next to a big green tree.|Go to the tree!@tree|Go to the rock!@rock|Go to the hut!@hut
Can you see the red flag?|Go to the flag!@flag|Go to the gate!@gate|Go to the cave!@cave
I walk over the river.|Go over the bridge!@bridge|Go to the ladder!@ladder|Go to the fire!@campfire
I can’t open it. Can you?|Open the gate!@gate|Go to the tree!@tree|Go to the snowman!@snowman
It is warm here. I can see fire.|Go to the fire!@campfire|Go to the cave!@cave|Go to the flag!@flag
I am in a dark place. There are bats!|Go into the cave!@cave|Go to the hut!@hut|Go to the bridge!@bridge
I must go up now.|Climb the ladder!@ladder|Go to the rock!@rock|Go to the gate!@gate`,
        juniorB: `
I slept in a little house with a chimney.|Go into the hut!@hut|Go into the cave!@cave|Go to the campfire!@campfire
I hid behind something big, grey and hard.|Go behind the rock!@rock|Go behind the tree!@tree|Go behind the snowman!@snowman
The river is cold. I don’t want to swim!|Go across the bridge!@bridge|Go under the bridge!@cave|Go through the gate!@gate
My friend has got a scarf and no legs.|Go past the snowman!@snowman|Go past the flag!@flag|Go past the hut!@hut
It is too high to jump. I need some steps.|Go up the ladder!@ladder|Go around the rock!@rock|Go across the bridge!@bridge
Birds sleep in its branches.|Go under the tree!@tree|Go into the cave!@cave|Go to the flag!@flag
Somebody cooked soup here last night.|Go to the campfire!@campfire|Go to the gate!@gate|Go to the rock!@rock`,
        a: `
First I went past the thing that points to the wind.|Go past the flag!@flag|Go past the tree!@tree|Go past the snowman!@snowman
Then I walked through it and forgot to close it.|Go through the gate!@gate|Go over the bridge!@bridge|Go up the ladder!@ladder
I didn’t want to get my feet wet.|Go over the bridge!@bridge|Go around the rock!@rock|Go into the cave!@cave
I was afraid of the dark, but I went in.|Go into the cave!@cave|Go into the hut!@hut|Go under the tree!@tree
There was still some hot soup and a warm stone to sit on.|Go to the campfire!@campfire|Go to the snowman!@snowman|Go to the flag!@flag
The wall was too high, but somebody left me a way up.|Climb up the ladder!@ladder|Go through the gate!@gate|Go behind the rock!@rock
Nobody answered when I knocked, so I left my scarf at the door.|Go to the hut!@hut|Go to the cave!@cave|Go to the gate!@gate`,
        b: `
If you are thirsty, don’t stop at the river: cross it.|Go across the bridge!@bridge|Go along the river!@rock|Go into the hut!@hut
I was running from the wind when I saw a place without windows.|Hide in the cave!@cave|Hide in the hut!@hut|Hide behind the tree!@tree
He never moves, he never speaks, and in spring he disappears.|Turn left at the snowman!@snowman|Turn left at the rock!@rock|Turn left at the flag!@flag
It used to have leaves, but it still keeps the snow off.|Stop under the tree!@tree|Stop under the bridge!@bridge|Stop at the gate!@gate
You must open it before you can go on.|Go through the gate!@gate|Go through the cave!@cave|Go up the ladder!@ladder
I followed the smoke because I was frozen.|Walk towards the campfire!@campfire|Walk towards the flag!@flag|Walk towards the rock!@rock
Climbers put it at the top so that everybody can see it.|Climb up to the flag!@flag|Climb up to the hut!@hut|Climb up to the tree!@tree`,
        c: `
I had already passed the hut when I noticed something that never melts and never moves.|Keep going until you reach the rock!@rock|Turn back to the hut!@hut|Head for the snowman!@snowman
It was built by people who were tired of getting wet.|Cross the bridge!@bridge|Go through the gate!@gate|Climb the ladder!@ladder
You would hear your own voice twice if you shouted there.|Go into the cave!@cave|Go around the hut!@hut|Stop by the tree!@tree
Its owner has been away since autumn, but the key is under the mat.|Shelter in the hut!@hut|Shelter in the cave!@cave|Shelter under the tree!@tree
Without it, I would never have got up the cliff.|Climb the ladder!@ladder|Cross the bridge!@bridge|Go past the flag!@flag
It must have been lit less than an hour ago.|Warm up at the campfire!@campfire|Meet at the flag!@flag|Rest at the rock!@rock
Children made it, dressed it, and left it on guard.|Turn right at the snowman!@snowman|Turn right at the gate!@gate|Turn right at the tree!@tree`,
        d: `
Had I been able to swim, I wouldn’t have needed it.|Make your way across the bridge!@bridge|Make your way up the ladder!@ladder|Make your way through the gate!@gate
It is said to be bottomless, though nobody has ever dared to check.|Venture into the cave!@cave|Settle down in the hut!@hut|Hide behind the rock!@rock
However hard the wind blows, it only waves back.|Head straight for the flag!@flag|Head straight for the tree!@tree|Head straight for the snowman!@snowman
It keeps out wolves, but not those who know how to lift the latch.|Get through the gate!@gate|Get past the rock!@rock|Get across the bridge!@bridge
I would rather have rested there, but the ashes were still glowing and I feared being followed.|Move on past the campfire!@campfire|Move on past the hut!@hut|Move on past the cave!@cave
Take it one step at a time, and whatever you do, don’t look down.|Work your way up the ladder!@ladder|Work your way round the rock!@rock|Work your way along the bridge!@bridge
Rings inside it could tell you how many winters it has lived through.|Turn off at the tree!@tree|Turn off at the snowman!@snowman|Turn off at the flag!@flag`
    },
    summer: {
        prejunior: `
It is on the water.|To the boat!@boat|To the lamp!@lamp|To the shell!@shell
It is red. It has got claws. Snap, snap!|To the crab!@crab|To the barrel!@barrel|To the net!@net
It is very, very tall!|To the lighthouse!@lighthouse|To the crab!@crab|To the boat!@boat
Listen! You can hear the sea in it.|To the shell!@shell|To the anchor!@anchor|To the flag!@flag
It gives us light.|To the lamp!@lamp|To the barrel!@barrel|To the shell!@shell
Walk over the water.|To the bridge!@bridge|To the boat!@boat|To the net!@net
It says hello in the wind.|To the flag!@flag|To the anchor!@anchor|To the crab!@crab`,
        juniorA: `
You can sail in it.|Go to the boat!@boat|Go to the bridge!@bridge|Go to the barrel!@barrel
This animal walks like this: left, right, left, right!|Go to the crab!@crab|Go to the shell!@shell|Go to the flag!@flag
We catch fish with it.|Go to the net!@net|Go to the lamp!@lamp|Go to the anchor!@anchor
It is tall and white, with a big light.|Go to the lighthouse!@lighthouse|Go to the flag!@flag|Go to the ladder!@ladder
There is water in it. It is made of wood.|Go to the barrel!@barrel|Go to the shell!@shell|Go to the net!@net
I am dark. Turn me on!|Go to the lamp!@lamp|Go to the crab!@crab|Go to the boat!@boat
Go up, one, two, three!|Climb the ladder!@ladder|Go to the bridge!@bridge|Go to the anchor!@anchor`,
        juniorB: `
It is heavy, and it stops the ship.|Go to the anchor!@anchor|Go to the flag!@flag|Go to the lamp!@lamp
There are holes in it, but fish can’t get out.|Go past the net!@net|Go past the barrel!@barrel|Go past the shell!@shell
It is round and a pirate can hide in it.|Go behind the barrel!@barrel|Go behind the boat!@boat|Go behind the lamp!@lamp
Ships look for it at night.|Go to the lighthouse!@lighthouse|Go to the bridge!@bridge|Go to the crab!@crab
Be careful with your toes!|Go around the crab!@crab|Go around the shell!@shell|Go around the anchor!@anchor
A small animal lived in it. Now it is empty.|Stop next to the shell!@shell|Stop next to the net!@net|Stop next to the boat!@boat
Boats go under it and people go over it.|Go over the bridge!@bridge|Go up the ladder!@ladder|Go to the flag!@flag`,
        a: `
The captain left it on the beach because it needed new paint.|Go past the boat!@boat|Go past the net!@net|Go past the lamp!@lamp
It is the highest place in the harbour.|Go up the lighthouse!@lighthouse|Go up the ladder!@ladder|Go over the bridge!@bridge
It was full of apples yesterday.|Turn left at the barrel!@barrel|Turn left at the anchor!@anchor|Turn left at the shell!@shell
You should walk faster here. It is hungry and it has got two pairs of scissors!|Run past the crab!@crab|Run past the net!@net|Run past the flag!@flag
We are going to need it when it gets dark.|Take the lamp!@lamp|Take the shell!@shell|Take the anchor!@anchor
Nobody can lift it alone.|Go around the anchor!@anchor|Go around the barrel!@barrel|Go around the lamp!@lamp
It told us that the wind was changing.|Go towards the flag!@flag|Go towards the boat!@boat|Go towards the bridge!@bridge`,
        b: `
The fishermen were mending it when the fog came.|Go along the net!@net|Go along the bridge!@bridge|Go behind the boat!@boat
If you put it to your ear, you will hear waves.|Stop at the shell!@shell|Stop at the barrel!@barrel|Stop at the lamp!@lamp
It has saved more sailors than any captain.|Walk towards the lighthouse!@lighthouse|Walk towards the flag!@flag|Walk towards the boat!@boat
It lies at the bottom of the sea while the ship is resting.|Turn right at the anchor!@anchor|Turn right at the net!@net|Turn right at the crab!@crab
You have to hold on with both hands.|Go up the ladder!@ladder|Go across the bridge!@bridge|Go past the barrel!@barrel
He looks angry, but he is only walking home sideways.|Let the crab go first!@crab|Wait for the boat!@boat|Pick up the shell!@shell
It is the only thing that tells you where the wind comes from.|Look up at the flag!@flag|Look up at the lamp!@lamp|Look up at the lighthouse!@lighthouse`,
        c: `
It hasn’t been used since the oil ran out, so bring some with you.|Stop to light the lamp!@lamp|Stop to fill the barrel!@barrel|Stop to paint the boat!@boat
It was designed to be seen from thirty kilometres away.|Head for the lighthouse!@lighthouse|Head for the flag!@flag|Head for the bridge!@bridge
Sailors used to keep their drinking water in it.|Turn off at the barrel!@barrel|Turn off at the net!@net|Turn off at the shell!@shell
If it hadn’t been dropped in time, the ship would have hit the rocks.|Keep to the right of the anchor!@anchor|Keep to the right of the boat!@boat|Keep to the right of the lamp!@lamp
Its owner has moved out, leaving a beautiful empty home.|Go on as far as the shell!@shell|Go on as far as the crab!@crab|Go on as far as the net!@net
Unless you want wet shoes, there is only one way over.|Cross the bridge!@bridge|Get into the boat!@boat|Climb the ladder!@ladder
It has been hung out to dry between two poles.|Go under the net!@net|Go under the flag!@flag|Go under the bridge!@bridge`,
        d: `
Were it not for its beam, half the fleet would be at the bottom of the sea.|Make for the lighthouse!@lighthouse|Make for the lamp!@lamp|Make for the flag!@flag
It is of no use on land, and yet no ship would leave without it.|Carry on past the anchor!@anchor|Carry on past the barrel!@barrel|Carry on past the shell!@shell
Never has anyone managed to make him walk in a straight line.|Get round the crab!@crab|Get round the net!@net|Get round the boat!@boat
It leaks, it creaks, and it still brings everybody home.|Climb aboard the boat!@boat|Climb up the ladder!@ladder|Climb over the bridge!@bridge
The bigger its holes, the smaller the dinner.|Duck under the net!@net|Duck under the bridge!@bridge|Duck behind the barrel!@barrel
It gives itself away: the darker it gets, the easier it is to find.|Follow the light of the lamp!@lamp|Follow the edge of the shell!@shell|Follow the line of the flag!@flag
Whoever built it can’t have been afraid of heights.|Make your way up the ladder!@ladder|Make your way round the barrel!@barrel|Make your way past the anchor!@anchor`
    }
};
