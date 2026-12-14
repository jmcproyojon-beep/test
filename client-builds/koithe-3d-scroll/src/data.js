export const FAMILIES = ['Milk Tea', 'Signature Macchiato', 'Flavored Tea', 'Yogurt'];

// Example menu for the concept demo. Names follow KOI's four families; prices are placeholders.
export const MENU = [
  { slug: 'golden-bubble-milk-tea', name: 'Golden Bubble Milk Tea', zh: '黃金珍珠奶茶', fam: 'Milk Tea', tea: '#b98250', foam: 0, pearls: 1, price: 350, tag: 'Bestseller', desc: 'The one that started it all. Full-bodied black tea, fresh milk and a generous scoop of soft, chewy Golden Bubbles.' },
  { slug: 'black-milk-tea', name: 'Black Milk Tea', zh: '紅茶拿鐵', fam: 'Milk Tea', tea: '#a06a3c', foam: 0, pearls: 0, price: 320, desc: 'Malty black tea, smooth milk, nothing to hide behind. The everyday classic.' },
  { slug: 'oolong-milk-tea', name: 'Oolong Milk Tea', zh: '烏龍奶茶', fam: 'Milk Tea', tea: '#c49563', foam: 0, pearls: 1, price: 360, desc: 'Roasted oolong gives this milk tea a toasty, almost nutty depth.' },
  { slug: 'earl-grey-milk-tea', name: 'Earl Grey Milk Tea', zh: '伯爵奶茶', fam: 'Milk Tea', tea: '#b7906c', foam: 0, pearls: 0, price: 370, tag: 'New', desc: 'Bergamot-scented Earl Grey softened with milk. Floral, bright and creamy.' },
  { slug: 'black-tea-macchiato', name: 'Black Tea Macchiato', zh: '紅茶瑪奇朵', fam: 'Signature Macchiato', tea: '#5e2810', foam: 1, pearls: 0, price: 380, tag: 'Signature', desc: 'Fresh-brewed black tea under a thick cap of our signature cream. Sip it at an angle to get both.' },
  { slug: 'green-tea-macchiato', name: 'Green Tea Macchiato', zh: '綠茶瑪奇朵', fam: 'Signature Macchiato', tea: '#c9a43a', foam: 1, pearls: 0, price: 380, desc: 'Fragrant jasmine green tea with the same silky cream cap.' },
  { slug: 'oolong-macchiato', name: 'Oolong Tea Macchiato', zh: '烏龍瑪奇朵', fam: 'Signature Macchiato', tea: '#8a4a1c', foam: 1, pearls: 0, price: 390, desc: 'Deep roasted oolong meets cool, lightly salted cream.' },
  { slug: 'matcha-macchiato', name: 'Matcha Macchiato', zh: '抹茶瑪奇朵', fam: 'Signature Macchiato', tea: '#6f8f2e', foam: 1, pearls: 0, price: 420, tag: 'Bestseller', desc: 'Earthy matcha under a velvety cream cap. Layers you can see and taste.' },
  { slug: 'passion-fruit-green-tea', name: 'Passion Fruit Green Tea', zh: '百香綠茶', fam: 'Flavored Tea', tea: '#e0a21c', foam: 0, pearls: 0, price: 330, tag: 'Bestseller', desc: 'Bright green tea shaken with passion fruit. Light, tangy and ice-cold.' },
  { slug: 'lemon-green-tea', name: 'Lemon Green Tea', zh: '檸檬綠茶', fam: 'Flavored Tea', tea: '#e9c64a', foam: 0, pearls: 0, price: 310, desc: 'Fresh lemon and green tea. Clean, zesty and perfect for a Dhaka afternoon.' },
  { slug: 'lychee-black-tea', name: 'Lychee Black Tea', zh: '荔枝紅茶', fam: 'Flavored Tea', tea: '#c0632e', foam: 0, pearls: 0, price: 340, desc: 'Black tea with sweet, floral lychee.' },
  { slug: 'peach-oolong', name: 'Peach Oolong', zh: '蜜桃烏龍', fam: 'Flavored Tea', tea: '#e99a5c', foam: 0, pearls: 0, price: 350, tag: 'New', desc: 'Juicy peach over a light oolong base.' },
  { slug: 'mango-yogurt-green-tea', name: 'Mango Yogurt Green Tea', zh: '芒果優多綠', fam: 'Yogurt', tea: '#f0b847', foam: 0, pearls: 1, price: 390, tag: 'Bestseller', desc: 'Creamy yogurt, ripe mango and green tea. Sunshine in a cup.' },
  { slug: 'strawberry-yogurt', name: 'Strawberry Yogurt', zh: '草莓優多', fam: 'Yogurt', tea: '#e8738a', foam: 0, pearls: 0, price: 390, desc: 'Strawberry and yogurt, tangy and sweet in equal measure.' },
  { slug: 'yogurt-green-tea', name: 'Yogurt Green Tea', zh: '優多綠茶', fam: 'Yogurt', tea: '#eedd9a', foam: 0, pearls: 0, price: 340, desc: 'Our cult favourite: cultured yogurt drink with green tea.' },
  { slug: 'passion-fruit-yogurt', name: 'Passion Fruit Yogurt', zh: '百香優多', fam: 'Yogurt', tea: '#f3c45a', foam: 0, pearls: 1, price: 380, desc: 'Passion fruit seeds, yogurt and a light green tea finish.' },
];

