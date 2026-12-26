/**
 * The case, written by hand. Any of the four may have done it, and which one did is not in this file
 * or anywhere else in the repository: the server works it out from its own secret (lib/server/truth.ts).
 *
 * It can always be solved. Two things point at the culprit, and only together:
 * - One witness contradicts them. That leaves two people, since the witness could be lying.
 * - Something was dropped on the step of the bus. Two people could have dropped it, never the witness.
 * tests/story.test.ts checks this for all four.
 *
 * Nobody confesses. The culprit gives the same alibi as when they are innocent, and a suspect's
 * prompt never says who did it, so there is nothing to trick out of them.
 */
export const SUSPECTS = [
  { slug: 'omar', name: 'Omar', job: 'Reads tarot at The Observatory, and the news on Channel Six', accent: '#c9a6ff' },
  { slug: 'jonah', name: 'Jonah', job: 'Works nights at the Corner Shop', accent: '#ffb53d' },
  { slug: 'zuri', name: 'Zuri', job: 'Paints boards and runs The Bowl, the skate park', accent: '#ff7a3d' },
  { slug: 'bee', name: 'Bee', job: 'Owns Still Alive, the plant shop, and hosts film night', accent: '#7fd08a' },
] as const
export type Slug = (typeof SUSPECTS)[number]['slug']
export const isSuspect = (index: number) => Number.isInteger(index) && index >= 0 && index < SUSPECTS.length

export const CLUES = {
  wax: 'A drip of candle wax, still soft.',
  tape: 'A torn strip of masking tape.',
  paint: 'A smear of orange paint, not quite dry.',
  soil: 'A crumbled bit of potting soil.',
} as const
export type Clue = keyof typeof CLUES

type Person = {
  /** How they talk, for the model. */
  voice: string
  hello: string
  alibi: string
  /** Who they can speak for, and what they say if that person was there or was not. */
  saw: { whom: Slug; there: string; missing: string }
  /** The clue that is found if they did it. */
  drops: Clue
  /** What they say about each kind of trace. True, whoever did it. */
  traces: Record<Clue, { text: string; fits: boolean }>
  bell: string
  walt: string
  denial: string
  /** Read out after the reveal, if it was them. */
  ending: string
}

