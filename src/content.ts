/* ------------------------------------------------------------------
   FORM_ENDPOINT    Our own function in api/enquiry.ts. Its email settings are
                    environment variables: see .env.example.
   WHATSAPP_NUMBER  Digits only with country code, e.g. "911234567890".
                    WhatsApp links are hidden if this is empty.
------------------------------------------------------------------- */
export const BRAND = "Standard Experience Company"
/** The robot's name */
export const ROBOT = "Naman"
/** What is for hire, on the first screen. The same words are in index.html, for the picture shown before the script runs. */
export const HERO_SAY = `Hire ${ROBOT}, a real humanoid robot, as your photo booth and guest greeter. He welcomes and poses with guests at weddings, corporate events, brand activations and launches.`
export const FORM_ENDPOINT = "/api/enquiry"
export const WHATSAPP_NUMBER = "917208396725"

export const NAV = [
  { id: "experience", label: `Meet ${ROBOT}` },
  { id: "photo-booth", label: "Photo booth" },
  { id: "greeting", label: "Guest greeting" },
  { id: "moves", label: `${ROBOT}'s moves` },
  { id: "occasions", label: "Occasions" },
  { id: "how", label: "How it works" },
]

export const GREETING = [
  "Welcomes guests as they arrive",
  "Gives personalised welcome messages",
  "Interacts with guests",
  "Helps guests find their way around, if set up for your venue",
  "Sends guests towards the photo booth",
]

/** `type` is the event type the form selects when someone clicks the panel. It must stay one of EVENT_TYPES. */
export const OCCASIONS = [
  { title: "Weddings", text: `Your relatives have seen a photo booth. Introduce them to ${ROBOT}.`, cta: "Enquire about a wedding", more: "", type: "Wedding", alt: `Two wedding guests in silk laugh on either side of ${ROBOT}, a humanoid robot` },
  { title: "Corporate events", text: "For annual celebrations, conferences and company events. Colleagues can pose with someone new.", cta: "Enquire about a corporate event", more: "", type: "Corporate event", alt: `Colleagues in black tie posing with ${ROBOT}, arms folded` },
  { title: "Brand activations", text: "Give people a reason to walk over to your brand. A humanoid robot is a good one.", cta: "Enquire about an activation", more: "", type: "Brand activation", alt: `${ROBOT} holding one hand up for a high-five` },
  { title: "Product launches and exhibitions", text: "Visitors come to look. Give them someone to interact with.", cta: "Enquire about a launch", more: " or exhibition", type: "Product launch or exhibition", alt: `${ROBOT} with his arms folded, ready for his picture` },
]

export const EVENT_TYPES = [...OCCASIONS.map((o) => o.type), "Private event", "Something else"]

export const STEPS = [
  "Tell us about your event.",
  "We customise the experience and set everything up at your venue.",
  `Guests meet\u00a0${ROBOT}, take photographs and enjoy the party.`,
]

export const DISCLOSURE = `The images and 3D scenes on this site are concept visuals made to show the experience. They are not photographs of past events, and ${ROBOT} may look different at your event.`
