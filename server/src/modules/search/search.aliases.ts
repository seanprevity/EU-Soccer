// Other names people may search for that would be missed by the DB name
export const TEAM_ALIASES: Record<string, string[]> = {
  // Premier League
  Birmingham: ["Birmingham City"],
  Bolton: ["Bolton Wanderers"],
  Bournemouth: ["AFC Bournemouth"],
  Brighton: ["Brighton and Hove Albion", "Brighton & Hove Albion"],
  Cardiff: ["Cardiff City"],
  Charlton: ["Charlton Athletic"],
  Coventry: ["Coventry City"],
  Derby: ["Derby County"],
  Huddersfield: ["Huddersfield Town"],
  Hull: ["Hull City"],
  "Man City": ["Manchester City"],
  "Man United": ["Manchester United", "Man Utd"],
  Newcastle: ["Newcastle United"],
  Norwich: ["Norwich City"],
  "Nott'm Forest": ["Nottingham Forest"],
  QPR: ["Queens Park Rangers"],
  Stoke: ["Stoke City"],
  Swansea: ["Swansea City"],
  Tottenham: ["Tottenham Hotspur", "Spurs"],
  "West Brom": ["West Bromwich Albion"],
  "West Ham": ["West Ham United"],
  Wolves: ["Wolverhampton Wanderers"],
  // Bundesliga
  Aachen: ["Alemannia Aachen"],
  Augsburg: ["FC Augsburg"],
  "Bayern Munich": ["Bayern Munchen", "FC Bayern"],
  Bielefeld: ["Arminia Bielefeld"],
  Cottbus: ["Energie Cottbus"],
  Darmstadt: ["Darmstadt 98"],
  Dortmund: ["Borussia Dortmund", "BVB"],
  Duisburg: ["MSV Duisburg"],
  "FC Koln": ["Cologne", "1 FC Koln"],
  "Hamburger SV": ["HSV"],
  Hannover: ["Hannover 96", "Hanover"],
  Hertha: ["Hertha Berlin", "Hertha BSC"],
  Hoffenheim: ["TSG Hoffenheim"],
  Karlsruhe: ["Karlsruher SC"],
  Leverkusen: ["Bayer Leverkusen"],
  "M'gladbach": ["Borussia Monchengladbach", "Monchengladbach"],
  Mainz: ["Mainz 05"],
  Nurnberg: ["Nuremberg"],
  "St Pauli": ["FC St Pauli"],
  Wolfsburg: ["VfL Wolfsburg"],
  // La Liga
  Alaves: ["Deportivo Alaves"],
  "Athletic Club": ["Athletic Bilbao", "Bilbao"],
  Barcelona: ["Barca", "FC Barcelona"],
  Deportivo: ["Deportivo La Coruna"],
  Oviedo: ["Real Oviedo"],
  Sevilla: ["Seville", "Sevilla FC"],
  "Sp Gijon": ["Sporting Gijon"],
  Valladolid: ["Real Valladolid"],
  Zaragoza: ["Real Zaragoza"],
  // Serie A
  Atalanta: ["Atalanta BC"],
  Inter: ["Inter Milan", "Internazionale"],
  Milan: ["AC Milan"],
  Napoli: ["Naples"],
  Roma: ["AS Roma", "Rome"],
  Venezia: ["Venice"],
  Verona: ["Hellas Verona"],
  // Ligue 1
  "Ajaccio GFCO": ["Gazelec Ajaccio"],
  Brest: ["Stade Brestois"],
  Lens: ["RC Lens"],
  Lille: ["LOSC Lille"],
  Lyon: ["Olympique Lyonnais", "Olympique Lyon"],
  Marseille: ["Olympique Marseille", "Olympique de Marseille"],
  Monaco: ["AS Monaco"],
  Nice: ["OGC Nice"],
  PSG: ["Paris Saint Germain", "Paris SG"],
  Reims: ["Stade de Reims"],
  Rennes: ["Stade Rennais"],
  "St-Etienne": ["St Etienne", "Saint Etienne"],
  "Thonon Evian": ["Evian Thonon Gaillard"],
};

// "Köln" -> "koln", "St. Pauli" -> "st pauli", and a phone's curly apostrophe -> a plain one
export const normalizeSearch = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[‘’]/g, "'")
    .replace(/\./g, "")
    .toLowerCase();
