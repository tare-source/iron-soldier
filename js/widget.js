// Data for the Android home-screen widget: the next two weeks of campaign days plus today's status,
// streak and rank. The widget picks the entry for the current date itself, so it rolls over at midnight.
import { S } from './store.js';
import { dayInfo, campaignLength } from './campaign.js';
import { SESSIONS } from './program.js';
import { dayStatus, streak } from './history.js';
import { rankState } from './ranks.js';
import { todayKey, addDays, fmt } from './dates.js';

export function widgetData(today = todayKey()) {
  const L = campaignLength();
  const days = {};
  for (let i = 0; i < 14; i++) {
    const k = addDays(today, i);
    const info = dayInfo(k);
    if (info.status === 'before') {
      const n = info.daysToStart;
      days[k] = { big: `${n} DAY${n === 1 ? '' : 'S'} TO GO`, title: 'Until day 1', status: `Starts ${fmt.day(S.profile.startDate)}` };
    } else if (info.status === 'paused') {
      days[k] = { big: 'PAUSED', title: 'Campaign on hold', status: 'Resume it in the app' };
    } else if (info.status === 'buffer') {
      days[k] = { big: 'RECOVERY', title: 'Rest before the final test', status: 'Recovery day' };
    } else if (info.status === 'active') {
      const title = SESSIONS[info.session]?.name || '';
      days[k] = {
        big: info.n > L ? 'FINAL TEST' : `DAY ${String(info.n).padStart(3, '0')}`,
        title: info.final ? 'FINAL ASSESSMENT' : title,
        status: S.campaign.restDays[k] ? 'Rest day taken' : info.session === 'recovery' ? 'Recovery day' : 'Not started',
      };
    } else if (info.status === 'after') {
      days[k] = { big: 'COMPLETE', title: 'Campaign complete', status: 'Your report is ready' };
    }
  }
  const st = dayStatus(today);
  const info = dayInfo(today);
  const todayStatus = {
    complete: info.session === 'recovery' ? 'Recovery done' : 'Mission accomplished', partial: 'Partly done',
    today: info.session === 'recovery' ? 'Recovery day' : S.active?.key === today ? 'In progress' : 'Not started',
    'rest-taken': 'Rest day taken',
  }[st] || days[today]?.status || '';
  return { updated: today, days, todayStatus, streak: info.status === 'active' ? streak(today) : 0, rank: S.workouts.length ? rankState(today).rank.name : '' };
}
