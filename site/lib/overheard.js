// First and second speaker alternate. Pair each exchange with neighbors
// who actually share a route, including the fish huts and the 400 Block.
export const exchanges={
  lake:[
    'You get anything?|A good seat.',
    'That your bobber going under?|Yours. I’ve been watching it all morning.|Well, holler if it does it again.',
    'How deep is it here?|One good tape measure. Found out yesterday.'
  ],
  downtown:[
    'How much do I owe you for the haircut?|We’ll call it even if you don’t tell anyone where you got it.',
    'You see they put in a new bench?|I was at the meeting. That’s the old bench facing the other way.',
    'You got plans after work?|I’m going to the store to remember what I forgot at the store.'
  ],
  'Black spruce':[
    'Think it’ll snow?|Supposed to.|Yep.',
    'They hired a wolf to plow the roads.|Union?|I think so.|Good for him.',
    'Was that a howl?|That was my truck starting.|Oh. Sounded healthy.'
  ],
  Wausau:[
    'Did they ever fix that pothole?|They took the cone out of it.',
    'You saving that last doughnut?|Been saving it for about eleven seconds.',
    'I’m leaving early to beat the traffic.|You’re half the traffic.'
  ],
  'Rusty Musky':[
    'You want the usual?|I’m feeling adventurous.|Different potato?|Let’s not get carried away.',
    'Anybody sitting here?|Just my coat. He can move.',
    'How was the wedding?|Beautiful. They served the fish hot.'
  ],
  Rhinelander:[
    'You ever seen a Hodag?|Once. It was holding a ribbon at the grand opening.',
    'Your brother still welding?|He made a bird feeder last Sunday.|How many birds?|Two. Took four of us to hang it.',
    'How’s the new mural coming?|I’m waiting for a cloud to move.|Which one?|The one I painted yesterday.'
  ],
  'Eagle River':[
    'How’d the race go?|Got a personal best.|What was your time?|I got a parking spot right out front.',
    'They’re carving the ice palace again.|Any idea what happened to the old one?|River, mostly.',
    'Snowmobile running quiet now?|Haven’t found the key yet.'
  ],
  'Boulder Junction':[
    'How’d you find my place?|Followed the tracks.|I came in a week ago.|I meant the ones from the pie delivery.',
    'Got a new bird book.|How many have you seen?|Just the one book so far.',
    'They’re naming a trail after my dad.|Is he coming to the ceremony?|He’s trying to find it.'
  ],
  Conover:[
    'Hear that whistle?|Right on time.|Train’s running late.|I meant lunch.',
    'You hauling anything back?|A pie, if nobody’s listening.',
    'Did you get my message on the radio?|Whole county did. Happy anniversary.'
  ],
  'Land O’ Lakes':[
    'Can you see the beacon from here?|Only when it comes around.|There it is.|There it goes.',
    'You get that picture of the eagle?|Got the branch nice and sharp.',
    'Heard you flew down for breakfast.|Took twelve minutes.|And back?|Had to wait for the fog. Tuesday.'
  ]
};

// Five separate calls per channel. A pipe splits longer radio traffic into
// consecutive turns without requiring a voice service or an audio download.
export const scanner={
  plow:[
    'Dispatch, we’ve got a wolf operating heavy machinery.|Is he doing a good job?|Apparently.|Leave him alone.',
    'County wants a head count on the plow crew. Ears divided by two will do.',
    'Plow approaching the north end. Give the blade a little room.',
    'Anybody recognize the orange truck?|Which one?|The one with the window down and the tongue out.',
    'Snow desk confirms the new operator works for cash. Biscuits also accepted.'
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
    'Snow coming down hard. Last report came in sideways.',
    'Wind picked up at the lake. Lost and found is moving east.',
    'County crews are making a second pass. First pass has filled back in.',
    'Weather desk reports a little accumulation. We’re looking for the weather desk.'
  ],
  night:[
    'Unit twelve, check the light behind the store.|That’s the moon.|Copy. Still there?',
    'Last car through, let us know if the diner’s still open.',
    'Beacon visible to the north. Keep the channel clear for late runs.',
    'Night crew, somebody left chili in the fridge. Initials on the lid are a warning.',
    'Quiet on the east side. Heard the ice settle twice.'
  ],
  road:[
    'Possible road obstruction on 29.|What are we looking at?|A goose. We’re negotiating.',
    'Watch for deer near the shoulders. They’ve been watching for us.',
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
    'We’re getting calls about a wolf in town.|Same wolf?|He’s wearing the same coat.',
    'Check the tracks behind the station.|Boots or paws?|Snow tires.',
    'Parking complaint outside the bakery. Somebody’s saved a space with a lawn chair.',
    'Sheriff wants the new driver’s license plate.|Give me a minute. He’s chasing the reflection.'
  ]
};
