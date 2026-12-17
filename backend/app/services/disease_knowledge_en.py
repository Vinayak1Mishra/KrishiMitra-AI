"""English text for every entry in disease_knowledge.py: (symptoms, organic, chemical, prevention)."""

DISEASE_KNOWLEDGE_EN = {
    "Soybean___Yellow_Mosaic_Virus": (
        "Irregular yellow and green patches (mosaic), young leaves turning yellow, stunted plants, and pods that fail to form or shrivel.",
        ["Put up 15-20 yellow sticky traps per acre.",
         "Spray 5% neem seed kernel extract, or 0.5% neem oil (1500 ppm) at 3-5 ml per litre of water.",
         "Pull out early infected plants and bury them in a deep pit."],
        ["For whitefly: Thiamethoxam 25% WG at 40 g per acre, or Imidacloprid 17.8% SL at 60 ml per acre.",
         "Or Acetamiprid 20% SP at 50 g per acre in 150-200 litres of water."],
        ["Grow tolerant varieties such as JS 20-34, JS 20-98 or JS 20-69.",
         "Treat seed before sowing with Thiamethoxam 30% FS (10 ml per kg of seed)."]),
    "Soybean___Rust": (
        "Small raised brown pustules on the underside of leaves that turn reddish brown. Leaves yellow and drop early.",
        ["Spray Trichoderma viride at 5 g per litre of water.", "Spray wettable sulphur 80% WP at 3 g per litre."],
        ["Hexaconazole 5% EC at 1 ml per litre, or Tebuconazole 25.9% EC at 1 ml per litre.",
         "Or spray Propiconazole 25% EC at 1 ml per litre of water without delay."],
        ["Do not let water stand in the field; keep drains open.", "Rotate crops and clear weeds around the field."]),
    "Soybean___Healthy": (
        "Leaves are green and free of disease. Veins look normal and the plant is growing well.",
        ["Spray Jeevamrut or 5% vermiwash to keep growth steady."], ["No insecticide or fungicide is needed."],
        ["Walk the field regularly and keep weeds under control."]),
    "Wheat___Brown_Rust": (
        "Small, round or oval, bright orange-brown pustules scattered over the upper leaf surface. They leave brown powder on your fingers.",
        ["Cut and destroy diseased leaves.", "Spray a neem-based fungicide or sulphur 80% WP at 2.5 g per litre."],
        ["Spray Propiconazole 25% EC at 1 ml per litre of water.", "If needed, spray Tebuconazole 15 days later."],
        ["Grow rust-tolerant varieties such as GW 322, GW 273 or HI 1544.", "Sow on time, in the first half of November."]),
    "Wheat___Yellow_Rust": (
        "Long yellow stripes of pustules running parallel to the leaf veins. Spreads fast in cool, damp weather.",
        ["Dust with sulphur powder as soon as the first signs appear."],
        ["Propiconazole 25% EC at 1 ml per litre, or Azoxystrobin 18.2% + Difenoconazole 11.4% SC at 1 ml per litre."],
        ["In affected areas, sow only certified resistant seed."]),
    "Wheat___Healthy": (
        "The canopy is dense, dark green and healthy.",
        ["Spray water-soluble 19:19:19 at tillering."], ["No treatment is needed."],
        ["Irrigate on time at the crown root and booting stages."]),
    "Chickpea___Ascochyta_Blight": (
        "Round brown spots with black dots at the centre on leaves, stems and pods. Dark rings around the stem make branches snap.",
        ["Treat seed with Trichoderma viride and spray it at 5 g per litre."],
        ["Chlorothalonil 75% WP at 2 g per litre, or Mancozeb 75% WP at 2.5 g per litre."],
        ["Rotate crops; keep pulses off an affected field for at least 2 years."]),
    "Chickpea___Healthy": (
        "The plant is green with glossy leaves and healthy growth.",
        ["A 2% urea or NPK spray at flowering helps."], ["No treatment is needed."],
        ["Set pheromone traps to watch for pod borer."]),
    "Tomato___Early_blight": (
        "Dark brown ringed spots (a target-board pattern) with a yellow halo, starting on the lower leaves.",
        ["Spray copper hydroxide at 2.5 g per litre of water.", "Remove infected lower leaves and destroy them away from the field."],
        ["Mancozeb 75% WP at 2.5 g per litre, or Difenoconazole 25% EC at 0.5 ml per litre."],
        ["Use drip irrigation so leaves stay dry, and mulch the soil."]),
    "Tomato___Late_blight": (
        "Water-soaked brown-black patches at the leaf edges, with white cottony growth underneath.",
        ["Spray 1% Bordeaux mixture or copper oxychloride."],
        ["Metalaxyl 8% + Mancozeb 64% WP at 2.5 g per litre."],
        ["Grow resistant varieties and keep air moving through the crop."]),
    "Tomato___healthy": (
        "Leaves are green, healthy and free of spots.",
        ["Keep up regular organic manure and neem extract sprays."], ["No treatment is needed."],
        ["Stake the plants to keep fruit off the soil."]),
    "Potato___Late_blight": (
        "Water-soaked black-brown patches at leaf tips, white mould, and rotting tubers.",
        ["Copper oxychloride 50% WP at 3 g per litre."],
        ["Dimethomorph 50% WP at 1 g per litre + Mancozeb at 2 g per litre."],
        ["Sow tolerant varieties such as Kufri Khyati or Kufri Girdhari."]),
    "Potato___healthy": (
        "Leaves are fully healthy, stems are strong and tubers are developing normally.",
        ["Add vermicompost when earthing up."], ["No treatment is needed."],
        ["Use only certified disease-free seed tubers."]),
}

DEFAULT_DISEASE_INFO_EN = (
    "The discolouration does not clearly match a known disease.",
    ["Take an affected leaf to your local KVK expert.", "As a precaution, a light neem oil (1500 ppm) spray is safe."],
    ["Do not spray chemicals until the problem is identified."],
    ["Keep irrigation balanced and drainage open."],
)
