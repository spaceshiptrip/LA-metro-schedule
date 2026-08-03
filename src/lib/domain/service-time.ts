const secondsPerHour = 60 * 60;
const secondsPerMinute = 60;

export function parseClockTime(value: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);

  if (!match) {
    throw new Error(`Invalid clock time: ${value}`);
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours > 47 || minutes > 59) {
    throw new Error(`Invalid clock time: ${value}`);
  }

  return hours * secondsPerHour + minutes * secondsPerMinute;
}

export function formatServiceTime(totalSeconds: number) {
  const wrappedSeconds = totalSeconds % (24 * secondsPerHour);
  const hours24 = Math.floor(wrappedSeconds / secondsPerHour);
  const minutes = Math.floor((wrappedSeconds % secondsPerHour) / secondsPerMinute);
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;

  return `${hours12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / secondsPerHour);
  const minutes = Math.round((totalSeconds % secondsPerHour) / secondsPerMinute);

  if (hours === 0) {
    return `${minutes} min`;
  }

  return `${hours} hr ${minutes} min`;
}
