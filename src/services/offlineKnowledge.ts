export interface KnowledgeItem {
  id: string;
  category: string;
  keywords: string[];
  questionPatterns: string[];
  answer: string;
}

export const OFFLINE_KNOWLEDGE_BASE: KnowledgeItem[] = [
  // Science & Technology
  {
    id: "sci_01",
    category: "Science",
    keywords: ["gravity", "gurutvakarshan", "earth", "isaac newton", "weight"],
    questionPatterns: ["gravity kya hai", "what is gravity", "gurutvakarshan kya hota hai"],
    answer: "Gravity (गुरुत्वाकर्षण) ek aakarshan bal hai jo sabhi drabyaman (mass) wali cheezon ko ek doosre ki taraf khinchta hai. Dharti par iska man takriban 9.8 m/s² hota hai, jisse hum sab zameen par tike rehte hain."
  },
  {
    id: "sci_02",
    category: "Science",
    keywords: ["photosynthesis", "prakash sanshleshan", "plants", "sunlight", "oxygen"],
    questionPatterns: ["photosynthesis kya hai", "prakash sanshleshan kya hai", "plants kaise khana banate hain"],
    answer: "Photosynthesis (प्रकाश-संश्लेषण) vo prakriya hai jisse paudhe (plants) sooraj ki roshni, paani aur carbon dioxide ka upyog karke apna khana (glucose) banate hain aur Oxygen chhodte hain."
  },
  {
    id: "tech_01",
    category: "Technology",
    keywords: ["android", "operating system", "google", "mobile os", "apk"],
    questionPatterns: ["android kya hai", "what is android", "android os kya hota hai"],
    answer: "Android ek open-source Linux-based mobile operating system hai jise Google ne develop kiya hai. Yeh duniya ka sabse popular mobile OS hai jo smartphones, tablets aur smart devices par chalta hai."
  },
  {
    id: "tech_02",
    category: "Technology",
    keywords: ["ai", "artificial intelligence", "machine learning", "neural network"],
    questionPatterns: ["ai kya hai", "what is ai", "artificial intelligence kya hai"],
    answer: "Artificial Intelligence (AI) computer science ki vo shakha hai jo machines ko insaan ki tarah sochne, samajhne, sikhne aur naye faisle lene ke kabil banati hai."
  },
  {
    id: "tech_03",
    category: "Technology",
    keywords: ["react", "javascript", "frontend", "library", "component"],
    questionPatterns: ["react kya hai", "what is react", "react js kya hota hai"],
    answer: "React JS ek popular open-source JavaScript library hai jise Meta (Facebook) ne interactive user interfaces (UI) aur fast Single Page Applications (SPA) banane ke liye banaya hai."
  },
  {
    id: "tech_04",
    category: "Technology",
    keywords: ["python", "programming language", "code", "syntax"],
    questionPatterns: ["python kya hai", "what is python", "python programming"],
    answer: "Python ek high-level, easy-to-read aur beginner-friendly programming language hai. Iska upyog Web Development, Data Science, AI/ML aur Automation me bohot bade paimane par hota hai."
  },
  {
    id: "math_01",
    category: "Mathematics",
    keywords: ["pi", "value of pi", "circle", "3.14"],
    questionPatterns: ["pi ki value kya hai", "what is pi", "pi value"],
    answer: "Pi (π) ki approximate value 3.14159 (ya 22/7) hoti hai. Yeh kisi bhi circle ke circumference (paridhi) aur uske diameter (vyaas) ka ratio hota hai."
  },
  {
    id: "gen_01",
    category: "General Knowledge",
    keywords: ["zara", "who created you", "tumhe kisne banaya", "creator", "pk"],
    questionPatterns: ["tumhe kisne banaya", "who created zara", "tumhara creator kaun hai"],
    answer: "Mujhe PK ne banaya hai! Main unki dwara viksit ki gayi ek intelligent voice AI assistant aur Android personal agent hoon."
  },
  {
    id: "gen_02",
    category: "General Knowledge",
    keywords: ["india", "capital", "delhi", "new delhi", "bharat"],
    questionPatterns: ["india ki capital kya hai", "capital of india", "bharat ki rajdhani"],
    answer: "Bharat (India) ki rajdhani New Delhi (nayi dilli) hai."
  },
  {
    id: "gen_03",
    category: "General Knowledge",
    keywords: ["sun", "star", "solar system", "solar energy"],
    questionPatterns: ["sooraj kya hai", "what is sun", "sun is star or planet"],
    answer: "Sooraj (Sun) hamare Solar System ke kendra me sthit ek vishal taara (Star) hai. Yeh zyadatar Hydrogen aur Helium gas se bana hai aur Prithvi par urja (energy) ka mukhya srot hai."
  },
  {
    id: "trouble_01",
    category: "Troubleshooting",
    keywords: ["phone hang", "phone slow", "cache", "restart"],
    questionPatterns: ["phone hang kare to kya kare", "mobile slow ho gaya", "phone speed fast kaise kare"],
    answer: "Agar aapka phone hang ya slow ho raha hai to: 1. Phone ko restart karein. 2. Unnecessary apps delete karein. 3. Settings me jaakar Clear Cache karein. 4. Storage me kam se kam 20% jagah khali rakhein."
  },
  {
    id: "fin_01",
    category: "Finance",
    keywords: ["stock market", "share market", "nifty", "sensex"],
    questionPatterns: ["stock market kya hai", "share market kya hota hai"],
    answer: "Stock Market vo jagah hai jahan public companies ke shares (hisse) khareede aur beche jaate hain. Bharat me NSE (National Stock Exchange) aur BSE (Bombay Stock Exchange) mukhya stock exchanges hain."
  }
];

export function queryOfflineKnowledge(userQuery: string): string | null {
  if (!userQuery || !userQuery.trim()) return null;
  const q = userQuery.toLowerCase().trim();

  // 1. Direct Pattern / Keyword Matching
  for (const item of OFFLINE_KNOWLEDGE_BASE) {
    for (const pattern of item.questionPatterns) {
      if (q.includes(pattern) || pattern.includes(q)) {
        return item.answer;
      }
    }
  }

  // 2. Multi-keyword match score
  let bestItem: KnowledgeItem | null = null;
  let maxScore = 0;

  for (const item of OFFLINE_KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of item.keywords) {
      if (q.includes(kw)) {
        score += 2;
      }
    }
    if (score > maxScore && score >= 2) {
      maxScore = score;
      bestItem = item;
    }
  }

  if (bestItem) {
    return bestItem.answer;
  }

  // 3. Fallback mathematical calculation if query is a simple math expression
  if (/^[0-9\s\+\-\*\/\.\(\)]+$/.test(q) && q.length < 30) {
    try {
      // Safe math eval
      const result = Function(`"use strict"; return (${q})`)();
      if (typeof result === "number" && !isNaN(result)) {
        return `Natija hai: ${result}`;
      }
    } catch (e) {}
  }

  return null;
}
