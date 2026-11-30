import { describe, expect, it } from "vitest";
import { buildProductFacts, matchCategory } from "../src/enrich";
import { enrichProduct } from "../src/enrich/fromSource";
import { ingredientDataQuality } from "../src/enrich/quality";
import { loadKnowledgeBase, normalizeText } from "../src/refdata";
import type { CategoryDef, KnowledgeBase } from "../src/types";

/**
 * Niche allergies and intolerances: positive and negative label cases run through the real
 * buildProductFacts with the knowledge base in data/categories.json.
 */
const kb: KnowledgeBase = loadKnowledgeBase();
const facts = (text: string) => buildProductFacts(text, kb);
const cat = (id: string) => kb.categories.find((c) => c.id === id)!;

type Expect = "definite" | "possible" | "none";
/** Strongest result for one category: definite (outside "May contain") beats possible beats none. */
function certainty(text: string, id: string): Expect {
  const hits = facts(text).categoryHits.filter((h) => h.categoryId === id);
  if (!hits.length) return "none";
  return hits.some((h) => h.certainty === "definite" && !h.fromMayContain) ? "definite" : "possible";
}

const NEW_IDS = [
  "celery", "lupin", "crustacean", "mollusc", "buckwheat", "corn", "oats", "rice", "pea", "chickpea", "lentil",
  "coconut", "kiwi", "latex_fruit", "rosaceae_fruit", "citrus", "sunflower", "poppy_seed", "flaxseed", "alpha_gal",
  "mushroom", "yeast", "cocoa", "nightshade", "allium", "glutamates", "food_dyes", "nitrites", "carrageenan",
  "polyols",
];

describe("niche categories are in the knowledge base", () => {
  it("has every niche category, each id once", () => {
    const ids = new Set(kb.categories.map((c) => c.id));
    expect(NEW_IDS.filter((id) => !ids.has(id))).toEqual([]);
    expect(ids.size).toBe(kb.categories.length);
  });
});

