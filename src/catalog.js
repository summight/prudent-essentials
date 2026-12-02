export const products = [
  { id: 'oat', name: 'Oat Flour', pack: '1 kg', price: 4800, image: 'IMG_7364.jpeg', description: 'Finely milled whole oats for porridge, pancakes and baking.' },
  { id: 'yam-classic', name: 'Yam Flour', pack: '2 kg · Classic Pack', price: 12200, image: 'IMG_7363.jpeg', description: 'Finely milled yam flour for preparing àmàlà.' },
  { id: 'yam-family', name: 'Yam Flour', pack: '2 kg · Family Value Pack', price: 12200, image: 'IMG_7362.jpeg', description: 'Yam flour in the Family Value packaging.' },
];

const money = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 });
export const formatMoney = amount => money.format(amount);
