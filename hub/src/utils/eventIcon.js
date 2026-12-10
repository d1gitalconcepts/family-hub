// Event title clean-up and icon choice, shared by event cards and the TV
// screens so both show the same emoji for an event.

// Removes one leading emoji (including optional variation selector + skin
// tone) and any whitespace that follows it.
export function stripLeadingEmoji(str) {
  if (!str) return str;
  return str.replace(/^(\p{Emoji_Presentation}|\p{Extended_Pictographic})[\uFE0F\u{1F3FB}-\u{1F3FF}]?\s*/u, '').trim();
}

// First icon whose keyword(s) appear in the title, or null.
export function keywordIcon(title, iconRules) {
  if (!iconRules?.length || !title) return null;
  const lower = title.toLowerCase();
  for (const rule of iconRules) {
    if (!rule.icon || !rule.keyword) continue;
    const keywords = rule.keyword.split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
    if (keywords.some(k => lower.includes(k))) return rule.icon;
  }
  return null;
}

// The icon for an event: keyword rules win over the calendar's emoji unless
// the "override" setting is off. `cleanTitle` is the title without its
// leading emoji.
export function eventEmoji(cleanTitle, iconRules, iconRulesOverride, calEmoji) {
  return (iconRulesOverride ?? true)
    ? keywordIcon(cleanTitle, iconRules) || calEmoji
    : calEmoji || keywordIcon(cleanTitle, iconRules);
}
