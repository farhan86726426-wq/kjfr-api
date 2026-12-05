export interface HomepageSectionCopy {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
}

export interface HomepagePillar {
  title: string;
  description: string;
  icon: string;
}

export interface HomepageContent {
  quickDonate: {
    title: string;
    description: string;
  };
  financialTransparency: HomepageSectionCopy;
  contributors: HomepageSectionCopy;
  donationFunds: HomepageSectionCopy;
  activities: HomepageSectionCopy;
  missionVisionValues: {
    heading: string;
    pillars: HomepagePillar[];
  };
  executiveCommittee: HomepageSectionCopy;
  advisoryBoard: HomepageSectionCopy;
  partners: HomepageSectionCopy;
  communityCta: {
    eyebrow: string;
    title: string;
    subtitle: string;
    donateLabel: string;
    donateHref: string;
    contactLabel: string;
    contactHref: string;
  };
}
