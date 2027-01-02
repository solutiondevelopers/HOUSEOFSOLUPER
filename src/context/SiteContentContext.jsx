import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchPublicPosts, fetchPublicSiteContent } from '../api/cms';
import { COLLABORATIONS } from '../features/collaborations/data/collaborationsData';
import { EVENTS_DATA } from '../features/events/data/eventsData';
import { GALLERY_DATA } from '../features/gallery/data/galleryData';
import { JOURNEY_TIMELINE } from '../features/legacy/data/journeyTimelineData';
import { LEADERSHIP_TIMELINE } from '../features/legacy/data/leadershipTimelineData';
import { PROJECTS } from '../features/projects/data/projectsData';
import {
  FOUNDERS_NOTES,
  INITIATIVES_DATA,
  MISSION_CARDS,
  NOTICES,
  SECONDARY_NOTICES,
} from '../features/home/data/homeData';
import { SiteContentContext } from './siteContentState';

function buildDefaultSiteContent() {
  return {
    hero: {
      line1: 'SOLVE FUTURE',
      line2: 'DEVELOP TODAY.',
      subtitle: 'Once A Soluper , Always a Solution Developer.',
      primaryCtaLabel: 'Meet the Squad',
      secondaryCtaLabel: 'View Arsenal',
    },
    notices: {
      primaryTitle: 'Broadcast Feed',
      secondaryTitle: 'Updates & Dispatches',
      items: NOTICES.map((item) => ({ ...item })),
      secondaryItems: SECONDARY_NOTICES.map((item) => ({ ...item })),
    },
    notes: {
      centerStickerUrl: '/images/solupers-ring-sticker.png',
      cards: FOUNDERS_NOTES.map((card) => ({ ...card })),
    },
    initiatives: {
      eyebrow: '// OUR ACTIONS IN MOTION',
      title: 'Active Initiatives',
      items: INITIATIVES_DATA.map((item) => ({ ...item })),
    },
    mission: {
      eyebrow: 'Our Core Philosophy',
      title: 'Our Mission, Together',
      cards: MISSION_CARDS.map((card, index) => ({
        id: index + 1,
        title: card.title,
        desc: card.desc,
        image: card.image,
        iconName: card.icon?.displayName || card.icon?.name || 'Globe',
      })),
    },
    events: {
      items: EVENTS_DATA.map((item) => ({ ...item })),
    },
    clubAchievements: {
      items: GALLERY_DATA.achievements.map((item) => ({
        ...item,
        photos: Array.isArray(item.photos) ? [...item.photos] : [],
        ...(Array.isArray(item.videos)
          ? { videos: item.videos.map((v) => ({ ...v })) }
          : {}),
      })),
    },
    clubSurveys: {
      items: GALLERY_DATA.surveys.map((item) => ({
        ...item,
        photos: Array.isArray(item.photos) ? [...item.photos] : [],
        ...(Array.isArray(item.videos)
          ? { videos: item.videos.map((v) => ({ ...v })) }
          : {}),
      })),
    },
    legacyEras: {
      items: LEADERSHIP_TIMELINE.map((item, idx) => ({ id: idx + 1, ...item })),
    },
    legacyJourney: {
      items: JOURNEY_TIMELINE.map((item) => ({ ...item })),
    },
    projects: {
      items: PROJECTS.map((item, idx) => ({
        id: idx + 1,
        title: item.title,
        desc: item.desc,
        tags: Array.isArray(item.tags) ? [...item.tags] : [],
        ...(item.image ? { image: item.image } : {}),
        ...(item.imageBg ? { imageBg: item.imageBg } : {}),
        ...(item.imageClass ? { imageClass: item.imageClass } : {}),
        ...(item.imageStyle ? { imageStyle: { ...item.imageStyle } } : {}),
        ...(item.url ? { url: item.url } : {}),
        iconName: item.icon?.type?.displayName || item.icon?.type?.name || 'Terminal',
      })),
    },
    collaborations: {
      items: COLLABORATIONS.map((item) => ({ ...item })),
    },
  };
}

/**
 * Provides dynamic Solupers Portfolio content and published starting-page posts,
 * seamlessly falling back to static defaults when the API is cold or unavailable.
 */
export function SiteContentProvider({ children }) {
  const defaults = useMemo(() => buildDefaultSiteContent(), []);
  const [serverSections, setServerSections] = useState({});
  const [publicPosts, setPublicPosts] = useState([]);

  const refreshSiteContent = useCallback(async () => {
    try {
      const data = await fetchPublicSiteContent();
      if (data && typeof data.sections === 'object' && data.sections !== null) {
        setServerSections(data.sections);
      }
    } catch {
      // Preserve static fallback defaults if API is unavailable
    }
  }, []);

  const refreshPublicPosts = useCallback(async () => {
    try {
      const data = await fetchPublicPosts();
      if (Array.isArray(data?.posts)) {
        setPublicPosts(data.posts);
      }
    } catch {
      // Preserve clean fallback state
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublicSiteContent()
      .then((data) => {
        if (!active) return;
        if (data && typeof data.sections === 'object' && data.sections !== null) {
          setServerSections(data.sections);
        }
      })
      .catch(() => {});

    fetchPublicPosts()
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.posts)) {
          setPublicPosts(data.posts);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const siteContent = useMemo(() => {
    const merged = {};
    for (const key of Object.keys(defaults)) {
      const override = serverSections[key]?.data;
      if (override && typeof override === 'object' && !override.__useDefault) {
        merged[key] = { ...defaults[key], ...override };
      } else {
        merged[key] = defaults[key];
      }
    }
    return merged;
  }, [defaults, serverSections]);

  return (
    <SiteContentContext.Provider
      value={{
        siteContent,
        defaults,
        publicPosts,
        refreshSiteContent,
        refreshPublicPosts,
      }}
    >
      {children}
    </SiteContentContext.Provider>
  );
}