export const TOPPINGS = [
  { id: 'golden', name: 'Golden Bubble', zh: '黃金珍珠', price: 40, color: '#c98a2a' },
  { id: 'jelly', name: 'Grass Jelly', zh: '仙草', price: 40, color: '#2b2119' },
  { id: 'konjac', name: 'Brown Konjac', zh: '黑糖蒟蒻', price: 50, color: '#7a4a26' },
  { id: 'cream', name: 'Cream Cap', zh: '奶蓋', price: 60, color: '#f6ead2' },
];

export const SUGAR = ['0%', '30%', '50%', '70%', '100%'];
export const ICE = ['No ice', 'Less ice', 'Normal'];

export const STORES = [
  { id: 'gulshan', name: 'Gulshan 2', addr: 'Level 01, House 3/B, Road 111, Gulshan Avenue (opposite Azad Mosque), Dhaka 1212', tel: '01322-894972', x: 61, y: 47, flag: 'Flagship' },
  { id: 'banani', name: 'Banani', addr: "Bay's Bellavista, 96 Road No. 11, Banani, Dhaka 1213", tel: '01329-724752', x: 54, y: 41 },
  { id: 'dhanmondi', name: 'Dhanmondi', addr: 'Ground Floor, Concord M K Heritage, 76 Satmasjid Road, Dhaka 1205', tel: '01322-894973', x: 33, y: 74 },
  { id: 'centrepoint', name: 'Centrepoint', addr: "Chef's Table, Centre Point Building, Civil Aviation Plot, Dhaka 1229", tel: '01329-724751', x: 63, y: 27 },
  { id: 'uttara', name: 'Uttara', addr: 'House 62, Sector 09, Sonargaon Janapath Road, Dhaka 1230', tel: '01329-724750', x: 47, y: 10 },
];

export const CATS = ['Tea 101', 'Behind the bar', 'Community'];

