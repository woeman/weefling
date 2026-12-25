// ---------------------------------------------------------------- friendship: favours, stories, keepsakes and closer chat
// Favours come in three kinds:
//   find: something is lying on the sand at `at`; pick it up and bring it back
//   tell: pass a message on to another friend, then come back with the reply
//   sit:  stand still at `at` for a moment, then come back
// `chat` holds lines that unlock at good, close and best friends. Each is said once first, then joins the usual lines.
const BONDS = {
  shelby: {
    favours: [
      { t: 'find', kind: 'bell', at: [1, 4], ask: "My doorbell's rolled off again. It's a little brass one. Could you look out on the sand, just past the path?", hint: 'a little brass bell, on the sand past the path', got: 'A little brass bell. Shelby will be pleased.', thanks: "Ding! Oh, that's the one. Now I'll know when I'm visiting." },
      { t: 'tell', to: 'wisp', ask: "Would you ask Wisp if the kelp's keeping them up? It creaks something terrible on my side.", hint: 'a question for Wisp, in the kelp near home', reply: "The creaking? That's not the kelp, that's me stretching. Tell Shelby I'm sorry!", thanks: "It was Wisp the whole time? Well. I'll sleep better knowing it's a friend." },
      { t: 'sit', at: [3, -21.5], ask: "I've never seen the arch. It's a long way, sideways. Would you go and stand under it for me, and tell me what it's like?", hint: 'a quiet moment under the arch', got: 'Big and still, with the light coming through.', thanks: "Big, still and full of light. I can picture it perfectly. That's nearly as good as going." },
    ],
    gift: { kind: 'spiral', name: 'A spiral shell', text: "I found it. The spiral one, with no one home. I tried it on, of course I did. But it looked at me as if it was waiting for somebody else. I think that's you. It's far too small for you to live in, so you'll have to just enjoy it." },
    stories: [
      { title: 'The first doorstep', text: "Before the bell came down, there was only sand here. I had a shell but nowhere to put it. Then one morning there was a great copper thump, and a door.\n\nNobody came out of it for years. I swept the step anyway. You never know when somebody might want to come home." },
      { title: 'The shell that was too big', text: "My first grown-up shell was enormous. I rattled round in it like a pea. Everyone told me to swap it for a sensible one.\n\nI kept it. I filled the empty bit with things I liked: a good pebble, a song, a bit of blue. One day I noticed that I fitted.\n\nI think that's what you've done with this reef." },
    ],
    chat: [["I saved you the warm bit of the step.", "I told the sand about you. It's a good listener, sand."], ["I used to count the days till someone moved in. I've stopped counting.", "If you're ever cold, knock on my shell. I can't let you in, but I'll come out."], ["You're the best neighbour I've had, and I've lived next to a very nice rock."]],
  },
  wisp: {
    favours: [
      { t: 'find', kind: 'ribbon', at: [8, 20], ask: "I let go of my ribbon. Only for a second! It went off towards the lantern side of home. Could you catch it?", hint: "a yellow ribbon, on the sand behind your home", got: 'A yellow ribbon, still wriggling a bit.', thanks: "My ribbon! I'm going to hold on to it, and hold on to the kelp, and hold on to that feeling." },
      { t: 'sit', at: [-21, -1], ask: "There's a big old kelp grove out past the pebble garden. Would you stand in it and listen? I want to know if it tells the same stories.", hint: 'a quiet moment in the far kelp grove', got: 'It creaks, slow and low, like someone settling into a chair.', thanks: "Slow and low? Then it's the same story, only told by a grandparent." },
      { t: 'tell', to: 'puff', ask: "Could you tell Puff that I get wobbly too? I think it might help to know.", hint: 'a kind word for Puff, in the sunny shallows', reply: "Wisp gets wobbly? But they're so good at holding on! Oh. Oh, that's why.", thanks: "They understood? Good. It's nicer being wobbly in company." },
    ],
    gift: { kind: 'kelpbow', name: 'A bow of kelp', text: "I measured this piece eleven times and got eleven different answers, so I've stopped measuring and tied it in a bow. It's for when the sea feels too big. You just hold the end. I'll be holding the other one, sort of." },
    stories: [
      { title: 'The day I let go', text: "I let go once, on purpose. I wanted to know where the current was always rushing off to.\n\nIt went round the rock, past the arch, over the blue deep, and then it came all the way back here. It had only been going for a walk.\n\nSo now I hold on because I like it, not because I'm frightened. Those feel very different in the tail." },
      { title: 'What the light wrote', text: "You know how the sun draws on the sand? I've been trying to read it since I was as small as a grain of rice.\n\nYesterday I worked out one word. I'm nearly sure of it.\n\nIt said 'stay'. I looked up, and there you were, plodding along in your big boots." },
    ],
    chat: [["I looked one way for you and the other way for you. Both at once!", "The kelp leans a bit when you walk past. It likes you."], ["Can I hold on to your glove for a second? There. That's better.", "I had a big thought today and I saved it to tell you. Then I forgot it. But I saved it!"], ["I used to need the kelp to feel safe. Now I just need to know you're about."]],
  },
  puff: {
    favours: [
      { t: 'find', kind: 'pebble', at: [16, 5.5], ask: "I had a rock I was practising hellos on. A small round one. I got nervous and it rolled away. Have you seen it, over on the sunny side?", hint: 'a small round pebble, on the sunny side of the shallows', got: "A round pebble. It has a very patient face.", thanks: "That's my rock! Hello, rock. See? I hardly puffed at all." },
      { t: 'tell', to: 'shelby', ask: "I'd like to visit Shelby, but I don't know what you say at a door. Could you ask for me?", hint: 'a question for Shelby, by your front door', reply: "What do you say at a door? You say 'it's me'. That's all anyone wants to hear.", thanks: "'It's me.' That's only two words. I can do two words!" },
      { t: 'sit', at: [6.5, -4], ask: "There's an open bit of sand between here and the arch, and it's very... open. Would you stand there and tell me if it's safe?", hint: 'a quiet moment on the open sand towards the arch', got: 'Nothing but warm sand and a bit of sky, wobbling.', thanks: "Just sand and wobbly sky? I might go. Not today. But I might!" },
    ],
    gift: { kind: 'pebble', name: 'The hello rock', text: "This is the rock I practised on. I don't need it so much now, because I've got you to say hello to. If you ever feel nervous, you can practise on it too. It's a very good listener and it has never once laughed at me." },
    stories: [
      { title: 'The biggest I ever went', text: "Once a whole school of glimmerfish yelled 'surprise!' and I puffed up so big that I floated right to the top. I bobbed there all afternoon like a little moon.\n\nA gull looked at me. I looked at the gull. Neither of us knew what to do, so we just had a nice sit.\n\nThat was the day I found out that scared and lovely can happen at the same time." },
      { title: "A list of brave things", text: "I've been keeping a list.\n\nOne. Came home, even though it had been a long time. Two. Swam up to someone in very big boots. Three. Said my name.\n\nNumber four is telling you this: I'm still worried ninety per cent of the time. But when you're here it's more like sixty." },
    ],
    chat: [["You came back! I mean, of course you did. I wasn't worried. I was a bit worried.", "I said hello to a prawn today. A real one. Out loud."], ["I puffed up yesterday from being happy. I didn't know it did that!", "When you stand still like that, I feel like the whole sea's gone soft."], ["You're my number one brave thing."]],
  },
  moss: {
    favours: [
      { t: 'sit', at: [22, -16], ask: "There's a kelp grove in the far corner, past my shelf, where I used to nap. I'd like to know if it's still a good spot. Go and be slow in it for me.", hint: 'a slow moment in the far corner kelp', got: 'Quiet, green and exactly the right amount of sway.', thanks: "Still a good spot, then. Some things wait for you. I find that a comfort." },
      { t: 'find', kind: 'cup', at: [20, -5.5], ask: "I had a little cup I used to carry seeds in, for my garden. Dropped it by the shelf, oh, forty laps ago. No hurry.", hint: 'a small blue cup, near the turtle shelf', got: 'A small blue cup, with one seed still in it.', thanks: "And the seed still in it! Forty laps, and it waited. That's what I like about seeds." },
      { t: 'tell', to: 'inky', ask: "Tell Inky that I sat on something this morning, and I'm fairly sure it was them. Say it was very comfortable.", hint: 'an apology of sorts for Inky, under the arch', reply: "That was me! I was being a cushion. I've never been so proud.", thanks: "A cushion! Well, I'll be. Best sit I've had all year." },
    ],
    gift: { kind: 'garden', name: 'A tiny garden', text: "It's a cutting from my shell. You'll want to put it somewhere with a bit of light and then leave it alone, which is the whole secret of gardening. It won't be in a hurry, so don't you be either. One day you'll look over and it'll be grand." },
    stories: [
      { title: 'A hundred and twelve times', text: "I've swum past this reef a hundred and twelve times. The first time it was so bright I had to squint. Then each time a little paler, a little quieter.\n\nOn the hundred and eleventh I nearly didn't look. It's hard to look at a thing you miss.\n\nI'm glad I looked. If you turn away from something, you can't see the day it starts to come back." },
      { title: 'The way home', text: "Everyone asks how turtles find their way. They think it's a map, or the stars.\n\nIt's smaller than that. When you hatch, you get one breath of the place, and you keep it. That's all. You just keep swimming until the sea smells like that again.\n\nIt smells like that here now. I thought you ought to know." },
    ],
    chat: [["You're walking slower than last time. It suits you.", "I've planted something on my shell and named it after you. It's a very sturdy one."], ["I was going to swim on today. Then I thought, what for?", "You remind me of the tide. Quiet about it, but look at what you've moved."], ["Lap one hundred and thirteen can wait. I live here now."]],
  },
  inky: {
    favours: [
      { t: 'find', kind: 'button', at: [-3, -24], ask: "I've lost a button. A brass one, very handsome. I put it down with arm six, and arm six won't say where. Try behind the arch?", hint: 'a brass button, on the sand behind the arch', got: 'A handsome brass button.', thanks: "Yes! Arm six, apologise to our friend. ...Arm six says sorry." },
      { t: 'tell', to: 'frill', ask: "I need an opinion on colour, and there's only one expert. Ask Frill whether I'm more of a pink or a plum.", hint: 'a colour question for Frill, in the pebble garden', reply: "Inky? PLUM on weekdays, PINK for parties! Honestly, it's not even close!", thanks: "Plum on weekdays, pink for parties. Finally, some structure in my life." },
      { t: 'sit', at: [8.5, -24], ask: "I'm going to practise hiding. Go and stand over past the arch, count to three and don't look. Then come and find me.", hint: 'a count to three, on the far side of the arch', got: 'One. Two. Three. Coming, ready or not!', thanks: "You found me! I was a rock. Then I was a slightly different rock. Marvellous game." },
    ],
    gift: { kind: 'button', name: 'The brass button', text: "All right, I'll tell you where the button's from. It fell off your suit, the very first day you came down. I picked it up and meant to give it back, but then I'd have had no reason to talk to you. Well, now I've got lots. So here." },
    stories: [
      { title: 'A very good hiding place', text: "I'm the best hider on this reef. When it went pale I turned pale too, so nobody would notice I was sad about it. It worked perfectly. Nobody noticed.\n\nThat's the trouble with being good at hiding.\n\nThen you came along, and stopped, and looked straight at a rock, and said hello to it. I've gone a bit pink just thinking about it." },
      { title: 'Three hearts', text: "People think three hearts must be a lot. But two of them only do the breathing. It's the third one that gets up when somebody arrives.\n\nIt had been having a very long sit-down, that third heart.\n\nThe collection under my rock used to be for things nobody was looking for any more. I might have to call it something else now." },
    ],
    chat: [["I've saved you a spot in my collection. Not to keep you. Just to visit.", "I waved at you this morning. With all of them. It was a lot."], ["I tried to turn the colour of your helmet. I got close! I looked like toast.", "I don't hide when I hear your boots now. I just get tidier."], ["All three hearts got up when you walked in. Even the lazy two."]],
  },
  sola: {
    favours: [
      { t: 'find', kind: 'glass', at: [-17, -15], ask: "Something small and blue fell past me, turning over and over in the light. It came down near the blue deep. Would you see what it was?", hint: 'something small and blue, near the blue deep', got: 'A smooth bit of sea glass, the colour of evening.', thanks: "Sea glass! I thought a piece of sky had come loose. I'm relieved, and a tiny bit sorry." },
      { t: 'sit', at: [-6.5, -5], ask: "In the middle of the reef there's a place where the light ropes cross. Stand in it for a moment. I want someone else to know how it feels.", hint: 'a quiet moment in the middle of the reef', got: 'Warm on one side, then warm all over.', thanks: "Warm all over. Yes. That's just how I'd have said it." },
      { t: 'tell', to: 'moss', ask: "Ask Mossback if they'd like to fly with me one evening. I'd go slowly.", hint: 'an invitation for Mossback, over the turtle shelf', reply: "Fly? At my age? ...Tell them yes. Tell them slowly is my favourite speed.", thanks: "They said yes! We'll go when the light turns gold. You must look up." },
    ],
    gift: { kind: 'glass', name: 'A piece of sky', text: "It's only sea glass, I know. But I carried it up to the brightest part of the water and held it there all day, and I think some of the light stayed in. Look through it when you miss the sun. I'll be somewhere above you." },
    stories: [
      { title: 'The shape on the sand', text: "When I was new, I was frightened of a big dark shape that followed me over the sand. I went fast, it went fast. I turned, it turned.\n\nMum said, 'Fly lower.' So I did, and it came up to meet me, and it was only my own shadow. It fitted me exactly.\n\nI think of that when I see you and your little shadow going about, mending things." },
      { title: 'Above and below', text: "From above, the reef used to look like a page nobody had drawn on. I'd fly over quickly so as not to feel it.\n\nThen one day there was a dot of colour, and beside it a smaller dot, made of brass.\n\nI've watched you join them up, one after another. I don't think you can see the picture from down there. So I wanted to tell you. It's beautiful." },
    ],
    chat: [["I did a loop when I saw you. Did you see? I'll do another.", "Your lamp is the first star I look for."], ["I flew over your house last night, to check the light was on.", "When I bank to the left, that's me waving."], ["The sky's lovely. But this is the bit of it I'd miss."]],
  },
  frill: {
    favours: [
      { t: 'find', kind: 'hat', at: [-22.5, 7], ask: "DISASTER! My hat blew off! It's tiny and it's gorgeous. It went over behind the garden, and I'd take a week to get there!", hint: 'a tiny, gorgeous hat, behind the pebble garden', got: 'A very tiny hat. Gorgeous, as promised.', thanks: "My HAT! You darling! You absolute submarine! How do I look? Don't answer, I know!" },
      { t: 'tell', to: 'sola', ask: "Can you ask Sola if they can see me from up there? I've been doing a big wave every morning, just in case!", hint: 'a question for Sola, over the blue deep', reply: "The little orange spark in the garden? I steer by it. Please tell them to keep waving.", thanks: "They STEER by me? I'm a LANDMARK? I need to lie down. I'm already lying down!" },
      { t: 'sit', at: [-13.5, 8.5], ask: "I'm planning a parade! I need to know if there's a good view from the sand on the lantern side. Go and stand there and be a crowd!", hint: 'a moment as the crowd, on the lantern side of the garden', got: 'A splendid view. You clap politely.', thanks: "A crowd! I heard clapping! Best parade ever, and it was only me and a pebble!" },
    ],
    gift: { kind: 'hat', name: 'A tiny, fabulous hat', text: "It's my SECOND best hat, because I'm generous but I'm not silly. It won't fit on your helmet, I checked while you weren't looking. Put it somewhere everyone can see it, and if anybody asks, tell them who your stylist is!" },
    stories: [
      { title: 'How I got my colours', text: "Do you want to know a secret? I hatched beige. BEIGE! I was a small beige dot on a small beige rock.\n\nBut there was one orange sponge, and it said I could sit with it. So I did, every day, and bit by bit I went orange too.\n\nThat's how it works, you know. You turn into whoever lets you sit with them. So think about that, next time you're feeling brassy!" },
      { title: 'When it went quiet', text: "I don't do sad stories. But I'll do half of one.\n\nWhen the garden went pale, I was the only bright thing left, and it turns out it's no fun being fabulous on your own. I went off to look for someone to be fabulous at.\n\nAnyway! Then you came! And that's the other half, and it's a much better half, and I'm in it, and I look wonderful." },
    ],
    chat: [["There you are! I did my frills specially!", "I named a pebble after you. It's the shiny one, obviously."], ["I crawled a whole BODY LENGTH towards you when I saw you coming. That's devotion!", "Between us? The turtle asked where I got my look."], ["Everyone should have one person who always looks down and sees them. You're mine!"]],
  },
  lumen: {
    favours: [
      { t: 'find', kind: 'pearl', at: [-11.5, 20], ask: "...something round is shining near the hollow. I thought it was a cousin. It hasn't answered. Would you look?", hint: 'something round and shining, near the lantern hollow', got: 'A pearl, glowing softly.', thanks: "...a pearl. That's all right. It can be a cousin anyway." },
      { t: 'sit', at: [-1.5, 19.5], ask: "...there's a dark patch between here and your home. It's a nice dark. Stand in it a little, so it knows you.", hint: 'a quiet moment in the dark between home and the hollow', got: 'A nice dark. It has sparkles in it, if you wait.', thanks: "...it liked you. The dark doesn't say so to everyone." },
      { t: 'tell', to: 'shelby', ask: "...the one with the shell says we're shy about our lights. Would you say we don't mind being looked at? By friends.", hint: 'a message for Shelby, by your front door', reply: "They don't mind? Oh, I've been looking at my own feet for a week! I'll look up tonight.", thanks: "...I'll glow a bit more on that side, then." },
    ],
    gift: { kind: 'jar', name: 'A jar of glow', text: "...I had some light left over. I put it in a jar, because hands are hard for me and I thought jars might be easier for you. It isn't very bright. It's just enough to find the edge of the bed. ...or to know that somebody thought of you." },
    stories: [
      { title: 'Blue-black', text: "...in the day I go down where it's always night. It isn't sad there. It's just a long way from anyone.\n\nI used to think I was the only light in the whole sea. Then I came up one evening and saw a small yellow one, bobbing along the sand, bumping into things.\n\n...that was you. You're quite clumsy. I followed you home, to make sure." },
      { title: 'What glowing is for', text: "...somebody asked me once what the glowing is for. I didn't have an answer. I don't have a brain, so I couldn't look for one.\n\nBut I have a feeling, and I followed it, and it goes like this.\n\n...it's so that when it's very dark, and you think there's nobody, there's somebody. That's all it's for. You do it too." },
    ],
    chat: [["...oh, it's you. I got a little brighter. Did you see?", "...I've learned the sound of your boots. Thup, thup, thup."], ["...if you're ever awake too late, I am too.", "...I drifted somewhere in particular today. It was here."], ["...I have a feeling, and I followed it, and it's you."]],
  },
};
const LEVELS = ['New friend', 'Good friend', 'Close friend', 'Best friend'];