// [category, ingredient statement, expected]
const CASES: Array<[string, string, Expect]> = [
  // ---------------------------------------------------------------- EU 14 gaps
  ["celery", "celery", "definite"],
  ["celery", "celeriac puree", "definite"],
  ["celery", "celery salt", "definite"],
  ["celery", "spices (celery seed, black pepper)", "definite"],
  ["celery", "vegetable stock (water, carrot, onion, celery)", "definite"],
  ["celery", "mirepoix", "definite"],
  ["celery", "cultured celery powder", "definite"],
  ["celery", "bouillon", "possible"],
  ["celery", "sugar. May contain: celery", "possible"],
  ["celery", "celery-free seasoning", "none"],
  ["celery", "cellulose, parsley", "none"],

  ["lupin", "lupin flour", "definite"],
  ["lupin", "lupine protein", "definite"],
  ["lupin", "lupini beans", "definite"],
  ["lupin", "lupins", "definite"],
  ["lupin", "flour. Contains: lupin", "definite"],
  ["lupin", "wheat flour, pea flour", "none"],

  ["crustacean", "shrimp", "definite"],
  ["crustacean", "king prawns", "definite"],
  ["crustacean", "crab extract", "definite"],
  ["crustacean", "langostinos", "definite"],
  ["crustacean", "shrimp paste (belacan)", "definite"],
  ["crustacean", "rice. Contains: crustaceans", "definite"],
  ["crustacean", "shellfish extract", "possible"],
  ["crustacean", "seafood stock", "possible"],
  ["crustacean", "glucosamine", "possible"],
  ["crustacean", "squid", "none"],
  ["crustacean", "mussels, oyster sauce", "none"],
  ["crustacean", "crab apple jelly", "none"],
  ["crustacean", "lobster mushroom", "none"],

  ["mollusc", "squid", "definite"],
  ["mollusc", "calamari rings", "definite"],
  ["mollusc", "mussels", "definite"],
  ["mollusc", "oyster sauce", "definite"],
  ["mollusc", "whelks", "definite"],
  ["mollusc", "snails", "definite"],
  ["mollusc", "escargot", "definite"],
  ["mollusc", "clam juice", "definite"],
  ["mollusc", "rice. Contains: molluscs", "definite"],
  ["mollusc", "shellfish", "possible"],
  ["mollusc", "shrimp", "none"],
  ["mollusc", "oyster mushrooms", "none"],
  ["mollusc", "oyster crackers", "none"],
  ["mollusc", "king oyster mushrooms", "none"],
  ["mollusc", "scalloped potatoes", "none"],

  // ---------------------------------------------------------------- existing categories, extended or fixed
  ["shellfish", "whelks", "definite"],
  ["shellfish", "escargot", "definite"],
  ["shellfish", "shrimp", "definite"],
  ["shellfish", "seafood mix", "possible"],
  ["shellfish", "oyster crackers", "none"],
  ["shellfish", "lobster mushroom", "none"],
  ["shellfish", "king oyster", "none"],
  ["seafood", "seafood extract", "definite"],
  ["seafood", "caviar", "definite"],
  ["seafood", "cockles", "definite"],
  ["seafood", "oyster crackers", "none"],
  ["fish", "caviar", "definite"],
  ["fish", "tarama", "definite"],
  ["fish", "bonito flakes", "definite"],
  ["fish", "katsuobushi", "definite"],
  ["fish", "unagi", "definite"],
  ["fish", "sea bass", "definite"],
  ["fish", "lemon sole", "definite"],
  ["fish", "pangasius fillet", "definite"],
  ["fish", "dashi", "possible"],
  ["fish", "eggplant caviar", "none"],
  ["fish", "venison (roe deer)", "none"],
  ["fish", "texas caviar (black-eyed peas, corn)", "none"],

  ["wheat", "atta", "definite"],
  ["wheat", "udon noodles", "definite"],
  ["wheat", "freekeh", "definite"],
  ["wheat", "soba noodles (wheat flour, buckwheat flour)", "definite"],
  ["wheat", "orzo", "possible"],
  ["wheat", "rusk", "possible"],
  ["wheat", "flour", "possible"],
  ["wheat", "buckwheat", "none"],
  ["wheat", "buckwheat flour", "none"],
  ["wheat", "buckwheat groats", "none"],
  ["wheat", "lupin flour", "none"],
  ["wheat", "gram flour", "none"],
  ["wheat", "chestnut flour", "none"],
  ["wheat", "rye flour", "none"],
  ["wheat", "peanut flour", "none"],
  ["wheat", "corn masa flour", "none"],
  ["wheat", "maize flour", "none"],
  ["wheat", "sunflower seed flour", "none"],
  ["wheat", "cricket flour", "none"],
  ["gluten", "buckwheat", "none"],
  ["gluten", "buckwheat flour", "none"],
  ["gluten", "kasha", "none"],
  ["gluten", "rye flour", "definite"],
  ["gluten", "orzo", "definite"],
  ["gluten", "gluten-free oats", "none"],
  ["gluten", "oats", "possible"],

  ["soy", "soja lecithin", "definite"],
  ["soy", "natto", "definite"],
  ["soy", "liquid aminos", "definite"],
  ["soy", "coconut aminos", "none"],
  ["soy", "coconut liquid aminos", "none"],
  ["sesame", "gomasio", "definite"],
  ["sesame", "za'atar", "possible"],
  ["sesame", "dukkah", "possible"],
  ["tree_nut", "hazelnuts", "definite"],
  ["tree_nut", "chestnut flour", "definite"],
  ["tree_nut", "chestnut mushrooms", "none"],
  ["tree_nut", "tiger nuts", "none"],
  ["tree_nut", "nutmeg", "none"],
  ["tree_nut", "coconut", "none"],
  ["pork", "speck", "definite"],
  ["pork", "vanilla bean specks", "none"],
  ["potassium_additives", "preservative (E249)", "definite"],
  ["potassium_additives", "E252", "definite"],

  // ---------------------------------------------------------------- cereals and pseudo-cereals
  ["buckwheat", "buckwheat flour", "definite"],
  ["buckwheat", "soba noodles", "definite"],
  ["buckwheat", "buckwheat groats", "definite"],
  ["buckwheat", "kasha", "possible"],
  ["buckwheat", "galettes", "possible"],
  ["buckwheat", "sugar. May contain: buckwheat", "possible"],
  ["buckwheat", "wheat flour", "none"],
  ["buckwheat", "sugar. Contains: wheat", "none"],

  ["corn", "corn starch", "definite"],
  ["corn", "cornstarch", "definite"],
  ["corn", "cornmeal", "definite"],
  ["corn", "maize", "definite"],
  ["corn", "modified maize starch", "definite"],
  ["corn", "corn syrup", "definite"],
  ["corn", "high fructose corn syrup", "definite"],
  ["corn", "HFCS", "definite"],
  ["corn", "popcorn", "definite"],
  ["corn", "polenta", "definite"],
  ["corn", "hominy", "definite"],
  ["corn", "masa harina", "definite"],
  ["corn", "corn masa flour treated with lime", "definite"],
  ["corn", "baking powder (sodium bicarbonate, corn starch)", "definite"],
  ["corn", "dextrose", "possible"],
  ["corn", "maltodextrin", "possible"],
  ["corn", "glucose syrup", "possible"],
  ["corn", "modified food starch", "possible"],
  ["corn", "starch", "possible"],
  ["corn", "baking powder", "possible"],
  ["corn", "tortilla", "possible"],
  ["corn", "peppercorns", "none"],
  ["corn", "unicorn sprinkles", "none"],
  ["corn", "corn salad", "none"],
  ["corn", "cornflower petals", "none"],
  ["corn", "corn-fed chicken", "none"],
  ["corn", "acorn squash", "none"],
  ["corn", "corned beef", "none"],
  ["corn", "Cornish sea salt", "none"],
  ["corn", "potato starch", "none"],
  ["corn", "modified tapioca starch", "none"],
  ["corn", "tapioca maltodextrin", "none"],
  ["corn", "flour tortilla", "none"],

  ["oats", "rolled oats", "definite"],
  ["oats", "gluten-free oats", "definite"],
  ["oats", "oat flour", "definite"],
  ["oats", "oatmeal", "definite"],
  ["oats", "oat milk", "definite"],
  ["oats", "oat beta-glucan", "definite"],
  ["oats", "oatcakes", "definite"],
  ["oats", "granola", "possible"],
  ["oats", "muesli", "possible"],
  ["oats", "goat cheese", "none"],
  ["oats", "barley", "none"],

  ["rice", "rice flour", "definite"],
  ["rice", "rice vinegar", "definite"],
  ["rice", "rice wine vinegar", "definite"],
  ["rice", "brown rice syrup", "definite"],
  ["rice", "rice bran oil", "definite"],
  ["rice", "basmati rice", "definite"],
  ["rice", "mochi", "definite"],
  ["rice", "glutinous rice flour", "definite"],
  ["rice", "wild rice", "definite"],
  ["rice", "mirin", "possible"],
  ["rice", "sake", "possible"],
  ["rice", "licorice extract", "none"],
  ["rice", "liquorice", "none"],
  ["rice", "cauliflower rice", "none"],
  ["rice", "riced cauliflower", "none"],
  ["rice", "konjac rice", "none"],
  ["alcohol", "rice wine vinegar", "none"],
  ["alcohol", "rice vinegar", "none"],

  // ---------------------------------------------------------------- legumes
  ["pea", "pea protein", "definite"],
  ["pea", "pea protein isolate", "definite"],
  ["pea", "split peas", "definite"],
  ["pea", "green peas", "definite"],
  ["pea", "pea fibre", "definite"],
  ["pea", "petits pois", "definite"],
  ["pea", "snow peas", "definite"],
  ["pea", "plant protein", "possible"],
  ["pea", "peanuts", "none"],
  ["pea", "peanut butter", "none"],
  ["pea", "chickpeas", "none"],
  ["pea", "chick peas", "none"],
  ["pea", "black-eyed peas", "none"],
  ["pea", "pigeon peas", "none"],
  ["pea", "butterfly pea flower extract", "none"],
  ["peanut", "pea protein", "none"],
  ["peanut", "chickpeas", "none"],

  ["chickpea", "chickpeas", "definite"],
  ["chickpea", "chick peas", "definite"],
  ["chickpea", "garbanzo beans", "definite"],
  ["chickpea", "gram flour", "definite"],
  ["chickpea", "besan", "definite"],
  ["chickpea", "hummus", "definite"],
  ["chickpea", "aquafaba", "definite"],
  ["chickpea", "chana dal", "definite"],
  ["chickpea", "falafel", "possible"],
  ["chickpea", "graham flour", "none"],
  ["chickpea", "green peas", "none"],
  ["chickpea", "peanuts", "none"],

  ["lentil", "red lentils", "definite"],
  ["lentil", "lentil pasta (red lentil flour)", "definite"],
  ["lentil", "masoor dal", "definite"],
  ["lentil", "urad dal", "possible"],
  ["lentil", "dhal", "possible"],
  ["lentil", "lentinula edodes extract", "none"],

  // ---------------------------------------------------------------- fruit
  ["coconut", "coconut milk", "definite"],
  ["coconut", "desiccated coconut", "definite"],
  ["coconut", "coconut oil", "definite"],
  ["coconut", "coconut aminos", "definite"],
  ["coconut", "copra", "definite"],
  ["coconut", "MCT oil", "possible"],
  ["coconut", "cocoa butter", "none"],
  ["coconut", "chocolate", "none"],
  ["dairy", "coconut milk", "none"],

  ["kiwi", "kiwi fruit", "definite"],
  ["kiwi", "kiwifruit", "definite"],
  ["kiwi", "kiwiberries", "definite"],
  ["kiwi", "golden kiwi puree", "definite"],
  ["kiwi", "kiwano", "none"],

  ["latex_fruit", "banana puree", "definite"],
  ["latex_fruit", "plantain chips", "definite"],
  ["latex_fruit", "avocado oil", "definite"],
  ["latex_fruit", "guacamole", "definite"],
  ["latex_fruit", "chestnut flour", "definite"],
  ["latex_fruit", "kiwifruit", "definite"],
  ["latex_fruit", "papaya", "possible"],
  ["latex_fruit", "papain", "possible"],
  ["latex_fruit", "banana peppers", "none"],
  ["latex_fruit", "banana shallots", "none"],
  ["latex_fruit", "water chestnuts", "none"],
  ["latex_fruit", "chestnut mushrooms", "none"],
  ["latex_fruit", "horse chestnut extract", "none"],

  ["rosaceae_fruit", "apple puree", "definite"],
  ["rosaceae_fruit", "apple cider vinegar", "definite"],
  ["rosaceae_fruit", "dried apricots", "definite"],
  ["rosaceae_fruit", "cherries", "definite"],
  ["rosaceae_fruit", "plums", "definite"],
  ["rosaceae_fruit", "peaches", "definite"],
  ["rosaceae_fruit", "pear juice concentrate", "definite"],
  ["rosaceae_fruit", "prunes", "definite"],
  ["rosaceae_fruit", "kirsch", "definite"],
  ["rosaceae_fruit", "maraschino cherries", "definite"],
  ["rosaceae_fruit", "pineapple", "none"],
  ["rosaceae_fruit", "custard apple", "none"],
  ["rosaceae_fruit", "prickly pear", "none"],
  ["rosaceae_fruit", "cherry tomatoes", "none"],
  ["rosaceae_fruit", "plum tomatoes", "none"],
  ["rosaceae_fruit", "pearl barley", "none"],
  ["rosaceae_fruit", "acerola cherry powder", "none"],
  ["rosaceae_fruit", "acerola cherries", "none"],
  ["rosaceae_fruit", "ground cherries", "none"],
  ["rosaceae_fruit", "cherry peppers", "none"],
  ["rosaceae_fruit", "kakadu plum extract", "none"],

  ["citrus", "orange juice", "definite"],
  ["citrus", "lemon zest", "definite"],
  ["citrus", "lime juice", "definite"],
  ["citrus", "grapefruit", "definite"],
  ["citrus", "yuzu", "definite"],
  ["citrus", "kaffir lime leaves", "definite"],
  ["citrus", "lemon pepper seasoning", "definite"],
  ["citrus", "citrus fibre", "definite"],
  ["citrus", "mandarin oranges", "definite"],
  ["citrus", "marmalade", "possible"],
  ["citrus", "limonene", "possible"],
  ["citrus", "citric acid", "none"],
  ["citrus", "lemongrass", "none"],
  ["citrus", "lemon grass", "none"],
  ["citrus", "lemon balm", "none"],
  ["citrus", "lemon sole", "none"],
  ["citrus", "orange roughy", "none"],
  ["citrus", "corn masa flour treated with lime", "none"],
  ["citrus", "corn, vegetable oil, salt, trace of lime", "none"],
  ["citrus", "Citrus Red 2", "none"],
  ["citrus", "orange peppers", "none"],
  ["citrus", "onion marmalade", "none"],

  // ---------------------------------------------------------------- seeds
  ["sunflower", "sunflower seeds", "definite"],
  ["sunflower", "sunflower lecithin", "definite"],
  ["sunflower", "sunflower oil", "definite"],
  ["sunflower", "sunflower seed butter", "definite"],
  ["sunflower", "emulsifier (sunflower lecithin)", "definite"],
  ["sunflower", "safflower oil", "none"],
  ["sunflower", "cornflower", "none"],

  ["poppy_seed", "poppy seeds", "definite"],
  ["poppy_seed", "poppyseed filling", "definite"],
  ["poppy_seed", "blue poppy seeds", "definite"],
  ["poppy_seed", "sesame seeds", "none"],

  ["flaxseed", "flaxseed", "definite"],
  ["flaxseed", "ground flax seeds", "definite"],
  ["flaxseed", "linseed", "definite"],
  ["flaxseed", "golden linseed", "definite"],
  ["flaxseed", "flaxseed oil", "definite"],
  ["flaxseed", "chia seeds", "none"],
  ["flaxseed", "hemp seeds", "none"],

  // ---------------------------------------------------------------- other foods
  ["alpha_gal", "beef", "definite"],
  ["alpha_gal", "pork gelatin", "definite"],
  ["alpha_gal", "beef gelatin", "definite"],
  ["alpha_gal", "lard", "definite"],
  ["alpha_gal", "tallow", "definite"],
  ["alpha_gal", "lamb", "definite"],
  ["alpha_gal", "venison (roe deer)", "definite"],
  ["alpha_gal", "bacon bits", "definite"],
  ["alpha_gal", "curried goat", "definite"],
  ["alpha_gal", "bovine collagen", "definite"],
  ["alpha_gal", "gelatin", "possible"],
  ["alpha_gal", "collagen peptides", "possible"],
  ["alpha_gal", "pepperoni", "possible"],
  ["alpha_gal", "carrageenan", "possible"],
  ["alpha_gal", "chicken", "none"],
  ["alpha_gal", "turkey bacon", "none"],
  ["alpha_gal", "fish gelatin", "none"],
  ["alpha_gal", "marine collagen", "none"],
  ["alpha_gal", "goat cheese", "none"],
  ["alpha_gal", "goat's milk", "none"],
  ["alpha_gal", "lamb's lettuce", "none"],
  ["alpha_gal", "graham crackers", "none"],
  ["alpha_gal", "vegetable suet", "none"],
  ["alpha_gal", "beef tomatoes", "none"],
  ["alpha_gal", "vanilla bean specks", "none"],
  ["alpha_gal", "whole milk", "none"],
  ["alpha_gal", "coconut meat", "none"],

  ["mushroom", "mushrooms", "definite"],
  ["mushroom", "shiitake", "definite"],
  ["mushroom", "porcini powder", "definite"],
  ["mushroom", "mycoprotein", "definite"],
  ["mushroom", "chestnut mushrooms", "definite"],
  ["mushroom", "lobster mushroom", "definite"],
  ["mushroom", "oyster mushrooms", "definite"],
  ["mushroom", "king oyster mushrooms", "definite"],
  ["mushroom", "lentinula edodes extract", "definite"],
  ["mushroom", "truffle oil", "possible"],
  ["mushroom", "chocolate truffles", "none"],
  ["mushroom", "morello cherries", "none"],
  ["mushroom", "yeast extract", "none"],

  ["yeast", "yeast", "definite"],
  ["yeast", "yeast extract", "definite"],
  ["yeast", "nutritional yeast flakes", "definite"],
  ["yeast", "brewer's yeast", "definite"],
  ["yeast", "autolyzed yeast extract", "definite"],
  ["yeast", "marmite", "definite"],
  ["yeast", "sourdough", "possible"],
  ["yeast", "yeast-free", "none"],
  ["yeast", "baking soda", "none"],

  ["cocoa", "cocoa butter", "definite"],
  ["cocoa", "cocoa mass", "definite"],
  ["cocoa", "cocoa powder", "definite"],
  ["cocoa", "cacao nibs", "definite"],
  ["cocoa", "dark chocolate", "definite"],
  ["cocoa", "white chocolate (sugar, cocoa butter, milk)", "definite"],
  ["cocoa", "mocha", "possible"],
  ["cocoa", "carob powder", "none"],
  ["cocoa", "coconut", "none"],

  ["nightshade", "tomato paste", "definite"],
  ["nightshade", "tomatoes", "definite"],
  ["nightshade", "potato starch", "definite"],
  ["nightshade", "dehydrated potatoes", "definite"],
  ["nightshade", "paprika", "definite"],
  ["nightshade", "smoked paprika", "definite"],
  ["nightshade", "colour (E160c)", "definite"],
  ["nightshade", "red pepper", "definite"],
  ["nightshade", "roasted red peppers", "definite"],
  ["nightshade", "jalapeño peppers", "definite"],
  ["nightshade", "cayenne pepper", "definite"],
  ["nightshade", "chili powder", "definite"],
  ["nightshade", "chillies", "definite"],
  ["nightshade", "green chiles", "definite"],
  ["nightshade", "eggplant", "definite"],
  ["nightshade", "aubergine", "definite"],
  ["nightshade", "goji berries", "definite"],
  ["nightshade", "ketchup", "definite"],
  ["nightshade", "sriracha", "definite"],
  ["nightshade", "capsicum extract", "definite"],
  ["nightshade", "ashwagandha root", "definite"],
  ["nightshade", "pimento", "possible"],
  ["nightshade", "salsa", "possible"],
  ["nightshade", "curry powder", "possible"],
  ["nightshade", "sweet potato", "none"],
  ["nightshade", "sweet potatoes", "none"],
  ["nightshade", "black pepper", "none"],
  ["nightshade", "peppercorns", "none"],
  ["nightshade", "pink peppercorns", "none"],
  ["nightshade", "white pepper", "none"],
  ["nightshade", "pepper", "none"],
  ["nightshade", "Sichuan pepper", "none"],
  ["nightshade", "peppermint", "none"],
  ["nightshade", "pepperoni", "none"],
  ["nightshade", "nutmeg", "none"],
  ["egg", "eggplant", "none"],

  ["allium", "garlic powder", "definite"],
  ["allium", "onion", "definite"],
  ["allium", "dehydrated onions", "definite"],
  ["allium", "shallots", "definite"],
  ["allium", "leeks", "definite"],
  ["allium", "chives", "definite"],
  ["allium", "spring onions", "definite"],
  ["allium", "black garlic", "definite"],
  ["allium", "aioli", "definite"],
  ["allium", "pesto", "possible"],
  ["allium", "asafoetida", "none"],
  ["allium", "onion-free", "none"],

  // ---------------------------------------------------------------- additives
  ["glutamates", "monosodium glutamate", "definite"],
  ["glutamates", "MSG", "definite"],
  ["glutamates", "flavour enhancer (E621)", "definite"],
  ["glutamates", "E620", "definite"],
  ["glutamates", "E622", "definite"],
  ["glutamates", "E625", "definite"],
  ["glutamates", "glutamic acid", "definite"],
  ["glutamates", "yeast extract", "possible"],
  ["glutamates", "hydrolyzed vegetable protein", "possible"],
  ["glutamates", "flavor enhancer", "possible"],
  ["glutamates", "glutamine", "none"],
  ["glutamates", "L-glutamine", "none"],
  ["glutamates", "no added MSG", "none"],
  ["glutamates", "no added monosodium glutamate", "none"],
  ["glutamates", "disodium inosinate", "none"],

  ["food_dyes", "tartrazine", "definite"],
  ["food_dyes", "colour (E102)", "definite"],
  ["food_dyes", "sunset yellow FCF", "definite"],
  ["food_dyes", "E110", "definite"],
  ["food_dyes", "allura red AC", "definite"],
  ["food_dyes", "E129", "definite"],
  ["food_dyes", "Red 40", "definite"],
  ["food_dyes", "Red 40 Lake", "definite"],
  ["food_dyes", "FD&C Yellow No. 5", "definite"],
  ["food_dyes", "Yellow 6", "definite"],
  ["food_dyes", "Blue 1", "definite"],
  ["food_dyes", "E133", "definite"],
  ["food_dyes", "titanium dioxide", "definite"],
  ["food_dyes", "carmoisine (E122)", "definite"],
  ["food_dyes", "artificial colours", "possible"],
  ["food_dyes", "amaranth flour", "none"],
  ["food_dyes", "amaranth", "none"],
  ["food_dyes", "beetroot red", "none"],
  ["food_dyes", "paprika extract", "none"],
  ["food_dyes", "carmine", "none"],
  ["food_dyes", "no artificial colours", "none"],
  ["food_dyes", "free from artificial colours", "none"],
  ["food_dyes", "annatto", "none"],
  ["food_dyes", "curcumin (E100)", "none"],

  ["nitrites", "sodium nitrite", "definite"],
  ["nitrites", "E250", "definite"],
  ["nitrites", "potassium nitrate", "definite"],
  ["nitrites", "E252", "definite"],
  ["nitrites", "curing salt (salt, sodium nitrite)", "definite"],
  ["nitrites", "celery powder", "possible"],
  ["nitrites", "cultured celery powder", "possible"],
  ["nitrites", "No nitrates or nitrites added except those naturally occurring in celery powder", "possible"],
  ["nitrites", "nitrite-free", "none"],
  ["nitrites", "no added nitrites", "none"],
  ["nitrites", "sea salt", "none"],

  ["carrageenan", "carrageenan", "definite"],
  ["carrageenan", "E407", "definite"],
  ["carrageenan", "E407a", "definite"],
  ["carrageenan", "thickener (kappa carrageenan)", "definite"],
  ["carrageenan", "processed eucheuma seaweed", "definite"],
  ["carrageenan", "Irish moss", "definite"],
  ["carrageenan", "carrageenan-free", "none"],
  ["carrageenan", "agar", "none"],
  ["carrageenan", "guar gum", "none"],

  ["polyols", "sorbitol", "definite"],
  ["polyols", "maltitol syrup", "definite"],
  ["polyols", "xylitol", "definite"],
  ["polyols", "erythritol", "definite"],
  ["polyols", "isomalt", "definite"],
  ["polyols", "sweetener (E420)", "definite"],
  ["polyols", "E965", "definite"],
  ["polyols", "hydrogenated starch hydrolysates", "definite"],
  ["polyols", "sugar", "none"],
  ["polyols", "sucralose", "none"],
  ["polyols", "glycerol", "none"],
];

