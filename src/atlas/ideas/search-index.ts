import type { IdeaPathwayId } from '../ideas-model';

export interface IdeasSearchEntry {
  section: string;
  pathway: IdeaPathwayId;
  title: string;
  terms: string;
}

export const IDEAS_SEARCH_INDEX: IdeasSearchEntry[] = [
  {
    section: 'dem-paris-1789-1791',
    pathway: 'democracy',
    title: 'Paris, 1789 & 1791: Declaration of Rights & Olympe de Gouges',
    terms: 'democracy france 1789 1791 olympe de gouges rights citizens women law',
  },
  {
    section: 'dem-athens-lot',
    pathway: 'democracy',
    title: 'Classical Athens: Lotteries, Assemblies & Aristotle',
    terms: 'athens democracy sortition lot kleroterion ostraka aristotle politics',
  },
  {
    section: 'dem-magna-carta-1215',
    pathway: 'democracy',
    title: 'Charters Restraining Kings: León (1188) & Magna Carta (1215)',
    terms: 'magna carta 1215 leon 1188 barons charter taxation law',
  },
  {
    section: 'dem-marsilius-1324',
    pathway: 'democracy',
    title: 'Marsilius of Padua (1324): Defender of the Peace',
    terms: 'marsilius padua 1324 aristotle prevailing part lawmaking',
  },
  {
    section: 'dem-putney-1647',
    pathway: 'democracy',
    title: 'Putney (1647): Does Being Governed Give You a Voice?',
    terms: 'putney debates 1647 rainborough ireton petty levellers consent franchise',
  },
  {
    section: 'dem-locke-rousseau-madison',
    pathway: 'democracy',
    title: 'Consent & Representation: Locke, Rousseau, Madison & Putney',
    terms:
      'locke rousseau madison federalist 10 putney debates consent majority republic',
  },
  {
    section: 'dem-haudenosaunee',
    pathway: 'democracy',
    title: 'Haudenosaunee Governance: Clan Mothers & Consensus',
    terms:
      'haudenosaunee onondaga clan mothers consensus canandaigua indigenous democracy',
  },
  {
    section: 'dem-haiti-1805',
    pathway: 'democracy',
    title: 'Haiti (1791–1805): Emancipation & Sovereignty',
    terms: 'haiti 1801 1805 constitution slavery emancipation revolution',
  },
  {
    section: 'dem-nz-1893',
    pathway: 'democracy',
    title: 'Aotearoa New Zealand (1893): Women’s Suffrage Petition',
    terms: 'new zealand aotearoa 1893 suffrage petition women vote',
  },
  {
    section: 'dem-india-1949',
    pathway: 'democracy',
    title: 'India (1949–1952): B. R. Ambedkar & Universal Suffrage',
    terms: 'india ambedkar 1949 constituent assembly caste inequality election',
  },
  {
    section: 'dem-south-africa-1994',
    pathway: 'democracy',
    title: 'South Africa (1994–1996): The Ballot & Section 19',
    terms: 'south africa mandela 1994 1996 constitution section 19 voting rights',
  },
  {
    section: 'ev-babylon-diaries',
    pathway: 'evidence',
    title: 'Babylonian Astronomical Diaries',
    terms: 'babylon astronomy diaries cuneiform clay tablets observation evidence',
  },
  {
    section: 'ev-nyaya-logic',
    pathway: 'evidence',
    title: 'Nyāya Logic & Pramāṇa',
    terms: 'nyaya logic pramana india nalanda inference debate epistemology evidence',
  },
  {
    section: 'ev-ibn-al-haytham',
    pathway: 'evidence',
    title: 'Ibn al-Haytham: Book of Optics & Controlled Tests',
    terms: 'ibn al-haytham alhazen optics light experiment itibar cairo evidence',
  },
  {
    section: 'ev-galileo-1610',
    pathway: 'evidence',
    title: 'Galileo’s Sidereus Nuncius (1610)',
    terms: 'galileo telescope moon jupiter sidereus nuncius 1610 evidence',
  },
  {
    section: 'ev-lind-1747',
    pathway: 'evidence',
    title: 'James Lind’s 1747 Scurvy Trial',
    terms: 'james lind 1747 1753 scurvy citrus lemons sailors clinical trial',
  },
  {
    section: 'ev-snow-1854',
    pathway: 'evidence',
    title: 'John Snow’s 1854 Cholera Map & Grand Experiment',
    terms: 'john snow 1854 cholera broad street pump map epidemiology london',
  },
  {
    section: 'ev-mrc-1948',
    pathway: 'evidence',
    title: '1948 MRC Streptomycin Randomized Trial',
    terms:
      '1948 mrc streptomycin randomized controlled trial bradford hill tuberculosis',
  },
  {
    section: 'mind-edwin-smith',
    pathway: 'mind',
    title: 'Edwin Smith Surgical Papyrus',
    terms: 'edwin smith papyrus egypt 1600 bce brain head injury mind',
  },
  {
    section: 'mind-heart-vs-brain',
    pathway: 'mind',
    title: 'Heart vs. Brain: Hippocratic Medicine & Aristotle',
    terms: 'heart brain hippocrates sacred disease aristotle cardiocentrism mind',
  },
  {
    section: 'mind-galen',
    pathway: 'mind',
    title: 'Galen of Pergamon: Nerves & Ventricles',
    terms: 'galen rome nerves recurrent laryngeal brain ventricles mind',
  },
  {
    section: 'mind-ibn-sina',
    pathway: 'mind',
    title: 'Ibn Sīnā (Avicenna): Internal Senses & the Floating Man',
    terms:
      'ibn sina avicenna canon medicine floating man ventricles self awareness mind',
  },
  {
    section: 'mind-vesalius-1543',
    pathway: 'mind',
    title: 'Andreas Vesalius (1543): Human Dissection',
    terms: 'vesalius 1543 fabrica dissection anatomy rete mirabile brain',
  },
  {
    section: 'mind-willis-1664',
    pathway: 'mind',
    title: 'Thomas Willis & Christopher Wren (1664): Cerebri Anatome',
    terms: 'thomas willis christopher wren 1664 cerebri anatome neurology brain cortex',
  },
  {
    section: 'mind-broca-1861',
    pathway: 'mind',
    title: 'Paul Broca (1861): Speech & Cortical Localization',
    terms: 'paul broca 1861 leborgne tan speech language localization brain',
  },
  {
    section: 'mind-cajal-1888',
    pathway: 'mind',
    title: 'Santiago Ramón y Cajal (1888–1894): The Neuron Doctrine',
    terms:
      'cajal santiago ramon y cajal golgi neuron doctrine drawings microscope brain',
  },
  {
    section: 'mind-harvard-1968',
    pathway: 'mind',
    title: '1968 Harvard Ad Hoc Committee: Brain-Death Criteria',
    terms: '1968 harvard brain death irreversible coma ventilator ethics mind',
  },
];
