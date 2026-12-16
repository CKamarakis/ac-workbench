// The user's calendar date (YYYY-MM-DD) in the machine's own time zone. Dates the kit writes (drift log,
// decisions, verify reports, tool reviews) are the user's day, so toISOString(), which is UTC, gives
// yesterday's date in the hours after midnight east of UTC. Zero dependencies.
export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
