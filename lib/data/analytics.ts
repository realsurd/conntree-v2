import type { IProfileAnalytics } from "@/interface/profile.interface";

// Development figures for the Analytics tab, shown only while the profile
// itself comes from lib/data/profile.ts (there is no analytics endpoint yet).
// They agree with that fixture: the monthly rewards add up to its 57 total,
// and the follower growth ends on its 207 followers.
export const developmentAnalytics: IProfileAnalytics = {
  engagement: { thisMonth: 2430, lastMonth: 2160 },
  weeklyEngagement: [
    { label: "Nov 7", value: 45 },
    { label: "Nov 8", value: 52 },
    { label: "Nov 9", value: 66 },
    { label: "Nov 10", value: 58 },
    { label: "Nov 11", value: 76 },
    { label: "Nov 12", value: 88 },
    { label: "Nov 13", value: 102 },
  ],
  monthlyRewards: [
    { label: "Aug", value: 9 },
    { label: "Sep", value: 12 },
    { label: "Oct", value: 15 },
    { label: "Nov", value: 21 },
  ],
  followerGrowth: [
    { label: "Week 1", value: 150 },
    { label: "Week 2", value: 168 },
    { label: "Week 3", value: 185 },
    { label: "Week 4", value: 207 },
  ],
};
