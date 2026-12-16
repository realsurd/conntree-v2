"use client";

import type { ReactNode } from "react";
import { Calendar, Sparkles, TrendingUp, Users } from "lucide-react";
import type { IAnalyticsPoint } from "@/interface/profile.interface";
import { useProfile } from "@/hooks/use-profile";
import { useProfileAnalytics } from "@/hooks/use-profile-analytics";
import { formatCount } from "@/utils/format";
import { AreaChart, BarChart, LineChart } from "./charts";

const CARD = "rounded-2xl bg-[#151515]";
const HEADING = "text-lg font-semibold leading-[27px] text-[#EDEDED]";
const UNAVAILABLE = "No history yet";

type Tone = "up" | "down" | "flat";

interface Change {
  text: string;
  tone: Tone;
}

const TONE_CLASS: Record<Tone, string> = {
  up: "text-[#4ADE80]",
  down: "text-[#F87171]",
  flat: "text-[#A1A1AA]",
};

const toneOf = (delta: number): Tone =>
  delta > 0 ? "up" : delta < 0 ? "down" : "flat";

/** "+12.5% from last month", or null when there is nothing to compare with. */
const percentChange = (
  current: number,
  previous: number | null,
): Change | null => {
  if (previous === null || previous <= 0) return null;
  const percent = ((current - previous) / previous) * 100;
  const rounded = Math.round(percent * 10) / 10;
  return {
    text: `${rounded > 0 ? "+" : ""}${rounded}% from last month`,
    tone: toneOf(rounded),
  };
};

/** "+57 this month", from the first and last point of a series. */
const growth = (series: IAnalyticsPoint[]): Change | null => {
  if (series.length < 2) return null;
  const delta = series[series.length - 1].value - series[0].value;
  return {
    text: `${delta > 0 ? "+" : ""}${formatCount(delta)} this month`,
    tone: toneOf(delta),
  };
};

const StatCard = ({
  icon,
  label,
  value,
  change,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  change: Change | null;
}) => (
  <div className={`${CARD} flex min-h-[140px] flex-col p-6`}>
    <p className="flex items-center gap-2 text-sm leading-5 text-[#A1A1AA]">
      <span className="text-[#FF8135]" aria-hidden="true">
        {icon}
      </span>
      {label}
    </p>
    <p className="mt-3 text-3xl font-semibold leading-9 text-[#EDEDED]">
      {value}
    </p>
    <p
      className={`mt-1 text-sm leading-5 ${change ? TONE_CLASS[change.tone] : "text-[#A1A1AA]"}`}
    >
      {change?.text ?? UNAVAILABLE}
    </p>
  </div>
);

const ChartCard = ({
  title,
  icon,
  height,
  children,
}: {
  title: string;
  icon?: ReactNode;
  height: number;
  children: ReactNode;
}) => (
  <section aria-label={title} className={`${CARD} p-6`}>
    <h2 className={`flex items-center gap-2 ${HEADING}`}>
      {icon && (
        <span className="text-[#FF8135]" aria-hidden="true">
          {icon}
        </span>
      )}
      {title}
    </h2>
    <div className="mt-6" style={{ minHeight: height }}>
      {children}
    </div>
  </section>
);

/** Shown in a chart's place when ConnTree has no figures for it yet. */
const ChartUnavailable = ({
  height,
  text,
}: {
  height: number;
  text: string;
}) => (
  <div
    className="flex items-center justify-center rounded-xl border border-dashed border-white/10 px-6 text-center"
    style={{ height }}
  >
    <p className="max-w-md text-sm text-[#A1A1AA]">
      <span className="font-semibold text-[#FCFCFC]">{UNAVAILABLE}</span>
      {" — "}
      {text}
    </p>
  </div>
);

