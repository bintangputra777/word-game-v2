// dictionary.js — WORD TRAPDOOR word list: loads game/data/words.txt (148k English words,
// 3–8 letters), answers "is this a word?", values letters, and lists words by length for the solver.
//
// words.txt is front-coded (see tools/pack-words.mjs): after a '#' header line,
// space-separated tokens of "<prefix-len digit><suffix>" rebuild each word from
// the previous word's leading letters. A legacy one-word-per-line file (no '#'
// header) still decodes as-is.

const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// A small built-in core list keeps the game playable even if the words.txt fetch ever fails.
const CORE_WORDS = (
  'the and for are but not you all any can had her was one our out day get has him his how man new now old see two way who boy did its let put say she too use ' +
  'cat dog sun run big red top box fox hen pig cow egg jam map net pen cup bus car bus art arm leg eye ear ice age ago air ale all and ant ape apt arc ark ash ask ate ' +
  'bad bag ban bar bat bay bed bee beg bet bid big bin bit bow box boy bud bug bun bus but buy cab can cap car cat cod cog con cop cow coy cry cub cue cup cut dab ' +
  'dad dam day den dew did die dig dim dip dog dot dry dub dud due dug dye ear eat eel egg ego elf elk elm end era eve ewe eye fan far fat fax fed fee few fig fin ' +
  'fir fit fix flu fly foe fog foil fold folk fond font fool foot fork form fort foul four free frog from fuel full fund fuss gain game gap gas gate gaze gear ' +
  'gift girl give glad glow glue goat gold golf gone good grab gram gray grid grin grip grit grow gulf gull gust hair half hall hand hang hard harm harp hash hate ' +
  'have hawk head heal heap hear heat heel held hell helm help herb herd hero hide high hike hill hint hip hire hiss hit hold hole holy home hone hood hoof hook ' +
  'hope horn hose host hour howl huge hull hunt hurt hush hut ice icon idea idle idol inch iron item ivy jam jar jaw jazz jean jeep jest jet jewel job jog join ' +
  'joke jolt joy jug jump junk just keen keep kelp kept key kick kid kin king kiss kite knee knew knit knot know lab lace lack lady lake lamb lamp land lane lap ' +
  'last late lava lawn lazy lead leaf lean leap learn least leather leave ledge left leg lend lens lent less liar lick lid lie life lift light like limb lime line ' +
  'link lion lip list lit live load loaf loan lock log lone long look loom loop lord lore lose loss lot loud love low luck lump lung lure lush lute lyric mad ' +
  'made mail main make male mall man map mare mark mash mask mass mast mat mate math maze meal mean meat meek meet melt memo mend menu mere mesh mess metal mew ' +
  'mice mild mile milk mill mind mine mint mire miss mist mite mix moan mob mock mode mold mole molt monk mood moon moor mop more moss most moth move mow much ' +
  'mud mug mule muse mush must mute mutt myth nail name nap near neat neck need nest net new next nice nick night nine nod noise none noon nor norm nose note noun ' +
  'now nut oak oar oat odd ode off oil old olive omen omit once one onion only onto open opera oral orb orbit orchid order organ other otter ought ounce our out ' +
  'oval oven over owl own pace pack pact pad page paid pail pain paint pair pale palm pan pane pant paper park part pass past pat path pave paw pay pea peak pear ' +
  'peel peer peg pen pepper perch perk pest pet pew phase phone photo piano pick pie pig pile pill pilot pin pine pink pint pipe pit pitch pity pivot pizza place ' +
  'plain plan plane plank plant plate play plea plot plow ploy plug plum plus poem poet point poke polar pole poll pond pony pool poor pop pore pork port pose post ' +
  'pot pour pout powder power praise prank pray prep press price pride prim print prior prism prize probe prod profit prom prompt proof prop prose proud prove prowl ' +
  'prune public puddle puff pull pulp pulse pump pupil pure purr purse push put puzzle quack quail quake qualm quart queen quest queue quick quiet quill quilt quit ' +
  'quiz quota quote rabbit race rack radar radio raft rage raid rail rain raise rake rally ramp ranch random range rank rant rapid rare rash rate rather raven raw ' +
  'reach react read ready realm reap rear rebel recall recent recipe record recycle reed reef reel refer reform refuse regal regard region regret reign rein relax ' +
  'relay relief rely remain remark remedy remind remote render rent repair repay repeat repel replace reply report rescue resent reset resist resort rest result ' +
  'retire return reuse reveal review reward rhyme rib rice rich rid ride ridge rifle right rigid rigor rim rind ring rinse riot ripe rise risk rival river road ' +
  'roam roar roast robe robin robust rock rocket rogue role roll roof rookie room root rope rose rot rough round route rove row royal rub rude rug ruin rule rum ' +
  'run rural rush rust rut sad safe sage sail saint salad sale salt same sample sand sane sang sap sash sat sauce save saw say scale scan scar scare scarf scene ' +
  'scent scheme school science scoop scope score scorn scout scrap screen screw script scrub sea seal seam search season seat second secret section secure seed seek ' +
  'seem seen seep segment seize select self sell send sense sent series serve set settle seven sever sew shade shaft shake shall shame shape share shark sharp ' +
  'shave she shed sheep sheet shelf shell shift shine ship shirt shock shoe shoot shop shore short shot should shout show shower shred shrewd shriek shrill shrimp ' +
  'shrine shrink shroud shrug shut shy sick side sigh sight sign silent silk silly silver similar simple sin since sing sink sip sir sister sit site six size ' +
  'skate sketch skew ski skill skin skip skirt sky slab slam slant slap slash slate slave sled sleep slice slick slide slight slim sling slip slit slogan slope ' +
  'slot slow slug slump slung slur sly smack small smart smash smear smell smile smirk smite smith smock smoke smooth smother smug snack snail snake snap snare ' +
  'snarl snatch sneak sneer sneeze sniff snipe snore snort snout snow snug soak soap soar sob soccer sock soda sofa soft soggy soil solar sold sole solid solo ' +
  'solve some son song soon soot sore sorrow sort soul soup sour south sow space spade span spare spark spawn speak spear special speed spell spend sphere spice ' +
  'spider spike spill spin spine spiral spirit spit spite splash spleen split spoil spoke sponge spoon sport spot spout spray spread spring sprint sprout spruce ' +
  'spur spy squad square squash squat squeak squeeze squid stab stable stack staff stage stain stair stake stale stalk stall stamp stand star stare stark start ' +
  'state station stay steady steak steal steam steel steep steer stem step stern stew stick stiff still sting stink stir stitch stock stoke stole stone stoop stop ' +
  'store storm story stout stove strap straw stray stream street stress stretch stride strike string strip strive stroke stroll strong struck structure struggle ' +
  'strum strut stub stuck stud stuff stump stun stunt style suave subject submit suburb succeed such suck sudden sue suffer sugar suggest suit suite sulk sullen ' +
  'sum summer summit sun super supper supply supreme sure surf surge surprise surround survey survive suspect sustain swab swag swallow swam swamp swap swarm swat ' +
  'sway swear sweat sweep sweet swell swept swift swim swing switch swoop sword swore sworn symbol symptom syrup system table tackle tactic tail take tale talent ' +
  'talk tall tame tan tank tap tape target task taste tattoo taunt tax taxi tea teach teak teal team tear tease teat teem teen teethe telegram tell temper temple ' +
  'tempo tempt ten tenant tend tense tent term terrace test text thank that thaw theater their them theme then theory therapy there thick thief thigh thin thing ' +
  'think third thirst thirty this thorn thorough those though thought thousand thread threat three thresh threw thrift thrill thrive throat throne through throw ' +
  'thrust thumb thus thwart tick ticket tide tidy tie tiger tight tile till tilt timber time timid tin tinge tingle tint tiny tip tire tissue title toast today ' +
  'toddle toe toffee together toilet token told toll tomato tomb tone tongue tonic tonight too took tool tooth top topic torch tore torn torrid tortoise toss total ' +
  'touch tough tour tout tow tower town toy trace track trade trail train trait tramp transfer transform trap trash travel tray tread treat tree trek tremble ' +
  'trench trend trespass trial tribe trick trigger trim trio trip triumph trivial troop tropic trouble trout truck true truly trump trunk trust truth try tube ' +
  'tuck tuft tug tulip tumble tuna tune tunnel turkey turn turtle tutor tweak tweed tweezers twelve twenty twice twig twin twine twinkle twirl twist twitch two ' +
  'type typhoon typical ugly ulcer ultimate umpire unable unaware uncle uncover under undo unfair unfold union unique unit unite unity universal unknown unless ' +
  'unlike unlock until unusual unveil update upgrade uphold upon upper upset urban urge usage use used useful usual utensil utter vacant vacuum vague vain valid ' +
  'valley value valve vampire van vanish vapor various vary vase vast vault veal vehicle veil vein velvet vendor venture venue verb verdict verge verify verse ' +
  'version versus very vessel vest veteran veto vial vibe vice victim victory video view vigil vigor village vintage vinyl viola violent violet violin virtual ' +
  'virus visa visible vision visit visual vital vivid vocal voice void volcano volume vote vow voyage vulnerable wad wage wager wagon waist wait wake walk wall ' +
  'walnut wander want war ward warm warn warp warrant wash wasp waste watch water wave wax way weak wealth weapon wear weary weave web wedding weed week weigh ' +
  'weird welcome weld welfare well west wet whale what wheat wheel when where whiff while whine whip whirl whisk whisper whistle white who whole whom whose why ' +
  'wicked wide widen widow width wife wild will wilt win wind window wine wing wink winner winter wipe wire wisdom wise wish wit witch with witness wolf woman ' +
  'wonder wood wool word work world worry worse worship worth wound wrap wrath wreck wrench wrestle wriggle wring wrinkle wrist write wrong wrote yard yarn yawn ' +
  'year yeast yell yellow yes yet yield yoga yoke yolk you young your youth zeal zebra zenith zero zest zinc zone zoo zoom'
).split(' ');

