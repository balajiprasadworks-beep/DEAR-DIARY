// Built-in replies for Dear Diary. Runs on the phone: no network, no AI, nothing stored but ids of lines used.
import { FEELINGS, type Mood } from "./journal"
import { FEELING, MORE_GENERAL, MORE_SITUATIONS, MORE_TIRED, MORE_WHAT, MORE_WHO } from "./replies.more"

export type Tone = "good" | "okay" | "hard"
type Lines = Record<Tone, string[]>
export type Day = { mood: Mood; who: string[]; what: string[]; text: string; tired?: boolean; feeling?: string }
export type Reply = { text: string; support: boolean }

const toneOf = (d: Day): Tone => d.mood === "sunny" || d.mood === "fair" ? "good" : d.mood === "cloudy" ? "okay" : "hard"
const L = (good: string, okay: string, hard: string): Lines => ({ good: good.split("|"), okay: okay.split("|"), hard: hard.split("|") })

// {who} is replaced by the name on the chip she tapped.
const WHO: Record<string, Lines> = {
    Amma: L("{who} was part of a good day. Hold on to that one.|A day with {who} in it, and a bright one. Lovely.|Maybe tell {who} she was in your good news today.",
        "{who} was in your day. Even ordinary moments with her count.|A quiet day with {who} somewhere in it.|Was there a small thing {who} said that stayed with you?",
        "Something about today involved {who}, and it was heavy. You can take it slowly.|Days with {who} can carry big feelings. Yours are allowed.|You don't have to sort out anything with {who} tonight."),
    Achan: L("{who} made it into a good day. Nice one to remember.|A bright day with {who} in it. Keep that.|Maybe let {who} know he was part of it.",
        "{who} was in today's story. Quiet moments count too.|An ordinary day with {who} nearby. Saved.|Anything {who} did today that you'd like to remember?",
        "Today had {who} in it and it wasn't easy. Be gentle with yourself.|Feelings around {who} can be big. No need to tidy them tonight.|Whatever happened with {who}, you can set it down for now."),
    Brother: L("Your brother in a good day: worth keeping.|Sounds like {who} added to the brightness.|One for the sibling memory box.",
        "{who} was around today. Small sibling moments add up.|A regular day with {who} in it.|Did {who} do anything very {who}-like today?",
        "Today with {who} sounds hard. It's okay to need some space.|Worry or quarrel, it's a lot to hold. Rest first.|Whatever it was with {who}, tonight can just be quiet."),
    Balaji: L("Balaji in a good day. This one's a keeper.|A bright day with him in it. Saved with a little heart.|Some days are sweeter for who's in them.",
        "Balaji was part of today. The everyday bits matter too.|A calm one with him somewhere in it.|Anything from today you'd like to tell him?",
        "Today involved Balaji and felt heavy. Your feelings are allowed, whatever they are.|Even with someone you love, some days are hard.|Nothing needs solving tonight. Talk when you're ready."),
    Friends: L("Friends made it a good one. Which moment would you replay?|Good company, good day.|Those are the people to keep.",
        "Friends were around. Even a short chat counts.|An ordinary day with your people in it.|Anyone you were glad to see?",
        "Friend things can sting. Take your time with it.|If today with friends felt off, it doesn't decide what comes next.|You can reply to them tomorrow. Tonight is yours."),
    Classmates: L("A good day with your classmates. Nice.|Class was kinder than usual today, it seems.|Worth remembering who made it easy.",
        "Classmates, classes, the usual. Saved.|A steady day among classmates.|Anyone there who made it a bit lighter?",
        "Being around classmates felt hard today. You're out of it for now.|Not every room feels easy. That's not a verdict on you.|Leave the class chatter for tomorrow."),
    Teacher: L("A teacher in a good day. Did something click?|Nice when class leaves you feeling good.|Keep that encouragement somewhere handy.",
        "A teacher was part of today. Saved.|Anything they said worth keeping?|A regular study day.",
        "A hard moment with a teacher can replay in your head. It can wait till morning.|One difficult exchange doesn't measure what you can do.|That sounds uncomfortable. Be on your own side tonight."),
    Myself: L("You showed up for yourself, and it was a good day.|Time with you, well spent.|Notice what worked today. You might want it again.",
        "A day with yourself. Quiet can be fine.|Just you today, and that's enough to record.|What did you need today?",
        "You're the one carrying today. Go softly with yourself.|Talk to yourself the way you would to a friend tonight.|You don't have to be at your best to be worth looking after."),
    God: L("A good day, with God close to your thoughts.|Something to be thankful for in your own way.|A bright day to offer up.",
        "God was in your thoughts today. Saved.|A quiet day of faith.|May tonight feel settled.",
        "You brought a hard day to God. May you find some rest.|It's all right to pray tired, or without words.|May tonight hold a little peace for you."),
}