describe("ingredient cases", () => {
  it.each(CASES)("%s: %j -> %s", (id, text, expected) => {
    expect(certainty(text, id)).toBe(expected);
  });
});

describe("whole labels", () => {
  const ids = (text: string) => new Set(facts(text).categoryHits.map((h) => h.categoryId));

  it("an EU label with all 14 allergens hits each one, with molluscs and crustaceans kept apart", () => {
    const found = ids(
      "Ingredients: wheat flour, water, celery (5%), lupin flour, mustard seeds, sesame, shrimp, squid, egg, milk, " +
        "soya, almonds, peanuts, salmon, preservative (sulphur dioxide).",
    );
    for (const id of [
      "wheat", "gluten", "celery", "lupin", "mustard", "sesame", "crustacean", "mollusc", "shellfish", "egg", "dairy",
      "soy", "tree_nut", "peanut", "fish", "sulfites",
    ]) {
      expect(found.has(id), id).toBe(true);
    }
  });

  it("caps 'May contain' at possible and keeps 'Contains' definite", () => {
    const f = facts("Sugar, rice flour. Contains: celery, lupin. May contain: buckwheat, kiwi.");
    const hit = (id: string) => f.categoryHits.find((h) => h.categoryId === id);
    expect(hit("celery")).toMatchObject({ certainty: "definite", fromMayContain: false });
    expect(hit("lupin")).toMatchObject({ certainty: "definite", fromMayContain: false });
    expect(hit("buckwheat")).toMatchObject({ certainty: "possible", fromMayContain: true });
    expect(hit("kiwi")).toMatchObject({ certainty: "possible", fromMayContain: true });
  });

  it("an 'uncured' bacon label is mammalian meat and celery, and only possibly nitrites", () => {
    const text =
      "Pork, water, sea salt, cane sugar, cultured celery powder, cherry powder. No nitrates or nitrites added " +
      "except those naturally occurring in cultured celery powder and sea salt.";
    expect(certainty(text, "alpha_gal")).toBe("definite");
    expect(certainty(text, "celery")).toBe("definite");
    expect(certainty(text, "nitrites")).toBe("possible");
    expect(certainty(text, "rosaceae_fruit")).toBe("definite");
  });

  it("a pea-protein burger is pea, coconut, rice, potato and apple, but not peanut, chickpea, corn or dairy", () => {
    const text =
      "Water, pea protein isolate, expeller-pressed canola oil, refined coconut oil, rice protein, natural flavors, " +
      "dried yeast, cocoa butter, methylcellulose, potato starch, salt, potassium chloride, beet juice color, " +
      "apple extract, pomegranate fruit powder, sunflower lecithin, vinegar, lemon juice concentrate.";
    const found = ids(text);
    for (const id of ["pea", "coconut", "rice", "yeast", "cocoa", "nightshade", "rosaceae_fruit", "sunflower", "citrus"]) {
      expect(found.has(id), id).toBe(true);
    }
    for (const id of ["peanut", "chickpea", "corn", "dairy", "alpha_gal", "food_dyes"]) {
      expect(found.has(id), id).toBe(false);
    }
  });

  it("a soba bowl separates buckwheat from wheat and finds rice, fish, onion and MSG", () => {
    const found = ids(
      "Soba noodles (buckwheat flour, wheat flour, salt), soy sauce (water, soybeans, wheat, salt), rice vinegar, " +
        "sesame oil, green onion, katsuobushi, MSG.",
    );
    for (const id of ["buckwheat", "wheat", "gluten", "soy", "rice", "sesame", "allium", "fish", "glutamates"]) {
      expect(found.has(id), id).toBe(true);
    }
  });

  it("gummy candy: corn, dyes and possibly alpha-gal (plain gelatin), not citrus (citric acid)", () => {
    const text = "Corn syrup, sugar, gelatin, citric acid, artificial flavor, Red 40, Yellow 5, carnauba wax.";
    expect(certainty(text, "corn")).toBe("definite");
    expect(certainty(text, "food_dyes")).toBe("definite");
    expect(certainty(text, "alpha_gal")).toBe("possible");
    expect(certainty(text, "citrus")).toBe("none");
  });

  it("'no added MSG, no artificial colours' claims are not hits", () => {
    const text = "Tomatoes, onions, olive oil, salt. No added MSG. No artificial colours.";
    expect(certainty(text, "glutamates")).toBe("none");
    expect(certainty(text, "food_dyes")).toBe("none");
    expect(certainty(text, "nightshade")).toBe("definite");
    expect(certainty(text, "allium")).toBe("definite");
  });
});

