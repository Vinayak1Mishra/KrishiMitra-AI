"""
Verified Agricultural Disease Knowledge Base for KrishiMitra AI.
Covers symptoms, causal agents, organic remedies, chemical treatments, and prevention
for staple Indian crops (Soybean, Wheat, Gram/Chickpea, Tomato, Potato, Corn)
following ICAR, KVK, and State Agricultural University recommendations.
"""

DISEASE_KNOWLEDGE = {
    # --- SOYBEAN ---
    "Soybean___Yellow_Mosaic_Virus": {
        "crop": "Soybean",
        "name_hi": "सोयाबीन पीला मोज़ेक वायरस (YMV)",
        "name_en": "Soybean Yellow Mosaic Virus",
        "pathogen_type": "Viral (Vector: Whitefly Bemisia tabaci)",
        "severity": "Critical",
        "symptoms": "पत्तियों पर पीले और हरे रंग के अनियमित धब्बे (Mosaic pattern), नई पत्तियों का पीला पड़ना, पौधे का बौना रह जाना तथा फलियों का न बनना या सिकुड़ जाना।",
        "organic_treatment": [
            "खेत में 15-20 पीले चिपचिपे कार्ड (Yellow Sticky Traps) प्रति एकड़ लगाएं।",
            "5% नीम बीज अर्क (NSKE) या 0.5% नीम तेल (1500 ppm) का 3-5 मिली प्रति लीटर पानी की दर से छिड़काव करें।",
            "रोगग्रसित प्रारंभिक पौधों को तुरंत उखाड़कर गहरे गड्ढे में दबाएं।"
        ],
        "chemical_treatment": [
            "सफेद मक्खी नियंत्रण हेतु: थायामेथोक्सम 25% WG @ 40 ग्राम प्रति एकड़ या इमिडाक्लोप्रिड 17.8% SL @ 60 मिली प्रति एकड़।",
            "अथवा एसिटामिप्रिड 20% SP @ 50 ग्राम प्रति एकड़ 150-200 लीटर पानी में मिलाकर स्प्रे करें।"
        ],
        "prevention": [
            "YMV प्रतिरोधी किस्में लगाएं जैसे JS 20-34, JS 20-98, JS 20-69।",
            "बुवाई से पहले बीज को थायामेथोक्सम 30% FS (10 मिली/किलो बीज) से उपचारित करें।"
        ]
    },
    "Soybean___Rust": {
        "crop": "Soybean",
        "name_hi": "सोयाबीन गेरुआ / रस्ट रोग",
        "name_en": "Soybean Rust (Phakopsora pachyrhizi)",
        "pathogen_type": "Fungal",
        "severity": "High",
        "symptoms": "पत्तियों की निचली सतह पर छोटे, भूरे-भूरे उभरे हुए फफोले (Pustules) जो बाद में लाल-भूरे रंग के हो जाते हैं। पत्तियां समय से पहले पीली होकर झड़ने लगती हैं।",
        "organic_treatment": [
            "ट्राइकोडर्मा विरिडी (Trichoderma viride) @ 5 ग्राम प्रति लीटर पानी का छिड़काव करें।",
            "घोल योग्य गंधक (Wettable Sulphur 80% WP) @ 3 ग्राम प्रति लीटर का छिड़काव करें।"
        ],
        "chemical_treatment": [
            "हेक्साकोनाज़ोल 5% EC @ 1 मिली प्रति लीटर या टेबुकोनाज़ोल 25.9% EC @ 1 मिली/लीटर।",
            "अथवा प्रोपिकोनाज़ोल 25% EC @ 1 मिली प्रति लीटर पानी का तत्काल छिड़काव।"
        ],
        "prevention": [
            "खेत में अत्यधिक जल भराव न होने दें और जल निकास सुदृढ़ रखें।",
            "फसल चक्र अपनाएं; खेत के आसपास खरपतवार नष्ट करें।"
        ]
    },
    "Soybean___Healthy": {
        "crop": "Soybean",
        "name_hi": "स्वस्थ सोयाबीन पत्ती",
        "name_en": "Healthy Soybean Leaf",
        "pathogen_type": "None",
        "severity": "None",
        "symptoms": "पत्तियां पूरी तरह हरी, चमकदार और रोगमुक्त हैं। शिराएं सामान्य हैं और पौधे में सामान्य वृद्धि जारी है।",
        "organic_treatment": [
            "सामान्य वृद्धि बनाए रखने हेतु जीवामृत या वर्मीवाश (5%) का फोलियर स्प्रे करें।"
        ],
        "chemical_treatment": [
            "किसी रासायनिक कीटनाशक या फफूंदनाशक की आवश्यकता नहीं है।"
        ],
        "prevention": [
            "नियमित रूप से खेत का निरीक्षण करें और खरपतवार नियंत्रण बनाए रखें।"
        ]
    },

    # --- WHEAT ---
    "Wheat___Brown_Rust": {
        "crop": "Wheat",
        "name_hi": "गेहूं का भूरा / पर्ण रस्ट (Brown Rust)",
        "name_en": "Wheat Brown/Leaf Rust (Puccinia triticina)",
        "pathogen_type": "Fungal",
        "severity": "High",
        "symptoms": "पत्तियों की ऊपरी सतह पर छोटे, गोल या अंडाकार चमकीले नारंगी-भूरे रंग के बिखरे हुए फफोले। हाथ से छूने पर उंगलियों पर भूरा पाउडर लग जाता है।",
        "organic_treatment": [
            "बीमार पत्तों को काटकर नष्ट करें।",
            "नीम आधारित कवकनाशी या सल्फर 80% WP @ 2.5 ग्राम प्रति लीटर का छिड़काव।"
        ],
        "chemical_treatment": [
            "प्रोपिकोनाज़ोल 25% EC (टिल्ट) @ 1 मिली प्रति लीटर पानी का छिड़काव करें।",
            "आवश्यकता पड़ने पर 15 दिन बाद दूसरा छिड़काव टेबुकोनाज़ोल से करें।"
        ],
        "prevention": [
            "रस्ट प्रतिरोधी किस्में लगाएं जैसे GW 322, GW 273, HI 1544।",
            "नवंबर के प्रथम पखवाड़े में समय पर बुवाई करें।"
        ]
    },
    "Wheat___Yellow_Rust": {
        "crop": "Wheat",
        "name_hi": "गेहूं का पीला / धारीदार रस्ट (Yellow Rust)",
        "name_en": "Wheat Stripe / Yellow Rust (Puccinia striiformis)",
        "pathogen_type": "Fungal",
        "severity": "Critical",
        "symptoms": "पत्तियों पर शिराओं के समानांतर पीले रंग की लंबी-लंबी सीधी धारियों में फफोले दिखाई देते हैं। ठंडे और नम मौसम में तेजी से फैलता है।",
        "organic_treatment": [
            "रोग के शुरुआती लक्षण दिखते ही गंधक (सल्फर) पाउडर का भुरकाव करें।"
        ],
        "chemical_treatment": [
            "प्रोपिकोनाज़ोल 25% EC @ 1 मिली/लीटर या एज़ोक्सीस्ट्रोबिन 18.2% + डिफेनोकोनाज़ोल 11.4% SC @ 1 मिली/लीटर।"
        ],
        "prevention": [
            "प्रभावित क्षेत्रों में केवल प्रमाणित प्रतिरोधी बीज ही बोएं।"
        ]
    },
    "Wheat___Healthy": {
        "crop": "Wheat",
        "name_hi": "स्वस्थ गेहूं की पत्ती",
        "name_en": "Healthy Wheat Foliage",
        "pathogen_type": "None",
        "severity": "None",
        "symptoms": "पौधे का कनोपी घना, गहरा हरा और प्रकाश संश्लेषण हेतु पूर्णतः सक्रिय है।",
        "organic_treatment": [
            "कल्ले (Tillering) निकलते समय 19:19:19 घुलनशील खाद का स्प्रे करें।"
        ],
        "chemical_treatment": ["किसी दवा की आवश्यकता नहीं है।"],
        "prevention": ["क्राउन रूट और गभोट अवस्था पर समय पर सिंचाई करें।"]
    },

    # --- CHICKPEA / GRAM ---
    "Chickpea___Ascochyta_Blight": {
        "crop": "Chickpea",
        "name_hi": "चने का झुलसा रोग (Ascochyta Blight)",
        "name_en": "Chickpea Ascochyta Blight",
        "pathogen_type": "Fungal",
        "severity": "High",
        "symptoms": "पत्तियों, तनों और फलियों पर गोलाकार भूरे रंग के धब्बे जिनके केंद्र में काले बिंदु होते हैं। तने के चारों ओर गहरा छल्ला बनने से शाखा ऊपर से टूट जाती है।",
        "organic_treatment": [
            "ट्राइकोडर्मा विरिडी से बीज शोधन और बायो-स्प्रे @ 5 ग्राम/लीटर।"
        ],
        "chemical_treatment": [
            "क्लोरोथैलोनिल 75% WP @ 2 ग्राम/लीटर या मैंकोजेब 75% WP @ 2.5 ग्राम/लीटर।"
        ],
        "prevention": [
            "फसल चक्र अपनाएं, कम से कम 2 वर्ष चने के खेत में दालें न लगाएं।"
        ]
    },
    "Chickpea___Healthy": {
        "crop": "Chickpea",
        "name_hi": "स्वस्थ चना पौधा",
        "name_en": "Healthy Chickpea",
        "pathogen_type": "None",
        "severity": "None",
        "symptoms": "पौधा हरा-भरा, पत्तियां चमकदार और जड़ों में स्वस्थ राइजोबियम ग्रंथियां उपस्थित हैं।",
        "organic_treatment": ["फूल आते समय 2% यूरिया या एनपीके का स्प्रे लाभकारी होता है।"],
        "chemical_treatment": ["दवा की आवश्यकता नहीं।"],
        "prevention": ["इल्ली (Pod Borer) की निगरानी हेतु फेरोमोन ट्रैप लगाएं।"]
    },

    # --- TOMATO ---
    "Tomato___Early_blight": {
        "crop": "Tomato",
        "name_hi": "टमाटर का अगेती झुलसा (Early Blight)",
        "name_en": "Tomato Early Blight",
        "pathogen_type": "Fungal",
        "severity": "High",
        "symptoms": "निचली पत्तियों पर गहरे भूरे रंग के गोल छल्लेदार धब्बे (Target board pattern) और पीला घेरा।",
        "organic_treatment": [
            "कॉपर हाइड्रोक्साइड @ 2.5 ग्राम प्रति लीटर पानी का छिड़काव।",
            "संक्रमित निचली पत्तियों को तोड़कर खेत से दूर नष्ट करें।"
        ],
        "chemical_treatment": [
            "मैंकोजेब 75% WP @ 2.5 ग्राम/लीटर या डिफेनोकोनाज़ोल 25% EC @ 0.5 मिली/लीटर।"
        ],
        "prevention": [
            "ड्रिप सिंचाई करें ताकि पत्तियां गीली न रहें। मल्चिंग का उपयोग करें।"
        ]
    },
    "Tomato___Late_blight": {
        "crop": "Tomato",
        "name_hi": "टमाटर का पछेती झुलसा (Late Blight)",
        "name_en": "Tomato Late Blight",
        "pathogen_type": "Oomycete",
        "severity": "Critical",
        "symptoms": "पत्तियों के किनारों पर पानी से भीगे भूरे-काले धब्बे और निचली सतह पर सफेद रुई जैसी फफूंद।",
        "organic_treatment": [
            "बोर्डो मिश्रण (1%) या कॉपर ऑक्सीक्लोराइड का छिड़काव।"
        ],
        "chemical_treatment": [
            "मेटालैक्सिल 8% + मैंकोजेब 64% WP (रिडोमिल) @ 2.5 ग्राम प्रति लीटर।"
        ],
        "prevention": [
            "प्रतिरोधी किस्में लगाएं और खेत में हवा का आवागमन सुनिश्चित करें।"
        ]
    },
    "Tomato___healthy": {
        "crop": "Tomato",
        "name_hi": "स्वस्थ टमाटर पत्ती",
        "name_en": "Healthy Tomato",
        "pathogen_type": "None",
        "severity": "None",
        "symptoms": "पत्तियां हरी, स्वस्थ और किसी भी प्रकार के दाग-धब्बों से मुक्त हैं।",
        "organic_treatment": ["नियमित जैविक खाद व नीम अर्क का छिड़काव करें।"],
        "chemical_treatment": ["दवा की आवश्यकता नहीं।"],
        "prevention": ["फलों को मिट्टी के सीधे संपर्क से बचाने के लिए स्टेकिंग करें।"]
    },

    # --- POTATO ---
    "Potato___Late_blight": {
        "crop": "Potato",
        "name_hi": "आलू का पछेती झुलसा (Late Blight)",
        "name_en": "Potato Late Blight",
        "pathogen_type": "Oomycete",
        "severity": "Critical",
        "symptoms": "पत्तियों के सिरों पर काले-भूरे पानी सोखे हुए धब्बे, सफेद फफूंद और कंदों का सड़ना।",
        "organic_treatment": ["कॉपर ऑक्सीक्लोराइड 50% WP @ 3 ग्राम/लीटर।"],
        "chemical_treatment": [
            "डाइमेथोमॉर्फ 50% WP @ 1 ग्राम/लीटर + मैंकोजेब @ 2 ग्राम/लीटर।"
        ],
        "prevention": [
            "कुफरी ख्याति या कुफरी गिरिधारी जैसी रोग प्रतिरोधी किस्में बोएं।"
        ]
    },
    "Potato___healthy": {
        "crop": "Potato",
        "name_hi": "स्वस्थ आलू पौधा",
        "name_en": "Healthy Potato",
        "pathogen_type": "None",
        "severity": "None",
        "symptoms": "पत्तियां पूरी तरह स्वस्थ, तना मजबूत और कंद का विकास सामान्य है।",
        "organic_treatment": ["मिट्टी चढ़ाने (Earthing up) के समय वर्मीकम्पोस्ट दें।"],
        "chemical_treatment": ["दवा की आवश्यकता नहीं।"],
        "prevention": ["प्रमाणित रोगमुक्त बीज कंदों का ही प्रयोग करें।"]
    }
}

DEFAULT_DISEASE_INFO = {
    "crop": "Plant Leaf",
    "name_hi": "अज्ञात / अनिश्चित लक्षण",
    "name_en": "Uncertain / Unclassified Condition",
    "pathogen_type": "Under Evaluation",
    "severity": "Medium",
    "symptoms": "पत्ती पर असमान रंगत या धब्बे स्पष्ट रूप से ज्ञात पैथोजन से मेल नहीं खा रहे हैं।",
    "organic_treatment": [
        "संक्रमित भाग को साफ करके स्थानीय कृषि विशेषज्ञ (KVK) को दिखाएं।",
        "सुरक्षा की दृष्टि से नीम तेल (1500 ppm) का हल्का स्प्रे करें।"
    ],
    "chemical_treatment": [
        "निश्चित पहचान के बिना रासायनिक छिड़काव न करें।"
    ],
    "prevention": [
        "संतुलित सिंचाई और पर्याप्त जल निकास बनाए रखें।"
    ]
}
