// Special rounds for Worst Answer Wins. Original, adults only, same house rules as worst-answer.js.
// Every blank must make sense with any answer card: a thing, a person or an "-ing" phrase.
// PAIRS: two blanks, filled by two cards from the same player, in order.
const PAIRS=[
"ICE came looking for ____ and left with ____.",
"To pass the new citizenship test, you must explain ____ and demonstrate ____.",
"I traded ____ for ____, and I'd do it again.",
"I went in for ____ and came out with ____.",
"Scientists have confirmed that ____ is the leading cause of ____.",
"My love life is 10 percent ____ and 90 percent ____.",
"The wedding theme was ____ meets ____.",
"First comes ____. Then comes ____.",
"The doctor said it was either ____ or ____. It was both.",
"The bad news is ____. The good news is ____.",
"The Senate voted to replace ____ with ____.",
"My autobiography is called \"From ____ to ____.\"",
"The only thing worse than ____ is ____.",
"Marriage is just ____, followed by forty years of ____.",
"We didn't have therapy back then. We had ____ and ____.",
"Tonight on the news: ____. But first, ____.",
"My last relationship began with ____ and ended with ____.",
"The peace treaty bans ____ but fully allows ____.",
"The secret to a long life is less ____ and more ____.",
"I told the cops it was ____. It was clearly ____.",
"The resort offers unlimited ____ and complimentary ____.",
"God made man. Man made ____. God made ____ as punishment.",
"My vows promised ____. What she got was ____.",
"The new airline fee covers ____, but not ____.",
"HR says I have to choose between ____ and ____.",
"I blame the pandemic for ____ and my father for ____.",
"In the divorce, she got the house and ____. I got ____.",
"Fight fire with fire. Fight ____ with ____.",
"The president promised ____ and delivered ____.",
"You can take the girl out of ____, but you can't take ____ out of the girl.",
"My tombstone will say \"Loved ____. Killed by ____.\"",
"I have two moods: ____ and ____.",
"The bouncer allows ____, but he draws the line at ____.",
"The cult offered me ____. All they wanted in return was ____.",
"What do you get when you cross ____ with ____? My last boyfriend.",
"I paid $400 to see ____ open for ____.",
"Step one: ____. Step two: ____. Step three: prison.",
"The fantasy league punishment is a full day of ____ while dressed as ____."
];
// STORIES: a title, then six lines with one blank each. Only as many lines as there are cards get used, always in order.
const STORIES=[
["The ICE agent's field report",["0600 hours: Put on my mask, my vest and ____.","0730: Received an anonymous tip about ____.","0815: Surrounded the building. Heard ____ coming from inside.","0820: Breached the door and detained ____.","0945: Suspect turned out to be a U.S. citizen with ____.","1100: Mission accomplished. Celebrated with ____."]],
["The best man's toast",["I've known the groom for twenty years, and he's always loved ____.","The first time he met the bride, he couldn't stop talking about ____.","We all remember the bachelor party, which we agreed to call ____.","She said yes in spite of ____.","Tonight, in the honeymoon suite, may you both enjoy ____.","So raise your glasses to love, to laughter and to ____."]],
["The police report",["Officers responded to a complaint about ____.","On arrival, they found the suspect wearing nothing but ____.","He claimed he was only there for ____.","A search of the vehicle turned up ____.","Witnesses described the smell as ____.","He was released on bail, paid for with ____."]],
["The breakup text",["hey, we need to talk about ____","it's not you, it's ____","i think we both knew it was over after ____","please return my hoodie, my Netflix and ____","your mom says i can still come over for ____","also, i got tested, and it's ____"]],
["The one-star hotel review",["We booked this place for our anniversary and were greeted by ____.","The photos did not mention ____.","I found ____ in the bed.","The front desk offered us ____ as an apology.","The hot tub was already occupied by ____.","One star, and only because of ____."]],
["The presidential address",["My fellow Americans, tonight our nation faces ____.","Many people are saying it's the greatest ____ they've ever seen.","My opponents want to take away your ____.","I have spoken with our generals, and they recommend ____.","Effective at midnight, there will be a 200 percent tariff on ____.","God bless you, God bless America, and God bless ____."]],
["The Sunday sermon",["Brothers and sisters, the Lord came to me last night in the form of ____.","He said, \"Beware of ____.\"","For it is written that the meek shall inherit ____.","Some of you came here today straight from ____. I can smell it.","The collection plate is coming around, and we're raising money for ____.","Now turn to your neighbor and offer them ____."]],
["The dating profile",["My friends would describe me as ____.","On a typical Friday night, you'll find me with ____.","I'm looking for someone who's comfortable with ____.","My biggest turn-on is ____.","Swipe left if you have a problem with ____.","Our first date will end with ____."]],
["The company-wide email",["Team, it's been an incredible quarter for ____.","Unfortunately, we'll be parting ways with 400 of you because of ____.","In place of severance, you'll each receive ____.","Please stop using the third-floor restroom for ____.","Our new core value is ____.","My door is always open, unless I'm busy with ____."]],
["The reading of the will",["To my loving wife, I leave ____.","To my brother, who knows what he did, I leave ____.","To my mistress, who is seated in the back, I leave ____.","My ashes are to be scattered over ____.","The rest of my fortune goes to ____.","And if anyone asks how I died, tell them it was ____."]],
["The nature documentary",["Here in the wild, we find a middle-aged man in search of ____.","To attract a mate, he displays ____.","The female is unimpressed. She has seen ____ before.","Threatened, he defends himself with ____.","After eleven seconds, he collapses beside ____.","And so the cycle continues, thanks to ____."]],
["The cease-and-desist letter",["Dear neighbor, this letter concerns ____.","On three occasions, you exposed my client to ____.","My client's wife can no longer look at ____ without weeping.","We have video of you and ____.","We demand $40,000 and ____.","Fail to comply, and we will respond with ____."]],
["The flight announcement",["Folks, this is your captain. We're delayed because of ____.","If you look out the left side, you'll see ____.","In the event of a water landing, your seat cushion is ____.","The passenger in 14B has been asked to put away ____.","Today's in-flight meal is ____.","Thank you for flying with us, and please enjoy ____."]],
["The erotic novel",["He walked in from the rain, smelling of ____.","\"I've waited years for this,\" she whispered, reaching for ____.","He tore open her blouse and discovered ____.","They made love like ____.","He finished with a sound like ____.","She lit a cigarette and thought about ____."]],
["The apology video",["Hey guys. I've been getting a lot of messages about ____.","That's not who I am. Who I am is ____.","I was in a dark place, surrounded by ____.","I'm donating all the money from this video to ____.","I've learned that not everybody consents to ____.","Anyway, this video is sponsored by ____."]],
["The peace talks",["Talks opened with a warm handshake and ____.","The first side demanded an immediate end to ____.","The other side refused to give up ____.","The Americans arrived three hours late with ____.","A deal was nearly reached until somebody mentioned ____.","Both sides will meet again next year to discuss ____."]],
["The lockdown diary",["Day 1: Excited for some quality time with ____.","Day 9: We've run out of toilet paper and are now using ____.","Day 23: My husband hasn't stopped talking about ____.","Day 41: Had sex. Thought about ____.","Day 67: The neighbors called the cops about ____.","Day 100: I am one with ____."]]
];
// FINALES: three blanks, three cards from everyone, and the whole table votes.
const FINALES=[
"Friends, we're here to say goodbye. In life, he loved ____. In secret, he loved ____. And in the end, it was ____ that killed him.",
"The Lord giveth ____. The Lord taketh away ____. And on the seventh day, He rested with ____.",
"My sex life in three acts. Act one: ____. Act two: ____. Act three, by popular demand: ____.",
"In my final moments, I saw a light, and in it was ____. A voice said, \"Leave behind ____.\" So I walked on, holding ____.",
"America was founded on ____. It was built by ____. And it will be destroyed by ____.",
"Dear diary: today I lost ____. Tonight I found ____. Tomorrow, God willing, ____.",
"Three things belong at every great party: ____, ____ and, just before the police arrive, ____.",
"The genie granted me three wishes. I asked for ____, then ____, and I wasted the last one on ____."
];
