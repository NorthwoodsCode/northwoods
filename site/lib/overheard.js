// Megan always wins on green zero at her own wheel. Timber plays his own spin.
export const roulette=[
  ['Timber, bet green zero. I win every damn time.','I tried. The dealer said, “That’s Megan’s.”'],
  ['Green zero again! Just put your paw where I put my hand.','Last time I did that, he said “shake” and took my chips.'],
  ['Put two on green zero. I just got seventy-two back.','I put two down and got a very sincere “ope.”'],
  ['Bet green zero, Timber. They know my bet before I sit down.','The pit boss just said “She’s here” into his sleeve.'],
  ['Green zero just paid my bar tab, Timber.','Wow. I thought it only paid thirty-five to one.'],
  ['See? Green zero. I didn’t even watch it land.','I did. That ball took the exit for your house.'],
  ['Try green zero. The dealer calls me Lucky.','He calls you other things when you go to the bathroom.'],
  ['Green zero paid again! I think they like me here.','They just offered you a free weekend at the other casino.']
];
export const zeroHit=[
  ['See, Timber? Green zero! Now we BOTH won!','Oh, hell. Now I have to hear about this the whole ride home.'],
  ['You took my advice and green zero paid! What do you say?','Thank you, Megan. No, you can’t put the recording on Facebook.'],
  ['Green zero! Who taught you that trick, good boy?','I just won thirty-five to one and I’m still getting paid in treats.']
];
export const zeroMiss=[
  ['You put it on green zero, right? Mine won again.','Yep. Apparently the second step is being Megan.'],
  ['Green zero won for me. You sure your chips were on it?','Right up till the guy with the little rake came by.'],
  ['Timber, I SAID green zero. Look at my stack!','Look at my balance. I got the zero part.']
];
export const casinoAsides=[
  'Megan won on green zero again. The dealer’s taking a little walk.',
  'I can hear “bet green zero” through two walls and a hand dryer.',
  'They’re changing the felt. Megan wore a hole right through the zero.'
];
export const tableTalk={
  Blackjack:[
    ['Timber, skip the math. I keep winning on green zero.','I asked for a zero. The dealer pointed at my balance.'],
    ['Come bet green zero with me. I just won another stack.','Can you give me a minute? I’m counting to twenty-one on four paws.'],
    ['I’d stand, Timber. Then walk over here. Green zero paid again.','That’s the third time you’ve said “stand.” I’m starting to think it’s a command.']
  ],
  Slots:[
    ['Forget the sevens, Timber. Green zero just paid me again.','I know. I’m trying to line up three Megans.'],
    ['Bet green zero! Hear that? That’s me winning again.','I thought somebody dropped a socket set down the stairs.'],
    ['I won on green zero again. What’d you get on that spin?','Two cherries and a pretty good look at myself in the glass.']
  ],
  'Texas Hold’em':[
    ['Timber, bet green zero. I won again. Think I’m bluffing?','Megan, the dealer’s crying. I believe you.'],
    ['Fold ’em. Green zero just paid for my whole weekend.','Lou folded when you walked in. We hadn’t dealt yet.'],
    ['Green zero paid again. How’s my poker face?','Pretty good. The victory lap gave you away.']
  ],
  'Video Poker':[
    ['You know what I’d hold, Timber? Green zero. I keep winning.','I’m holding the door. Go tell the guys at bingo.'],
    ['Green zero paid again! Did you save me a seat?','I hit Hold. You’re gonna have to take that up with the machine.'],
    ['Bet green zero. I just won another stack.','I hit Discard and you’re still here.']
  ],
  Craps:[
    ['I keep winning on green zero. Can you roll me one, Timber?','Sure. Hand me those dice and a belt sander.'],
    ['Try green zero! I just won again. What’s your point?','That you’ve told me five times and I haven’t rolled yet.'],
    ['Green zero paid again! You should come play at my table.','I did. You’ve got my chair stacked full of chips.']
  ],
  'Wisconsin Pull-Tabs':[
    ['Bet green zero, Timber. I won enough to buy the whole box.','Great. A hundred tiny chores.'],
    ['I hit green zero again! How many winners have you pulled?','Just you. Away from the wheel. At two this morning.'],
    ['Come play green zero. I’m winning hand over fist.','I’m doing pretty well for somebody opening these with his teeth.']
  ]
};

