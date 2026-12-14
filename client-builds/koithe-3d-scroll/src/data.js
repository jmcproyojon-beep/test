import ph0 from './photos/blog-dhaka-five-stores.jpg';
import ph1 from './photos/blog-golden-bubble-101.jpg';
import ph2 from './photos/blog-how-to-drink-macchiato.jpg';
import ph3 from './photos/blog-monthly-campaigns.jpg';
import ph4 from './photos/blog-sugar-ice-guide.jpg';
import ph5 from './photos/blog-tea-master-training.jpg';
import ph6 from './photos/product-black-milk-tea.jpg';
import ph7 from './photos/product-black-tea-macchiato.jpg';
import ph8 from './photos/product-earl-grey-milk-tea.jpg';
import ph9 from './photos/product-golden-bubble-milk-tea.jpg';
import ph10 from './photos/product-green-tea-macchiato.jpg';
import ph11 from './photos/product-lemon-green-tea.jpg';
import ph12 from './photos/product-lychee-black-tea.jpg';
import ph13 from './photos/product-matcha-macchiato.jpg';
import ph14 from './photos/product-oolong-macchiato.jpg';
import ph15 from './photos/product-oolong-milk-tea.jpg';
import ph16 from './photos/product-passion-fruit-green-tea.jpg';
import ph17 from './photos/product-passion-fruit-yogurt.jpg';
import ph18 from './photos/product-peach-oolong.jpg';
import ph19 from './photos/product-yogurt-green-tea.jpg';

export const PHOTOS = {
  'blog-dhaka-five-stores': ph0,
  'blog-golden-bubble-101': ph1,
  'blog-how-to-drink-macchiato': ph2,
  'blog-monthly-campaigns': ph3,
  'blog-sugar-ice-guide': ph4,
  'blog-tea-master-training': ph5,
  'product-black-milk-tea': ph6,
  'product-black-tea-macchiato': ph7,
  'product-earl-grey-milk-tea': ph8,
  'product-golden-bubble-milk-tea': ph9,
  'product-green-tea-macchiato': ph10,
  'product-lemon-green-tea': ph11,
  'product-lychee-black-tea': ph12,
  'product-matcha-macchiato': ph13,
  'product-oolong-macchiato': ph14,
  'product-oolong-milk-tea': ph15,
  'product-passion-fruit-green-tea': ph16,
  'product-passion-fruit-yogurt': ph17,
  'product-peach-oolong': ph18,
  'product-yogurt-green-tea': ph19,
};

export const FAMILIES = ['Lattes', 'Cream Cold Brew', 'Fruit Coffee', 'Frappé'];