describe("side effects on existing behaviour", () => {
  it("oyster crackers are no longer a kosher shellfish concern", () => {
    const e = enrichProduct({ ingredientsText: "oyster crackers (enriched wheat flour, salt, yeast)", nutrition: null }, "open_food_facts", kb);
    expect(e.religious.kosher.concerns.map((c) => c.ingredient)).not.toContain("oyster");
  });

  it("vanilla bean specks are no longer pork", () => {
    const e = enrichProduct({ ingredientsText: "cream, sugar, vanilla bean specks", nutrition: null }, "open_food_facts", kb);
    expect(e.religious.halal.concerns.map((c) => c.ingredient)).not.toContain("speck");
  });

  it.each([
    ["celery, water, salt", ["en:celery"]],
    ["celeriac, water", ["en:celery"]],
    ["lupin flour, water", ["en:lupin"]],
    ["prawns, squid, salt", ["en:crustaceans", "en:molluscs"]],
    ["sesame seeds", ["en:sesame-seeds"]],
    ["mussels", ["en:molluscs"]],
  ])("Open Food Facts allergen tags that the list explains are not a data conflict: %s %j", (text, tags) => {
    expect(ingredientDataQuality({ ingredientsText: text, allergenTags: tags }, kb).hasConflict).toBe(false);
  });

  it("an undeclared celery or lupin tag is now detected as a data conflict", () => {
    expect(ingredientDataQuality({ ingredientsText: "sugar, palm oil", allergenTags: ["en:celery"] }, kb).hasConflict).toBe(true);
    expect(ingredientDataQuality({ ingredientsText: "sugar, palm oil", allergenTags: ["en:lupin"] }, kb).hasConflict).toBe(true);
  });
});

