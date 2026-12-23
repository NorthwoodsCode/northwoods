// Each win gives Megan the first word. Timber gets the last one.
export const roulette=[
  ['I’m just playing till my ride gets here.','Your ride’s been out there long enough to get Michigan plates.'],
  ['I won again! Go ahead, Timber. Pick a number.','What’s the one you punch in at the ATM?'],
  ['They just comped me a room upstairs!','They’re trying to get you away from the wheel, Megan.'],
  ['Ope, sorry! Did I just win your chips?','You’ve apologized your way into a three-bedroom ranch.'],
  ['I promised I’d be home for the second half.','Megan, they’ve had the draft.'],
  ['Another one! I swear I’ve got a system.','I’ve been watching. You set your drink down and they pay you.'],
  ['One more win and I can buy a place on the lake!','I’ve seen the listings. Keep spinning.'],
  ['They want my picture for the wall!','Look up. They’ve got about six hundred.']
];
export const casinoAsides=[
  'I can hear the dealer grinding his teeth from here.',
  'Megan’s winning so much the pit boss just took his own blood pressure.',
  'I sniffed the wheel. All I got was her perfume and a little bit of fear.'
];

// First and second speaker alternate. Pair each exchange with neighbors
// who actually share a route, including the fish huts and the 400 Block.
export const exchanges={
  lake:[
    'You tell anybody we’re catching perch?|Just my brother. He’s in one of those fourteen trucks.',
    'That your bobber going under?|Yours. I’ve been watching it all morning.|Well, holler if it does it again.',
    'Where’s your good chair?|Wife came fishing with me once.|Oh, she liked it?|She found out it reclines.'
  ],
  downtown:[
    'How’d you get that parking spot?|Put my blinker on in October.',
    'You see they put in a new bench?|I was at the meeting. That’s the old bench facing the other way.',
    'Are you two still fighting?|No, he plowed my driveway.|That’s nice.|I’m in it.'
  ],
  'Black spruce':[
    'Heard a wolf right by the house last night.|Did you bring the dog in?|He was already inside, whispering.',
    'They hired a wolf to plow the roads.|Union?|I think so.|Good for him.',
    'Was that a howl?|That was my truck starting.|Oh. Sounded healthy.'
  ],
  Wausau:[
    'Did they fix that pothole on Stewart?|They put a cone in it.|That’s something.|You can see the tip.',
    'Who’s playing the Grand tonight?|No idea. My dad’s down there yelling “Free Bird” already.',
    'Did you two walk all the way here together?|No, I held the door for him.|From where?|The 400 Block.'
  ],
  'Rusty Musky':[
    'You want the usual?|I’m feeling adventurous.|Different potato?|Let’s not get carried away.',
    'What’s in your old fashioned?|Brandy, mostly.|Where’s the fruit?|I had it for supper.',
    'Is the fish fry all you can eat?|It was.|What happened?|Your dad.'
  ],
  Rhinelander:[
    'Think that was a Hodag on the trail cam?|Green eyes. Big teeth. Came by at two.|That’s Dale. Run it back slow.',
    'Your brother still welding?|He made a bird feeder last Sunday.|How many birds?|Two. Took four of us to hang it.',
    'How’s the new mural coming?|I’m waiting for a cloud to move.|Which one?|The one I painted yesterday.'
  ],
  'Eagle River':[
    'How’d the race go?|Got a personal best.|What was your time?|I got a parking spot right out front.',
    'They’re carving the ice palace again.|Any idea what happened to the old one?|River, mostly.',
    'That sled start in one pull yet?|Yep. You just gotta do the first forty at home.'
  ],
  'Boulder Junction':[
    'How’d you find my place?|Followed the tracks.|I came in a week ago.|I meant the ones from the pie delivery.',
    'They finally caught that guy baiting deer.|How’d they get him?|The deer started lining up at five.',
    'They’re naming a trail after my dad.|Is he coming to the ceremony?|He’s trying to find it.'
  ],
  Conover:[
    'Hear that whistle?|Right on time.|Train’s running late.|I meant lunch.',
    'Thought you said you quit hauling logs.|I did. That’s what fell off on the way up.',
    'Did you get my message on the radio?|Whole county did. Happy anniversary.'
  ],
  'Land O’ Lakes':[
    'Can you see the beacon from here?|Only when it comes around.|There it is.|There it goes.',
    'You get that picture of the eagle?|Got a hell of a shot of the back of your hat.',
    'Heard you flew down for breakfast.|Took twelve minutes.|And back?|Had to wait for the fog. Tuesday.'
  ]
};