export const POSTS = [
  {
    slug: 'golden-bubble-101', cat: 'Tea 101', title: 'Golden Bubble 101: what makes our pearls golden', mins: 4, date: 'Dec 2026', color: '#c98a2a', hero: 'golden-bubble-milk-tea',
    dek: 'They look like ordinary tapioca pearls. They are not. Here is what goes into the bubble the brand is named for.',
    body: [
      'Ask a regular what they order at KOI Thé and the answer usually ends with the same two words: Golden Bubble. It is the topping the brand is known for in every city it opens in, and the one we get asked about most at the counter.',
      'Classic tapioca pearls are dark and dense. Golden Bubbles are lighter in colour and softer in bite, with a gentle sweetness that sits in the background rather than fighting the tea. They are cooked in small batches through the day, because a pearl that sits too long loses its spring.',
      '>The pearl should never be the loudest thing in the cup. It should make you want the next sip.',
      'That is why we pair them most often with milk teas. A full-bodied black or oolong milk tea gives the pearls something to lean against. Try them in a Golden Bubble Milk Tea first, then experiment: they work surprisingly well in yogurt drinks too.',
      'One tip from the bar: give your cup a gentle swirl before the first sip, so the pearls lift off the bottom and you get them from the very start.',
    ],
  },
  {
    slug: 'sugar-ice-guide', cat: 'Tea 101', title: 'Your cup, your way: a guide to sugar and ice levels', mins: 3, date: 'Nov 2026', color: '#e0a21c', hero: 'passion-fruit-green-tea',
    dek: 'Zero, thirty, fifty, seventy, a hundred. What each level actually tastes like, and where to start.',
    body: [
      'Every KOI drink can be adjusted for sweetness and ice. It is one of the best parts of bubble tea, and one of the most confusing the first time you order.',
      'If you are new, start at 50% sugar. It is where most teas taste the way they were designed: sweet enough to round off the bitterness, light enough to let the leaf come through. Fruit teas like Passion Fruit Green Tea are naturally sweeter, so many regulars drop to 30%.',
      '>Less ice does not mean less drink. It means more tea and a slower melt.',
      'Ice works the same way. Normal ice keeps a drink cold through a long afternoon. Less ice gives you more tea in the cup. No ice is best when you are drinking straight away.',
      'Not sure? Ask the Tea Master behind the counter. Telling us what you usually like is the fastest way to your perfect cup.',
    ],
  },
  {
    slug: 'how-to-drink-macchiato', cat: 'Tea 101', title: "Don't stir it yet: how to drink a macchiato", mins: 3, date: 'Oct 2026', color: '#5e2810', hero: 'black-tea-macchiato',
    dek: 'Our signature macchiatos are built in layers. Here is how to get cream and tea in the same sip.',
    body: [
      'A KOI macchiato arrives in two distinct layers: tea below, a thick cap of signature cream on top. The temptation is to stir. Resist it, at least at first.',
      'Tilt the cup to about 45 degrees and sip from the rim, without a straw. The cream reaches you first, then the cold tea rushes through it. That contrast, rich then refreshing, is the whole point of the drink.',
      '>Cream first, then tea. If you stir in the first minute, you lose the layer you paid for.',
      'Halfway through, the layers start to blend on their own. That is the moment to use the straw. Black Tea Macchiato is the classic; Matcha Macchiato is the one to photograph.',
    ],
  },
  {
    slug: 'tea-master-training', cat: 'Behind the bar', title: 'Inside the bar: how a Tea Master is trained', mins: 5, date: 'Sep 2026', color: '#6f8f2e', hero: 'matcha-macchiato',
    dek: 'Every cup made the same exact way takes practice. A look at what happens before anyone serves their first drink.',
    body: [
      'Consistency is the promise behind every KOI cup. A Golden Bubble Milk Tea in Gulshan should taste exactly like one in Uttara, and like one in Singapore. That does not happen by accident.',
      'Before serving customers, new team members go through structured training on brewing times, measurements, shaking technique and the toppings station. Each step has a standard, and each standard has a reason.',
      '>Brewed fresh, never rushed. That is easy to print on a wall and hard to do at 6pm on a Friday.',
      'The hardest part is not the recipes. It is keeping the same care when there are twenty people in the queue. That is what the training is really about.',
    ],
  },
  {
    slug: 'dhaka-five-stores', cat: 'Community', title: 'Five neighbourhoods, one cup: a walk across our Dhaka stores', mins: 4, date: 'Aug 2026', color: '#e8738a', hero: 'strawberry-yogurt',
    dek: 'From the flagship in Gulshan 2 to Uttara in the north, every store has its own regulars and its own rhythm.',
    body: [
      'Gulshan 2 is where it began: our flagship on Gulshan Avenue, opposite Azad Mosque. It is busiest in the late afternoon, when offices empty out.',
      'Banani, inside Bay\'s Bellavista, is a lunchtime store. Dhanmondi on Satmasjid Road belongs to students and families after class. Centrepoint, at Chef\'s Table, is where people come in groups.',
      '>Different neighbourhoods, different crowds, the same cup.',
      'And Uttara, our northernmost store on Sonargaon Janapath Road, has some of our most loyal regulars. Wherever you are in Dhaka, there is a KOI within reach.',
    ],
  },
  {
    slug: 'monthly-campaigns', cat: 'Community', title: 'Matchday, exam week and everything in between', mins: 3, date: 'Jul 2026', color: '#c0632e', hero: 'lychee-black-tea',
    dek: 'We run something new almost every month. Here is how we pick what to celebrate.',
    body: [
      'Big football nights, the start of a school term, a cause worth supporting: our campaigns follow the moments people in Dhaka are already out and about for.',
      'Some months it is a matchday bundle for friends watching together. Some months part of every order goes to a cause. The idea is always the same: give people one more reason to share a cup.',
      '>Happiness is sharing KOI Thé. Our campaigns are just excuses to do it more often.',
      'Follow us to hear about the next one first.',
    ],
  },
];
