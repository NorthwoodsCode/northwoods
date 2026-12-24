// Each win gives Megan the first word. Timber gets the last one.
export const roulette=[
  ['I play till I lose. Then I go home.','Megan, your mail’s coming here.'],
  ['I won again! Go ahead, Timber. Pick a number.','What’s the one you punch in at the ATM?'],
  ['They offered me a free room.','Did they say which casino?'],
  ['Ope, sorry! Did I just win your chips?','You’ve apologized your way into a three-bedroom ranch.'],
  ['I promised I’d be home for the second half.','Megan, they’ve had the draft.'],
  ['Another one! I swear I’ve got a system.','I’ve been watching. You set your drink down and they pay you.'],
  ['I’m only staying for the free drinks.','Megan, you could buy the bar.'],
  ['They want my picture for the wall!','Look up. They’ve got about six hundred.']
];
export const casinoAsides=[
  'I can hear the dealer grinding his teeth from here.',
  'Megan’s winning so much the pit boss just took his own blood pressure.',
  'I sniffed the wheel. All I got was her perfume and a little bit of fear.'
];
export const tableTalk={
  'Texas Hold’em':[
    ['You’ve got a hell of a poker face, Timber.','Thanks. Could you sit on my tail?'],
    ['How can you tell Lou’s bluffing?','He’s praying out loud for a card he says he has.'],
    ['Lou taught me everything I know about poker.','He still owes you the ten chips he borrowed to demonstrate.']
  ],
  'Video Poker':[
    ['I’ve been holding a pair of jacks for twenty minutes.','Megan. Those are the instructions.'],
    ['I held all five and got the exact same hand.','I’ll get the manager.'],
    ['It says to hold the queen.','Last time I did that she made me get off the couch.']
  ],
  Craps:[
    ['Blow on these for luck.','You saw what I dragged out of the lake. You sure?'],
    ['Lou got down on one knee right here.','Oh my God. Which die did he lose?'],
    ['I need a hard eight.','I’d settle for six hours and nobody starting a leaf blower.']
  ],
  'Wisconsin Pull-Tabs':[
    ['I keep the losers in my purse.','You’ve got two guys from my bowling league in there.'],
    ['There’s still a big winner in this box.','Yeah. He owns the tavern.'],
    ['That little fish is worth eighty chips!','Take a picture now. By the time we get home he’ll be worth two hundred.']
  ]
};

// First and second speaker alternate. Pair each exchange with neighbors
// who actually share a route, including the fish huts and the 400 Block.
export const exchanges={
  lake:[
    'How come there’s a crowd at my secret spot?|You posted a picture. That’s your address on the shack.',
    'That your bobber going under?|Yours. I’ve been watching it all morning.|Well, holler if it does it again.',
    'How deep are we here?|Up to the radio.|What?|That’s my truck.'
  ],
  downtown:[
    'How’d you get a spot on Third?|I went to back in and everybody got out to help.',
    'You see they put in a new bench?|I was at the meeting. That’s the old bench facing the other way.',
    'Are you two still fighting?|No, he plowed my driveway.|That’s nice.|I’m in it.'
  ],
  'Black spruce':[
    'Heard a wolf right by the house last night.|Did you bring the dog in?|He was already inside, whispering.',
    'Heard the wolf got the county job.|My kid applied for that.|Well, the wolf passed the drug test.',
    'Was that a howl?|That was my truck starting.|Oh. Sounded healthy.'
  ],
  Wausau:[
    'Did they fix that pothole on Stewart?|They put a cone in it.|That’s something.|You can see the tip.',
    'Did your dad enjoy the ballet at the Grand?|He stood up and yelled “Shoot it.”',
    'Did you two walk all the way here together?|No, I held the door for him.|From where?|The 400 Block.'
  ],
  'Rusty Musky':[
    'How’s your blind date going?|He just asked for ketchup.|For the fries?|For the prime rib.',
    'What’s in your old fashioned?|Brandy, mostly.|Where’s the fruit?|I had it for supper.',
    'Is the fish fry all you can eat?|It was.|What happened?|Your dad.'
  ],
  Rhinelander:[
    'Is that a Hodag on your trail cam?|Run it back. See that white patch?|Yeah.|That’s Dale’s ass.',
    'Your brother still welding?|He made a bird feeder last Sunday.|How many birds?|Two. Took four of us to hang it.',
    'How’s the new mural coming?|I’m waiting for a cloud to move.|Which one?|The one I painted yesterday.'
  ],
  'Eagle River':[
    'How’d the race go?|Got a personal best.|What was your time?|I got a parking spot right out front.',
    'They’re carving the ice palace again.|Any idea what happened to the old one?|River, mostly.',
    'That sled start in one pull yet?|Yep. You just gotta do the first forty at home.'
  ],
  'Boulder Junction':[
    'What’s the Wi-Fi password up here?|Go outside.|All one word?',
    'They finally caught that guy baiting deer.|How’d they get him?|The deer started lining up at five.',
    'They’re naming a trail after my dad.|Is he coming to the ceremony?|He’s trying to find it.'
  ],
  Conover:[
    'You hear from the guy who sold you that truck?|Yeah, he asked how I got it started.',
    'Thought you said you quit hauling logs.|I did. That’s what fell off on the way up.',
    'Did you get my message on the radio?|Whole county did. Happy anniversary.'
  ],
  'Land O’ Lakes':[
    'You get a window seat on that flight?|I got to hold the door shut.',
    'You get that picture of the eagle?|Got a hell of a shot of the back of your hat.',
    'Heard you flew down for breakfast.|Took twelve minutes.|And back?|Had to wait for the fog. Tuesday.'
  ]
};

