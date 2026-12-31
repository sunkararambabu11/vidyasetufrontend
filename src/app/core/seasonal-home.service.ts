import { Injectable } from '@angular/core';

export interface SeasonalHomeConfig {
  enabled: boolean;
  startDate: string;
  endDate: string;
  eyebrow: string;
  bannerTitle: string;
  admissionText: string;
  heroTitle: string;
  heroHighlight: string;
  heroDescription: string;
}

@Injectable({ providedIn: 'root' })
export class SeasonalHomeService {
  readonly defaultConfig: SeasonalHomeConfig = {
    enabled: false,
    startDate: '',
    endDate: '',
    eyebrow: 'A better way to learn',
    bannerTitle: '',
    admissionText: '',
    heroTitle: 'Personal Attention &',
    heroHighlight: 'Better Results',
    heroDescription: ''
  };

  getActiveConfig(now = new Date(), includeAutomaticRules = true): SeasonalHomeConfig | null {
    if (!includeAutomaticRules) return null;

    const month = now.getMonth() + 1;
    const day = now.getDate();

    if (month === 12 && day >= 20 && day <= 31) {
      const nextYear = now.getFullYear() + 1;
      return {
        ...this.defaultConfig,
        enabled: true,
        eyebrow: 'A better way to learn',
        bannerTitle: `🎉 Happy New Year ${nextYear}`,
        admissionText: 'Discover a New Way to Learn',
        heroTitle: 'Personal Attention &',
        heroHighlight: 'Better Results',
        heroDescription: ''
      };
    }

    if ((month === 12 && day === 31) || (month === 1 && day <= 2)) {
      const year = month === 1 ? now.getFullYear() : now.getFullYear() + 1;
      return {
        ...this.defaultConfig,
        enabled: true,
        eyebrow: 'A better way to learn',
        bannerTitle: `🎉 Happy New Year ${year}`,
        admissionText: 'Admissions Open',
        heroTitle: 'Personal Attention &',
        heroHighlight: 'Better Results',
        heroDescription: ''
      };
    }

    return null;
  }
}
