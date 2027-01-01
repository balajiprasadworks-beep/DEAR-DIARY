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
    Amma: L("{who} was in your good day. Love that.|A happy {who} day for my girl.|Tell {who} she made your good list.",
        "{who} was around. Cosy, no?|A quiet day with {who} in it.|Did {who} say something very {who}?",
        "{who} and a heavy day. Come here, love.|Big feelings around her are okay.|Nothing to sort with {who} tonight."),
    Achan: L("{who} in your happy news. Sweet.|A bright day with {who}. Keep it.|Let {who} know, he'd like that.",
        "{who} was in today's story.|An easy day with {who} nearby.|What did {who} do today?",
        "Heavy day with {who} in it. Gently, love.|You needn't tidy those feelings tonight.|Set it down for now, my girl."),
    Brother: L("You and your brother, a good day. Cute.|{who} added to the fun, hm?|Memory box: one nice sibling moment.",
        "{who} was around. Surviving?|A regular day with {who}.|What did {who} do this time?",
        "{who} stuff being hard? Take space.|Worry or fight, rest first, love.|Let tonight be quiet."),
    Balaji: L("Me in your good day? Best feeling.|A happy day with me in it. Keeping that.|You're the sweet part of mine too.",
        "I was in your day. That makes me smile.|A calm one with me somewhere in it.|What would you tell me about today?",
        "A heavy day with me in it. I'm sorry, love.|Loving someone can still hurt sometimes.|Talk to me when you're ready."),
    Friends: L("Friends made it fun! Best moment?|Good company for my girl.|Keep those people.",
        "Friends were around. Nice.|An ordinary day with your people.|Who were you happiest to see?",
        "Friends hurting you? Aww, love.|One off day doesn't end a friendship.|Reply tomorrow. Tonight is yours."),
    Classmates: L("Good day with classmates. Nice.|Class was kind to you for once.|Remember who made it easy.",
        "Classmates and classes. The usual.|A steady day, love.|Anyone make it lighter?",
        "Class people being hard? You're out now.|That room doesn't decide your worth.|Leave the chatter for tomorrow."),
    Teacher: L("A teacher in a good day. Something clicked?|Nice when class leaves you smiling.|Keep that encouragement, clever girl.",
        "A teacher was part of today.|Did they say anything worth keeping?|A regular study day, love.",
        "A hard moment can replay. Let it wait.|One exchange doesn't measure you.|Be on your own side tonight. I am."),
    Myself: L("You showed up for you. Proud.|Time with yourself, well spent.|Notice what worked, do it again.",
        "A day with yourself. Nice and quiet.|Just you today, and that's enough.|What did you need today, love?",
        "Go softly with my girl tonight.|Talk to yourself like a dear friend.|You don't need to be at your best."),
    God: L("A good day with God in your thoughts.|Something to be thankful for.|A bright day to offer up.",
        "God was in your thoughts today.|A quiet day of faith.|May tonight feel settled, love.",
        "May you find some rest tonight.|Praying tired is still praying.|May tonight hold a little peace."),
}

const WHAT: Record<string, Lines> = {
    Food: L("Good food, happy girl. What was it?|A tasty one, saved.|That meal earned a mention.",
        "Food made the notes. Cute.|Eaten? Good.|What was on your plate, love?",
        "Be kind to yourself about food today.|Eating can feel like a chore. Go easy.|Something warm, then rest."),
    "Call home": L("A nice call home. Lovely.|Home sounded sweet today.|Voices you love, saved.",
        "Touched base with home. Good.|A regular call is comfort too.|Anything from home to keep?",
        "Home can stir up a lot. Breathe.|Missing them or tired, both okay.|No need to replay the call."),
    College: L("College gave you something good!|A good campus day. What made it?|Bank this for a slow week.",
        "College as usual, love.|Another campus day done.|Anything small worth noting?",
        "College heavy? Not all tonight.|You got through it. Enough.|Work will wait. Rest."),
    Learning: L("Something clicked? Enjoy it.|Learning and smiling. Nice.|Future you will like this.",
        "You picked up something today.|Slow learning is still learning.|What stuck, pretty?",
        "Learning while low is hard.|Nothing went in? Happens.|Close the books, love."),
    "Small win": L("A win! Enjoy it properly.|That one counts. Well done, love.|Small wins get big cheers from me.",
        "A win in an okay day. Nice spot.|One thing worked. Yay.|Not huge, still a win.",
        "A win today is no small thing.|Something went right. No need to be cheery.|You did that while it was hard."),
    Travel: L("Happy travels! Where to?|Journeys make nice memories.|Saved, window seat and all.",
        "Out and about today.|Travel day. Rest your feet.|Notice anything on the way?",
        "Travel drains. Settle in, love.|A rough ride on top of it all.|You've stopped now. Breathe."),
    Rain: L("Rain on a good day. Did you watch?|A happy rainy one.|That after-rain smell, saved.",
        "Rain kept you company.|A grey, quiet sort of day.|Weather for something warm.",
        "Heavy inside and out? Get warm.|Let the rain talk tonight.|Blanket, and nothing much."),
    Rest: L("Rest and a good day. Perfect.|You took a breather. Good girl.|Well rested looks pretty on you.",
        "Some rest in an okay day.|A slower day is still a day.|Did it help a bit, love?",
        "Rest is the right answer today.|Needing it isn't falling behind.|Lie down. Nothing else needed."),
    Laugh: L("You laughed! What started it?|A laughing day. My favourite.|Note the joke for me.",
        "A laugh in a plain day. Good.|One giggle is worth noting.|What got you?",
        "A laugh beside a hard day. Both real.|Glad there was one light bit.|It doesn't have to cancel the rest."),
    Surprise: L("A happy surprise! Write it before you forget.|Those are the fun ones.|Nice twist today.",
        "Something unexpected. How was it?|A surprise on a normal day.|Saved, whatever kind it was.",
        "Not all surprises are kind. Give it time.|Steady first, love.|No need to know what to do yet."),
    Health: L("Feeling good? Love that.|A healthy sort of day.|Remember what helped.",
        "Listen to what you need, love.|Checking in on yourself. Good.|What's your body asking for?",
        "Unwell makes everything harder. Rest.|If it doesn't ease, see a doctor. This one insists.|Go gently, no pushing."),
    Music: L("A good day with a soundtrack. Which song?|Music and my happy girl.|Save the song name.",
        "Music kept you company.|A song in the middle of it all.|What were you listening to?",
        "Let a song sit with you.|Music holds what words can't.|Something soft, then sleep."),
}