const WHAT: Record<string, Lines> = {
    Food: L("Good food, good day. What was on the plate?|A tasty memory, saved.|That meal earned its place here.",
        "Food made the notes today. Comfort or just dinner?|A meal worth a mention.|Saved, with the menu in mind.",
        "Food was part of a hard day. Be kind to yourself about it.|Some days eating is just one more thing. Go easy.|Something warm and some rest may be enough for tonight."),
    "Call home": L("A call home on a good day. Lovely.|Home sounded nice today.|Voices you love, saved.",
        "You were in touch with home. Saved.|A regular call, which is its own comfort.|Anything from home you want to keep?",
        "Home can stir up a lot. Take a breath.|Calls can leave you missing people, or tired. Either is okay.|You don't need to replay the call tonight."),
    College: L("College gave you something good today.|A good campus day. What made it?|Bank this one for a slower week.",
        "College as usual. Steady counts.|Another day on campus, done.|Anything small from college worth noting?",
        "College sounds heavy today. You don't have to sort it all out tonight.|You got through a college day. That's enough for now.|The work will be there tomorrow. Rest is allowed."),
    Learning: L("Something clicked? Enjoy that.|Learning and a good day together. Nice.|Future you may like reading what you learned.",
        "You picked something up today. It adds up.|Slow learning is still learning.|What stuck with you?",
        "Learning on a hard day takes effort.|If nothing went in today, that happens.|Close the books. Your head has done enough."),
    "Small win": L("A win! Enjoy it properly before the next thing.|That one counts. Well done.|Small wins are worth saving.",
        "An okay day with a win in it. Good spot.|You found one that worked. Nice.|Not a huge day, still a win.",
        "A win on a hard day is no small thing.|Even today, something went right. No need to feel cheerful about it.|You managed that while it was hard."),
    Travel: L("A good day on the move. Where to?|Journeys make nice memories.|Saved, window seat and all.",
        "Out and about today. Saved.|A travelling day. Rest your feet.|Anything you noticed on the way?",
        "Travel can drain you. Settle in and rest.|A rough journey on top of everything is a lot.|You're done moving for now. Breathe."),
    Rain: L("Rain on a good day. Did you stop to watch?|A happy rainy one.|The smell after rain, saved.",
        "Rain kept you company today.|A grey, quiet sort of day.|Good weather for something warm.",
        "Rain outside, heaviness inside. Get warm and dry.|Let the rain do the talking tonight.|A day for a blanket and nothing much."),
    Rest: L("Rest and a good day. That's the stuff.|You gave yourself a breather. Nice.|Well rested looks good on a day.",
        "Some rest in an okay day. Useful.|A slower day is still a day.|Did the rest help a little?",
        "Rest is a good answer to a day like this.|Needing rest isn't falling behind.|Lie down. Nothing else is required of this entry."),
    Laugh: L("You laughed. What set it off?|A laughing day, saved.|Write down the joke before it escapes.",
        "A laugh in an ordinary day. Good find.|One giggle is worth noting.|What got the laugh?",
        "A laugh can sit right beside a hard day. Both are real.|Glad there was one lighter moment.|The laugh doesn't cancel the rest, and it doesn't have to."),
    Surprise: L("A happy surprise! Saved before you forget the details.|Those are the fun ones.|Today had a twist, a nice one.",
        "Something unexpected today. How did it land?|A surprise in an ordinary day.|Saved, whatever kind it was.",
        "Surprises aren't always kind. Give it time.|The unexpected can knock you about. Steady first.|You don't have to know what to do with it yet."),
    Health: L("Feeling good in yourself is worth noting.|A healthy sort of day. Nice.|Saved. Remember what helped.",
        "Health was on your mind. Listen to what you need.|A check-in with yourself. Good.|Anything your body was asking for?",
        "Feeling unwell makes everything harder. Rest, and tell someone if it doesn't ease.|Your body may need care tonight. A doctor can help if this carries on.|Go gently. You don't have to push through."),
    Music: L("A good day with a soundtrack. Which song?|Music and brightness. Lovely pairing.|Save the song name so you can find this day again.",
        "Music kept you company.|A song in an ordinary day.|What were you listening to?",
        "Let a song sit with you. Nothing to do.|Music can hold what words can't.|Put on something soft and let the day end."),
}

