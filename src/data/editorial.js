export const chapters = [
  {
    id: 'I', date: '1788–1832', place: 'Gilltown · Clane', title: 'Before the gap',
    subtitle: 'Kildare roots',
    text: [
      'On 9 December 1788, a priest recorded the baptism of Ann Creevy of Gilltown, daughter of Thomas Creevy and Margaret Langan. It is the earliest Creevy record found locally. It tells us the name was already here, not that these were James’s parents.',
      'Then the surviving Clane registers go quiet for 1789–1825. On 5 November 1832, the name emerges again: James Creevy and Madge Behan marry in Clane. Later records call her Marcella. Their marriage gives no ages or parents. This is where our documented family story begins.',
    ], records: ['D35', 'D29'], note: 'The missing years are a gap in the records, not a missing generation we can fill in.',
  },
  {
    id: 'II', date: '1833–1865', place: 'Coolearagh East · Staplestown', title: 'A household in the famine years',
    subtitle: 'Ten children in the Kildare family reconstruction',
    text: [
      'The Clane parish baptisms trace the family through Staplestown and Coolera. Some entries are clear; others need careful reading. The ten-child reconstruction includes Margaret and Mary as strong leads and Michael, whose own baptism is still unidentified. Blackwood appears in the later marriages, across the same small network of townlands.',
      'In 1853, Griffith’s Valuation puts James in Coolearagh East: plots 6A and 6B, with a house, an office and land, valued at £3 10s. It is the clearest view we have of the household after the Great Famine. On 18 February 1865, Marcella died there, aged 51. James registered her death.',
      'In Clane, Mary Anne married Timothy Brien in 1870 and Catherine married Andrew Brereton in 1873; the civil entries strengthen both baptism matches. Timothy Creevey’s 1872 marriage to Anne Behan and Ellen Creevey’s 1874 marriage to Michael Mooney point toward the same household, but neither documents Marcella as their mother.',
    ], records: ['D17', 'D16', 'A05', 'A07', 'A08', 'D13'], image: 'A08',
  },
  {
    id: 'III', date: '1879–1926', place: 'Marrowbone Lane · The Liberties', title: 'The move to Dublin',
    subtitle: 'Three addresses, one family trail',
    text: [
      'When Michael Creevy and Teresa Connolly married at St Catherine’s on 15 June 1879, the civil register put them at 35 Marrowbone Lane. The church register gave Michael’s home as Clane and named his parents, James and Marcella of Staplestown. The two records together make the bridge from Kildare to Dublin.',
      'In 1890 their son Michael Joseph was born at No. 3. The address shifts to No. 27 for the Michael who married Bridget Gray in 1911; Bridget was living on South Earl Street. The records make a strong match between the boy born in 1890 and the 1911 groom, though no document explicitly links the two.',
      'By 1926, Michael and Bridget’s census return lists a household of nine, including seven children. The youngest, Christopher, is four months old. The family knew him as Christy.',
    ], records: ['D11', 'D20', 'D08', 'D04', 'D00'], note: '35 Marrowbone Lane · 3 Marrowbone Lane · 27 Marrowbone Lane',
  },
  {
    id: 'IV', date: '1920–2013', place: 'Cabra · Glasnevin · Whitehall', title: 'Four grandparent lines',
    subtitle: 'Christy, Madge, Bill and Missy',
    text: [
      'Christy grew up around St Attracta Road, Cabra, and later lived on Dingle Road. The family remembers Madge Byrne growing up close to the Gravediggers in Glasnevin. Her parents, Peter Francis Byrne and Marcella Margaret Fleming, married in 1920. Marcella’s father Michael was foreman at Glasnevin Cemetery. The 1926 Prospect Square return shows the Byrne household, but Madge herself is not on that page.',
      'On the other side of the tree are William “Bill” Lawlor, who worked for Aer Lingus, and Ellen “Missy” Hunt, remembered in Whitehall. They are buried together at Dardistown. Bill’s parents and the birth surname of Missy’s mother Catherine remain open questions.',
    ], records: ['D00', 'D09', 'D01', 'D02'],
  },
  {
    id: 'V', date: '1962–present', place: 'Dublin · Today', title: 'The story we carry',
    subtitle: 'David, Maria and Daniel',
    text: [
      'David and Maria bring the four branches together. Their memories gave Daniel guides to the archives: a brother who went to London, a pub near the cemetery, a family name spoken differently from the way a clerk put it down.',
      'The records can take the family back to a wedding in Clane. The next pages are yours: a photograph with names on the back, a remembered address, or a story only someone at this table knows.',
    ], records: [], note: 'Living relatives’ exact dates and private details are not shown in this edition.',
  },
]