export const PEOPLE: Record<Slug, Person> = {
  omar: {
    voice: 'Omar, 37, he/him. A born storyteller. Warm, says "my friend", builds up to things and enjoys it.',
    hello: 'My friend, sit. A stolen bell! Ask me anything, I have been waiting all day for this.',
    alibi: 'I was at my card table in The Observatory from ten to eleven. I left once, at quarter past ten, to buy matches at the Corner Shop. Five minutes, and I was back.',
    saw: {
      whom: 'jonah',
      there: 'I went to the Corner Shop at quarter past ten for matches. Jonah was behind the till. He gave the matches seven out of ten.',
      missing: 'I went to the Corner Shop at quarter past ten for matches. The lights were on, but Jonah was not there. I waited, left the money on the counter and went home.',
    },
    drops: 'wax',
    traces: {
      wax: { text: 'I read cards by candlelight, my friend. There is wax on my table, my sleeves and probably my shoes.', fits: true },
      tape: { text: 'Tape? No. I do not own any. If something breaks, I put a cushion over it.', fits: false },
      paint: { text: 'Yes, look at my elbow! Zuri painted my new sign orange that afternoon, and I leaned on it before it was dry.', fits: true },
      soil: { text: 'Soil? I have never grown anything. The only plant I had was a gift, and it left me.', fits: false },
    },
    bell: 'It has a beautiful sound. When Walt rang it, the whole street knew the last bus was leaving. I would love to have it in my show, and yes, I know how that sounds.',
    walt: 'Walt is a good man. Thirty years on the night bus, and he never told anybody what he heard there.',
    denial: 'Me? No, my friend. I tell stories, I do not steal them.',
    ending: 'Omar took it. He wanted to open his show with the sound of the last bus, and he was too proud to ask. He rang it once in front of everybody, stopped, and gave it back to Walt. Walt now rings it for him every Friday.',
  },
  jonah: {
    voice: 'Jonah, 28, he/him. Loud and quick, exaggerates, gives everything marks out of ten, says "okay, listen".',
    hello: 'Okay, listen. I have never been a suspect before. Ten out of ten so far. What do you want to know?',
    alibi: 'I was behind the till at the Corner Shop from ten to eleven. I didn’t leave once. It was so quiet that I put the crisps in order of how loud they are.',
    saw: {
      whom: 'bee',
      there: 'I rang Bee’s shop phone at five past ten to ask what was on at film night. Bee picked up straight away and talked about the film for four minutes.',
      missing: 'I rang Bee’s shop phone at five past ten to ask what was on at film night. It rang and rang. I let it ring for a whole minute, and nobody picked up.',
    },
    drops: 'tape',
    traces: {
      wax: { text: 'No candles. We’re not allowed to light any in the shop. Not since the birthday thing.', fits: false },
      tape: { text: 'Masking tape is holding my left shoe together right now. Also the till. Also a shelf. It’s nine out of ten as a material.', fits: true },
      paint: { text: 'Paint? No. I wear the same black shirt every night, you’d see it.', fits: false },
      soil: { text: 'I haven’t touched a plant since I sold Bee a plastic one by mistake. So no soil, no.', fits: false },
    },
    bell: 'It’s the best bell in town. I asked Walt if I could ring it before my jokes, so people know when to listen. He said he’d think about it. That was in March.',
    walt: 'Walt comes in for tea at three in the morning. He’s never laughed at one of my jokes. Not one. I love that man.',
    denial: 'What? No! Okay, listen, I can’t even keep a birthday present secret.',
    ending: 'Jonah took it. He borrowed it to practise his stand-up, dropped it, and dented it. He panicked and hid it under the crisps while he saved for the repair. When he told Walt, all in one breath, Walt finally laughed.',
  },
  zuri: {
    voice: 'Zuri, 20, she/her. Loud and fast, mostly lowercase, says "no no no", tells everything like sports news.',
    hello: 'ok go. ask me. i’m not scared of questions',
    alibi: 'i was at The Bowl from ten to eleven, filling a crack in the deep end with the big lights on. i left once, at half past ten, to ask Omar for his ladder. then straight back to the crack.',
    saw: {
      whom: 'omar',
      there: 'i ran up to The Observatory at half past ten to borrow Omar’s ladder. he was at his table with his cards out. he made me take a card before i could have the ladder.',
      missing: 'i ran up to The Observatory at half past ten to borrow Omar’s ladder. his table was empty and the candle was out. i shouted for him. nothing. so no ladder.',
    },
    drops: 'paint',
    traces: {
      wax: { text: 'candles? no no no. i work with paint thinner. i would explode', fits: false },
      tape: { text: 'yeah i buy masking tape every morning. you can’t paint a straight line without it. there’s always some stuck to me', fits: true },
      paint: { text: 'orange? yeah that’s mine. i did a sign with it that afternoon. it’s in my hair too', fits: true },
      soil: { text: 'yeah i’ve got soil all over me. Bee brought two bags for the planters at The Bowl that afternoon and i was digging for hours', fits: true },
    },
    bell: 'that bell is so rusty it hurts me. i told Walt i’d repaint it for free. he said it’s fine as it is. it’s NOT fine',
    walt: 'Walt gave me an old panel from the bus to practise letters on. i still owe him a finished one. he never asks about it, which is worse',
    denial: 'no no no. if i took it i’d be telling everyone. i’m bad at quiet',
    ending: 'Zuri took it. She sanded off the rust, painted N19 on it in gold and wanted to put it back before anyone saw. The paint took longer to dry than she thought. Walt says it is the nicest thing anybody has ever stolen from him.',
  },
  bee: {
    voice: 'Bee, 30, they/them. Soft and a bit scattered, says "oh!" and "sorry", gets excited in the middle of a sentence.',
    hello: 'Oh! Hello. Sorry, I’m a bit nervous. I’ve only seen this in films. Go on.',
    alibi: 'I was in the back room of my shop from ten to eleven, setting up the film. I went out once, at quarter to eleven, to take another bag of soil to The Bowl. Then I came straight back.',
    saw: {
      whom: 'zuri',
      there: 'I took a bag of soil to The Bowl at quarter to eleven. The big lights were on, and Zuri was in the deep end, shouting at a crack. She waved.',
      missing: 'I took a bag of soil to The Bowl at quarter to eleven. The big lights were off, and Zuri wasn’t there. I called her name, and then I left the bag by the gate.',
    },
    drops: 'soil',
    traces: {
      wax: { text: 'Oh, yes. I light candles for film night, about twenty of them. There’s wax all down my apron.', fits: true },
      tape: { text: 'No, I use string for everything. Tape hurts the leaves.', fits: false },
      paint: { text: 'Paint? No, sorry. I haven’t painted anything since school.', fits: false },
      soil: { text: 'Sorry, yes, it’s everywhere. I own a plant shop. I find soil in my tea.', fits: true },
    },
    bell: 'Walt told me the council wants to sell the old bus for scrap, with the bell on it. I didn’t sleep that night. You can’t throw away a sound like that.',
    walt: 'Walt brings his own cushion to film night. He never says if he liked the film. He just stays until the lights come on.',
    denial: 'Me? Oh no. I say sorry to doors.',
    ending: 'Bee took it. The council was sending someone in the morning to price the bus for scrap, and Bee could not bear to see the bell go with it. They hid it in a pot of ferns. Walt cried a little, and the council has agreed to wait.',
  },
}

/** Who can speak for this suspect. */
export const witnessOf = (slug: Slug) => SUSPECTS.find((other) => PEOPLE[other.slug].saw.whom === slug)!.slug

export const clueIf = (culprit: Slug): Clue => PEOPLE[culprit].drops
export const sightingIf = (culprit: Slug, witness: Slug) => {
  const { whom, there, missing } = PEOPLE[witness].saw
  return whom === culprit ? missing : there
}

export const SUGGESTED = ['Where were you between ten and eleven?', 'Did you see any of the others?', 'What do you think of the bell?', 'Did you take it?'] as const
export const ABOUT_CLUE: Record<Clue, string> = {
  wax: 'Do you have candle wax on you?',
  tape: 'Do you use masking tape?',
  paint: 'Do you have orange paint on you?',
  soil: 'Do you have soil on you?',
}
