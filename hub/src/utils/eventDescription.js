// Google Calendar adds boilerplate to events it creates from Gmail
// (flights, hotels, restaurant bookings): a note to use the Google Calendar
// app, and a link back to the source email. Neither is useful in the hub,
// so strip them; whatever the person actually wrote stays.
const BOILERPLATE = [
  /To see detailed information for automatically created events like this one,?\s*use the official Google Calendar app\.?\s*(?:https?:\/\/g\.co\/calendar\S*)?/gi,
  /This event was created from an email you received in Gmail\.?\s*(?:https?:\/\/mail\.google\.com\/\S*)?/gi,
];

export function cleanDescription(desc) {
  if (!desc) return '';
  let out = desc;
  for (const re of BOILERPLATE) out = out.replace(re, '');
  return out.replace(/\n{3,}/g, '\n\n').trim();
}
