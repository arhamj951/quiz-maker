import type { Quiz } from './lib/doc';
import type { Question } from './lib/quiz';

const sample = (id: string, label: string, source: string, questions: Question[]): { label: string; quiz: Quiz } => ({
  label,
  quiz: { id: `sample-${id}`, title: source.slice(0, source.indexOf('\n')), source, best: null, questions: questions.map((q, i) => ({ ...q, id: `${id}-${i + 1}` })) },
});

/** Articles and quizzes written for this app, so it can be tried without the AI. */
export const SAMPLES = [
  sample('sourdough', 'Sourdough', `Keeping a sourdough starter alive

A sourdough starter is a mix of flour and water that wild yeast and bacteria have made their home. The yeast makes the gas that lifts bread, while the bacteria produce the acids that give sourdough its tangy flavour.

Feeding is what keeps a starter healthy. Each feed, you discard most of the starter and add fresh flour and water, usually in equal weights. This gives the yeast and bacteria new food and stops the mixture from becoming too acidic.

How often to feed depends on temperature. At room temperature, around 24°C, most starters need feeding once or twice a day. In the fridge, activity slows down so much that a weekly feed is enough.

A ready starter roughly doubles in size within four to eight hours of a feed and is full of bubbles. A simple test is to drop a spoonful into water: if it floats, there is enough gas in it to raise a loaf.

A layer of grey liquid on top, often called hooch, means the starter is hungry. It is alcohol made by the yeast, and it is harmless. Pour it off or stir it back in, then feed. Pink or orange streaks are different: they are a sign of unwanted bacteria, and the starter should be thrown away.`, [
    {
      question: 'What gives sourdough its tangy flavour?',
      options: ['Gas made by the yeast', 'Acids made by the bacteria', 'Salt added at each feed', 'Alcohol in the grey liquid'],
      answer: 1,
      why: 'Yeast lifts the bread, but the tang comes from the acids that bacteria produce.',
      evidence: 'the bacteria produce the acids that give sourdough its tangy flavour',
    },
    {
      question: 'You are going away for six days. Where can the starter wait without being fed?',
      options: ['In a warm oven', 'On the kitchen counter', 'In the fridge', 'In a bowl of water'],
      answer: 2,
      why: 'Cold slows the starter down, so one feed a week is enough.',
      evidence: 'In the fridge, activity slows down so much that a weekly feed is enough',
    },
    {
      question: 'What does it mean if a spoonful of starter floats in water?',
      options: ['It holds enough gas to raise a loaf', 'It is hungry and needs feeding', 'It has become too acidic', 'It has too much flour in it'],
      answer: 0,
      why: 'Trapped gas makes it float, and that same gas lifts the bread.',
      evidence: 'if it floats, there is enough gas in it to raise a loaf',
    },
    {
      question: 'What should you do about a layer of grey liquid?',
      options: ['Throw the starter away', 'Move the starter to the fridge', 'Leave it alone for a week', 'Pour it off or stir it in, then feed'],
      answer: 3,
      why: 'The liquid is harmless and only shows that the starter is hungry.',
      evidence: 'Pour it off or stir it back in, then feed',
    },
    {
      question: 'Which sign means the starter is no longer safe to keep?',
      options: ['A tangy smell', 'Pink or orange streaks', 'Lots of bubbles', 'Doubling in size'],
      answer: 1,
      why: 'Those colours point to unwanted bacteria. The other signs are normal.',
      evidence: 'they are a sign of unwanted bacteria, and the starter should be thrown away',
    },
  ]),
  sample('tides', 'Tides', `Why the sea has tides

Stand on a beach for a few hours and the water will move up or down the sand. This rise and fall is the tide, and its main cause is the Moon.

The Moon's gravity pulls on the whole Earth, but it pulls hardest on the side that faces it and weakest on the far side. The difference stretches the oceans slightly, making two bulges: one on the side facing the Moon and one on the side facing away. As the Earth turns, most coasts pass through both bulges, so they get two high tides and two low tides a day.

High tide does not come at the same time every day. While the Earth is turning, the Moon is also moving along its orbit, so a place on Earth needs about 50 extra minutes to catch up with it. That is why tomorrow's high tide will usually be a little later than today's.

The Sun raises tides too. It is far heavier than the Moon, but it is so much further away that its effect is less than half as strong. At new moon and full moon, the Sun and Moon line up and their effects add together. This gives spring tides, with higher highs and lower lows. The name has nothing to do with the season. When the Moon is at its first or last quarter, the two pull at right angles and partly cancel out, giving the smaller neap tides.

The shape of the coast matters as well. In the Bay of Fundy in Canada, a funnel-shaped bay helps the water rise by as much as 16 metres. In the Mediterranean, which is almost closed off from the ocean, the tide is often hard to notice.`, [
    {
      question: 'Why do most coasts get two high tides a day?',
      options: ['The Sun and Moon each cause one', 'The Moon circles the Earth twice a day', 'The Earth turns through two bulges of water', 'Water flows back from the opposite coast'],
      answer: 2,
      why: 'There is a bulge on the side facing the Moon and another on the far side, and the turning Earth carries coasts through both.',
      evidence: 'As the Earth turns, most coasts pass through both bulges',
    },
    {
      question: 'High tide is at noon today. When is it most likely tomorrow?',
      options: ['A little before noon', 'A little after noon', 'Exactly at noon', 'Around midnight only'],
      answer: 1,
      why: 'The Moon moves along its orbit while the Earth turns, so it takes about 50 more minutes to line up again.',
      evidence: "tomorrow's high tide will usually be a little later than today's",
    },
    {
      question: "Why is the Sun's effect on tides weaker than the Moon's?",
      options: ['It is much further away', 'It is lighter than the Moon', 'It only acts during the day', 'Its heat dries up the water'],
      answer: 0,
      why: 'The Sun is far heavier, but distance matters more here.',
      evidence: 'it is so much further away that its effect is less than half as strong',
    },
    {
      question: 'When do spring tides happen?',
      options: ['Only from March to May', 'At the first and last quarter moon', 'Whenever the wind is strong', 'At new moon and full moon'],
      answer: 3,
      why: 'That is when the Sun and Moon line up. The name is not about the season.',
      evidence: 'At new moon and full moon, the Sun and Moon line up and their effects add together',
    },
    {
      question: 'What helps the Bay of Fundy have such large tides?',
      options: ['Its funnel shape', 'Its distance from the ocean', 'Its very cold water', 'Its position near the Equator'],
      answer: 0,
      why: 'The shape of the coast can make the rise much larger.',
      evidence: 'a funnel-shaped bay helps the water rise by as much as 16 metres',
    },
  ]),
  sample('bridges', 'Bridge gaps', `Why bridges have gaps in them

Drive over a long bridge and you may hear a regular thump under the tyres. The sound comes from expansion joints: narrow gaps, often covered by interlocking metal teeth, that are left in the road on purpose.

Most materials grow slightly when they warm up and shrink when they cool. The change is tiny, but it adds up over a long distance. A steel beam 100 metres long grows by nearly 5 centimetres when it warms by 40°C. Concrete expands by a similar amount, which is one reason the two work well together in reinforced concrete.

If a long bridge had no room to grow, the heat of a summer day would make it push against its own supports. The force could crack the concrete or bend the steel. An expansion joint gives the deck space to grow into, and it closes a little on hot days and opens a little on cold ones.

The gaps are only half of the answer, because the deck also has to be free to move. Many bridges rest on bearings, which are pads or rollers between the deck and the supports. One end is usually fixed in place while the other end can slide.

Joints need care. Water and road salt can leak through them and rust the parts below, so they must be cleaned, sealed and replaced over the years. For this reason, some shorter bridges are built without joints at all. Their decks are joined solidly to the supports at each end, and the whole structure is designed to flex with the temperature.`, [
    {
      question: 'What are expansion joints for?',
      options: ['Draining rain off the road', 'Giving the deck space to grow', 'Slowing down traffic', 'Making the bridge lighter'],
      answer: 1,
      why: 'The deck gets longer in the heat, and the gap leaves room for that.',
      evidence: 'An expansion joint gives the deck space to grow into',
    },
    {
      question: 'What happens to an expansion joint on a very cold day?',
      options: ['It closes completely', 'It locks in place', 'It stays exactly the same', 'It opens a little'],
      answer: 3,
      why: 'The deck shrinks in the cold, so the gap gets wider.',
      evidence: 'it closes a little on hot days and opens a little on cold ones',
    },
    {
      question: 'Why do steel and concrete work well together?',
      options: ['They weigh the same', 'Neither of them can rust', 'They expand by a similar amount', 'Neither changes with heat'],
      answer: 2,
      why: 'Because they grow and shrink together, they do not pull each other apart.',
      evidence: 'Concrete expands by a similar amount, which is one reason the two work well together',
    },
    {
      question: 'What do bearings let a bridge deck do?',
      options: ['Slide at one end', 'Lift for tall ships', 'Carry electricity', 'Turn in strong wind'],
      answer: 0,
      why: 'One end stays fixed and the other can move as the deck changes length.',
      evidence: 'One end is usually fixed in place while the other end can slide',
    },
    {
      question: 'Why are some shorter bridges built without joints?',
      options: ['Joints are against the law', 'Short bridges never warm up', 'Joints leak and need upkeep', 'Drivers dislike the noise'],
      answer: 2,
      why: 'Water and salt get through joints and cause rust, so leaving them out saves maintenance.',
      evidence: 'Water and road salt can leak through them and rust the parts below',
    },
  ]),
];