describe("knowledge-base invariants (whole merged base)", () => {
  it("uses a known group and a short chip label", () => {
    for (const c of kb.categories) {
      expect(["allergen", "medical", "diet", "religious"], c.id).toContain(c.group);
      expect(c.label.length, c.id).toBeLessThanOrEqual(28);
    }
  });

  it("every term and possible term still matches its own category (no exclusion hides it)", () => {
    for (const c of kb.categories) {
      for (const t of c.terms) expect(matchCategory(t, c)?.certainty, `${c.id}: ${t}`).toBe("definite");
      for (const t of c.possibleTerms) expect(matchCategory(t, c), `${c.id}: ${t}`).not.toBeNull();
    }
  });

  it("every exclusion phrase on its own is not a hit (so list order never leaves a stray term behind)", () => {
    // e.g. listing "no nitrates" before "no nitrates or nitrites" would leave "nitrites" to match.
    for (const c of kb.categories) {
      for (const p of c.excludePhrases) expect(matchCategory(normalizeText(p), c), `${c.id}: ${p}`).toBeNull();
    }
  });

  it("spells out -ies plurals for new terms ending in consonant + y (the matcher only adds s/es)", () => {
    const MASS_NOUNS = new Set(["celery", "hominy", "jerky", "poultry", "curry", "roughy"]);
    for (const id of NEW_IDS) {
      const c = cat(id);
      const all = [...c.terms, ...c.possibleTerms, ...c.excludePhrases];
      for (const t of all) {
        const last = t.split(/[\s-]/).pop()!;
        if (!/[^aeiou]y$/.test(last) || MASS_NOUNS.has(last)) continue;
        const plural = t.replace(/y$/, "ies");
        expect(all, `${id}: "${t}" needs "${plural}"`).toContain(plural);
      }
    }
  });
});