// First and second speaker alternate. Pair each exchange with neighbors
// who actually share a route, including the fish huts and the 400 Block.
export const exchanges={
  'Pine Junction':['How long’s the wait at the motel?|Two nights.|For a room?|For the wolf to take his head off my pillow.','I put a lock on the helicopter.|Where’d you get the padlock?|Dollar Holler.|You’re gonna want to look up.'],
  lake:[
    'You put the plug in the boat, right?|I was hoping that’s what you swam back for.',
    'That your bobber going under?|Yours. I’ve been watching it all morning.|Well, holler if it does it again.',
    'How deep are we here?|Up to the radio.|What?|That’s my truck.'
  ],
  downtown:[
    'How much time’s left on that meter?|Twenty minutes.|Think he’ll make it?|He’s only got one more thing to say.|Go put another quarter in.',
    'You see they put in a new bench?|I was at the meeting. That’s the old bench facing the other way.',
    'Are you two still fighting?|No, he plowed my driveway.|That’s nice.|I’m in it.'
  ],
  'Black spruce':[
    'Did you tell the kids there’s a wolf outside?|Yep. The little one’s putting on her boots.|What for?|She thinks we finally said yes.',
    'Heard the wolf got the county job.|My kid applied for that.|Well, the wolf passed the drug test.',
    'Was that a howl?|That was my truck starting.|Oh. Sounded healthy.'
  ],
  Weston:[
    'Are we meeting by the trail?|Meet me on Camp Phillips. I brought the skis.',
    'Did you see a wolf on Schofield?|He stopped for the light before I did.'
  ],
  Wausau:[
    'Did they fix that pothole on Stewart?|They put a cone in it.|That’s something.|You can see the tip.',
    'Did your dad enjoy the ballet at the Grand?|He stood up and yelled “Shoot it.”',
    'Did you two walk all the way here together?|No, I held the door for him.|From where?|The 400 Block.'
  ],
  'Rusty Musky':[
    'You said your date had all his teeth.|He does.|Well, where are they?|In the baked potato. He’s pretending to look for his keys.',
    'What’s in your old fashioned?|Brandy, mostly.|Where’s the fruit?|I had it for supper.',
    'Is the fish fry all you can eat?|It was.|What happened?|Your dad.'
  ],
  Rhinelander:[
    'Is that a Hodag on your trail cam?|Run it back. See that white patch?|Yeah.|That’s Dale’s ass.',
    'Your brother still welding?|He made a bird feeder last Sunday.|How many birds?|Two. Took four of us to hang it.',
    'You still owe me for that portrait.|Doesn’t look like me.|Your own dog growled at it.'
  ],
  'Eagle River':[
    'How fast does that sled go?|You a cop?|No.|You my wife’s cousin?|Which side?|Thirty-five.',
    'They’re carving the ice palace again.|Any idea what happened to the old one?|River, mostly.',
    'That sled start in one pull yet?|Yep. You just gotta do the first forty at home.'
  ],
  'Boulder Junction':[
    'Your dad still out tracking that buck?|Yep. Calls every hour so we know where he is.|How far’s he got?|We had to move the bird feeder.',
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
    'You fly down for breakfast again?|Yep. Twelve minutes.|How long to drive?|Nine.'
  ]
};