// Things she typed. Checked only for a hard or okay day, or a good day with no negative words.
const SITUATIONS: { id: string; match: RegExp; lines: Partial<Lines> }[] = [
    { id: "exam", match: /\b(exam|exams|test|viva|internal|internals|assignment|deadline|presentation|seminar)\b/, lines: {
        good: ["It went your way! My smart girl.", "All that effort, showing off now."],
        okay: ["Study pressure, hm? One thing at a time.", "Deadlines are loud. Keep some room for sleep."],
        hard: ["Exams feel giant at night. Sleep is preparation too.", "One test doesn't sum you up. Not to me."] } },
    { id: "fight", match: /\b(fight|fought|argument|argued|angry|shouted|scolded|misunderstanding)\b/, lines: {
        okay: ["A little quarrel can linger. No reply needed tonight."],
        hard: ["Arguments hurt. Give it time before deciding anything.", "Harsh words stay loud. Come here, love."] } },
    { id: "miss", match: /\b(miss|missing|missed (him|her|them|home|amma|achan|umma|uppa))\b/, lines: {
        okay: ["Missing someone is holding them close."],
        hard: ["If it's me you miss, call. I miss you too.", "Being far from your people aches. Message one of us."] } },
    { id: "sick", match: /\b(sick|fever|headache|cold|cough|pain|cramps|unwell|vomit\w*)\b/, lines: {
        okay: ["Not quite yourself? Take it easy, love."],
        hard: ["Poor thing. Rest, and get checked if it stays or worsens."] } },
    { id: "tired", match: /\b(tired|exhausted|sleepy|drained|no sleep)\b/, lines: {
        good: ["Tired and still happy. Sleep well, cutie."],
        okay: ["A tiring one. Enough now."],
        hard: ["You sound worn out. Stop here, love.", "Tired makes everything louder. Sleep first."] } },
]

const GENERAL = L("Saved. A good one to come back to.|A day worth keeping, love.|Glad you wrote this one.|A little brightness, ours to keep.|You noticed something good. So sweet.",
        "Saved, just as it was.|Okay days belong here too.|No headline needed.|You checked in. That's enough.|A quiet page for a quiet day.",
        "No need to feel grateful tonight.|Nothing more needed from you, love.|Hard days belong here too.|Your page is kept. Rest now.|Put it down for a while, my girl.")

const TIRED = ["Your lamp is lit. Rest now, love.", "You showed up tired. Proud of you.", "That's all for today. Sleep gently.", "No words needed. Goodnight, my girl."]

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
export const SUPPORT = "Stay with me a second, love. It sounds like things are very painful right now, and I don't want you alone with it. Please call me, or someone you trust, now. Tele-MANAS is free on 14416, day or night. If you are in immediate danger, call 112."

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
    else if (mixed) pool.push({ id: "mixed.0", text: "More than one feeling today, hm? That's okay, love." })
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
        ["Good mood but troubled words", ["More than one feeling today, hm? That's okay, love."]],
        ["Words suggesting danger (fixed)", [SUPPORT]],
    ]
}
