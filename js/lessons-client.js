// All lesson content lives here — words, translations, examples, emoji, and
// exercise generation. No secret content (unlike adult scenario prompts,
// which live server-side out of historical convention, not confidentiality),
// so there is no client/server split needed for lessons.

export const LESSONS = [
  {
    id: "animals",
    label: "Animals",
    emoji: "🐶",
    words: [
      { en: "dog", ro: "câine", emoji: "🐶", example: "I have a dog. My dog is brown." },
      { en: "cat", ro: "pisică", emoji: "🐱", example: "The cat is sleeping on the chair." },
      { en: "bird", ro: "pasăre", emoji: "🐦", example: "A bird can fly in the sky." },
      { en: "fish", ro: "pește", emoji: "🐟", example: "The fish swims in the water." },
      { en: "rabbit", ro: "iepure", emoji: "🐰", example: "The rabbit has long ears." },
      { en: "horse", ro: "cal", emoji: "🐴", example: "The horse runs very fast." },
      { en: "duck", ro: "rață", emoji: "🦆", example: "The duck says quack, quack!" },
      { en: "frog", ro: "broască", emoji: "🐸", example: "The frog jumps into the pond." },
    ],
  },
  {
    id: "family",
    label: "Family",
    emoji: "👨‍👩‍👧",
    words: [
      { en: "mother", ro: "mamă", emoji: "👩", example: "My mother makes breakfast every day." },
      { en: "father", ro: "tată", emoji: "👨", example: "My father drives me to school." },
      { en: "sister", ro: "soră", emoji: "👧", example: "My sister is younger than me." },
      { en: "brother", ro: "frate", emoji: "👦", example: "My brother likes to play football." },
      { en: "grandmother", ro: "bunică", emoji: "👵", example: "My grandmother tells nice stories." },
      { en: "grandfather", ro: "bunic", emoji: "👴", example: "My grandfather works in the garden." },
      { en: "baby", ro: "bebeluș", emoji: "👶", example: "The baby is sleeping in the crib." },
      { en: "family", ro: "familie", emoji: "👨‍👩‍👧‍👦", example: "I love my family very much." },
    ],
  },
  {
    id: "colors",
    label: "Colours",
    emoji: "🎨",
    words: [
      { en: "red", ro: "roșu", emoji: "🟥", example: "The apple is red." },
      { en: "blue", ro: "albastru", emoji: "🟦", example: "The sky is blue today." },
      { en: "yellow", ro: "galben", emoji: "🟨", example: "The sun is yellow." },
      { en: "green", ro: "verde", emoji: "🟩", example: "The grass is green." },
      { en: "orange", ro: "portocaliu", emoji: "🟧", example: "I like to eat an orange orange!" },
      { en: "purple", ro: "mov", emoji: "🟪", example: "My favourite colour is purple." },
      { en: "pink", ro: "roz", emoji: "🩷", example: "Her dress is pink." },
      { en: "black", ro: "negru", emoji: "⬛", example: "The cat is black and white." },
    ],
  },
  {
    id: "food",
    label: "Food",
    emoji: "🍎",
    words: [
      { en: "apple", ro: "măr", emoji: "🍎", example: "I eat an apple every day." },
      { en: "banana", ro: "banană", emoji: "🍌", example: "The banana is yellow." },
      { en: "bread", ro: "pâine", emoji: "🍞", example: "We eat bread with breakfast." },
      { en: "milk", ro: "lapte", emoji: "🥛", example: "I drink milk every morning." },
      { en: "water", ro: "apă", emoji: "💧", example: "Please drink more water." },
      { en: "cheese", ro: "brânză", emoji: "🧀", example: "I like cheese on my sandwich." },
      { en: "egg", ro: "ou", emoji: "🥚", example: "My mother cooked an egg." },
      { en: "biscuit", ro: "biscuit", emoji: "🍪", example: "Can I have a biscuit, please?" },
    ],
  },
  {
    id: "school",
    label: "School",
    emoji: "🎒",
    words: [
      { en: "book", ro: "carte", emoji: "📖", example: "I am reading a book." },
      { en: "pencil", ro: "creion", emoji: "✏️", example: "I write with my pencil." },
      { en: "teacher", ro: "profesor / profesoară", emoji: "🧑‍🏫", example: "My teacher is very kind." },
      { en: "backpack", ro: "ghiozdan", emoji: "🎒", example: "My backpack is heavy today." },
      { en: "pen", ro: "pix", emoji: "🖊️", example: "I sign my name with a pen." },
      { en: "ruler", ro: "riglă", emoji: "📏", example: "I draw a line with my ruler." },
      { en: "scissors", ro: "foarfece", emoji: "✂️", example: "I cut paper with scissors." },
      { en: "crayon", ro: "creion colorat", emoji: "🖍️", example: "I colour with a red crayon." },
    ],
  },
  {
    id: "body",
    label: "Body",
    emoji: "🖐️",
    words: [
      { en: "head", ro: "cap", emoji: "🗣️", example: "Touch your head." },
      { en: "hand", ro: "mână", emoji: "✋", example: "Wash your hands, please." },
      { en: "foot", ro: "picior", emoji: "🦶", example: "My foot hurts a little." },
      { en: "eye", ro: "ochi", emoji: "👁️", example: "She has blue eyes." },
      { en: "ear", ro: "ureche", emoji: "👂", example: "My ear itches." },
      { en: "nose", ro: "nas", emoji: "👃", example: "The dog has a big nose." },
      { en: "mouth", ro: "gură", emoji: "👄", example: "Open your mouth, please." },
      { en: "hair", ro: "păr", emoji: "💇", example: "My hair is very long." },
    ],
  },
  {
    id: "weather",
    label: "Weather",
    emoji: "☀️",
    words: [
      { en: "sun", ro: "soare", emoji: "☀️", example: "The sun is very bright today." },
      { en: "rain", ro: "ploaie", emoji: "🌧️", example: "I like to jump in the rain." },
      { en: "snow", ro: "zăpadă", emoji: "❄️", example: "We built a snowman in the snow." },
      { en: "wind", ro: "vânt", emoji: "💨", example: "The wind is blowing hard." },
      { en: "cloud", ro: "nor", emoji: "☁️", example: "That cloud looks like a dog!" },
      { en: "hot", ro: "cald", emoji: "🥵", example: "It is very hot today." },
      { en: "cold", ro: "rece", emoji: "🥶", example: "It is cold outside." },
      { en: "storm", ro: "furtună", emoji: "⛈️", example: "There is a big storm tonight." },
    ],
  },
  {
    id: "numbers",
    label: "Numbers",
    emoji: "🔢",
    isNumbers: true, // picture-match uses keycap number emoji, not thematic emoji
    words: [
      { en: "one", ro: "unu", emoji: "1️⃣", example: "I have one dog." },
      { en: "two", ro: "doi", emoji: "2️⃣", example: "I have two hands." },
      { en: "three", ro: "trei", emoji: "3️⃣", example: "There are three books." },
      { en: "four", ro: "patru", emoji: "4️⃣", example: "The cat has four legs." },
      { en: "five", ro: "cinci", emoji: "5️⃣", example: "I have five fingers." },
      { en: "six", ro: "șase", emoji: "6️⃣", example: "There are six eggs." },
      { en: "seven", ro: "șapte", emoji: "7️⃣", example: "There are seven days in a week." },
      { en: "eight", ro: "opt", emoji: "8️⃣", example: "The spider has eight legs." },
    ],
  },
  {
    id: "clothes",
    label: "Clothes",
    emoji: "👕",
    words: [
      { en: "shirt", ro: "cămașă", emoji: "👔", example: "Dad wears a white shirt." },
      { en: "shoes", ro: "pantofi", emoji: "👟", example: "My shoes are new." },
      { en: "hat", ro: "pălărie", emoji: "👒", example: "She wears a big hat." },
      { en: "dress", ro: "rochie", emoji: "👗", example: "The dress is pink." },
      { en: "socks", ro: "șosete", emoji: "🧦", example: "I put on my socks." },
      { en: "coat", ro: "palton", emoji: "🧥", example: "Wear your coat, it is cold." },
      { en: "gloves", ro: "mănuși", emoji: "🧤", example: "My gloves keep my hands warm." },
      { en: "scarf", ro: "fular", emoji: "🧣", example: "The scarf is soft and warm." },
    ],
  },
  {
    id: "house",
    label: "House",
    emoji: "🏠",
    words: [
      { en: "door", ro: "ușă", emoji: "🚪", example: "Please close the door." },
      { en: "window", ro: "fereastră", emoji: "🪟", example: "The window is open." },
      { en: "table", ro: "masă", emoji: "🍽️", example: "The food is on the table." },
      { en: "chair", ro: "scaun", emoji: "🪑", example: "Sit on the chair." },
      { en: "bed", ro: "pat", emoji: "🛏️", example: "I sleep in my bed." },
      { en: "clock", ro: "ceas", emoji: "🕰️", example: "The clock is on the wall." },
      { en: "lamp", ro: "lampă", emoji: "💡", example: "Turn on the lamp, please." },
      { en: "key", ro: "cheie", emoji: "🔑", example: "Where is the door key?" },
    ],
  },
  {
    id: "toys",
    label: "Toys",
    emoji: "🧸",
    words: [
      { en: "teddy bear", ro: "ursuleț", emoji: "🧸", example: "I hug my teddy bear." },
      { en: "ball", ro: "minge", emoji: "🥎", example: "Kick the ball to me!" },
      { en: "toy car", ro: "mașinuță", emoji: "🏎️", example: "The toy car is red." },
      { en: "kite", ro: "zmeu", emoji: "🪁", example: "We fly a kite in the park." },
      { en: "blocks", ro: "cuburi", emoji: "🧱", example: "I build a tower with blocks." },
      { en: "drum", ro: "tobă", emoji: "🥁", example: "He plays the drum." },
      { en: "balloon", ro: "balon", emoji: "🎈", example: "The balloon is up high." },
      { en: "puzzle", ro: "puzzle", emoji: "🧩", example: "This puzzle has many pieces." },
    ],
  },
  {
    id: "actions",
    label: "Actions",
    emoji: "🏃",
    words: [
      { en: "run", ro: "a alerga", emoji: "🏃", example: "I run in the park." },
      { en: "jump", ro: "a sări", emoji: "🤸", example: "Can you jump high?" },
      { en: "walk", ro: "a merge", emoji: "🚶", example: "We walk to school." },
      { en: "swim", ro: "a înota", emoji: "🏊", example: "They swim in the pool." },
      { en: "sing", ro: "a cânta", emoji: "🎤", example: "She likes to sing." },
      { en: "dance", ro: "a dansa", emoji: "💃", example: "We dance to the music." },
      { en: "draw", ro: "a desena", emoji: "🎨", example: "I draw a big sun." },
      { en: "sleep", ro: "a dormi", emoji: "😴", example: "The baby sleeps now." },
    ],
  },
  {
    id: "feelings",
    label: "Feelings",
    emoji: "😊",
    words: [
      { en: "happy", ro: "fericit", emoji: "😊", example: "I am happy today." },
      { en: "sad", ro: "trist", emoji: "😢", example: "He is sad because it rains." },
      { en: "angry", ro: "supărat", emoji: "😠", example: "Please don't be angry." },
      { en: "tired", ro: "obosit", emoji: "🥱", example: "I am tired after school." },
      { en: "scared", ro: "speriat", emoji: "😨", example: "The loud noise made her scared." },
      { en: "hungry", ro: "flămând", emoji: "🤤", example: "I am hungry. Let's eat." },
      { en: "excited", ro: "entuziasmat", emoji: "🤩", example: "We are excited for the trip." },
      { en: "surprised", ro: "surprins", emoji: "😲", example: "She was surprised by the gift." },
    ],
  },
  {
    id: "transport",
    label: "Transport",
    emoji: "🚗",
    words: [
      { en: "car", ro: "mașină", emoji: "🚗", example: "We go by car." },
      { en: "bus", ro: "autobuz", emoji: "🚌", example: "I take the bus to school." },
      { en: "train", ro: "tren", emoji: "🚆", example: "The train is very fast." },
      { en: "bike", ro: "bicicletă", emoji: "🚲", example: "I ride my bike." },
      { en: "plane", ro: "avion", emoji: "✈️", example: "The plane flies in the sky." },
      { en: "boat", ro: "barcă", emoji: "⛵", example: "The boat is on the lake." },
      { en: "truck", ro: "camion", emoji: "🚚", example: "The truck carries boxes." },
      { en: "taxi", ro: "taxi", emoji: "🚕", example: "We call a taxi." },
    ],
  },
  {
    id: "fruits",
    label: "Fruits",
    emoji: "🍓",
    words: [
      { en: "strawberry", ro: "căpșună", emoji: "🍓", example: "I love fresh strawberries." },
      { en: "grapes", ro: "struguri", emoji: "🍇", example: "The grapes are very sweet." },
      { en: "lemon", ro: "lămâie", emoji: "🍋", example: "The lemon is sour." },
      { en: "watermelon", ro: "pepene", emoji: "🍉", example: "Watermelon is perfect in summer." },
      { en: "pear", ro: "pară", emoji: "🍐", example: "This pear is very juicy." },
      { en: "cherry", ro: "cireașă", emoji: "🍒", example: "The cherries are small and red." },
      { en: "peach", ro: "piersică", emoji: "🍑", example: "A peach is soft and sweet." },
      { en: "pineapple", ro: "ananas", emoji: "🍍", example: "Pineapple grows in hot countries." },
    ],
  },
  {
    id: "vegetables",
    label: "Vegetables",
    emoji: "🥕",
    words: [
      { en: "carrot", ro: "morcov", emoji: "🥕", example: "Rabbits love carrots." },
      { en: "tomato", ro: "roșie", emoji: "🍅", example: "The tomato is red and round." },
      { en: "potato", ro: "cartof", emoji: "🥔", example: "We cook potatoes for dinner." },
      { en: "corn", ro: "porumb", emoji: "🌽", example: "Corn grows very tall." },
      { en: "onion", ro: "ceapă", emoji: "🧅", example: "Onions make me cry." },
      { en: "cucumber", ro: "castravete", emoji: "🥒", example: "The cucumber is long and green." },
      { en: "pepper", ro: "ardei", emoji: "🫑", example: "I like green pepper in my salad." },
      { en: "broccoli", ro: "broccoli", emoji: "🥦", example: "Broccoli is very healthy." },
    ],
  },
  {
    id: "wild-animals",
    label: "Wild Animals",
    emoji: "🦁",
    words: [
      { en: "lion", ro: "leu", emoji: "🦁", example: "The lion is the king of animals." },
      { en: "tiger", ro: "tigru", emoji: "🐯", example: "The tiger has orange fur." },
      { en: "elephant", ro: "elefant", emoji: "🐘", example: "An elephant has a long trunk." },
      { en: "monkey", ro: "maimuță", emoji: "🐵", example: "The monkey climbs the tree." },
      { en: "bear", ro: "urs", emoji: "🐻", example: "The bear sleeps all winter." },
      { en: "giraffe", ro: "girafă", emoji: "🦒", example: "A giraffe has a very long neck." },
      { en: "zebra", ro: "zebră", emoji: "🦓", example: "The zebra has black and white stripes." },
      { en: "snake", ro: "șarpe", emoji: "🐍", example: "The snake moves without legs." },
    ],
  },
  {
    id: "sea-animals",
    label: "Sea Animals",
    emoji: "🐠",
    words: [
      { en: "shark", ro: "rechin", emoji: "🦈", example: "The shark has sharp teeth." },
      { en: "whale", ro: "balenă", emoji: "🐋", example: "A whale is the biggest animal." },
      { en: "dolphin", ro: "delfin", emoji: "🐬", example: "Dolphins are very clever." },
      { en: "octopus", ro: "caracatiță", emoji: "🐙", example: "An octopus has eight arms." },
      { en: "crab", ro: "crab", emoji: "🦀", example: "The crab walks sideways." },
      { en: "turtle", ro: "broască țestoasă", emoji: "🐢", example: "The turtle is very slow." },
      { en: "jellyfish", ro: "meduză", emoji: "🪼", example: "Do not touch the jellyfish!" },
      { en: "seal", ro: "focă", emoji: "🦭", example: "The seal swims very fast." },
    ],
  },
  {
    id: "farm-animals",
    label: "Farm Animals",
    emoji: "🐄",
    words: [
      { en: "cow", ro: "vacă", emoji: "🐄", example: "The cow gives us milk." },
      { en: "pig", ro: "porc", emoji: "🐷", example: "The pig loves the mud." },
      { en: "sheep", ro: "oaie", emoji: "🐑", example: "The sheep has soft wool." },
      { en: "goat", ro: "capră", emoji: "🐐", example: "The goat climbs the rocks." },
      { en: "chicken", ro: "găină", emoji: "🐔", example: "The chicken lays eggs." },
      { en: "rooster", ro: "cocoș", emoji: "🐓", example: "The rooster wakes us up." },
      { en: "bee", ro: "albină", emoji: "🐝", example: "The bee makes honey." },
      { en: "snail", ro: "melc", emoji: "🐌", example: "The snail carries its house." },
    ],
  },
  {
    id: "birds",
    label: "Birds",
    emoji: "🦜",
    words: [
      { en: "eagle", ro: "vultur", emoji: "🦅", example: "The eagle flies very high." },
      { en: "owl", ro: "bufniță", emoji: "🦉", example: "The owl sleeps during the day." },
      { en: "parrot", ro: "papagal", emoji: "🦜", example: "My parrot can say hello." },
      { en: "penguin", ro: "pinguin", emoji: "🐧", example: "Penguins live where it is cold." },
      { en: "swan", ro: "lebădă", emoji: "🦢", example: "The swan is white and elegant." },
      { en: "peacock", ro: "păun", emoji: "🦚", example: "The peacock has beautiful feathers." },
      { en: "flamingo", ro: "flamingo", emoji: "🦩", example: "The flamingo stands on one leg." },
      { en: "dove", ro: "porumbel", emoji: "🕊️", example: "The dove is a bird of peace." },
    ],
  },
  {
    id: "jobs",
    label: "Jobs",
    emoji: "👮",
    words: [
      { en: "doctor", ro: "doctor", emoji: "🧑‍⚕️", example: "The doctor helps sick people." },
      { en: "police officer", ro: "polițist", emoji: "👮", example: "The police officer keeps us safe." },
      { en: "firefighter", ro: "pompier", emoji: "🧑‍🚒", example: "The firefighter puts out fires." },
      { en: "cook", ro: "bucătar", emoji: "🧑‍🍳", example: "The cook makes delicious food." },
      { en: "farmer", ro: "fermier", emoji: "🧑‍🌾", example: "The farmer works in the fields." },
      { en: "pilot", ro: "pilot", emoji: "🧑‍✈️", example: "The pilot flies the plane." },
      { en: "artist", ro: "artist", emoji: "🧑‍🎨", example: "The artist paints beautiful pictures." },
      { en: "singer", ro: "cântăreț", emoji: "🧑‍🎤", example: "The singer has a lovely voice." },
    ],
  },
  {
    id: "sports",
    label: "Sports",
    emoji: "⚽",
    words: [
      { en: "football", ro: "fotbal", emoji: "⚽", example: "We play football after school." },
      { en: "basketball", ro: "baschet", emoji: "🏀", example: "He is tall, so he plays basketball." },
      { en: "tennis", ro: "tenis", emoji: "🎾", example: "Tennis is played with a racket." },
      { en: "volleyball", ro: "volei", emoji: "🏐", example: "We play volleyball on the beach." },
      { en: "cycling", ro: "ciclism", emoji: "🚴", example: "Cycling is good exercise." },
      { en: "skiing", ro: "schi", emoji: "⛷️", example: "We go skiing in the mountains." },
      { en: "boxing", ro: "box", emoji: "🥊", example: "Boxing needs strong arms." },
      { en: "skating", ro: "patinaj", emoji: "⛸️", example: "Skating on ice is fun." },
    ],
  },
  {
    id: "music",
    label: "Music",
    emoji: "🎸",
    words: [
      { en: "guitar", ro: "chitară", emoji: "🎸", example: "My brother plays the guitar." },
      { en: "piano", ro: "pian", emoji: "🎹", example: "She practices the piano every day." },
      { en: "violin", ro: "vioară", emoji: "🎻", example: "The violin has four strings." },
      { en: "trumpet", ro: "trompetă", emoji: "🎺", example: "The trumpet is very loud." },
      { en: "saxophone", ro: "saxofon", emoji: "🎷", example: "He plays jazz on the saxophone." },
      { en: "accordion", ro: "acordeon", emoji: "🪗", example: "Grandpa plays the accordion." },
      { en: "banjo", ro: "banjo", emoji: "🪕", example: "The banjo sounds happy." },
      { en: "maracas", ro: "maracas", emoji: "🪇", example: "Shake the maracas to the music!" },
    ],
  },
  {
    id: "nature",
    label: "Nature",
    emoji: "🌳",
    words: [
      { en: "tree", ro: "copac", emoji: "🌳", example: "The tree gives us shade." },
      { en: "flower", ro: "floare", emoji: "🌸", example: "This flower smells wonderful." },
      { en: "leaf", ro: "frunză", emoji: "🍃", example: "The leaf fell from the tree." },
      { en: "mountain", ro: "munte", emoji: "⛰️", example: "The mountain is very high." },
      { en: "volcano", ro: "vulcan", emoji: "🌋", example: "The volcano is sleeping now." },
      { en: "desert", ro: "deșert", emoji: "🏜️", example: "There is little water in the desert." },
      { en: "forest", ro: "pădure", emoji: "🌲", example: "Many animals live in the forest." },
      { en: "island", ro: "insulă", emoji: "🏝️", example: "The island is surrounded by sea." },
    ],
  },
  {
    id: "space",
    label: "Space",
    emoji: "🚀",
    words: [
      { en: "moon", ro: "lună", emoji: "🌙", example: "The moon shines at night." },
      { en: "star", ro: "stea", emoji: "⭐", example: "I can see one bright star." },
      { en: "rocket", ro: "rachetă", emoji: "🚀", example: "The rocket flies to space." },
      { en: "planet", ro: "planetă", emoji: "🪐", example: "Saturn is a planet with rings." },
      { en: "astronaut", ro: "astronaut", emoji: "🧑‍🚀", example: "The astronaut floats in space." },
      { en: "earth", ro: "Pământ", emoji: "🌍", example: "We all live on Earth." },
      { en: "comet", ro: "cometă", emoji: "☄️", example: "The comet has a long tail." },
      { en: "telescope", ro: "telescop", emoji: "🔭", example: "We watch stars with a telescope." },
    ],
  },
  {
    id: "desserts",
    label: "Desserts",
    emoji: "🍰",
    words: [
      { en: "cake", ro: "tort", emoji: "🍰", example: "We eat cake on birthdays." },
      { en: "ice cream", ro: "înghețată", emoji: "🍦", example: "Ice cream is cold and sweet." },
      { en: "chocolate", ro: "ciocolată", emoji: "🍫", example: "I love dark chocolate." },
      { en: "sweets", ro: "bomboane", emoji: "🍬", example: "Too many sweets are bad for your teeth." },
      { en: "lollipop", ro: "acadea", emoji: "🍭", example: "The lollipop is on a stick." },
      { en: "donut", ro: "gogoașă", emoji: "🍩", example: "The donut has a hole." },
      { en: "cupcake", ro: "brioșă", emoji: "🧁", example: "She baked a cupcake for me." },
      { en: "pie", ro: "plăcintă", emoji: "🥧", example: "Grandma makes apple pie." },
    ],
  },
  {
    id: "kitchen-items",
    label: "In the Kitchen",
    emoji: "🍴",
    words: [
      { en: "fork", ro: "furculiță", emoji: "🍴", example: "I eat with a fork." },
      { en: "spoon", ro: "lingură", emoji: "🥄", example: "Use a spoon for the soup." },
      { en: "knife", ro: "cuțit", emoji: "🔪", example: "The knife is very sharp." },
      { en: "pot", ro: "oală", emoji: "🍲", example: "The soup is in the pot." },
      { en: "pan", ro: "tigaie", emoji: "🍳", example: "Mum fries eggs in the pan." },
      { en: "kettle", ro: "ceainic", emoji: "🫖", example: "The kettle is full of hot water." },
      { en: "bowl", ro: "bol", emoji: "🥣", example: "I eat cereal from a bowl." },
      { en: "cup", ro: "cană", emoji: "🥤", example: "Can I have a cup of water?" },
    ],
  },
  {
    id: "bathroom",
    label: "Bathroom",
    emoji: "🛁",
    words: [
      { en: "soap", ro: "săpun", emoji: "🧼", example: "Wash your hands with soap." },
      { en: "toothbrush", ro: "periuță de dinți", emoji: "🪥", example: "I use my toothbrush every morning." },
      { en: "shower", ro: "duș", emoji: "🚿", example: "I take a shower before bed." },
      { en: "toilet", ro: "toaletă", emoji: "🚽", example: "Please flush the toilet." },
      { en: "bathtub", ro: "cadă", emoji: "🛁", example: "The baby plays in the bathtub." },
      { en: "mirror", ro: "oglindă", emoji: "🪞", example: "I look in the mirror." },
      { en: "sponge", ro: "burete", emoji: "🧽", example: "Clean the table with a sponge." },
      { en: "toilet paper", ro: "hârtie igienică", emoji: "🧻", example: "We need more toilet paper." },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    emoji: "🔨",
    words: [
      { en: "hammer", ro: "ciocan", emoji: "🔨", example: "Dad hits the nail with a hammer." },
      { en: "screwdriver", ro: "șurubelniță", emoji: "🪛", example: "I need a screwdriver for this." },
      { en: "wrench", ro: "cheie fixă", emoji: "🔧", example: "The wrench turns the bolt." },
      { en: "saw", ro: "ferăstrău", emoji: "🪚", example: "He cuts the wood with a saw." },
      { en: "ladder", ro: "scară", emoji: "🪜", example: "Climb the ladder carefully." },
      { en: "toolbox", ro: "trusă de scule", emoji: "🧰", example: "All the tools are in the toolbox." },
      { en: "bolt", ro: "bulon", emoji: "🔩", example: "This bolt is too small." },
      { en: "magnet", ro: "magnet", emoji: "🧲", example: "The magnet picks up metal." },
    ],
  },
  {
    id: "electronics",
    label: "Electronics",
    emoji: "📱",
    words: [
      { en: "phone", ro: "telefon", emoji: "📱", example: "My phone is ringing." },
      { en: "computer", ro: "calculator", emoji: "💻", example: "I do my homework on the computer." },
      { en: "television", ro: "televizor", emoji: "📺", example: "We watch films on television." },
      { en: "camera", ro: "aparat foto", emoji: "📷", example: "She takes photos with her camera." },
      { en: "headphones", ro: "căști", emoji: "🎧", example: "I listen to music with headphones." },
      { en: "keyboard", ro: "tastatură", emoji: "⌨️", example: "I type on the keyboard." },
      { en: "printer", ro: "imprimantă", emoji: "🖨️", example: "The printer makes copies." },
      { en: "battery", ro: "baterie", emoji: "🔋", example: "The battery is almost empty." },
    ],
  },
  {
    id: "places",
    label: "Places in Town",
    emoji: "🏥",
    words: [
      { en: "hospital", ro: "spital", emoji: "🏥", example: "The doctor works at the hospital." },
      { en: "church", ro: "biserică", emoji: "⛪", example: "The church has a tall tower." },
      { en: "castle", ro: "castel", emoji: "🏰", example: "The old castle is on the hill." },
      { en: "bank", ro: "bancă", emoji: "🏦", example: "Mum gets money from the bank." },
      { en: "hotel", ro: "hotel", emoji: "🏨", example: "We sleep at a hotel on holiday." },
      { en: "factory", ro: "fabrică", emoji: "🏭", example: "The factory makes cars." },
      { en: "shop", ro: "magazin", emoji: "🏪", example: "I buy bread at the shop." },
      { en: "stadium", ro: "stadion", emoji: "🏟️", example: "The stadium is full of people." },
    ],
  },
  {
    id: "more-vehicles",
    label: "More Vehicles",
    emoji: "🚑",
    words: [
      { en: "ambulance", ro: "ambulanță", emoji: "🚑", example: "The ambulance takes people to hospital." },
      { en: "fire truck", ro: "mașină de pompieri", emoji: "🚒", example: "The fire truck is bright red." },
      { en: "police car", ro: "mașină de poliție", emoji: "🚓", example: "The police car has blue lights." },
      { en: "helicopter", ro: "elicopter", emoji: "🚁", example: "The helicopter flies over the city." },
      { en: "tractor", ro: "tractor", emoji: "🚜", example: "The farmer drives a tractor." },
      { en: "motorcycle", ro: "motocicletă", emoji: "🏍️", example: "A motorcycle is fast and loud." },
      { en: "scooter", ro: "trotinetă", emoji: "🛴", example: "I ride my scooter to the park." },
      { en: "ship", ro: "navă", emoji: "🚢", example: "The big ship crosses the ocean." },
    ],
  },
  {
    id: "time",
    label: "Time",
    emoji: "⏰",
    words: [
      { en: "watch", ro: "ceas de mână", emoji: "⌚", example: "My watch shows the time." },
      { en: "calendar", ro: "calendar", emoji: "📅", example: "Mark the date on the calendar." },
      { en: "hourglass", ro: "clepsidră", emoji: "⏳", example: "The sand falls in the hourglass." },
      { en: "alarm clock", ro: "ceas deșteptător", emoji: "⏰", example: "My alarm clock rings at seven." },
      { en: "sunrise", ro: "răsărit", emoji: "🌅", example: "We watched the sunrise together." },
      { en: "sunset", ro: "apus", emoji: "🌇", example: "The sunset is orange and pink." },
      { en: "night", ro: "noapte", emoji: "🌃", example: "The city is quiet at night." },
      { en: "stopwatch", ro: "cronometru", emoji: "⏱️", example: "The coach uses a stopwatch." },
    ],
  },
  {
    id: "shapes",
    label: "Shapes",
    emoji: "🔷",
    words: [
      { en: "circle", ro: "cerc", emoji: "⭕", example: "Draw a big circle." },
      { en: "triangle", ro: "triunghi", emoji: "🔺", example: "A triangle has three sides." },
      { en: "heart", ro: "inimă", emoji: "❤️", example: "I drew a red heart." },
      { en: "diamond", ro: "romb", emoji: "🔷", example: "The kite has a diamond shape." },
      { en: "cross", ro: "cruce", emoji: "❌", example: "Put a cross next to the wrong answer." },
      { en: "arrow", ro: "săgeată", emoji: "➡️", example: "The arrow points to the door." },
      { en: "tick", ro: "bifă", emoji: "✅", example: "A tick means it is correct." },
      { en: "spiral", ro: "spirală", emoji: "🌀", example: "The snail's shell is a spiral." },
    ],
  },
  {
    id: "seasons",
    label: "Seasons & Sky",
    emoji: "🍂",
    words: [
      { en: "spring", ro: "primăvară", emoji: "🌷", example: "Flowers grow in spring." },
      { en: "autumn", ro: "toamnă", emoji: "🍂", example: "In autumn the leaves turn brown." },
      { en: "winter", ro: "iarnă", emoji: "⛄", example: "We build snowmen in winter." },
      { en: "rainbow", ro: "curcubeu", emoji: "🌈", example: "A rainbow has many colours." },
      { en: "fog", ro: "ceață", emoji: "🌫️", example: "The fog is thick this morning." },
      { en: "tornado", ro: "tornadă", emoji: "🌪️", example: "A tornado is very dangerous." },
      { en: "lightning", ro: "fulger", emoji: "⚡", example: "Lightning lit up the whole sky." },
      { en: "umbrella", ro: "umbrelă", emoji: "☂️", example: "Take an umbrella, it will rain." },
    ],
  },
  {
    id: "party",
    label: "Party",
    emoji: "🎉",
    words: [
      { en: "gift", ro: "cadou", emoji: "🎁", example: "I got a gift for my birthday." },
      { en: "fireworks", ro: "artificii", emoji: "🎆", example: "The fireworks are beautiful." },
      { en: "confetti", ro: "confetti", emoji: "🎊", example: "Confetti fell from the ceiling." },
      { en: "ribbon", ro: "panglică", emoji: "🎀", example: "The box has a pink ribbon." },
      { en: "candle", ro: "lumânare", emoji: "🕯️", example: "Blow out the candle and make a wish." },
      { en: "crown", ro: "coroană", emoji: "👑", example: "The king wears a golden crown." },
      { en: "mask", ro: "mască", emoji: "🎭", example: "I wear a mask at the party." },
      { en: "party popper", ro: "pocnitoare", emoji: "🎉", example: "The party popper made a loud bang." },
    ],
  },
  {
    id: "accessories",
    label: "Accessories",
    emoji: "👜",
    words: [
      { en: "bag", ro: "geantă", emoji: "👜", example: "Mum carries a brown bag." },
      { en: "glasses", ro: "ochelari", emoji: "👓", example: "I wear glasses to read." },
      { en: "sunglasses", ro: "ochelari de soare", emoji: "🕶️", example: "Sunglasses protect my eyes." },
      { en: "ring", ro: "inel", emoji: "💍", example: "The ring is made of gold." },
      { en: "necklace", ro: "colier", emoji: "📿", example: "She wears a pretty necklace." },
      { en: "boots", ro: "cizme", emoji: "👢", example: "My boots keep my feet dry." },
      { en: "sandals", ro: "sandale", emoji: "👡", example: "I wear sandals in summer." },
      { en: "purse", ro: "portofel", emoji: "👛", example: "The money is in my purse." },
    ],
  },
  {
    id: "stationery",
    label: "Stationery",
    emoji: "📓",
    words: [
      { en: "notebook", ro: "caiet", emoji: "📓", example: "I write notes in my notebook." },
      { en: "folder", ro: "dosar", emoji: "📁", example: "Keep the papers in a folder." },
      { en: "paperclip", ro: "agrafă", emoji: "📎", example: "Use a paperclip to hold the pages." },
      { en: "abacus", ro: "numărătoare", emoji: "🧮", example: "We count with an abacus." },
      { en: "globe", ro: "glob pământesc", emoji: "🌐", example: "I found Romania on the globe." },
      { en: "map", ro: "hartă", emoji: "🗺️", example: "We look at the map to find the way." },
      { en: "magnifying glass", ro: "lupă", emoji: "🔍", example: "I look at the ant with a magnifying glass." },
      { en: "bookmark", ro: "semn de carte", emoji: "🔖", example: "I use a bookmark to save my page." },
    ],
  },
  {
    id: "breakfast",
    label: "Breakfast",
    emoji: "🥐",
    words: [
      { en: "croissant", ro: "croasant", emoji: "🥐", example: "I eat a croissant for breakfast." },
      { en: "pancakes", ro: "clătite", emoji: "🥞", example: "Mum makes pancakes on Sunday." },
      { en: "waffle", ro: "gofră", emoji: "🧇", example: "The waffle is crispy and warm." },
      { en: "bagel", ro: "covrig rotund", emoji: "🥯", example: "He eats a bagel with cheese." },
      { en: "pretzel", ro: "covrig", emoji: "🥨", example: "The pretzel is very salty." },
      { en: "honey", ro: "miere", emoji: "🍯", example: "I put honey on my bread." },
      { en: "butter", ro: "unt", emoji: "🧈", example: "Spread the butter on the toast." },
      { en: "baguette", ro: "baghetă", emoji: "🥖", example: "The baguette is long and fresh." },
    ],
  },
  {
    id: "fast-food",
    label: "Fast Food",
    emoji: "🍔",
    words: [
      { en: "hamburger", ro: "hamburger", emoji: "🍔", example: "I ordered a big hamburger." },
      { en: "pizza", ro: "pizza", emoji: "🍕", example: "We share a pizza on Friday." },
      { en: "hot dog", ro: "hot dog", emoji: "🌭", example: "The hot dog has mustard on it." },
      { en: "chips", ro: "cartofi prăjiți", emoji: "🍟", example: "The chips are hot and salty." },
      { en: "sandwich", ro: "sandviș", emoji: "🥪", example: "I take a sandwich to school." },
      { en: "taco", ro: "taco", emoji: "🌮", example: "This taco is a little spicy." },
      { en: "burrito", ro: "burrito", emoji: "🌯", example: "The burrito is very big." },
      { en: "popcorn", ro: "floricele", emoji: "🍿", example: "We eat popcorn at the cinema." },
    ],
  },
  {
    id: "world-food",
    label: "Food from the World",
    emoji: "🍜",
    words: [
      { en: "noodles", ro: "tăiței", emoji: "🍜", example: "The noodles are in hot soup." },
      { en: "sushi", ro: "sushi", emoji: "🍣", example: "Sushi is made with rice and fish." },
      { en: "rice", ro: "orez", emoji: "🍚", example: "We eat rice with vegetables." },
      { en: "dumpling", ro: "colțunaș", emoji: "🥟", example: "The dumpling is filled with meat." },
      { en: "curry", ro: "curry", emoji: "🍛", example: "This curry is very spicy." },
      { en: "shrimp", ro: "creveți", emoji: "🍤", example: "The shrimp comes from the sea." },
      { en: "chopsticks", ro: "bețișoare", emoji: "🥢", example: "I eat noodles with chopsticks." },
      { en: "fortune cookie", ro: "prăjitură cu răvaș", emoji: "🥠", example: "There is a message in the fortune cookie." },
    ],
  },
  {
    id: "more-body",
    label: "More Body",
    emoji: "🦷",
    words: [
      { en: "tooth", ro: "dinte", emoji: "🦷", example: "I brush every tooth." },
      { en: "tongue", ro: "limbă", emoji: "👅", example: "Do not stick out your tongue!" },
      { en: "arm", ro: "braț", emoji: "💪", example: "My arm is strong." },
      { en: "brain", ro: "creier", emoji: "🧠", example: "Your brain helps you think." },
      { en: "bone", ro: "os", emoji: "🦴", example: "The dog buried a bone." },
      { en: "lungs", ro: "plămâni", emoji: "🫁", example: "We breathe with our lungs." },
      { en: "thumb", ro: "degetul mare", emoji: "👍", example: "I show my thumb when I agree." },
      { en: "footprint", ro: "urmă de pas", emoji: "👣", example: "There is a footprint in the sand." },
    ],
  },
  {
    id: "more-feelings",
    label: "More Feelings",
    emoji: "😍",
    words: [
      { en: "shy", ro: "timid", emoji: "😳", example: "He feels shy in front of the class." },
      { en: "silly", ro: "caraghios", emoji: "🤪", example: "My brother makes silly faces." },
      { en: "worried", ro: "îngrijorat", emoji: "😟", example: "She is worried about the test." },
      { en: "sick", ro: "bolnav", emoji: "🤒", example: "I am at home today because I am sick." },
      { en: "cool", ro: "relaxat", emoji: "😎", example: "He looks very cool in those glasses." },
      { en: "love", ro: "iubire", emoji: "😍", example: "I love my dog so much." },
      { en: "laughing", ro: "râzând", emoji: "😂", example: "We were laughing all evening." },
      { en: "crying", ro: "plângând", emoji: "😭", example: "The baby is crying for milk." },
    ],
  },
  {
    id: "active-sports",
    label: "Active Sports",
    emoji: "🏄",
    words: [
      { en: "climbing", ro: "cățărare", emoji: "🧗", example: "Climbing needs strong hands." },
      { en: "surfing", ro: "surf", emoji: "🏄", example: "Surfing on big waves is hard." },
      { en: "diving", ro: "scufundări", emoji: "🤿", example: "Diving lets you see the fish." },
      { en: "weightlifting", ro: "haltere", emoji: "🏋️", example: "Weightlifting makes you strong." },
      { en: "rowing", ro: "canotaj", emoji: "🚣", example: "Rowing is a team sport." },
      { en: "golf", ro: "golf", emoji: "🏌️", example: "Golf is played on green fields." },
      { en: "horse riding", ro: "călărie", emoji: "🏇", example: "Horse riding is my favourite sport." },
      { en: "archery", ro: "tir cu arcul", emoji: "🏹", example: "Archery needs a steady hand." },
    ],
  },
  {
    id: "fantasy",
    label: "Fantasy",
    emoji: "🐉",
    words: [
      { en: "dragon", ro: "dragon", emoji: "🐉", example: "The dragon breathes fire." },
      { en: "unicorn", ro: "unicorn", emoji: "🦄", example: "The unicorn has one horn." },
      { en: "fairy", ro: "zână", emoji: "🧚", example: "The fairy has tiny wings." },
      { en: "wizard", ro: "vrăjitor", emoji: "🧙", example: "The wizard has a magic hat." },
      { en: "ghost", ro: "fantomă", emoji: "👻", example: "The ghost says boo!" },
      { en: "alien", ro: "extraterestru", emoji: "👽", example: "The alien came from another planet." },
      { en: "robot", ro: "robot", emoji: "🤖", example: "The robot can walk and talk." },
      { en: "mermaid", ro: "sirenă", emoji: "🧜", example: "The mermaid lives under the sea." },
    ],
  },
  {
    id: "garden",
    label: "Garden",
    emoji: "🌻",
    words: [
      { en: "sunflower", ro: "floarea-soarelui", emoji: "🌻", example: "The sunflower looks at the sun." },
      { en: "rose", ro: "trandafir", emoji: "🌹", example: "The rose smells lovely." },
      { en: "cactus", ro: "cactus", emoji: "🌵", example: "Do not touch the cactus!" },
      { en: "mushroom", ro: "ciupercă", emoji: "🍄", example: "The mushroom grows in the forest." },
      { en: "seedling", ro: "răsad", emoji: "🌱", example: "The seedling is still very small." },
      { en: "herb", ro: "plantă aromatică", emoji: "🌿", example: "This herb smells like mint." },
      { en: "clover", ro: "trifoi", emoji: "🍀", example: "A four leaf clover brings luck." },
      { en: "blossom", ro: "floare de pom", emoji: "🌼", example: "The tree is full of blossom." },
    ],
  },
  {
    id: "money",
    label: "Money & Shopping",
    emoji: "💰",
    words: [
      { en: "money", ro: "bani", emoji: "💰", example: "I save my money in a box." },
      { en: "coin", ro: "monedă", emoji: "🪙", example: "The coin is small and round." },
      { en: "credit card", ro: "card bancar", emoji: "💳", example: "Dad pays with a credit card." },
      { en: "receipt", ro: "bon", emoji: "🧾", example: "Keep the receipt from the shop." },
      { en: "shopping cart", ro: "cărucior", emoji: "🛒", example: "The shopping cart is full." },
      { en: "price tag", ro: "etichetă de preț", emoji: "🏷️", example: "Look at the price tag first." },
      { en: "gem", ro: "piatră prețioasă", emoji: "💎", example: "The gem shines in the light." },
      { en: "banknote", ro: "bancnotă", emoji: "💵", example: "He gave me a banknote." },
    ],
  },
  {
    id: "medical",
    label: "At the Doctor",
    emoji: "💊",
    words: [
      { en: "pill", ro: "pastilă", emoji: "💊", example: "Take one pill after lunch." },
      { en: "syringe", ro: "seringă", emoji: "💉", example: "The nurse holds a syringe." },
      { en: "thermometer", ro: "termometru", emoji: "🌡️", example: "The thermometer shows my temperature." },
      { en: "bandage", ro: "bandaj", emoji: "🩹", example: "Put a bandage on the cut." },
      { en: "stethoscope", ro: "stetoscop", emoji: "🩺", example: "The doctor uses a stethoscope." },
      { en: "crutch", ro: "cârjă", emoji: "🩼", example: "He walks with a crutch." },
      { en: "wheelchair", ro: "scaun cu rotile", emoji: "🦽", example: "The wheelchair helps him move." },
      { en: "x-ray", ro: "radiografie", emoji: "🩻", example: "The x-ray shows the broken bone." },
    ],
  },
  {
    id: "camping",
    label: "Camping",
    emoji: "⛺",
    words: [
      { en: "tent", ro: "cort", emoji: "⛺", example: "We sleep in a tent." },
      { en: "campfire", ro: "foc de tabără", emoji: "🔥", example: "We sing around the campfire." },
      { en: "compass", ro: "busolă", emoji: "🧭", example: "The compass shows the north." },
      { en: "torch", ro: "lanternă", emoji: "🔦", example: "Take a torch for the night." },
      { en: "rope", ro: "frânghie", emoji: "🪢", example: "Tie the rope tightly." },
      { en: "axe", ro: "topor", emoji: "🪓", example: "He cuts wood with an axe." },
      { en: "canoe", ro: "canoe", emoji: "🛶", example: "We paddle the canoe on the lake." },
      { en: "fishing", ro: "pescuit", emoji: "🎣", example: "Fishing needs a lot of patience." },
    ],
  },
  {
    id: "insects",
    label: "Insects",
    emoji: "🐛",
    words: [
      { en: "butterfly", ro: "fluture", emoji: "🦋", example: "The butterfly has colourful wings." },
      { en: "ant", ro: "furnică", emoji: "🐜", example: "The ant carries a big leaf." },
      { en: "spider", ro: "păianjen", emoji: "🕷️", example: "The spider makes a web." },
      { en: "ladybug", ro: "buburuză", emoji: "🐞", example: "The ladybug has black spots." },
      { en: "worm", ro: "vierme", emoji: "🪱", example: "The worm lives in the ground." },
      { en: "mosquito", ro: "țânțar", emoji: "🦟", example: "The mosquito bit my arm." },
      { en: "cricket", ro: "greier", emoji: "🦗", example: "The cricket sings at night." },
      { en: "beetle", ro: "gândac", emoji: "🪲", example: "The beetle has a hard shell." },
    ],
  },
];

export function getLesson(lessonId) {
  return LESSONS.find((l) => l.id === lessonId) || null;
}

// Intermediate tier — simple-sentence-level content, not single words. Each
// sentence is authored once (en, ro, emoji, blankWord, blankSentence,
// distractorWords) and all 3 exercise types (fill-blank, unscramble,
// picture-sentence) derive their options from that one record — see
// buildSentenceExerciseQueue below.
export const SENTENCE_LESSONS = [
  {
    id: "animals",
    label: "Animals",
    emoji: "🦁",
    sentences: [
      { en: "The dog runs in the park.", ro: "Câinele aleargă în parc.", emoji: "🐕",
        blankWord: "runs", blankSentence: "The dog ____ in the park.",
        distractorWords: ["flies", "reads", "cooks"] },
      { en: "The cat sleeps on the sofa.", ro: "Pisica doarme pe canapea.", emoji: "🐱",
        blankWord: "sleeps", blankSentence: "The cat ____ on the sofa.",
        distractorWords: ["reads", "drives", "cooks"] },
      { en: "Birds fly in the sky.", ro: "Păsările zboară pe cer.", emoji: "🐦",
        blankWord: "fly", blankSentence: "Birds ____ in the sky.",
        distractorWords: ["walk", "swim", "sing"] },
      { en: "Fish swim in the water.", ro: "Peștii înoată în apă.", emoji: "🐟",
        blankWord: "swim", blankSentence: "Fish ____ in the water.",
        distractorWords: ["fly", "run", "jump"] },
      { en: "The rabbit eats a carrot.", ro: "Iepurele mănâncă un morcov.", emoji: "🐰",
        blankWord: "eats", blankSentence: "The rabbit ____ a carrot.",
        distractorWords: ["drinks", "reads", "drives"] },
      { en: "The horse jumps over the fence.", ro: "Calul sare peste gard.", emoji: "🐴",
        blankWord: "jumps", blankSentence: "The horse ____ over the fence.",
        distractorWords: ["reads", "cooks", "sings"] },
      { en: "The duck swims in the pond.", ro: "Rața înoată în iaz.", emoji: "🦆",
        blankWord: "swims", blankSentence: "The duck ____ in the pond.",
        distractorWords: ["reads", "drives", "cooks"] },
      { en: "The frog jumps into the water.", ro: "Broasca sare în apă.", emoji: "🐸",
        blankWord: "jumps", blankSentence: "The frog ____ into the water.",
        distractorWords: ["reads", "sings", "cooks"] },
    ],
  },
  {
    id: "family",
    label: "Family",
    emoji: "🏡",
    sentences: [
      { en: "My mother cooks dinner every day.", ro: "Mama mea gătește cina în fiecare zi.", emoji: "👩",
        blankWord: "cooks", blankSentence: "My mother ____ dinner every day.",
        distractorWords: ["drives", "sleeps", "drinks"] },
      { en: "My father drives to work.", ro: "Tatăl meu conduce la muncă.", emoji: "👨",
        blankWord: "drives", blankSentence: "My father ____ to work.",
        distractorWords: ["reads", "eats", "sleeps"] },
      { en: "My sister reads books every night.", ro: "Sora mea citește cărți în fiecare seară.", emoji: "👧",
        blankWord: "reads", blankSentence: "My sister ____ books every night.",
        distractorWords: ["eats", "drives", "sleeps"] },
      { en: "My brother plays football on weekends.", ro: "Fratele meu joacă fotbal în weekend.", emoji: "👦",
        blankWord: "plays", blankSentence: "My brother ____ football on weekends.",
        distractorWords: ["reads", "eats", "drives"] },
      { en: "My grandmother tells nice stories.", ro: "Bunica mea spune povești frumoase.", emoji: "👵",
        blankWord: "tells", blankSentence: "My grandmother ____ nice stories.",
        distractorWords: ["eats", "drives", "drinks"] },
      { en: "My grandfather works in the garden.", ro: "Bunicul meu lucrează în grădină.", emoji: "👴",
        blankWord: "works", blankSentence: "My grandfather ____ in the garden.",
        distractorWords: ["swims", "drives", "flies"] },
      { en: "The baby sleeps in the crib.", ro: "Bebelușul doarme în pătuț.", emoji: "👶",
        blankWord: "sleeps", blankSentence: "The baby ____ in the crib.",
        distractorWords: ["drives", "reads", "cooks"] },
      { en: "Our family eats dinner together.", ro: "Familia noastră mănâncă cina împreună.", emoji: "👨‍👩‍👧‍👦",
        blankWord: "eats", blankSentence: "Our family ____ dinner together.",
        distractorWords: ["drives", "reads", "sleeps"] },
    ],
  },
  {
    id: "daily-routines",
    label: "Daily Routines",
    emoji: "⏰",
    sentences: [
      { en: "I wake up at seven.", ro: "Mă trezesc la șapte.", emoji: "⏰",
        blankWord: "wake", blankSentence: "I ____ up at seven.",
        distractorWords: ["stay", "sit", "look"] },
      { en: "She brushes her teeth.", ro: "Ea se spală pe dinți.", emoji: "🪥",
        blankWord: "brushes", blankSentence: "She ____ her teeth.",
        distractorWords: ["opens", "reads", "drinks"] },
      { en: "We eat breakfast together.", ro: "Mâncăm micul dejun împreună.", emoji: "🍳",
        blankWord: "eat", blankSentence: "We ____ breakfast together.",
        distractorWords: ["make", "buy", "want"] },
      { en: "He goes to school by bus.", ro: "El merge la școală cu autobuzul.", emoji: "🚌",
        blankWord: "goes", blankSentence: "He ____ to school by bus.",
        distractorWords: ["eats", "reads", "sleeps"] },
      { en: "I do my homework after school.", ro: "Îmi fac tema după școală.", emoji: "📚",
        blankWord: "do", blankSentence: "I ____ my homework after school.",
        distractorWords: ["make", "have", "take"] },
      { en: "They play outside in the evening.", ro: "Ei se joacă afară seara.", emoji: "🌆",
        blankWord: "play", blankSentence: "They ____ outside in the evening.",
        distractorWords: ["stay", "walk", "run"] },
      { en: "She takes a bath before bed.", ro: "Ea face baie înainte de culcare.", emoji: "🛁",
        blankWord: "takes", blankSentence: "She ____ a bath before bed.",
        distractorWords: ["makes", "does", "says"] },
      { en: "I go to sleep at nine.", ro: "Mă duc la culcare la nouă.", emoji: "🌙",
        blankWord: "go", blankSentence: "I ____ to sleep at nine.",
        distractorWords: ["fall", "am", "get"] },
    ],
  },
  {
    id: "school",
    label: "School",
    emoji: "✏️",
    sentences: [
      { en: "I read a book in class.", ro: "Citesc o carte în clasă.", emoji: "📖",
        blankWord: "read", blankSentence: "I ____ a book in class.",
        distractorWords: ["write", "draw", "buy"] },
      { en: "She writes her name on the paper.", ro: "Ea își scrie numele pe hârtie.", emoji: "✏️",
        blankWord: "writes", blankSentence: "She ____ her name on the paper.",
        distractorWords: ["eats", "drinks", "sleeps"] },
      { en: "The teacher explains the lesson.", ro: "Profesoara explică lecția.", emoji: "🍎",
        blankWord: "explains", blankSentence: "The teacher ____ the lesson.",
        distractorWords: ["eats", "drinks", "sleeps"] },
      { en: "We sit at our desks.", ro: "Ne așezăm la bănci.", emoji: "🪑",
        blankWord: "sit", blankSentence: "We ____ at our desks.",
        distractorWords: ["stand", "jump", "run"] },
      { en: "I carry my backpack to school.", ro: "Îmi car ghiozdanul la școală.", emoji: "🎒",
        blankWord: "carry", blankSentence: "I ____ my backpack to school.",
        distractorWords: ["forget", "lose", "open"] },
      { en: "Our classroom has big windows.", ro: "Clasa noastră are ferestre mari.", emoji: "🏫",
        blankWord: "has", blankSentence: "Our classroom ____ big windows.",
        distractorWords: ["eats", "runs", "sings"] },
      { en: "My friend helps me with maths.", ro: "Prietenul meu mă ajută la matematică.", emoji: "🧑‍🤝‍🧑",
        blankWord: "helps", blankSentence: "My friend ____ me with maths.",
        distractorWords: ["eats", "sleeps", "drinks"] },
      { en: "I finish my homework at home.", ro: "Îmi termin tema acasă.", emoji: "📝",
        blankWord: "finish", blankSentence: "I ____ my homework at home.",
        distractorWords: ["start", "forget", "lose"] },
    ],
  },
  {
    id: "food",
    label: "Food",
    emoji: "🍕",
    sentences: [
      { en: "I eat an apple every morning.", ro: "Mănânc un măr în fiecare dimineață.", emoji: "🍎",
        blankWord: "eat", blankSentence: "I ____ an apple every morning.",
        distractorWords: ["drink", "buy", "cook"] },
      { en: "She likes bananas a lot.", ro: "Ei îi plac foarte mult bananele.", emoji: "🍌",
        blankWord: "likes", blankSentence: "She ____ bananas a lot.",
        distractorWords: ["drives", "reads", "sleeps"] },
      { en: "We drink milk at breakfast.", ro: "Bem lapte la micul dejun.", emoji: "🥛",
        blankWord: "drink", blankSentence: "We ____ milk at breakfast.",
        distractorWords: ["eat", "buy", "pour"] },
      { en: "My mother bakes bread on Sundays.", ro: "Mama mea coace pâine duminica.", emoji: "🍞",
        blankWord: "bakes", blankSentence: "My mother ____ bread on Sundays.",
        distractorWords: ["drinks", "drives", "reads"] },
      { en: "I want a biscuit, please.", ro: "Vreau un biscuit, te rog.", emoji: "🍪",
        blankWord: "want", blankSentence: "I ____ a biscuit, please.",
        distractorWords: ["make", "hide", "throw"] },
      { en: "He cooks eggs for dinner.", ro: "El gătește ouă la cină.", emoji: "🥚",
        blankWord: "cooks", blankSentence: "He ____ eggs for dinner.",
        distractorWords: ["drinks", "reads", "drives"] },
      { en: "We share cheese on the sandwich.", ro: "Împărțim brânză pe sandviș.", emoji: "🧀",
        blankWord: "share", blankSentence: "We ____ cheese on the sandwich.",
        distractorWords: ["buy", "cut", "find"] },
      { en: "I drink water when I'm thirsty.", ro: "Beau apă când mi-e sete.", emoji: "💧",
        blankWord: "drink", blankSentence: "I ____ water when I'm thirsty.",
        distractorWords: ["eat", "pour", "buy"] },
    ],
  },
  {
    id: "weather",
    label: "Weather",
    emoji: "🌈",
    sentences: [
      { en: "The sun shines in the summer.", ro: "Soarele strălucește vara.", emoji: "☀️",
        blankWord: "shines", blankSentence: "The sun ____ in the summer.",
        distractorWords: ["falls", "snows", "rains"] },
      { en: "It rains a lot in April.", ro: "Plouă mult în aprilie.", emoji: "🌧️",
        blankWord: "rains", blankSentence: "It ____ a lot in April.",
        distractorWords: ["shines", "falls", "melts"] },
      { en: "Snow falls in winter.", ro: "Zăpada cade iarna.", emoji: "❄️",
        blankWord: "falls", blankSentence: "Snow ____ in winter.",
        distractorWords: ["shines", "rains", "swims"] },
      { en: "The wind blows through the trees.", ro: "Vântul suflă printre copaci.", emoji: "💨",
        blankWord: "blows", blankSentence: "The wind ____ through the trees.",
        distractorWords: ["falls", "shines", "melts"] },
      { en: "Clouds cover the sky today.", ro: "Norii acoperă cerul azi.", emoji: "☁️",
        blankWord: "cover", blankSentence: "Clouds ____ the sky today.",
        distractorWords: ["open", "clean", "paint"] },
      { en: "I feel hot in the summer.", ro: "Mi-e cald vara.", emoji: "🥵",
        blankWord: "feel", blankSentence: "I ____ hot in the summer.",
        distractorWords: ["see", "eat", "go"] },
      { en: "We feel cold in winter.", ro: "Ne e frig iarna.", emoji: "🥶",
        blankWord: "feel", blankSentence: "We ____ cold in winter.",
        distractorWords: ["see", "eat", "go"] },
      { en: "A storm comes at night.", ro: "O furtună vine noaptea.", emoji: "⛈️",
        blankWord: "comes", blankSentence: "A storm ____ at night.",
        distractorWords: ["shines", "melts", "eats"] },
    ],
  },
  {
    id: "prepositions",
    label: "Prepositions",
    emoji: "📦",
    sentences: [
      { en: "The cat is under the table.", ro: "Pisica este sub masă.", emoji: "🐱",
        blankWord: "under", blankSentence: "The cat is ____ the table.",
        distractorWords: ["on", "behind", "next to"] },
      { en: "The book is on the desk.", ro: "Cartea este pe bancă.", emoji: "📖",
        blankWord: "on", blankSentence: "The book is ____ the desk.",
        distractorWords: ["under", "behind", "in"] },
      { en: "The dog is next to the door.", ro: "Câinele este lângă ușă.", emoji: "🐕",
        blankWord: "next to", blankSentence: "The dog is ____ the door.",
        distractorWords: ["under", "in", "behind"] },
      { en: "The ball is behind the sofa.", ro: "Mingea este în spatele canapelei.", emoji: "⚽",
        blankWord: "behind", blankSentence: "The ball is ____ the sofa.",
        distractorWords: ["on", "under", "next to"] },
      { en: "The toy is in the box.", ro: "Jucăria este în cutie.", emoji: "🧸",
        blankWord: "in", blankSentence: "The toy is ____ the box.",
        distractorWords: ["on", "under", "behind"] },
      { en: "The bird is on the roof.", ro: "Pasărea este pe acoperiș.", emoji: "🐦",
        blankWord: "on", blankSentence: "The bird is ____ the roof.",
        distractorWords: ["under", "in", "next to"] },
      { en: "The shoes are under the bed.", ro: "Pantofii sunt sub pat.", emoji: "👟",
        blankWord: "under", blankSentence: "The shoes are ____ the bed.",
        distractorWords: ["on", "behind", "in"] },
      { en: "The car is next to the house.", ro: "Mașina este lângă casă.", emoji: "🚗",
        blankWord: "next to", blankSentence: "The car is ____ the house.",
        distractorWords: ["under", "on", "in"] },
    ],
  },
  {
    id: "questions",
    label: "Questions",
    emoji: "❓",
    sentences: [
      { en: "Where is the dog?", ro: "Unde este câinele?", emoji: "🐕",
        blankWord: "Where", blankSentence: "____ is the dog?",
        distractorWords: ["What", "Who", "When"] },
      { en: "What is she eating?", ro: "Ce mănâncă ea?", emoji: "🍎",
        blankWord: "What", blankSentence: "____ is she eating?",
        distractorWords: ["Where", "Who", "Why"] },
      { en: "Who is your best friend?", ro: "Cine e cel mai bun prieten al tău?", emoji: "🧑‍🤝‍🧑",
        blankWord: "Who", blankSentence: "____ is your best friend?",
        distractorWords: ["What", "Where", "When"] },
      { en: "When is your birthday?", ro: "Când e ziua ta de naștere?", emoji: "🎂",
        blankWord: "When", blankSentence: "____ is your birthday?",
        distractorWords: ["Where", "What", "Who"] },
      { en: "How are you today?", ro: "Ce mai faci azi?", emoji: "😊",
        blankWord: "How", blankSentence: "____ are you today?",
        distractorWords: ["What", "Where", "Who"] },
      { en: "Why is she happy?", ro: "De ce este ea fericită?", emoji: "😃",
        blankWord: "Why", blankSentence: "____ is she happy?",
        distractorWords: ["Where", "When", "Who"] },
      { en: "How many apples do you have?", ro: "Câte mere ai?", emoji: "🍎",
        blankWord: "How many", blankSentence: "____ apples do you have?",
        distractorWords: ["What", "Where", "Who"] },
      { en: "Whose bag is this?", ro: "A cui geantă este asta?", emoji: "🎒",
        blankWord: "Whose", blankSentence: "____ bag is this?",
        distractorWords: ["What", "Where", "Who"] },
    ],
  },
  {
    id: "hobbies",
    label: "Hobbies",
    emoji: "🎨",
    sentences: [
      { en: "I like to paint pictures.", ro: "Îmi place să pictez tablouri.", emoji: "🎨",
        blankWord: "paint", blankSentence: "I like to ____ pictures.",
        distractorWords: ["read", "sing", "cook"] },
      { en: "She plays the guitar every day.", ro: "Ea cântă la chitară în fiecare zi.", emoji: "🎸",
        blankWord: "plays", blankSentence: "She ____ the guitar every day.",
        distractorWords: ["reads", "eats", "drinks"] },
      { en: "We watch films on Friday.", ro: "Ne uităm la filme vineri.", emoji: "🎬",
        blankWord: "watch", blankSentence: "We ____ films on Friday.",
        distractorWords: ["read", "cook", "clean"] },
      { en: "He collects old coins.", ro: "El colecționează monede vechi.", emoji: "🪙",
        blankWord: "collects", blankSentence: "He ____ old coins.",
        distractorWords: ["eats", "drinks", "sings"] },
      { en: "They ride bikes in the park.", ro: "Ei merg cu bicicleta în parc.", emoji: "🚲",
        blankWord: "ride", blankSentence: "They ____ bikes in the park.",
        distractorWords: ["build", "wash", "sell"] },
      { en: "I read comics before bed.", ro: "Citesc benzi desenate înainte de culcare.", emoji: "📚",
        blankWord: "read", blankSentence: "I ____ comics before bed.",
        distractorWords: ["write", "draw", "buy"] },
      { en: "She takes photos of flowers.", ro: "Ea face poze cu flori.", emoji: "📷",
        blankWord: "takes", blankSentence: "She ____ photos of flowers.",
        distractorWords: ["eats", "drinks", "sleeps"] },
      { en: "We cook pizza on weekends.", ro: "Gătim pizza în weekend.", emoji: "🍕",
        blankWord: "cook", blankSentence: "We ____ pizza on weekends.",
        distractorWords: ["eat", "buy", "order"] },
    ],
  },
  {
    id: "my-town",
    label: "My Town",
    emoji: "🏙️",
    sentences: [
      { en: "The library is near the school.", ro: "Biblioteca este lângă școală.", emoji: "📚",
        blankWord: "library", blankSentence: "The ____ is near the school.",
        distractorWords: ["hospital", "market", "park"] },
      { en: "We buy bread at the bakery.", ro: "Cumpărăm pâine de la brutărie.", emoji: "🥖",
        blankWord: "bakery", blankSentence: "We buy bread at the ____.",
        distractorWords: ["bank", "school", "station"] },
      { en: "The doctor works at the hospital.", ro: "Doctorul lucrează la spital.", emoji: "🏥",
        blankWord: "hospital", blankSentence: "The doctor works at the ____.",
        distractorWords: ["park", "shop", "museum"] },
      { en: "Children play in the park.", ro: "Copiii se joacă în parc.", emoji: "🏞️",
        blankWord: "park", blankSentence: "Children play in the ____.",
        distractorWords: ["bank", "office", "garage"] },
      { en: "The train stops at the station.", ro: "Trenul oprește la gară.", emoji: "🚉",
        blankWord: "station", blankSentence: "The train stops at the ____.",
        distractorWords: ["market", "school", "bakery"] },
      { en: "We watch films at the cinema.", ro: "Ne uităm la filme la cinema.", emoji: "🎦",
        blankWord: "cinema", blankSentence: "We watch films at the ____.",
        distractorWords: ["hospital", "bank", "bakery"] },
      { en: "Mum gets money from the bank.", ro: "Mama ia bani de la bancă.", emoji: "🏦",
        blankWord: "bank", blankSentence: "Mum gets money from the ____.",
        distractorWords: ["park", "school", "cinema"] },
      { en: "We buy fruit at the market.", ro: "Cumpărăm fructe de la piață.", emoji: "🛒",
        blankWord: "market", blankSentence: "We buy fruit at the ____.",
        distractorWords: ["library", "station", "museum"] },
    ],
  },
  {
    id: "weekend",
    label: "My Weekend",
    emoji: "📅",
    sentences: [
      { en: "Yesterday I played football.", ro: "Ieri am jucat fotbal.", emoji: "⚽",
        blankWord: "played", blankSentence: "Yesterday I ____ football.",
        distractorWords: ["play", "plays", "playing"] },
      { en: "We visited our grandparents.", ro: "Am vizitat bunicii.", emoji: "👵",
        blankWord: "visited", blankSentence: "We ____ our grandparents.",
        distractorWords: ["visit", "visits", "visiting"] },
      { en: "She watched a cartoon.", ro: "Ea s-a uitat la un desen animat.", emoji: "📺",
        blankWord: "watched", blankSentence: "She ____ a cartoon.",
        distractorWords: ["watch", "watches", "watching"] },
      { en: "They walked in the forest.", ro: "Ei s-au plimbat în pădure.", emoji: "🌲",
        blankWord: "walked", blankSentence: "They ____ in the forest.",
        distractorWords: ["walk", "walks", "walking"] },
      { en: "I ate an ice cream.", ro: "Am mâncat o înghețată.", emoji: "🍦",
        blankWord: "ate", blankSentence: "I ____ an ice cream.",
        distractorWords: ["eat", "eats", "eating"] },
      { en: "We went to the zoo.", ro: "Am fost la grădina zoologică.", emoji: "🦁",
        blankWord: "went", blankSentence: "We ____ to the zoo.",
        distractorWords: ["go", "goes", "going"] },
      { en: "He made a paper boat.", ro: "El a făcut o barcă din hârtie.", emoji: "⛵",
        blankWord: "made", blankSentence: "He ____ a paper boat.",
        distractorWords: ["make", "makes", "making"] },
      { en: "She bought a new toy.", ro: "Ea a cumpărat o jucărie nouă.", emoji: "🧸",
        blankWord: "bought", blankSentence: "She ____ a new toy.",
        distractorWords: ["buy", "buys", "buying"] },
    ],
  },
  {
    id: "describing",
    label: "Describing Things",
    emoji: "🔍",
    sentences: [
      { en: "The elephant is very big.", ro: "Elefantul este foarte mare.", emoji: "🐘",
        blankWord: "big", blankSentence: "The elephant is very ____.",
        distractorWords: ["small", "fast", "cold"] },
      { en: "The mouse is very small.", ro: "Șoarecele este foarte mic.", emoji: "🐭",
        blankWord: "small", blankSentence: "The mouse is very ____.",
        distractorWords: ["big", "tall", "loud"] },
      { en: "The tea is very hot.", ro: "Ceaiul este foarte fierbinte.", emoji: "☕",
        blankWord: "hot", blankSentence: "The tea is very ____.",
        distractorWords: ["cold", "slow", "soft"] },
      { en: "The ice is very cold.", ro: "Gheața este foarte rece.", emoji: "🧊",
        blankWord: "cold", blankSentence: "The ice is very ____.",
        distractorWords: ["hot", "tall", "happy"] },
      { en: "The turtle is very slow.", ro: "Broasca țestoasă este foarte lentă.", emoji: "🐢",
        blankWord: "slow", blankSentence: "The turtle is very ____.",
        distractorWords: ["fast", "big", "clean"] },
      { en: "The tower is very tall.", ro: "Turnul este foarte înalt.", emoji: "🗼",
        blankWord: "tall", blankSentence: "The tower is very ____.",
        distractorWords: ["short", "soft", "warm"] },
      { en: "The pillow is very soft.", ro: "Perna este foarte moale.", emoji: "🛏️",
        blankWord: "soft", blankSentence: "The pillow is very ____.",
        distractorWords: ["hard", "fast", "loud"] },
      { en: "The lion is very loud.", ro: "Leul este foarte zgomotos.", emoji: "🦁",
        blankWord: "loud", blankSentence: "The lion is very ____.",
        distractorWords: ["quiet", "small", "cold"] },
    ],
  },
  {
    id: "health",
    label: "Health",
    emoji: "🏥",
    sentences: [
      { en: "I feel sick today.", ro: "Mă simt bolnav azi.", emoji: "🤒",
        blankWord: "sick", blankSentence: "I feel ____ today.",
        distractorWords: ["happy", "hungry", "tired"] },
      { en: "Drink water when you are thirsty.", ro: "Bea apă când ți-e sete.", emoji: "💧",
        blankWord: "thirsty", blankSentence: "Drink water when you are ____.",
        distractorWords: ["tired", "cold", "late"] },
      { en: "The doctor helps sick people.", ro: "Doctorul ajută oamenii bolnavi.", emoji: "🩺",
        blankWord: "helps", blankSentence: "The doctor ____ sick people.",
        distractorWords: ["eats", "drinks", "sings"] },
      { en: "Take your medicine now.", ro: "Ia-ți medicamentul acum.", emoji: "💊",
        blankWord: "medicine", blankSentence: "Take your ____ now.",
        distractorWords: ["homework", "backpack", "umbrella"] },
      { en: "Wash your hands before you eat.", ro: "Spală-te pe mâini înainte să mănânci.", emoji: "🧼",
        blankWord: "Wash", blankSentence: "____ your hands before you eat.",
        distractorWords: ["Close", "Open", "Draw"] },
      { en: "I sleep eight hours every night.", ro: "Dorm opt ore în fiecare noapte.", emoji: "😴",
        blankWord: "sleep", blankSentence: "I ____ eight hours every night.",
        distractorWords: ["run", "read", "eat"] },
      { en: "Eat fruit to stay healthy.", ro: "Mănâncă fructe ca să fii sănătos.", emoji: "🍎",
        blankWord: "healthy", blankSentence: "Eat fruit to stay ____.",
        distractorWords: ["hungry", "sleepy", "angry"] },
      { en: "My tooth hurts a lot.", ro: "Mă doare tare un dinte.", emoji: "🦷",
        blankWord: "hurts", blankSentence: "My tooth ____ a lot.",
        distractorWords: ["helps", "reads", "eats"] },
    ],
  },
  {
    id: "shopping",
    label: "Shopping",
    emoji: "🛒",
    sentences: [
      { en: "I want to buy some milk.", ro: "Vreau să cumpăr niște lapte.", emoji: "🥛",
        blankWord: "buy", blankSentence: "I want to ____ some milk.",
        distractorWords: ["sell", "cook", "find"] },
      { en: "How much is this apple?", ro: "Cât costă acest măr?", emoji: "🍎",
        blankWord: "much", blankSentence: "How ____ is this apple?",
        distractorWords: ["many", "big", "old"] },
      { en: "The shop is open today.", ro: "Magazinul este deschis azi.", emoji: "🏪",
        blankWord: "open", blankSentence: "The shop is ____ today.",
        distractorWords: ["closed", "empty", "full"] },
      { en: "She pays with money.", ro: "Ea plătește cu bani.", emoji: "💰",
        blankWord: "pays", blankSentence: "She ____ with money.",
        distractorWords: ["eats", "sleeps", "drinks"] },
      { en: "We put fruit in the basket.", ro: "Punem fructe în coș.", emoji: "🧺",
        blankWord: "basket", blankSentence: "We put fruit in the ____.",
        distractorWords: ["pocket", "window", "garden"] },
      { en: "The bananas are on sale.", ro: "Bananele sunt la reducere.", emoji: "🍌",
        blankWord: "sale", blankSentence: "The bananas are on ____.",
        distractorWords: ["table", "fire", "time"] },
      { en: "Can I have a bag, please?", ro: "Pot să primesc o pungă, te rog?", emoji: "🛍️",
        blankWord: "bag", blankSentence: "Can I have a ____, please?",
        distractorWords: ["box", "key", "hat"] },
      { en: "This shirt is too expensive.", ro: "Cămașa asta e prea scumpă.", emoji: "👔",
        blankWord: "expensive", blankSentence: "This shirt is too ____.",
        distractorWords: ["cheap", "small", "clean"] },
    ],
  },
  {
    id: "connectors",
    label: "Joining Sentences",
    emoji: "🔗",
    sentences: [
      { en: "I stayed at home because it was raining.", ro: "Am stat acasă pentru că ploua.", emoji: "🌧️",
        blankWord: "because", blankSentence: "I stayed at home ____ it was raining.",
        distractorWords: ["when", "but", "so"] },
      { en: "When the bell rings, we go outside.", ro: "Când sună clopoțelul, ieșim afară.", emoji: "🔔",
        blankWord: "When", blankSentence: "____ the bell rings, we go outside.",
        distractorWords: ["Because", "But", "If"] },
      { en: "She likes tea but he prefers coffee.", ro: "Ei îi place ceaiul, dar el preferă cafeaua.", emoji: "☕",
        blankWord: "but", blankSentence: "She likes tea ____ he prefers coffee.",
        distractorWords: ["because", "when", "so"] },
      { en: "If it snows, we will build a snowman.", ro: "Dacă ninge, vom face un om de zăpadă.", emoji: "⛄",
        blankWord: "If", blankSentence: "____ it snows, we will build a snowman.",
        distractorWords: ["When", "But", "So"] },
      { en: "I was tired so I went to bed early.", ro: "Eram obosit, așa că m-am culcat devreme.", emoji: "😴",
        blankWord: "so", blankSentence: "I was tired ____ I went to bed early.",
        distractorWords: ["but", "because", "if"] },
      { en: "We waited until the rain stopped.", ro: "Am așteptat până s-a oprit ploaia.", emoji: "⏳",
        blankWord: "until", blankSentence: "We waited ____ the rain stopped.",
        distractorWords: ["because", "but", "so"] },
      { en: "He smiled while he was reading.", ro: "El zâmbea în timp ce citea.", emoji: "📖",
        blankWord: "while", blankSentence: "He smiled ____ he was reading.",
        distractorWords: ["because", "until", "but"] },
      { en: "Although it was cold, we played outside.", ro: "Deși era frig, ne-am jucat afară.", emoji: "🥶",
        blankWord: "Although", blankSentence: "____ it was cold, we played outside.",
        distractorWords: ["Because", "When", "So"] },
    ],
  },
  {
    id: "longer-sentences",
    label: "Longer Sentences",
    emoji: "📝",
    sentences: [
      { en: "My sister always helps me with my homework.", ro: "Sora mea mă ajută mereu la teme.", emoji: "📚",
        blankWord: "helps", blankSentence: "My sister always ____ me with my homework.",
        distractorWords: ["eats", "sleeps", "sings"] },
      { en: "Every morning my father drives me to school.", ro: "În fiecare dimineață tata mă duce la școală.", emoji: "🚗",
        blankWord: "drives", blankSentence: "Every morning my father ____ me to school.",
        distractorWords: ["drinks", "sleeps", "cooks"] },
      { en: "The children were playing quietly in the garden.", ro: "Copiii se jucau liniștiți în grădină.", emoji: "🌳",
        blankWord: "quietly", blankSentence: "The children were playing ____ in the garden.",
        distractorWords: ["loudly", "quickly", "badly"] },
      { en: "We usually eat dinner together at seven.", ro: "De obicei luăm cina împreună la șapte.", emoji: "🍽️",
        blankWord: "together", blankSentence: "We usually eat dinner ____ at seven.",
        distractorWords: ["alone", "outside", "later"] },
      { en: "My grandmother tells us stories about her childhood.", ro: "Bunica ne spune povești din copilăria ei.", emoji: "👵",
        blankWord: "stories", blankSentence: "My grandmother tells us ____ about her childhood.",
        distractorWords: ["apples", "chairs", "shoes"] },
      { en: "The teacher explained the lesson very carefully.", ro: "Profesoara a explicat lecția foarte atent.", emoji: "🧑‍🏫",
        blankWord: "carefully", blankSentence: "The teacher explained the lesson very ____.",
        distractorWords: ["quickly", "angrily", "quietly"] },
      { en: "I forgot my umbrella and got completely wet.", ro: "Mi-am uitat umbrela și m-am udat complet.", emoji: "☂️",
        blankWord: "forgot", blankSentence: "I ____ my umbrella and got completely wet.",
        distractorWords: ["found", "bought", "opened"] },
      { en: "They are building a new school near the park.", ro: "Se construiește o școală nouă lângă parc.", emoji: "🏫",
        blankWord: "building", blankSentence: "They are ____ a new school near the park.",
        distractorWords: ["eating", "drinking", "sleeping"] },
    ],
  },
  {
    id: "past-stories",
    label: "Past Stories",
    emoji: "📖",
    sentences: [
      { en: "Yesterday we visited the museum and saw dinosaurs.", ro: "Ieri am vizitat muzeul și am văzut dinozauri.", emoji: "🦕",
        blankWord: "visited", blankSentence: "Yesterday we ____ the museum and saw dinosaurs.",
        distractorWords: ["visit", "visits", "visiting"] },
      { en: "She found a wallet and gave it back.", ro: "A găsit un portofel și l-a dat înapoi.", emoji: "👛",
        blankWord: "found", blankSentence: "She ____ a wallet and gave it back.",
        distractorWords: ["find", "finds", "finding"] },
      { en: "They took the train because the car broke.", ro: "Au luat trenul pentru că mașina s-a stricat.", emoji: "🚆",
        blankWord: "took", blankSentence: "They ____ the train because the car broke.",
        distractorWords: ["take", "takes", "taking"] },
      { en: "He ate all the cake before we arrived.", ro: "A mâncat tot tortul înainte să ajungem.", emoji: "🍰",
        blankWord: "ate", blankSentence: "He ____ all the cake before we arrived.",
        distractorWords: ["eat", "eats", "eating"] },
      { en: "We walked home slowly after the long game.", ro: "Am mers încet spre casă după meciul lung.", emoji: "🚶",
        blankWord: "walked", blankSentence: "We ____ home slowly after the long game.",
        distractorWords: ["walk", "walks", "walking"] },
      { en: "The dog ran away but came back later.", ro: "Câinele a fugit, dar s-a întors mai târziu.", emoji: "🐶",
        blankWord: "ran", blankSentence: "The dog ____ away but came back later.",
        distractorWords: ["run", "runs", "running"] },
      { en: "I wrote a letter to my best friend.", ro: "I-am scris o scrisoare celui mai bun prieten.", emoji: "✉️",
        blankWord: "wrote", blankSentence: "I ____ a letter to my best friend.",
        distractorWords: ["write", "writes", "writing"] },
      { en: "When I was small, I was afraid of dogs.", ro: "Când eram mic, îmi era frică de câini.", emoji: "🐕",
        blankWord: "was", blankSentence: "When I ____ small, I was afraid of dogs.",
        distractorWords: ["am", "is", "were"] },
    ],
  },
  {
    id: "future-plans",
    label: "Future Plans",
    emoji: "🔮",
    sentences: [
      { en: "Tomorrow I will visit my grandparents.", ro: "Mâine îmi voi vizita bunicii.", emoji: "👵",
        blankWord: "will", blankSentence: "Tomorrow I ____ visit my grandparents.",
        distractorWords: ["did", "was", "am"] },
      { en: "We are going to travel to the seaside.", ro: "O să călătorim la mare.", emoji: "🏖️",
        blankWord: "going", blankSentence: "We are ____ to travel to the seaside.",
        distractorWords: ["went", "gone", "goes"] },
      { en: "She will be a doctor when she grows up.", ro: "Va fi doctoriță când va crește.", emoji: "🧑‍⚕️",
        blankWord: "when", blankSentence: "She will be a doctor ____ she grows up.",
        distractorWords: ["because", "but", "so"] },
      { en: "If you study, you will pass the test.", ro: "Dacă înveți, vei trece testul.", emoji: "📝",
        blankWord: "If", blankSentence: "____ you study, you will pass the test.",
        distractorWords: ["But", "So", "When"] },
      { en: "Next summer we are going to learn swimming.", ro: "Vara viitoare o să învățăm să înotăm.", emoji: "🏊",
        blankWord: "learn", blankSentence: "Next summer we are going to ____ swimming.",
        distractorWords: ["teach", "forget", "stop"] },
      { en: "I hope the weather will be sunny tomorrow.", ro: "Sper că mâine va fi însorit.", emoji: "☀️",
        blankWord: "hope", blankSentence: "I ____ the weather will be sunny tomorrow.",
        distractorWords: ["hate", "forget", "refuse"] },
      { en: "He is going to buy a new bicycle.", ro: "Își va cumpăra o bicicletă nouă.", emoji: "🚲",
        blankWord: "buy", blankSentence: "He is going to ____ a new bicycle.",
        distractorWords: ["sell", "break", "lose"] },
      { en: "They will not come if it rains hard.", ro: "Nu vor veni dacă plouă tare.", emoji: "🌧️",
        blankWord: "not", blankSentence: "They will ____ come if it rains hard.",
        distractorWords: ["never", "no", "none"] },
    ],
  },
  {
    id: "opinions",
    label: "Opinions",
    emoji: "💭",
    sentences: [
      { en: "I think that reading is very relaxing.", ro: "Cred că cititul este foarte relaxant.", emoji: "📖",
        blankWord: "think", blankSentence: "I ____ that reading is very relaxing.",
        distractorWords: ["forget", "refuse", "stop"] },
      { en: "In my opinion, winter is better than summer.", ro: "După părerea mea, iarna e mai bună decât vara.", emoji: "❄️",
        blankWord: "better", blankSentence: "In my opinion, winter is ____ than summer.",
        distractorWords: ["worse", "good", "best"] },
      { en: "I like football because it is exciting.", ro: "Îmi place fotbalul pentru că e palpitant.", emoji: "⚽",
        blankWord: "because", blankSentence: "I like football ____ it is exciting.",
        distractorWords: ["but", "when", "so"] },
      { en: "My favourite subject is science and I love experiments.", ro: "Materia mea preferată e știința și ador experimentele.", emoji: "🔬",
        blankWord: "favourite", blankSentence: "My ____ subject is science and I love experiments.",
        distractorWords: ["worst", "boring", "last"] },
      { en: "I do not agree with you about that film.", ro: "Nu sunt de acord cu tine în privința filmului.", emoji: "🎬",
        blankWord: "agree", blankSentence: "I do not ____ with you about that film.",
        distractorWords: ["listen", "speak", "look"] },
      { en: "She prefers dogs while her brother prefers cats.", ro: "Ea preferă câinii, în timp ce fratele ei preferă pisicile.", emoji: "🐱",
        blankWord: "while", blankSentence: "She prefers dogs ____ her brother prefers cats.",
        distractorWords: ["because", "if", "so"] },
      { en: "Everyone should help at home a little.", ro: "Toată lumea ar trebui să ajute puțin acasă.", emoji: "🏠",
        blankWord: "should", blankSentence: "Everyone ____ help at home a little.",
        distractorWords: ["never", "cannot", "would not"] },
      { en: "This is the most interesting book I have ever read.", ro: "Asta e cea mai interesantă carte pe care am citit-o vreodată.", emoji: "📚",
        blankWord: "most", blankSentence: "This is the ____ interesting book I have ever read.",
        distractorWords: ["more", "much", "very"] },
    ],
  },
  {
    id: "daily-life-long",
    label: "A Full Day",
    emoji: "🕗",
    sentences: [
      { en: "Before breakfast I always brush my teeth.", ro: "Înainte de micul dejun mă spăl mereu pe dinți.", emoji: "🪥",
        blankWord: "Before", blankSentence: "____ breakfast I always brush my teeth.",
        distractorWords: ["After", "While", "Until"] },
      { en: "After school we do our homework together.", ro: "După școală ne facem temele împreună.", emoji: "📚",
        blankWord: "After", blankSentence: "____ school we do our homework together.",
        distractorWords: ["Before", "Until", "While"] },
      { en: "My mother works until six every evening.", ro: "Mama lucrează până la șase în fiecare seară.", emoji: "🕕",
        blankWord: "until", blankSentence: "My mother works ____ six every evening.",
        distractorWords: ["before", "after", "while"] },
      { en: "I cannot go out because I must study.", ro: "Nu pot ieși pentru că trebuie să învăț.", emoji: "📖",
        blankWord: "because", blankSentence: "I cannot go out ____ I must study.",
        distractorWords: ["but", "so", "when"] },
      { en: "We clean the house together on Saturdays.", ro: "Facem curat în casă împreună sâmbăta.", emoji: "🧹",
        blankWord: "together", blankSentence: "We clean the house ____ on Saturdays.",
        distractorWords: ["alone", "never", "late"] },
      { en: "He usually walks the dog before dinner.", ro: "De obicei plimbă câinele înainte de cină.", emoji: "🐕",
        blankWord: "usually", blankSentence: "He ____ walks the dog before dinner.",
        distractorWords: ["never", "yesterday", "tomorrow"] },
      { en: "While my father cooks, I set the table.", ro: "În timp ce tata gătește, eu pun masa.", emoji: "🍽️",
        blankWord: "While", blankSentence: "____ my father cooks, I set the table.",
        distractorWords: ["Because", "Until", "But"] },
      { en: "I go to bed early so I feel rested.", ro: "Mă culc devreme ca să mă simt odihnit.", emoji: "😴",
        blankWord: "so", blankSentence: "I go to bed early ____ I feel rested.",
        distractorWords: ["but", "because", "until"] },
    ],
  },
];

export function getSentenceLesson(lessonId) {
  return SENTENCE_LESSONS.find((l) => l.id === lessonId) || null;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildOptions(allWords, correctWord, field) {
  // Never two options that look the same (e.g. 👦 for both "boy" and "son"):
  // a distractor must differ from the answer, and from every other distractor,
  // in the field the learner actually sees.
  const seen = new Set([correctWord[field]]);
  const distractors = [];
  for (const w of shuffle(allWords)) {
    if (distractors.length === 3) break;
    if (w.en === correctWord.en || seen.has(w[field])) continue;
    seen.add(w[field]);
    distractors.push(w);
  }
  return shuffle(
    [correctWord, ...distractors].map((w) => ({ value: w[field], isCorrect: w.en === correctWord.en }))
  );
}

// Options for "pick the picture". A word with its own drawing (`img`) is only
// shown next to other drawings from the same unit: one drawing among emoji
// would give the answer away. `picNot` lists words whose drawing could pass
// for this one; `picWith` names the one that must be there too (inside and
// outside are the only scenes with a background). Too few drawings in the pool: emoji for all four, as before.
function buildPictureOptions(allWords, word) {
  if (word.img) {
    const unit = word.img.split("-")[0];
    const others = shuffle(
      allWords.filter((w) => w.en !== word.en && w.img && w.img.split("-")[0] === unit && !(word.picNot || []).includes(w.en))
    )
      .sort((a, b) => (b.en === word.picWith) - (a.en === word.picWith))
      .slice(0, 3);
    if (others.length === 3) {
      return shuffle([word, ...others].map((w) => ({ value: w.emoji, img: w.img, isCorrect: w === word })));
    }
  }
  const pool = allWords.filter((w) => !(word.picNot || []).includes(w.en));
  const drawable = pool.filter((w) => !w.noPic);
  return buildOptions(new Set(drawable.map((w) => w.emoji)).size > 4 ? drawable : pool, word, "emoji");
}

// Romanian meanings to pick from. A `noPic` word (why, surname, tomorrow) is
// set against the other `noPic` words, so "why" stands next to when and who,
// not next to an animal that is ruled out at a glance.
function buildMeaningOptions(allWords, word) {
  const alike = word.noPic ? allWords.filter((w) => w.noPic) : [];
  return buildOptions(new Set(alike.map((w) => w.ro)).size >= 4 ? alike : allWords, word, "ro");
}

// Builds the 16-question shuffled exercise queue for a lesson (8 words x 2 types).
export function buildExerciseQueue(lesson) {
  const questions = [];
  for (const word of lesson.words) {
    questions.push({ type: "picture", word, options: buildPictureOptions(lesson.words, word) });
    questions.push({ type: "translation", word, options: buildOptions(lesson.words, word, "en") });
  }
  return shuffle(questions);
}

// ---- Spaced-repetition support: every word practised in MANY ways ----------
// Each word can be drilled with several exercise types. "recognition" types
// (see it, pick it) come first while a word is new; "production" types (recall
// it, say it) take over as it becomes known — output beats input.
export const BEGINNER_EXERCISE_TYPES = [
  { type: "picture", tier: "recognition" },      // word shown → pick the picture
  { type: "listen", tier: "recognition" },       // word SPOKEN → pick the picture
  { type: "en-ro", tier: "recognition" },        // English shown → pick the Romanian
  { type: "translation", tier: "production" },   // Romanian shown → recall the English
  { type: "say", tier: "production" },           // say it out loud (pronunciation)
  { type: "spell", tier: "production" },         // build the word letter by letter
];

// Every Beginner word across all themes — the pool the daily practice draws on.
export const ALL_BEGINNER_WORDS = LESSONS.flatMap((l) => l.words);

// A word that no picture can show (`noPic`) never gets picture options: it is
// matched with its Romanian meaning instead, read or heard.
export function buildWordQuestion(word, allWords, type) {
  if (word.noPic && type === "picture") type = "en-ro";
  switch (type) {
    case "listen":
      if (word.noPic) return { type, word, options: buildMeaningOptions(allWords, word), written: true };
      return { type, word, options: buildPictureOptions(allWords, word) };
    case "en-ro":
      return { type, word, options: buildMeaningOptions(allWords, word) };
    case "translation":
      return { type, word, options: buildOptions(allWords, word, "en") };
    case "say":
      return { type, word, options: [] }; // spoken answer, no buttons
    case "spell":
      // Letter chips to tap in order. Spaces are kept as their own chip so
      // two-word entries ("ice cream") still work.
      return { type, word, options: [], tokens: shuffle(word.en.split("")) };
    case "picture":
    default:
      return { type: "picture", word, options: buildPictureOptions(allWords, word) };
  }
}

function buildBlankOptions(sentence) {
  const options = [
    { value: sentence.blankWord, isCorrect: true },
    ...sentence.distractorWords.map((w) => ({ value: w, isCorrect: false })),
  ];
  return shuffle(options);
}

// `picWrong`: whole wrong sentences, for a sentence whose drawing can tell "in"
// from "on" and "under" (the blank's own distractors must fail on grammar).
function buildPictureSentenceOptions(sentence) {
  const wrong = sentence.picWrong || sentence.distractorWords.map((w) => sentence.blankSentence.replace("____", w));
  const options = [
    { value: sentence.en, isCorrect: true },
    ...wrong.map((value) => ({ value, isCorrect: false })),
  ];
  return shuffle(options);
}

// Builds the 24-question shuffled exercise queue for an Intermediate lesson
// (8 sentences x 3 types: fill-blank, unscramble, picture-sentence). Every
// exercise type derives its options from the same authored sentence record —
// no separate distractor content needed per type (see SENTENCE_LESSONS
// comment above buildBlankOptions' call sites for the reasoning).
export function buildSentenceExerciseQueue(lesson) {
  const questions = [];
  for (const sentence of lesson.sentences) {
    questions.push({ type: "fill-blank", sentence, options: buildBlankOptions(sentence) });
    questions.push({ type: "unscramble", sentence, tokens: shuffle(sentence.en.split(" ")) });
    questions.push({ type: "picture-sentence", sentence, options: buildPictureSentenceOptions(sentence) });
  }
  return shuffle(questions);
}

// ---- Spaced-repetition support for Intermediate sentences -----------------
export const INTERMEDIATE_EXERCISE_TYPES = [
  { type: "picture-sentence", tier: "recognition" },
  { type: "fill-blank", tier: "recognition" },
  { type: "listen-sentence", tier: "recognition" }, // sentence SPOKEN → pick it
  { type: "unscramble", tier: "production" },       // rebuild it word by word
  { type: "say-sentence", tier: "production" },     // say the whole sentence out loud
];

export const ALL_INTERMEDIATE_SENTENCES = SENTENCE_LESSONS.flatMap((l) => l.sentences);

export function buildSentenceQuestion(sentence, type) {
  switch (type) {
    case "unscramble":
      return { type, sentence, tokens: shuffle(sentence.en.split(" ")) };
    case "picture-sentence":
      return { type, sentence, options: buildPictureSentenceOptions(sentence) };
    case "listen-sentence":
      return { type, sentence, options: buildPictureSentenceOptions(sentence) };
    case "say-sentence":
      return { type, sentence, options: [] };
    case "fill-blank":
    default:
      return { type: "fill-blank", sentence, options: buildBlankOptions(sentence) };
  }
}

export function getRandomLine(lines) {
  // Defensive: a missing/empty list must never crash a whole question render
  // (it did once — a grammar tier pointed at a stem-line map that only had one
  // of its four exercise types). Fall back to an empty prompt instead.
  if (!Array.isArray(lines) || lines.length === 0) return "";
  return lines[Math.floor(Math.random() * lines.length)];
}

// Deliberately NOT prefixed with "Bobo:"/"Fizz:" — whichever mascot the child
// has selected (see js/lessons.js's mascot preference) delivers these lines,
// so the pool has to work no matter who's speaking. Lines also avoid naming
// the *other* mascot, for the same reason.
export const QUESTION_STEM_LINES = {
  picture: [
    "Ooh, can you find the picture for this word?",
    "Quick, which picture matches?? Go go go!",
    "Let's see if you can spot it — ready?",
  ],
  translation: [
    "Do you know the English word for this one?",
    "Ooh, tricky! Which English word means this?",
    "I bet you know this one — can you?",
  ],
  listen: [
    "Listen carefully — which picture is it?",
    "Ears ready! Tap the speaker and pick the picture!",
    "Ooh, a listening one! What did you hear?",
  ],
  // Listening with written Romanian choices (`noPic` words): no "picture" here.
  "listen-written": [
    "Listen carefully — what does this word mean?",
    "Ears ready! Tap the speaker and pick the meaning!",
    "Ooh, a listening one! What does it mean in Romanian?",
  ],
  "en-ro": [
    "What does this word mean in Romanian?",
    "Ce înseamnă cuvântul ăsta? Alege în română!",
    "You know this one — which Romanian word is it?",
  ],
  say: [
    "Your turn to talk! Say it out loud!",
    "Ooh, say this one for us — nice and clear!",
    "Tap the microphone and say the word!",
  ],
  spell: [
    "Can you build the word, letter by letter?",
    "Ooh, the letters got mixed up! Put them back!",
    "Tap the letters in the right order!",
  ],
};

export const SENTENCE_QUESTION_STEM_LINES = {
  "fill-blank": [
    "Can you find the missing word?",
    "Ooh, what word goes here?",
    "Let's fill in the blank — ready?",
  ],
  unscramble: [
    "Can you put these words in the right order?",
    "Ooh, these words got all mixed up! Can you fix them?",
    "Let's build the sentence together — tap the words in order!",
  ],
  "picture-sentence": [
    "Which sentence matches this picture?",
    "Can you pick the sentence that's really true?",
    "Ooh, look closely — which one is right?",
  ],
  "listen-sentence": [
    "Listen! Which sentence did you hear?",
    "Ears on! Tap the speaker, then pick the sentence.",
    "Ooh, a listening one — what did I just say?",
  ],
  "say-sentence": [
    "Read it out loud — the whole sentence!",
    "Tap the microphone and say the sentence!",
    "Your turn to speak! Say it nice and clear.",
  ],
};

export const CORRECT_REACTION_LINES = [
  "YES! You got it! High paw!",
  "Whoa, you're SO fast! Nailed it!",
  "That's exactly right — you're basically an English expert now!",
  "Woohoo! Did you see that?!",
  "Yesss! Perfect! Let's keep going!",
  "Ha! Knew you had it! Great job!",
];

export const INCORRECT_REACTION_LINES = [
  "Ooh, close! It's actually this one — but hey, now you know it!",
  "Umm, not quite — it's this one! You'll get it next time for sure.",
  "That's okay! It's this one — one more word for your brain collection!",
  "Almost! The answer was this one — you're still doing great.",
  "No worries at all — it's this one. Even I mix these up sometimes!",
  "Eek, tricky one! It's this — but look how many you're getting right already!",
];

export const LESSON_MENU_INTRO_LINES = [
  "Pick any lesson you want — I'll be right here with you!",
  "Ooh, so many lessons! Which one sounds fun today?",
  "You choose! There's no wrong lesson to start with!",
];

export function getLessonCompleteLine(score, total) {
  const ratio = score / total;
  if (ratio >= 0.75) return "Wow, look at you go! That was amazing!";
  if (ratio >= 0.4375) return "Great practice! You're learning so many words!";
  return "Nice try! Want to play this lesson again? Practice makes it stick!";
}
