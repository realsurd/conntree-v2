// export interface ICreateProfile {
//   firstName: string;
//   lastName: string;
//   country: string;
//   stateOfResidence: string;
//   email: string;
//   githubLink: string;
// }

// export interface IProfile {
//   id: string;
//   firstName: string;
//   lastName: string;
//   email: string;
//   image?: string;
//   country: string;
//   stateOfResidence: string;
//   githubLink: string;
//   walletAddress: string;
//   awardedAlgos: number;
// }

// export interface IUpdateProfile {
//   firstName: string;
//   lastName: string;
//   country: string;
//   stateOfResidence: string;
//   githubLink: string;
// }

export interface ICreateProfile {
  firstName: string;
  lastName: string;
  country: string;
  stateOfResidence: string;
  email: string;
  githubLink: string;
}

export interface IProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  image?: string;
  country: string;
  stateOfResidence: string;
  githubLink: string;
  walletAddress: string;
  awardedAlgos: number;
}

export interface IUpdateProfile {
  firstName: string;
  lastName: string;
  country: string;
  stateOfResidence: string;
  githubLink: string;
}

/** Figures shown on a profile. null means the figure is not known yet. */
export interface IProfileStats {
  posts: number | null;
  followers: number | null;
  following: number | null;
}

/**
 * What the profile page displays. useProfile() builds it from IProfile (the
 * API shape above) or, until the backend exists, from a development fixture.
 */
export interface IProfileSummary {
  id: string;
  name: string;
  /** Handle without the "@". Missing until the API provides one. */
  username?: string;
  avatar?: string;
  verified?: boolean;
  headline?: string;
  bio?: string;
  walletAddress?: string;
  stats: IProfileStats;
  /** Total rewards earned. null when the figure is not known. */
  rewards: number | null;
}

/** One point on a profile chart: its axis label and value. */
export interface IAnalyticsPoint {
  label: string;
  value: number;
}

/** Figures for the profile's Analytics tab. */
export interface IProfileAnalytics {
  /** Likes, comments and reposts received this month and the month before. */
  engagement: { thisMonth: number; lastMonth: number | null };
  /** Engagement received on each of the last seven days, oldest first. */
  weeklyEngagement: IAnalyticsPoint[];
  /** Rewards earned per month, oldest first; the last entry is this month. */
  monthlyRewards: IAnalyticsPoint[];
  /** Follower count at the end of each recent week; the last entry is now. */
  followerGrowth: IAnalyticsPoint[];
}