export const COMMON_WORDS = new Set(CORE_WORDS);

/**
 * Decode words.txt text into the word list. Front-coded files start with a
 * '#' header; anything else is read as one word per line.
 */
export function decodeWordlist(text) {
  const lines = text.split('\n');
  if (!lines[0]?.startsWith('#')) {
    return lines.map((w) => w.trim()).filter(Boolean);
  }
  const words = [];
  let prev = '';
  for (const token of lines.slice(1).join(' ').split(' ')) {
    if (!token) continue;
    const shared = token.charCodeAt(0) - 48; // leading digit '0'..'9'
    prev = prev.slice(0, shared) + token.slice(1);
    words.push(prev);
  }
  return words;
}

export class Dictionary {
  constructor() {
    this.words = new Set(CORE_WORDS);
    this.byLength = new Map();
    this.loaded = false;
    this.index();
  }

  index() {
    this.byLength.clear();
    for (const w of this.words) {
      const list = this.byLength.get(w.length) || [];
      list.push(w);
      this.byLength.set(w.length, list);
    }
  }

  async load() {
    try {
      const res = await fetch('data/words.txt');
      if (!res.ok) throw new Error('words.txt ' + res.status);
      const text = await res.text();
      const set = new Set();
      for (const w of decodeWordlist(text)) {
        if (w.length >= 3 && w.length <= 8) set.add(w);
      }
      if (set.size > 50000) {
        this.words = set;
        this.loaded = true;
        this.index();
      }
    } catch {
      // Offline file:// fallback: the core list above keeps the game playable.
    }
    return this;
  }

  isWord(word) {
    return this.words.has(word.toLowerCase());
  }

  wordsOfLength(n) {
    return this.byLength.get(n) || [];
  }

  letterValue(ch) {
    return LETTER_VALUES[ch.toUpperCase()] || 1;
  }

  wordScore(word) {
    let sum = 0;
    for (const ch of word) sum += this.letterValue(ch);
    return sum * word.length;
  }

  get size() {
    return this.words.size;
  }
}
