/** Shared copy for the short 200 CE activity and its print companion. */
export const lesson200 = {
  title: 'Two building models',
  year: 200,
  durationMinutes: 8,
  intro:
    'The atlas is open at the year 200 CE. That is a shared year on the timeline, not the year both objects were made. The watchtower’s catalogue date covers the first through early third century, and it is not dated to the year 200. The Colima model’s catalogue date is 200 BCE–200 CE.',
  places: [
    'Eastern Han watchtower: Luoyang and Han-ruled regions of China.',
    'Colima model: Colima, western Mexico.',
  ],
  questions: [
    'Why put a building in a tomb?',
    'Does a small building have to be a toy?',
  ],
  sitting:
    'This sitting compares the two models. The tomb question and the roof question live on the subject pages.',
  watchtower: {
    objectId: 'met-49519',
    subjectId: 'eastern-han',
    observationPrompt:
      'Choose one feature of the tower. What shape is it and where do you see it?',
    interpretation: 'The Met classifies the tower as tomb pottery.',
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
    'What record would you need before claiming contact between Han-ruled China and western Mexico?',
  claimPrompt:
    'Write about one detail you can see on each model, what the Met suggests about the Colima model, and a record you do not have yet for contact between Han-ruled China and western Mexico.',
  checkPrompts: [
    'Point to something you can see on each model.',
    'Say “the museum suggests” when you are not sure.',
    'Name a record you do not have yet.',
  ],
  sample:
    'The Han model has roofs on several levels, and the Colima model has a building on a raised platform. The Met suggests that the Colima model may have been an incense-burner lid, and a reliably dated record of exchange between Han-ruled China and western Mexico would help test a claim of contact.',
  rubric: [
    'Points to a visible feature on each object.',
    'Attributes the possible use of the Colima model to the museum and preserves the uncertainty.',
    'Names evidence that could link Han-ruled China and western Mexico, such as a dated exchange record.',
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