const AnalyticsSkeleton = () => (
  <div aria-busy="true" aria-label="Loading analytics" className="space-y-6">
    <div className="grid gap-6 lg:grid-cols-3 xl:gap-[38px]">
      {[0, 1, 2].map((i) => (
        <div key={i} className={`${CARD} h-[140px] animate-pulse`} />
      ))}
    </div>
    <div className={`${CARD} h-[379px] animate-pulse`} />
    <div className="grid gap-6 xl:grid-cols-2">
      <div className={`${CARD} h-[299px] animate-pulse`} />
      <div className={`${CARD} h-[299px] animate-pulse`} />
    </div>
  </div>
);

/**
 * "Analytics": three figures, engagement over the week, rewards per month and
 * follower growth. Totals come from the profile and its posts; the histories
 * come from useProfileAnalytics(), which has fixtures for the development
 * profile and nothing yet for a profile served by the API.
 */
export const ProfileAnalytics = () => {
  const { status, profile, posts } = useProfile();
  const { analytics } = useProfileAnalytics();

  if (status === "loading") return <AnalyticsSkeleton />;

  if (status === "error" || !profile) {
    return (
      <div role="alert" className={`${CARD} px-6 py-10 text-center`}>
        <p className="text-base font-semibold text-[#FCFCFC]">
          Couldn&apos;t load analytics
        </p>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Check your connection and refresh the page.
        </p>
      </div>
    );
  }

  const totalEngagement = posts.reduce(
    (sum, post) =>
      sum +
      post.engagement.likes +
      post.engagement.comments +
      post.engagement.shares,
    0,
  );
  const monthlyRewards = analytics?.monthlyRewards ?? [];
  const thisMonth = monthlyRewards[monthlyRewards.length - 1];
  const lastMonth = monthlyRewards[monthlyRewards.length - 2];
  const followerGrowth = analytics?.followerGrowth ?? [];
  const followers =
    profile.stats.followers ??
    followerGrowth[followerGrowth.length - 1]?.value ??
    null;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3 xl:gap-[38px]">
        <StatCard
          icon={<TrendingUp size={20} />}
          label="Total Engagement"
          value={formatCount(totalEngagement)}
          change={
            analytics
              ? percentChange(
                  analytics.engagement.thisMonth,
                  analytics.engagement.lastMonth,
                )
              : null
          }
        />
        <StatCard
          icon={<Sparkles size={20} />}
          label="Monthly Rewards"
          value={thisMonth ? formatCount(thisMonth.value) : "—"}
          change={
            thisMonth
              ? percentChange(thisMonth.value, lastMonth?.value ?? null)
              : null
          }
        />
        <StatCard
          icon={<Users size={20} />}
          label="Followers"
          value={followers === null ? "—" : formatCount(followers)}
          change={growth(followerGrowth)}
        />
      </div>

      <ChartCard
        title="Weekly Engagement"
        icon={<Calendar size={20} />}
        height={280}
      >
        {analytics && analytics.weeklyEngagement.length > 0 ? (
          <AreaChart
            points={analytics.weeklyEngagement}
            height={280}
            title="Weekly engagement"
            unit="interactions"
          />
        ) : (
          <ChartUnavailable
            height={280}
            text="ConnTree does not record engagement over time yet. The chart fills in once the API provides it."
          />
        )}
      </ChartCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Monthly Rewards" height={200}>
          {monthlyRewards.length > 0 ? (
            <BarChart
              points={monthlyRewards}
              height={200}
              title="Monthly rewards"
              unit="rewards"
              token
            />
          ) : (
            <ChartUnavailable
              height={200}
              text="Rewards are not broken down by month yet."
            />
          )}
        </ChartCard>
        <ChartCard title="Follower Growth" height={200}>
          {followerGrowth.length > 0 ? (
            <LineChart
              points={followerGrowth}
              height={200}
              title="Follower growth"
              unit="followers"
            />
          ) : (
            <ChartUnavailable
              height={200}
              text="Follower history is not available yet."
            />
          )}
        </ChartCard>
      </div>
    </div>
  );
};
