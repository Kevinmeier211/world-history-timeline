/** Shared copy for the short 200 CE activity and its print companion. */
export const lesson200 = {
  title: 'Two models around 200 CE',
  year: 200,
  durationMinutes: 8,
  intro:
    '200 CE is the year selected on the atlas. Each object has its own date range. Compare what you can see in the two models with how the museum explains them.',
  watchtower: {
    objectId: 'met-49519',
    subjectId: 'eastern-han',
    observationPrompt:
      'Choose one feature of the tower. What shape is it and where do you see it?',
    interpretation:
      'The Met classifies the tower as tomb pottery. The museum explains that Eastern Han burials often included models of buildings to provide for the afterlife.',
    citation: {
      source: 'met-49519',
      locator: 'Accession 1984.397a, b · Description and Artwork Details',
    },
  },
  temple: {
    objectId: 'met-317600',
    subjectId: 'colima',
    observationPrompt:
      'What do you see below the roof of the Colima model? Describe one detail you could point to.',
    interpretation:
      'The Met suggests that the Colima model may have served as the lid of an incense burner.',
    citation: {
      source: 'met-317600',
      locator: 'Accession 1995.63.5 · Description and Artwork Details',
    },
  },
  interpretationPrompt:
    'What possible use does the Met suggest for the Colima model? Keep the museum’s degree of certainty.',
  limitPrompt:
    'What evidence would you need to argue that people in these regions had contact?',
  claimPrompt:
    'Write two sentences about the models. Describe one visible detail from each, explain what the Met suggests about the Colima model, and name evidence you would need to claim contact between the two regions.',
  sample:
    'The Han model has roofs on several levels, and the Colima model has a building on a raised platform. The Met suggests that the Colima model may have been an incense-burner lid, and a reliably dated record of exchange between the regions would help test a claim of contact.',
  rubric: [
    'Points to a visible feature on each object.',
    'Attributes the possible use of the Colima model to the museum and preserves the uncertainty.',
    'Names evidence that could link the regions, such as a dated exchange record.',
  ],
  revisitPrompt:
    'Try the same approach with the Han well-head model. Name one visible feature and one detail learned from the museum. What extra evidence would help you explain how a full-size well worked?',
  transfer: {
    objectId: 'met-52527',
    subjectId: 'eastern-han',
    observationPrompt: 'Describe a shape near the top of this model.',
    interpretation:
      'The Met identifies this as a model of a well head and dates it to the first or second century CE.',
    citation: {
      source: 'met-52527',
      locator: 'Accession 27.119.23 · Artwork Details',
    },
  },
} as const;
