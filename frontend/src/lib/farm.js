// Names and options shared by every page. Values match what the API expects.
const CROPS = [
  ['Soybean', 'सोयाबीन', /soy|सोया/i],
  ['Wheat', 'गेहूं', /wheat|गेह/i],
  ['Green gram', 'मूंग', /green gram|moong|mung/i],
  ['Black gram', 'उड़द', /black gram|urad/i],
  ['Gram', 'चना', /gram|chickpea|chana|चन/i],
  ['Corn', 'मक्का', /corn|maize|मक्क/i],
  ['Mustard', 'सरसों', /mustard|सरस/i],
  ['Cotton', 'कपास', /cotton|कपास/i],
  ['Pigeonpea', 'अरहर', /pigeon|arhar|tur/i],
  ['Lentil', 'मसूर', /lentil|masur/i],
  ['Rice', 'धान', /rice|paddy/i],
  ['Moth bean', 'मोठ', /moth/i],
  ['Tomato', 'टमाटर', /tomato/i],
  ['Potato', 'आलू', /potato/i],
];

export const cropName = (name, lang) => {
  const hit = CROPS.find(([, , re]) => re.test(name || ''));
  return hit ? hit[lang === 'hi' ? 1 : 0] : name;
};

export const FIELD_CROPS = ['Soybean', 'Wheat', 'Gram', 'Corn', 'Mustard', 'Cotton'];
export const LEAF_CROPS = ['Soybean', 'Wheat', 'Chickpea', 'Tomato', 'Potato'];

// [value, Hindi, English]
export const SEASONS = [
  ['Kharif', 'खरीफ', 'Kharif'],
  ['Rabi', 'रबी', 'Rabi'],
  ['Zaid', 'जायद', 'Zaid'],
];
export const SOILS = [
  ['Deep Black Cotton Soil', 'गहरी काली मिट्टी', 'Deep black cotton soil'],
  ['Medium Black Soil', 'मध्यम काली मिट्टी', 'Medium black soil'],
  ['Alluvial Soil', 'जलोढ़ मिट्टी', 'Alluvial soil'],
  ['Red Loamy Soil', 'लाल दोमट मिट्टी', 'Red loam'],
  ['Sandy Loam Soil', 'बलुई दोमट मिट्टी', 'Sandy loam'],
];
export const IRRIGATION = [
  ['Rainfed Only (Barani)', 'केवल बारिश', 'Rain only'],
  ['Limited Irrigation (2-3 times)', '2-3 सिंचाई', '2-3 irrigations'],
  ['Full Irrigation (Tubewell/Canal)', 'पूरी सिंचाई', 'Full irrigation'],
  ['Drip/Sprinkler Modern System', 'ड्रिप या स्प्रिंकलर', 'Drip or sprinkler'],
];
export const WATER_SOURCES = [
  ['Tubewell', 'ट्यूबवेल', 'Tubewell'],
  ['Canal', 'नहर', 'Canal'],
  ['Well', 'कुआं', 'Well'],
  ['Drip / Sprinkler', 'ड्रिप या स्प्रिंकलर', 'Drip or sprinkler'],
  ['Rainfed', 'केवल बारिश', 'Rain only'],
];
export const STAGES = [
  ['sowing_planned', 'बुवाई बाकी', 'To be sown'],
  ['vegetative', 'बढ़वार', 'Growing'],
  ['flowering', 'फूल', 'Flowering'],
  ['pod_grain_fill', 'दाना भराव', 'Grain filling'],
  ['maturity_harvest', 'कटाई योग्य', 'Ready to harvest'],
];
export const DISTRICTS = [
  ['Indore', 'इंदौर', 'Indore'], ['Ujjain', 'उज्जैन', 'Ujjain'], ['Dewas', 'देवास', 'Dewas'], ['Dhar', 'धार', 'Dhar'],
  ['Khargone', 'खरगोन', 'Khargone'], ['Sehore', 'सीहोर', 'Sehore'], ['Mandsaur', 'मंदसौर', 'Mandsaur'], ['Bhopal', 'भोपाल', 'Bhopal'],
  ['Ratlam', 'रतलाम', 'Ratlam'], ['Khandwa', 'खंडवा', 'Khandwa'], ['Jabalpur', 'जबलपुर', 'Jabalpur'], ['Gwalior', 'ग्वालियर', 'Gwalior'],
];

export const optionName = (options, value, lang) => {
  const hit = options.find(([v]) => v.toLowerCase() === (value || '').toLowerCase());
  return hit ? hit[lang === 'hi' ? 1 : 2] : value || '';
};

export function currentSeason(date = new Date()) {
  const m = date.getMonth() + 1;
  if (m >= 6 && m <= 9) return 'Kharif';
  return m >= 4 && m <= 5 ? 'Zaid' : 'Rabi';
}

// Which irrigation class the yield model should use for a farm's water source
export const irrigationClass = (source = '') =>
  /drip|sprink/i.test(source) ? IRRIGATION[3][0] : /rain/i.test(source) ? IRRIGATION[0][0] : IRRIGATION[2][0];

// Soil Health Card rating limits, kg per hectare (pH has no unit): [scale start, low/medium, medium/high, scale end]
export const NUTRIENTS = {
  nitrogen: { hi: 'नाइट्रोजन', en: 'Nitrogen', symbol: 'N', limits: [0, 280, 560, 840] },
  phosphorus: { hi: 'फास्फोरस', en: 'Phosphorus', symbol: 'P', limits: [0, 10, 25, 45] },
  potassium: { hi: 'पोटाश', en: 'Potassium', symbol: 'K', limits: [0, 110, 280, 450] },
  soil_ph: { hi: 'pH मान', en: 'Soil pH', symbol: 'pH', limits: [5, 6.5, 7.5, 9] },
};

export function rate(key, value) {
  const [, low, high] = NUTRIENTS[key].limits;
  const i = value < low ? 0 : value <= high ? 1 : 2;
  return key === 'soil_ph'
    ? { i, hi: ['अम्लीय', 'सामान्य', 'क्षारीय'][i], en: ['Acidic', 'Neutral', 'Alkaline'][i] }
    : { i, hi: ['कम', 'मध्यम', 'अधिक'][i], en: ['Low', 'Medium', 'High'][i] };
}

export const DEMO_SOIL = { nitrogen: 260, phosphorus: 22, potassium: 310, soil_ph: 7.3 };

export const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export const shortDate = (iso, lang, opts = { day: 'numeric', month: 'short' }) =>
  new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString(lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN', opts);