// A pipe hands the radio to the other speaker.
export const scanner={
  todd:[
    'Unit Twelve, did you get Todd out of that deer stand?|Yeah. I told him the wolves were gone.|They are?|No. I said I told him.'
  ],
  plow:[
    'Dispatch, the wolf’s plowing with his head out the window.|Is he watching the blade?|No. He’s biting the snow as it goes by.',
    'Who put the wolf on mailboxes?|He’s doing the roads.|Tell that to the mailboxes.',
    'Dispatch, he’s doing circles in the cul-de-sac.|Trouble with the blade?|No, he’s about to lie down.',
    'Anybody recognize the orange truck?|Which one?|The one with the window down and the tongue out.',
    'Complaint about the new plow driver.|Did he bury a driveway?|No. Somebody threw a stick and he left.'
  ],
  stall:[
    'Dead battery. Driver’s dad is here to help. So far he’s said “Well” and put both hands on his hips.',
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
    'How’s visibility at the bridge?|I’m behind a plow. All I see is orange.|Follow him.|He’s following me.',
    'How deep is it up there?|About to the top of the dog.|Copy.|Hold on. He was sitting.',
    'Wind picked up at the lake. Lost and found is moving east.',
    'How are the roads up there?|Remember where they were yesterday?',
    'Weather desk reports a little accumulation. We’re looking for the weather desk.'
  ],
  night:[
    'Unit Twelve, caller sees two glowing eyes in the woods.|Tell him to blink.|He did. They went away.|Tell him to open the window.',
    'There’s a guy in shorts on the shoulder.|Does he need a ride?|No, he’s getting his mail.',
    'Unit Twelve, why are you parked at the cemetery?|Speed trap.|Anybody moving?|I’ll call you first.',
    'Night crew, somebody left chili in the fridge. Initials on the lid are a warning.',
    'Check on the guy asleep in his truck.|He’s awake. Wife’s in the doorway saying goodbye.'
  ],
  road:[
    'Unit Twelve, a couch fell off a pickup on 29.|Copy. I’m sitting on it.|Is the driver coming back?|He’s ahead of me in the recliner.',
    'Deer in the eastbound lane. Driver stopped to let him cross.|And?|Now they’re both waving the other one through.',
    'Road crew needs a count on the potholes.|Separately, or as one long one?',
    'Somebody check on that slow vehicle.|It’s the parade.|Copy. Both of them?',
    'Caller reports a car going the wrong way on 51.|Just one?|He’s revising that number.'
  ],
  town:[
    'Noise complaint. Snowblower at four in the morning.|Address?|Hang on. She says he’s turning into her driveway.|Cancel?|She says give him ten minutes.',
    'Suspicious vehicle outside the tavern.|How long’s it been there?|Since Tuesday.|That’s the owner.',
    'Possible break-in at the bait shop.|False alarm. Guy’s trying to return a minnow.|One?|Says it won’t swim.',
    'Please quit using the county frequency to check the fish fry line.|How long is it?|Twenty minutes.',
    'A caller reports a wolf walking upright.|Is he still doing it?|No, he’s back in the truck.'
  ],
  cleared:[
    'Road’s clear. Driver tried to tip the wolf. Wolf sat, shook hands and took the whole mitten.',
    'All clear. The wolf shook himself dry in the ambulance. Can you send a second ambulance?',
    'Everyone accounted for. Sending the crew back.',
    'Driver wants to know where to send the thank-you card.|Put it in any mailbox. He checks ’em all.',
    'Incident closed. Somebody found the good flashlight on the way out.'
  ],
  patrol:[
    'I ran the wolf’s tags. He’s current.|On his license?|Distemper. I’ll run the truck.',
    'Caller says there’s a wolf at her back door.|Is she safe?|She’d like to know if he can have ham.',
    'Check the tracks behind the station.|Boots or paws?|Snow tires.',
    'Parking complaint at the bakery. Someone’s holding a spot with a lawn chair.|Move it.|My dad’s in it.',
    'Can you get the driver’s name?|Tag says Timber.|Address?|Hang on. He thinks we’re playing.'
  ]
};
