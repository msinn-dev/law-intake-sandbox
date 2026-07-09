import type { QuestionnaireState } from "@intake/engine";

/**
 * Dummy client personas for the "Fill sample data" button — lets the sandbox be
 * demoed in one click without typing anything, and gives the review screen
 * something realistic to show. Keyed by the general-intake schema's part id.
 */
const PERSONAS: QuestionnaireState[] = [
  {
    client_intake: {
      practiceArea: "Family Law",
      matterDescription: "Seeking advice on parenting arrangements and property settlement following separation from my spouse.",
      urgency: "High — urgent",
      priorRepresentation: "No",
      referralSource: "Google Search",
      preferredContact: "Phone Call",
      title: "Ms",
      firstName: "Sarah",
      lastName: "Whitfield",
      preferredName: "Sar",
      dob: "1985-03-22",
      gender: "Female",
      email: "sarah.whitfield@example.com",
      phone: "0412 345 678",
      address: "14 Bellevue Terrace, Fremantle WA 6160",
      occupation: "Registered Nurse",
      emergencyContactName: "James Whitfield",
      emergencyContactPhone: "0433 221 998",
      additionalNotes: "I have two children, ages 6 and 9, and would like to discuss a shared custody arrangement.",
      consent: "Yes, I consent",
    },
  },
  {
    client_intake: {
      practiceArea: "Personal Injury",
      matterDescription: "I was involved in a car accident and sustained a back injury. Looking to understand my options for a compensation claim.",
      urgency: "Medium — action needed soon",
      priorRepresentation: "Yes",
      priorRepresentationDetail: "Spoke briefly with a lawyer at a free clinic but have not engaged anyone formally.",
      referralSource: "Referral — Friend/Family",
      preferredContact: "Email",
      title: "Mr",
      firstName: "Daniel",
      lastName: "Okafor",
      dob: "1990-11-05",
      gender: "Male",
      email: "daniel.okafor@example.com",
      phone: "0455 678 231",
      address: "22 Riverside Drive, Brisbane QLD 4000",
      occupation: "Electrician",
      emergencyContactName: "Grace Okafor",
      emergencyContactPhone: "0466 112 987",
      additionalNotes: "Still attending physiotherapy twice a week.",
      consent: "Yes, I consent",
    },
  },
  {
    client_intake: {
      practiceArea: "Business & Corporate",
      matterDescription: "Need help drafting a shareholder agreement for a new business partnership.",
      urgency: "Low — general planning",
      priorRepresentation: "No",
      referralSource: "Referral — Another Professional",
      preferredContact: "Email",
      title: "Dr",
      firstName: "Amara",
      lastName: "Singh",
      preferredName: "Amy",
      dob: "1978-07-14",
      gender: "Female",
      email: "amara.singh@example.com",
      phone: "0401 998 776",
      address: "8/45 Collins Street, Melbourne VIC 3000",
      occupation: "Company Director",
      emergencyContactName: "Raj Singh",
      emergencyContactPhone: "0412 887 654",
      additionalNotes: "Two co-founders, roughly equal equity split, want IP assignment clauses included.",
      consent: "Yes, I consent",
    },
  },
];

function randomPersona(): QuestionnaireState {
  return structuredClone(PERSONAS[Math.floor(Math.random() * PERSONAS.length)]);
}

/** Registry of sample generators keyed by schema id — add an entry here for any future schema that should support one-click demo data. */
export const SAMPLE_GENERATORS: Partial<Record<string, () => QuestionnaireState>> = {
  "general-intake": randomPersona,
};
