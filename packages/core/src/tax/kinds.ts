// Kinds of donation, as the person and the receipt know them: never a box nor a rate, which depend on the year and
// on the date of the donation (the same box changed meaning between 2025 and 2026). The rules of each year give them.
export type DonationKind =
  | 'generalInterest'
  | 'personsInNeed' // free meals, housing or care for persons in need
  | 'domesticViolence' // free help to victims of domestic violence
  | 'politicalParty'
  | 'religiousHeritage' // works on religious buildings of small towns
  | 'mayotte' // help after cyclone Chido
  | 'chambord' // restoration of the château de Chambord