// Example coffee menu for the concept demo. Prices are placeholders.
export const MENU = [
  { slug: 'brown-sugar-boba-latte', img: 'golden-bubble-milk-tea', name: 'Brown Sugar Boba Latte', zh: '黑糖珍珠拿鐵', fam: 'Lattes', tea: '#b98250', foam: 0, pearls: 1, price: 350, tag: 'Bestseller', desc: "Double espresso, cold milk and brown sugar, with a generous scoop of our soft, chewy Golden Bubbles." },
  { slug: 'iced-cafe-latte', img: 'black-milk-tea', name: 'Iced Café Latte', zh: '冰拿鐵', fam: 'Lattes', tea: '#a06a3c', foam: 0, pearls: 0, price: 300, desc: "Two shots of espresso over cold milk and ice. Nothing to hide behind. The everyday classic." },
  { slug: 'caramel-boba-latte', img: 'oolong-milk-tea', name: 'Caramel Boba Latte', zh: '焦糖珍珠拿鐵', fam: 'Lattes', tea: '#c49563', foam: 0, pearls: 1, price: 370, desc: "Espresso, milk and buttery caramel, with Golden Bubbles waiting at the bottom." },
  { slug: 'vanilla-bean-latte', img: 'earl-grey-milk-tea', name: 'Vanilla Bean Latte', zh: '香草拿鐵', fam: 'Lattes', tea: '#c8a58a', foam: 0, pearls: 0, price: 360, tag: 'New', desc: "Real vanilla bean softens a smooth espresso latte. Light, fragrant and creamy." },
  { slug: 'salted-cream-cold-brew', img: 'black-tea-macchiato', name: 'Salted Cream Cold Brew', zh: '海鹽奶蓋冷萃', fam: 'Cream Cold Brew', tea: '#5e2810', foam: 1, pearls: 0, price: 380, tag: 'Signature', desc: "18-hour cold brew under a thick cap of lightly salted cream. Sip it at an angle to get both." },
  { slug: 'iced-caramel-macchiato', img: 'oolong-macchiato', name: 'Iced Caramel Macchiato', zh: '冰焦糖瑪奇朵', fam: 'Cream Cold Brew', tea: '#8a4a1c', foam: 1, pearls: 0, price: 390, desc: "Caramel-kissed espresso beneath a cool cloud of sweet cream." },
  { slug: 'honey-cream-cold-brew', img: 'green-tea-macchiato', name: 'Honey Cream Cold Brew', zh: '蜂蜜奶蓋冷萃', fam: 'Cream Cold Brew', tea: '#c9a43a', foam: 1, pearls: 0, price: 380, desc: "Golden blonde-roast cold brew with a silky honey cream cap." },
  { slug: 'dirty-matcha-cream', img: 'matcha-macchiato', name: 'Dirty Matcha Cream', zh: '抹茶濃縮奶蓋', fam: 'Cream Cold Brew', tea: '#6f8f2e', foam: 1, pearls: 0, price: 420, tag: 'Bestseller', desc: "Earthy matcha, a shot of espresso and a velvety cream cap. Layers you can see and taste." },
  { slug: 'passion-fruit-espresso-tonic', img: 'passion-fruit-green-tea', name: 'Passion Fruit Espresso Tonic', zh: '百香果咖啡通寧', fam: 'Fruit Coffee', tea: '#e0a21c', foam: 0, pearls: 0, price: 360, tag: 'Bestseller', desc: "Espresso floated over sparkling tonic and passion fruit. Bright, tangy and ice-cold." },
  { slug: 'lemon-espresso-tonic', img: 'lemon-green-tea', name: 'Lemon Espresso Tonic', zh: '檸檬咖啡通寧', fam: 'Fruit Coffee', tea: '#e9c64a', foam: 0, pearls: 0, price: 340, desc: "Fresh lemon, tonic and a light espresso shot. Clean, zesty and perfect for a Dhaka afternoon." },
  { slug: 'lychee-cold-brew', img: 'lychee-black-tea', name: 'Lychee Cold Brew', zh: '荔枝冷萃', fam: 'Fruit Coffee', tea: '#c0632e', foam: 0, pearls: 0, price: 360, desc: "Smooth cold brew with sweet, floral lychee." },
  { slug: 'peach-cold-brew', img: 'peach-oolong', name: 'Peach Cold Brew', zh: '蜜桃冷萃', fam: 'Fruit Coffee', tea: '#e99a5c', foam: 0, pearls: 0, price: 360, tag: 'New', desc: "Juicy peach slices over a light, fruity cold brew." },
  { slug: 'caramel-boba-frappe', img: 'passion-fruit-yogurt', name: 'Caramel Boba Frappé', zh: '焦糖珍珠冰沙咖啡', fam: 'Frappé', tea: '#e3c29a', foam: 0, pearls: 1, price: 400, desc: "Coffee, caramel and ice blended smooth, with Golden Bubbles at the bottom." },
  { slug: 'vanilla-cream-frappe', img: 'yogurt-green-tea', name: 'Vanilla Cream Frappé', zh: '香草冰沙咖啡', fam: 'Frappé', tea: '#eedcb8', foam: 0, pearls: 0, price: 380, desc: "Espresso blended with vanilla cream and ice. Our cult favourite." },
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

export const CATS = ['Coffee 101', 'Behind the bar', 'Community'];

export const POSTS = [
  {
    slug: 'golden-bubble-101', cat: 'Coffee 101', title: 'Golden Bubble 101: what makes our pearls golden', mins: 4, date: 'Dec 2026', color: '#c98a2a', hero: 'brown-sugar-boba-latte',
    dek: 'They look like ordinary tapioca pearls. They are not. Here is what goes into the bubble the brand is named for.',
    body: [
      'Ask a regular what they order at KOI Thé and the answer usually ends with the same two words: Golden Bubble. It is the topping the brand is known for in every city it opens in, and the one we get asked about most at the counter.',
      'Classic tapioca pearls are dark and dense. Golden Bubbles are lighter in colour and softer in bite, with a gentle sweetness that sits in the background rather than fighting the coffee. They are cooked in small batches through the day, because a pearl that sits too long loses its spring.',
      '>The pearl should never be the loudest thing in the cup. It should make you want the next sip.',
      'That is why we pair them most often with lattes. A full-bodied espresso and cold milk give the pearls something to lean against. Try them in a Brown Sugar Boba Latte first, then experiment: they work surprisingly well in a frappé too.',
      'One tip from the bar: give your cup a gentle swirl before the first sip, so the pearls lift off the bottom and you get them from the very start.',
    ],
  },
  {
    slug: 'sugar-ice-guide', cat: 'Coffee 101', title: 'Your cup, your way: a guide to sugar and ice levels', mins: 3, date: 'Nov 2026', color: '#e0a21c', hero: 'passion-fruit-espresso-tonic',
    dek: 'Zero, thirty, fifty, seventy, a hundred. What each level actually tastes like, and where to start.',
    body: [
      'Every KOI drink can be adjusted for sweetness and ice. It is one of the best parts of ordering at KOI, and one of the most confusing the first time you order.',
      'If you are new, start at 50% sugar. It is where most drinks taste the way they were designed: sweet enough to round off the bitterness, light enough to let the roast come through. Fruit coffees like the Passion Fruit Espresso Tonic are naturally sweeter, so many regulars drop to 30%.',
      '>Less ice does not mean less drink. It means more coffee and a slower melt.',
      'Ice works the same way. Normal ice keeps a drink cold through a long afternoon. Less ice gives you more coffee in the cup. No ice is best when you are drinking straight away.',
      'Not sure? Ask the barista behind the counter. Telling us what you usually like is the fastest way to your perfect cup.',
    ],
  },
  {
    slug: 'how-to-drink-macchiato', cat: 'Coffee 101', title: "Don't stir it yet: how to drink a cream cold brew", mins: 3, date: 'Oct 2026', color: '#5e2810', hero: 'salted-cream-cold-brew',
    dek: 'Our cream cold brews are built in layers. Here is how to get cream and coffee in the same sip.',
    body: [
      'A KOI cream cold brew arrives in two distinct layers: coffee below, a thick cap of signature cream on top. The temptation is to stir. Resist it, at least at first.',
      'Tilt the cup to about 45 degrees and sip from the rim, without a straw. The cream reaches you first, then the cold brew rushes through it. That contrast, rich then refreshing, is the whole point of the drink.',
      '>Cream first, then coffee. If you stir in the first minute, you lose the layer you paid for.',
      'Halfway through, the layers start to blend on their own. That is the moment to use the straw. Salted Cream Cold Brew is the classic; Dirty Matcha Cream is the one to photograph.',
    ],
  },
  {
    slug: 'tea-master-training', cat: 'Behind the bar', title: 'Inside the bar: how a KOI barista is trained', mins: 5, date: 'Sep 2026', color: '#6f8f2e', hero: 'dirty-matcha-cream',
    dek: 'Every cup made the same exact way takes practice. A look at what happens before anyone serves their first drink.',
    body: [
      'Consistency is the promise behind every KOI cup. A Brown Sugar Boba Latte in Gulshan should taste exactly like one in Uttara, and like one in Singapore. That does not happen by accident.',
      'Before serving customers, new team members go through structured training on grind size, extraction times, milk texture, shaking technique and the toppings station. Each step has a standard, and each standard has a reason.',
      '>Brewed fresh, never rushed. That is easy to print on a wall and hard to do at 6pm on a Friday.',
      'The hardest part is not the recipes. It is keeping the same care when there are twenty people in the queue. That is what the training is really about.',
    ],
  },
  {
    slug: 'dhaka-five-stores', cat: 'Community', title: 'Five neighbourhoods, one cup: a walk across our Dhaka stores', mins: 4, date: 'Aug 2026', color: '#e8738a', hero: 'peach-cold-brew',
    dek: 'From the flagship in Gulshan 2 to Uttara in the north, every store has its own regulars and its own rhythm.',
    body: [
      'Gulshan 2 is where it began: our flagship on Gulshan Avenue, opposite Azad Mosque. It is busiest in the late afternoon, when offices empty out.',
      'Banani, inside Bay\'s Bellavista, is a lunchtime store. Dhanmondi on Satmasjid Road belongs to students and families after class. Centrepoint, at Chef\'s Table, is where people come in groups.',
      '>Different neighbourhoods, different crowds, the same cup.',
      'And Uttara, our northernmost store on Sonargaon Janapath Road, has some of our most loyal regulars. Wherever you are in Dhaka, there is a KOI within reach.',
    ],
  },
  {
    slug: 'monthly-campaigns', cat: 'Community', title: 'Matchday, exam week and everything in between', mins: 3, date: 'Jul 2026', color: '#c0632e', hero: 'lychee-cold-brew',
    dek: 'We run something new almost every month. Here is how we pick what to celebrate.',
    body: [
      'Big football nights, the start of a school term, a cause worth supporting: our campaigns follow the moments people in Dhaka are already out and about for.',
      'Some months it is a matchday bundle for friends watching together. Some months part of every order goes to a cause. The idea is always the same: give people one more reason to share a cup.',
      '>Happiness is sharing KOI Thé. Our campaigns are just excuses to do it more often.',
      'Follow us to hear about the next one first.',
    ],
  },
];