// Things she typed. Checked only for a hard or okay day, or a good day with no negative words.
const SITUATIONS: { id: string; match: RegExp; lines: Partial<Lines> }[] = [
    { id: "exam", match: /\b(exam|exams|test|viva|internal|internals|assignment|deadline|presentation|seminar)\b/, lines: {
        good: ["Something academic went your way. Enjoy it.", "All that effort shows up in days like this."],
        okay: ["Study pressure was in the mix. One thing at a time.", "Deadlines and tests take up room. Leave some for rest."],
        hard: ["Exams and deadlines can feel huge at night. Sleep is part of preparing.", "One test or task doesn't sum you up."] } },
    { id: "fight", match: /\b(fight|fought|argument|argued|angry|shouted|scolded|misunderstanding)\b/, lines: {
        okay: ["A disagreement can linger. It doesn't need an answer tonight."],
        hard: ["Arguments hurt. Give yourself time before deciding anything.", "It makes sense to feel stirred up after harsh words."] } },
    { id: "miss", match: /\b(miss|missing|missed (him|her|them|home|amma|achan|umma|uppa))\b/, lines: {
        okay: ["Missing someone is a way of holding them close."],
        hard: ["Missing people can ache. Is there someone you could message?", "It's hard to be far from the people you love."] } },
    { id: "sick", match: /\b(sick|fever|headache|cold|cough|pain|cramps|unwell|vomit\w*)\b/, lines: {
        okay: ["Not quite yourself today. Take it easy."],
        hard: ["Feeling unwell is miserable. Rest, and get checked if it worsens or stays."] } },
    { id: "tired", match: /\b(tired|exhausted|sleepy|drained|no sleep)\b/, lines: {
        good: ["Tired and still a good day. Sleep well on it."],
        okay: ["A tiring one. Let it be enough."],
        hard: ["You sound worn out. This entry can end here.", "Tired makes everything louder. Rest first."] } },
]

const GENERAL = L("Saved. A good one to come back to.|That's a day worth keeping.|Glad this one's written down.|A little brightness, kept.|You noticed something good.",
    "Saved, just as it was.|Okay days belong here too.|Not every day needs a headline.|You checked in. That's enough.|A quiet page for a quiet day.",
    "You don't have to feel grateful tonight.|Saved. Nothing more is needed from you.|Hard days belong here too.|I've kept your page. Rest now.|However today felt, you can put it down for a while.")

const TIRED = ["Your lamp is lit. Rest now.", "Showing up tired still counts.", "That's all for today. Sleep gently.", "No words needed. Goodnight."]

// Fold in the larger library. An empty string means no lines for that tone.
const TONES = ["good", "okay", "hard"] as const
const fold = (into: Lines, more: [string, string, string]) => TONES.forEach((t, i) => more[i] && into[t].push(...more[i].split("|")))
for (const [k, v] of Object.entries(MORE_WHO)) fold(WHO[k], v)
for (const [k, v] of Object.entries(MORE_WHAT)) fold(WHAT[k], v)
fold(GENERAL, MORE_GENERAL)
TIRED.push(...MORE_TIRED)
for (const m of MORE_SITUATIONS) {
    const lines: Lines = { good: [], okay: [], hard: [] }
    fold(lines, m.lines)
    SITUATIONS.push({ id: m.id, match: m.match, lines })
}