// A pipe hands the radio to the other speaker.
export const scanner={
  todd:[
    'How’d you get Todd away from the wolves?|I said “Wanna go for a ride?”|That’s all?|No, you gotta say it real high.'
  ],
  plow:[
    'Dispatch, that new plow driver’s a wolf.|Did he show up at four?|Yep.|Then shut the hell up.',
    'Who put the wolf on mailboxes?|He’s doing the roads.|Tell that to the mailboxes.',
    'Dispatch, he’s doing circles in the cul-de-sac.|Trouble with the blade?|No, he’s about to lie down.',
    'Anybody recognize the orange truck?|Which one?|The one with the window down and the tongue out.',
    'Complaint about the new plow driver.|Did he bury a driveway?|No. Somebody threw a stick and he left.'
  ],
  stall:[
    'Dead battery. Driver’s giving the key one last try for the ninth time.',
    'Send jumper cables to the stalled driver.|Long ones?|Depends how close you feel like parking.',
    'EMS responding to a stranded motorist. Watch for lights on the shoulder.',
    'Driver says the battery’s brand new.|Copy. How new?|First winter of the second marriage.',
    'Motorist needs a jump. His dad’s already there explaining why.'
  ],
  frost:[
    'Plow blade frozen solid. Driver would like us to know washing it was his supervisor’s idea.',
    'Ice on the plow again. Driver’s finally agreed to turn the heater on.',
    'Fire unit, can you free the blade?|Eventually. Who hosed it off?|He’s standing right there.',
    'Frozen equipment call. Bring the big scraper from the garage.',
    'County requests assistance thawing a plow. The little defroster button did its best.'
  ],
  spill:[
    'Freight in the road. Driver confirms he slapped it twice and said it wasn’t going anywhere.',
    'Loose crates reported. Owner’s description is brown and pretty important.',
    'Traffic detail requested at the spill. Leave a gap for the truck.',
    'Can we get a description of the missing cargo?|I can read the packing slip.|Go ahead.|Ratchet straps.',
    'Freight truck stopped. Driver’s walking back counting bungee cords.'
  ],
  weather:[
    'Visibility update from the bridge?|I’ll let you know when I get there.|You’re on it.',
    'How deep is it up there?|About to the top of the dog.|Copy.|Hold on. He was sitting.',
    'Wind picked up at the lake. Lost and found is moving east.',
    'How are the roads up there?|Remember where they were yesterday?',
    'Weather desk reports a little accumulation. We’re looking for the weather desk.'
  ],
  night:[
    'Unit twelve, check the light behind the store.|That’s the moon.|Copy. Still there?',
    'There’s a guy in shorts on the shoulder.|Does he need a ride?|No, he’s getting his mail.',
    'Beacon visible to the north. Keep the channel clear for late runs.',
    'Night crew, somebody left chili in the fridge. Initials on the lid are a warning.',
    'Check on the guy asleep in his truck.|He’s awake. Wife’s in the doorway saying goodbye.'
  ],
  road:[
    'Report of a couch in the left lane on 29.|I’m behind the pickup. They’re still holding the cushions.',
    'Deer in the eastbound lane. Driver stopped to let him cross.|And?|Now they’re both waving the other one through.',
    'Road crew needs a count on the potholes.|Separately, or as one long one?',
    'Somebody check on that slow vehicle.|It’s the parade.|Copy. Both of them?',
    'Caller reports a car going the wrong way on 51.|Just one?|He’s revising that number.'
  ],
  town:[
    'Noise complaint. Somebody’s running a snowblower at four a.m.|Address?|Caller says wait. He’s coming up her driveway.',
    'Suspicious vehicle outside the tavern.|How long’s it been there?|Since Tuesday.|That’s the owner.',
    'Possible break-in at the bait shop.|False alarm. Guy’s trying to return a minnow.|One?|Says it won’t swim.',
    'Please quit using the county frequency to check the fish fry line.|How long is it?|Twenty minutes.',
    'A caller reports a wolf walking upright.|Is he still doing it?|No, he’s back in the truck.'
  ],
  cleared:[
    'Road’s clear. Driver would like to know if this goes in the paper.',
    'Call complete. Local assistance appreciated. We’ll keep a biscuit at the desk.',
    'Everyone accounted for. Sending the crew back.',
    'Unit clear. One motorist would like to know where to send a thank-you card.',
    'Incident closed. Somebody found the good flashlight on the way out.'
  ],
  patrol:[
    'Is the wolf still driving?|Affirmative. He’s got his head out the window.|Driver’s side?|Depends which way he’s turning.',
    'Caller says there’s a wolf at her back door.|Is she safe?|She’d like to know if he can have ham.',
    'Check the tracks behind the station.|Boots or paws?|Snow tires.',
    'Parking complaint outside the bakery. Somebody’s saved a space with a lawn chair.',
    'Can you get the driver’s name?|Tag says Timber.|Address?|Hang on. He thinks we’re playing.'
  ]
};