// Five separate calls per channel. A pipe splits longer radio traffic into
// consecutive turns without requiring a voice service or an audio download.
export const scanner={
  plow:[
    'Dispatch, we’ve got a wolf operating heavy machinery.|Is he doing a good job?|Apparently.|Leave him alone.',
    'Who put the wolf on mailboxes?|He’s doing the roads.|Tell that to the mailboxes.',
    'Dispatch, he’s doing circles in the cul-de-sac.|Trouble with the blade?|No, he’s about to lie down.',
    'Anybody recognize the orange truck?|Which one?|The one with the window down and the tongue out.',
    'Complaint about the new plow driver.|Did he bury a driveway?|No. Somebody threw a stick and he left.'
  ],
  stall:[
    'Dead battery reported. Driver’s got the hood open and company on the way.',
    'Send jumper cables to the stalled driver.|Long ones?|Depends how close you feel like parking.',
    'EMS responding to a stranded motorist. Watch for lights on the shoulder.',
    'Driver says the battery’s brand new.|Copy. How new?|First winter of the second marriage.',
    'We have a volunteer for the jump-start. Checking whether he has thumbs.'
  ],
  frost:[
    'Fire crew heading to a frozen blade. Plow’s stopped.',
    'Ice on the plow again. Driver’s finally agreed to turn the heater on.',
    'Fire unit, report conditions.|We’ve got a truck-shaped ice cube.',
    'Frozen equipment call. Bring the big scraper from the garage.',
    'County requests assistance thawing a plow. The little defroster button did its best.'
  ],
  spill:[
    'Freight in the travel lane. Deputies are on the way.',
    'Loose crates reported. Owner’s description is brown and pretty important.',
    'Traffic detail requested at the spill. Leave a gap for the truck.',
    'Any idea what’s in those boxes?|Dispatch, the label just says assorted.',
    'Freight truck stopped. Driver’s walking back counting bungee cords.'
  ],
  weather:[
    'Visibility update from the bridge?|I’ll let you know when I get there.|You’re on it.',
    'How deep is it up there?|About to the top of the dog.|Copy.|Hold on. He was sitting.',
    'Wind picked up at the lake. Lost and found is moving east.',
    'County crews are making a second pass. First pass has filled back in.',
    'Weather desk reports a little accumulation. We’re looking for the weather desk.'
  ],
  night:[
    'Unit twelve, check the light behind the store.|That’s the moon.|Copy. Still there?',
    'There’s a guy in shorts on the shoulder.|Does he need a ride?|No, he’s getting his mail.',
    'Beacon visible to the north. Keep the channel clear for late runs.',
    'Night crew, somebody left chili in the fridge. Initials on the lid are a warning.',
    'Quiet on the east side. Heard the ice settle twice.'
  ],
  road:[
    'Possible road obstruction on 29.|What are we looking at?|A goose. We’re negotiating.',
    'Deer in the eastbound lane. Driver stopped to let him cross.|And?|Now they’re both waving the other one through.',
    'Road crew needs a count on the potholes.|Separately, or as one long one?',
    'Somebody check on that slow vehicle.|It’s the parade.|Copy. Both of them?',
    'Bridge clear in both directions. A little fog hanging over the water.'
  ],
  town:[
    'Unit twelve, you’re clear to return to the station. Somebody brought kringle.',
    'Suspicious vehicle outside the tavern.|How long’s it been there?|Since Tuesday.|That’s the owner.',
    'Lost mitten turned in at the library. Small, blue, answers to Lefty.',
    'Please quit using the county frequency to check the fish fry line.|How long is it?|Twenty minutes.',
    'A caller reports a wolf walking upright.|Is he still doing it?|No, he’s back in the truck.'
  ],
  cleared:[
    'Road’s clear. Driver’s back underway.',
    'Call complete. Local assistance appreciated. We’ll keep a biscuit at the desk.',
    'Everyone accounted for. Sending the crew back.',
    'Unit clear. One motorist would like to know where to send a thank-you card.',
    'Incident closed. Somebody found the good flashlight on the way out.'
  ],
  patrol:[
    'Unit four, did that driver just wave?|Yes. With a paw.|Good. Folks used to wave more.',
    'Caller says there’s a wolf at her back door.|Is she safe?|She’d like to know if he can have ham.',
    'Check the tracks behind the station.|Boots or paws?|Snow tires.',
    'Parking complaint outside the bakery. Somebody’s saved a space with a lawn chair.',
    'Can you get the driver’s name?|Tag says Timber.|Address?|Hang on. He thinks we’re playing.'
  ]
};