export const mysteries = [
  {title: 'Who was James Creevy’s father?', text: 'The 1789–1825 Clane register gap spans the likely period of James’s birth. The 1891 death at 3 Marrowbone Lane is tempting, but the recorded age of 65 would make the deceased about six at the 1832 wedding. An 89-year-old Grand Canal lock keeper who died in 1888 is a separate, excluded candidate. None of these records establishes James’s parents.', next: 'Compare neighbouring parish registers, estate records and witnesses without assuming kinship.', records: ['D29', 'D12', 'A12', 'D35']},
  {title: 'Where do the Byrne and Fleming lines lead?', text: 'The 1920 marriage names John Byrne and Michael Fleming as fathers. The Fleming address links to the 1901 household; possible Wicklow roots remain to be documented.', next: 'Follow each line back from verified Dublin addresses, comparing occupations and witness names.', records: ['D09', 'D01']},
  {title: 'Who were Bill Lawlor’s parents?', text: 'The Dardistown entry identifies Bill but not his parents. A family recollection of later addresses is not enough to choose a birth registration.', next: 'Compare Lawlor and Lalor birth entries and look for a repeated maternal surname and a corroborating marriage.', records: ['D02']},
  {title: 'What was Catherine Hunt’s birth surname?', text: 'The family remembers Catherine Hunt as Missy’s mother. The Railway Street household headed by India-born Mary Hunt is unlinked. The presence of a Patrick Hunt there does not establish a relationship or Indian ancestry.', next: 'Look for Missy’s civil birth entry and a corroborating marriage for Patrick and Catherine.', records: ['D03']},
]

export const locations = [
  ['Gilltown', 53.33222, -6.78972, 'Kildare', 'Ann Creevy’s 1788 baptism names Gilltown. It is evidence of an early Creevy household, not a link to James.', 'D35'],
  ['Coolearagh East', 53.30083, -6.81306, 'Kildare', 'Griffith’s Valuation puts James Creevy here in 1853. The pin identifies the townland area, not the exact plots.', 'D17'],
  ['Staplestown', 53.32806, -6.76806, 'Kildare', 'The 1879 church marriage names Staplestown as the address of Michael’s parents.', 'D20'],
  ['Clane', 53.29118, -6.68611, 'Kildare', 'James and Madge married here in 1832. The parish register is the source for many of the children’s baptisms.', 'D29'],
  ['Blackwood', 53.29778, -6.805, 'Kildare', 'The Brien, Brereton, Behan and Mooney marriages tie Blackwood to the Coolearagh network.', 'A08'],
  ['Kilmurry', 53.32139, -6.74056, 'Kildare', 'A separate Creevy cluster, including Patrick and Rose. James appears as an informant but his relation is not given.', 'D34'],
  ['Corkeragh', 53.31972, -6.75722, 'Kildare', 'Thomas Creevy had a Corkeragh landholding in Griffith’s Valuation. His connection to James is not proved.', 'D33'],
  ['Marrowbone Lane', 53.33749, -6.28685, 'The Liberties', 'Nos. 35, 3 and 27 appear across the marriage and birth records. The marker denotes the street.', 'D08'],
  ['St Catherine’s Church', 53.34211, -6.27862, 'The Liberties', 'Michael and Teresa married at St Catherine’s in 1879. Michael and Bridget followed in 1911.', 'D20'],
  ['South Earl Street', 53.34148, -6.28115, 'The Liberties', 'Bridget Gray’s address on her marriage entry.', 'D04'],
  ['Glasnevin Cemetery / Prospect Square', 53.36934, -6.27196, 'North Dublin', 'Peter Byrne and Marcella Fleming’s family lived near Glasnevin Cemetery, where her father was foreman.', 'D01'],
  ['St Attracta Road', 53.36765, -6.28577, 'North Dublin', 'The family remembers Christy growing up on this street in Cabra. The marker denotes the street area.'],
  ['Dingle Road', 53.36560, -6.29618, 'North Dublin', 'Later records connect Christy to Dingle Road, Cabra. The marker denotes the street area.'],
  ['Glencorp Road', 53.38423, -6.23926, 'North Dublin', 'The Whitehall address associated with Bill and Missy. The marker denotes the street area.', 'D02'],
  ['Dardistown Cemetery', 53.41498, -6.23356, 'North Dublin', 'Bill and Missy are buried together at Dardistown.', 'D02'],
].map(([name, lat, lon, region, text, record]) => ({name, lat, lon, region, text, record}))