// Fixed support message. Never rotated, never mixed with cheerful lines.
export const SUPPORT = "It sounds like things may be very painful right now, and you deserve real support. Please reach someone you trust now. You can call Tele-MANAS on 14416, free, day or night. If you are in immediate danger, call 112."

// A safety net only: it will miss things and sometimes fire when it need not.
const RISK = /\b(suicid\w*|kill (myself|me)|end (my|this) life|want(ed)? to die|wanna die|don'?t want to (live|be here|wake up)|better off dead|hurt(ing)? myself|self[- ]?harm\w*|cut(ting)? myself|no reason to live|can'?t go on|marikk?ann?am|chaav\w*nam|saaganum|sethuralam)\b/
const NEGATIVE = /\b(not|no|never|didn'?t|can'?t|couldn'?t|bad|sad|cry|cried|hate|worst|lost|hurt|alone|lonely|worried|scared|anxious|failed|died|death|hospital|funeral|passed away)\b/

const ALIAS: Record<string, string> = { Umma: "Amma", Uppa: "Achan" }

export function reply(day: Day, used: string[] = [], random = Math.random): Reply & { id: string } {
    const text = day.text.toLowerCase().replace(/’/g, "'")
    if (RISK.test(text)) return { text: SUPPORT, support: true, id: "support" }

    const tone = toneOf(day)
    const pool: { id: string; text: string }[] = []
    const add = (key: string, lines: string[] = [], who = "") =>
        lines.forEach((line, i) => pool.push({ id: `${key}.${tone}.${i}`, text: line.replaceAll("{who}", who) }))
    const fresh = () => pool.filter((p) => !used.includes(p.id))

    // Good mood but troubled words: we can't tell what she means, so stay neutral.
    const mixed = tone === "good" && NEGATIVE.test(text)
    if (day.tired) add("tired", TIRED)
    else if (mixed) pool.push({ id: "mixed.0", text: "Saved. There seems to be more than one feeling in today, and that's fine." })
    else {
        // Most specific first: what she typed, then what she tapped, then the mood alone.
        for (const s of SITUATIONS) if (s.match.test(text)) add(s.id, s.lines[tone])
        if (!fresh().length) {
            const known = FEELINGS.find((f) => f.name === day.feeling)
            if (known && toneOf({ ...day, mood: known.mood }) === tone) add(`feel-${known.name}`, FEELING[known.name]?.split("|"))
            for (const c of day.what) add(c, WHAT[c]?.[tone])
            for (const c of day.who) { const k = ALIAS[c] ?? c; add(k, WHO[k]?.[tone], c) }
        }
    }
    if (!fresh().length) add("general", GENERAL[tone])

    const options = fresh().length ? fresh() : pool
    const pick = options[Math.floor(random() * options.length)]
    return { ...pick, support: false }
}

export const librarySize = () => allLines().reduce((n, [, lines]) => n + lines.length, 0)

/** Every line, grouped, for reading through. */
export function allLines(): [string, string[]][] {
    const by = (label: string, l: Partial<Lines>) => TONES.flatMap((t) => (l[t]?.length ? [[`${label}, ${t} day`, l[t]!] as [string, string[]]] : []))
    return [
        ...Object.entries(FEELING).map(([k, v]) => [`Feeling: ${k}`, v.split("|")] as [string, string[]]),
        ...SITUATIONS.flatMap((s) => by(`She typed about: ${s.id}`, s.lines)),
        ...Object.entries(WHO).flatMap(([k, v]) => by(`Person: ${k}`, v)),
        ...Object.entries(WHAT).flatMap(([k, v]) => by(`Topic: ${k}`, v)),
        ...by("When nothing else fits", GENERAL),
        ["Tired night", TIRED],
        ["Good mood but troubled words", ["Saved. There seems to be more than one feeling in today, and that's fine."]],
        ["Words suggesting danger (fixed)", [SUPPORT]],
    ]
}
