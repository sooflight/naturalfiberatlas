/**
 * Sources behind each profile's text. Keyed by profile id.
 *
 * Every entry must be a real, checkable reference (a book, paper, institution page or
 * standards body), not a search result or a shop page. Shown on the "Sources" detail card,
 * in the full-screen card, and in the prerendered profile page (with JSON-LD `citation`).
 */
export interface ProfileSource {
  /** Title of the work or page. */
  title: string;
  /** Author(s), organization or publisher. */
  publisher?: string;
  /** Year of publication (or last update for living pages). */
  year?: string;
  /** Public URL, when one exists. */
  url?: string;
}

export const profileSources: Record<string, ProfileSource[]> = {
  hemp: [
    { title: "Large-scale whole-genome resequencing unravels the domestication history of Cannabis sativa", publisher: "Ren et al., Science Advances 7(29)", year: "2021", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8284894/" },
    { title: "Ecological Footprint and Water Analysis of Cotton, Hemp and Polyester", publisher: "Cherrett, Barrett, Clemett, Chadwick & Chadwick — Stockholm Environment Institute", year: "2005", url: "https://sei.org/publications/ecological-footprint-water-analysis-cotton-hemp-polyester/" },
    { title: "Handbook of Natural Fibres, Vol. 1: Types, Properties and Factors Affecting Breeding and Cultivation (2nd ed.)", publisher: "R. M. Kozłowski & M. Mackiewicz-Talarczyk (eds), Woodhead Publishing", year: "2020", url: "https://shop.elsevier.com/books/handbook-of-natural-fibres/kozlowski/978-0-12-818398-4" },
  ],
  "flax-linen": [
    { title: "30,000-Year-Old Wild Flax Fibers", publisher: "Kvavadze et al., Science 325", year: "2009", url: "https://ui.adsabs.harvard.edu/abs/2009Sci...325.1359K/abstract" },
    { title: "Prehistoric Textiles: The Development of Cloth in the Neolithic and Bronze Ages", publisher: "E. J. W. Barber, Princeton University Press", year: "1991", url: "https://press.princeton.edu/books/paperback/9780691002248/prehistoric-textiles" },
    { title: "Masters of FLAX FIBRE (formerly European Flax) certification", publisher: "Alliance for European Flax-Linen & Hemp", url: "https://allianceflaxlinenhemp.eu/en/european-flax-certification" },
    { title: "Handbook of Natural Fibres, Vol. 1: Types, Properties and Factors Affecting Breeding and Cultivation (2nd ed.)", publisher: "R. M. Kozłowski & M. Mackiewicz-Talarczyk (eds), Woodhead Publishing", year: "2020", url: "https://shop.elsevier.com/books/handbook-of-natural-fibres/kozlowski/978-0-12-818398-4" },
  ],
  "organic-cotton": [
    { title: "Materials Market Report 2025", publisher: "Textile Exchange", year: "2025", url: "https://www.textileexchange.org/resources/materials-market-report-2025/" },
    { title: "Global Organic Textile Standard (GOTS), Version 7.0", publisher: "Global Standard gGmbH", year: "2023", url: "https://global-standard.org/" },
    { title: "Ecological Footprint and Water Analysis of Cotton, Hemp and Polyester", publisher: "Cherrett, Barrett, Clemett, Chadwick & Chadwick — Stockholm Environment Institute", year: "2005", url: "https://sei.org/publications/ecological-footprint-water-analysis-cotton-hemp-polyester/" },
    { title: "Handbook of Natural Fibres, Vol. 1: Types, Properties and Factors Affecting Breeding and Cultivation (2nd ed.)", publisher: "R. M. Kozłowski & M. Mackiewicz-Talarczyk (eds), Woodhead Publishing", year: "2020", url: "https://shop.elsevier.com/books/handbook-of-natural-fibres/kozlowski/978-0-12-818398-4" },
  ],
  silk: [
    { title: "Biomolecular Evidence of Silk from 8,500 Years Ago", publisher: "Gong et al., PLoS ONE 11(12)", year: "2016", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5152897/" },
    { title: "Silk Reeling and Testing Manual", publisher: "Food and Agriculture Organization of the United Nations (FAO)", url: "https://www.fao.org/4/x2099e/x2099e02.htm" },
    { title: "Handbook of Natural Fibres, Vol. 1: Types, Properties and Factors Affecting Breeding and Cultivation (2nd ed.)", publisher: "R. M. Kozłowski & M. Mackiewicz-Talarczyk (eds), Woodhead Publishing", year: "2020", url: "https://shop.elsevier.com/books/handbook-of-natural-fibres/kozlowski/978-0-12-818398-4" },
  ],
  indigo: [
    { title: "Early pre-Hispanic use of indigo blue in Peru", publisher: "Splitstoser et al., Science Advances 2(9)", year: "2016", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5023320/" },
    { title: "Natural Dyes: Sources, Tradition, Technology and Science", publisher: "Dominique Cardon, Archetype Publications", year: "2007", url: "https://archetype.co.uk/our-titles/natural-dyes/?id=59" },
    { title: "Indigo: Egyptian Mummies to Blue Jeans", publisher: "Jenny Balfour-Paul, British Museum Press", year: "2011" },
  ],
};

export function getProfileSources(id: string | null | undefined): ProfileSource[] {
  if (!id) return [];
  return profileSources[id] ?? [];
}

/** One-line citation text: "Title — Publisher, Year". */
export function formatSourceLine(s: ProfileSource): string {
  const tail = [s.publisher, s.year].filter(Boolean).join(", ");
  return tail ? `${s.title} — ${tail}` : s.title;
}
