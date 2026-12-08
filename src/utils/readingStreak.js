const STORAGE_KEY = "journal-reading-activity";

const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const recordReadingActivity = () => {
  const today = getToday();

  let activity = [];

  try {
    activity = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    activity = [];
  }

  if (!activity.includes(today)) {
    activity.push(today);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(activity));
};

export const getReadingStreak = () => {
  let activity = [];

  try {
    activity = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    activity = [];
  }

  const dates = [...new Set(activity)].sort().reverse();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const todayKey = getToday();

  const yesterdayKey = (() => {
    const year = yesterday.getFullYear();
    const month = String(yesterday.getMonth() + 1).padStart(2, "0");
    const day = String(yesterday.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  })();

  let currentStreak = 0;

 if (dates.includes(todayKey)) {
  let checkDate = today;
  
    while (true) {
      const year = checkDate.getFullYear();
      const month = String(checkDate.getMonth() + 1).padStart(2, "0");
      const day = String(checkDate.getDate()).padStart(2, "0");

      const dateKey = `${year}-${month}-${day}`;

      if (!dates.includes(dateKey)) break;

      currentStreak++;

      checkDate = new Date(checkDate);
      checkDate.setDate(checkDate.getDate() - 1);
    }
  }

  let longestStreak = 0;
  let runningStreak = 0;
  let previousDate = null;

  for (const dateString of dates.slice().reverse()) {
    const currentDate = new Date(`${dateString}T00:00:00`);

    if (previousDate) {
      const difference =
        (currentDate - previousDate) / (1000 * 60 * 60 * 24);

      runningStreak = difference === 1 ? runningStreak + 1 : 1;
    } else {
      runningStreak = 1;
    }

    longestStreak = Math.max(longestStreak, runningStreak);
    previousDate = currentDate;
  }

  return {
    currentStreak,
    longestStreak,
    totalReadingDays: dates.length,
  };
};