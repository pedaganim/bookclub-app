import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Book, BookClub, ClubEvent } from '../types';
import { apiService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useBrand } from '../contexts/BrandContext';
import PublicBookCard from '../components/PublicBookCard';
import LinkifiedText from '../components/LinkifiedText';
import SEO from '../components/SEO';
import { FEATURED_ACTIVITIES_PATH, FEATURED_NEIGHBOURHOOD_SLUG } from '../config/neighbourhoods';
import { ageGroupLabel } from '../utils/ageGroups';
import { getEventMeta } from '../utils/eventMeta';
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  MapPinIcon,
  UsersIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

type ActivityCategory = 'Arts' | 'STEM' | 'Outdoors' | 'Sport' | 'Reading' | 'Dance' | 'Community';

const inferCategory = (evt: ClubEvent): ActivityCategory => {
  const text = `${evt.title || ''} ${evt.description || ''}`.toLowerCase();
  if (/(craft|art|paint|clay|draw|make|origami|creative)/.test(text)) return 'Arts';
  if (/(robot|stem|code|coding|science|lego|tech|math)/.test(text)) return 'STEM';
  if (/(park|nature|trail|walk|outdoor|garden|picnic|zoo|beach|bush|wildlife)/.test(text)) return 'Outdoors';
  if (/(sport|cricket|soccer|swim|tennis|run|basketball|footy|skate|bike)/.test(text)) return 'Sport';
  if (/(book|story|read|library|rhyme|toddler time|author)/.test(text)) return 'Reading';
  if (/(dance|music|sing|choir|band|concert|theatre|drama)/.test(text)) return 'Dance';
  return 'Community';
};

const categoryEmoji = (cat: ActivityCategory): string => {
  switch (cat) {
    case 'Arts': return '🎨';
    case 'STEM': return '🤖';
    case 'Outdoors': return '🌿';
    case 'Sport': return '🏏';
    case 'Reading': return '📚';
    case 'Dance': return '🎵';
    default: return '☀️';
  }
};

const CategoryArt: React.FC<{ category: string; className?: string }> = ({ category, className = 'h-36 w-full' }) => {
  const styles: Record<string, { bg: string; fill: string; accent: string }> = {
    Arts: { bg: '#faeae1', fill: '#d18765', accent: '#f7d0bd' },
    STEM: { bg: '#e5edf5', fill: '#5f8cb4', accent: '#c6daf0' },
    Outdoors: { bg: '#e7edd8', fill: '#779958', accent: '#cfdec0' },
    Sport: { bg: '#faedd2', fill: '#d4a13e', accent: '#f7e0aa' },
    Reading: { bg: '#ede5f0', fill: '#9c81b0', accent: '#dccee3' },
    Dance: { bg: '#f7e1e7', fill: '#c97792', accent: '#f5c6d3' },
    Community: { bg: '#e4f1e8', fill: '#2f7a5c', accent: '#c2e2d1' },
  };

  const c = styles[category] || styles.Community;

  return (
    <div className={`relative overflow-hidden flex items-center justify-center ${className}`} style={{ backgroundColor: c.bg }}>
      <svg viewBox="0 0 400 200" className="w-full h-full object-cover" aria-hidden="true">
        <circle cx="320" cy="40" r="72" fill={c.fill} opacity="0.18" />
        <path d="M0 180 Q120 130 220 170 T400 150 V200 H0" fill={c.fill} opacity="0.25" />
        {category === 'STEM' && (
          <g fill={c.fill}>
            <rect x="150" y="60" width="100" height="90" rx="16" />
            <circle cx="180" cy="95" r="9" fill="#fff" />
            <circle cx="220" cy="95" r="9" fill="#fff" />
            <path d="M180 128 H220 M200 60 V35" stroke="#fff" strokeWidth="6" />
            <circle cx="200" cy="32" r="8" fill={c.fill} />
          </g>
        )}
        {category === 'Reading' && (
          <g fill={c.fill}>
            <path d="M100 65 Q150 45 200 70 V165 Q150 140 100 160 Z" />
            <path d="M200 70 Q250 45 300 65 V160 Q250 140 200 165 Z" fill="#fff" opacity="0.9" />
          </g>
        )}
        {category === 'Sport' && (
          <g fill={c.fill}>
            <circle cx="200" cy="105" r="55" />
            <path d="M170 60 Q220 100 170 150" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="5 5" />
            <path d="M180 55 Q230 100 180 155" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="5 5" />
          </g>
        )}
        {category === 'Outdoors' && (
          <g fill={c.fill}>
            <path d="M110 160 L155 50 L200 160 Z" />
            <path d="M185 160 L240 70 L295 160 Z" fill={c.accent} />
          </g>
        )}
        {category === 'Dance' && (
          <g fill={c.fill}>
            <path d="M180 120 V50 L235 38 V105" stroke={c.fill} strokeWidth="12" fill="none" />
            <ellipse cx="165" cy="125" rx="20" ry="15" />
            <ellipse cx="222" cy="110" rx="20" ry="15" />
          </g>
        )}
        {(category === 'Arts' || category === 'Community' || !['STEM', 'Reading', 'Sport', 'Outdoors', 'Dance'].includes(category)) && (
          <g fill={c.fill}>
            <path d="M130 160 L150 65 L205 80 L185 175 Z" />
            <path d="M210 158 L240 48 L270 57 L240 168 Z" fill="#fff" opacity="0.8" />
            <circle cx="130" cy="70" r="16" fill={c.accent} />
          </g>
        )}
      </svg>
    </div>
  );
};

const Home: React.FC = () => {
  const { name: brandName } = useBrand();
  const { isAuthenticated, canAccessClubs } = useAuth();
  const navigate = useNavigate();

  const [activeClub, setActiveClub] = useState<BookClub | null>(null);
  const [featuredClub, setFeaturedClub] = useState<BookClub | null>(null);
  const [activities, setActivities] = useState<ClubEvent[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState<boolean>(true);
  const [libraryBooks, setLibraryBooks] = useState<Book[]>([]);
  const [lostFoundCount, setLostFoundCount] = useState<number>(0);
  const [selectedActivity, setSelectedActivity] = useState<ClubEvent | null>(null);

  const loadData = useCallback(async () => {
    setActivitiesLoading(true);
    try {
      // 1. Determine which neighbourhood's activities to showcase
      let targetClub: BookClub | null = null;
      if (isAuthenticated) {
        try {
          const clubRes = await apiService.getUserClubs();
          const activeList: BookClub[] = (clubRes.items || []).filter((c: any) => c.userStatus === 'active');
          if (activeList.length > 0) {
            targetClub = activeList[0];
            setActiveClub(targetClub);
          } else {
            setActiveClub(null);
          }
        } catch {
          setActiveClub(null);
        }
      } else {
        setActiveClub(null);
      }

      // Fall back to the public featured neighbourhood (Wyndham) when user has no active club
      if (!targetClub) {
        try {
          const resolved = await apiService.resolveClubSlug(FEATURED_NEIGHBOURHOOD_SLUG);
          if (resolved?.clubId) {
            targetClub = resolved;
            setFeaturedClub(resolved);
          }
        } catch {
          // ignore
        }
      }

      // 2. Fetch real activities for the target neighbourhood
      if (targetClub?.clubId) {
        try {
          const rawEvents = await apiService.listEvents(targetClub.clubId);
          const list: ClubEvent[] = Array.isArray(rawEvents) ? rawEvents : [];
          const now = Date.now();
          const upcoming = list
            .filter(e => new Date(e.dateTime).getTime() >= now)
            .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
          const chosen = upcoming.length > 0
            ? upcoming
            : [...list].sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
          setActivities(chosen.slice(0, 6));
        } catch {
          setActivities([]);
        }
      } else {
        setActivities([]);
      }
      setActivitiesLoading(false);

      // 3. Fetch public library items
      try {
        const booksRes = await apiService.listBooksPublic({ limit: 6, bare: true });
        const items = Array.isArray(booksRes.items) ? booksRes.items : [];
        const normalItems = items.filter((b: any) => b.category !== 'lost_found').slice(0, 4);
        const lostItems = items.filter((b: any) => b.category === 'lost_found');
        setLibraryBooks(normalItems);
        setLostFoundCount(lostItems.length);
      } catch {
        setLibraryBooks([]);
      }
    } catch {
      setActivitiesLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatDate = (isoOrYmd: string) => {
    try {
      const d = new Date(isoOrYmd.includes('T') ? isoOrYmd : `${isoOrYmd}T12:00:00`);
      return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    } catch {
      return isoOrYmd;
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const activitiesPath = activeClub?.slug
    ? `/neighbourhoods/${activeClub.slug}/activities`
    : canAccessClubs
      ? '/activities'
      : FEATURED_ACTIVITIES_PATH;

  const displayClubName = activeClub?.name || featuredClub?.name || 'Wyndham';

  const openActivityOnPage = (evt: ClubEvent) => {
    setSelectedActivity(null);
    const slug = activeClub?.slug || featuredClub?.slug || FEATURED_NEIGHBOURHOOD_SLUG;
    navigate(`/neighbourhoods/${slug}/activities/${evt.eventId}`);
  };

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-gray-900 pb-16">
      <SEO
        title={`${brandName} — Your neighbourhood, more to share`}
        description="Discover local holiday activities for families, borrow books and toys around the corner, and connect with your neighbourhood."
      />

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 md:pt-6">
        
        {/* Active Neighbourhood Bar */}
        <div className="bg-white border border-[#dfe6dc] rounded-2xl px-5 py-3.5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase font-extrabold tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
              ⌖ Your Neighbourhood
            </span>
            <div className="text-sm font-semibold text-gray-800">
              {displayClubName}
              <span className="ml-2 text-xs font-medium text-gray-400">
                {activeClub ? 'Active member' : 'Community preview'}
              </span>
            </div>
          </div>
          <Link
            to={activeClub ? '/neighbourhoods' : isAuthenticated ? '/neighbourhoods/browse' : FEATURED_ACTIVITIES_PATH}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 transition-colors self-start sm:self-auto"
          >
            {activeClub
              ? 'Change neighbourhood →'
              : isAuthenticated
                ? 'Browse neighbourhoods →'
                : `Explore ${displayClubName} activities →`}
          </Link>
        </div>

        {/* Hero Section (Activities Highlighted First) */}
        <section className="bg-gradient-to-br from-[#e4f1e8] via-[#e8f0dc] to-[#edf4e8] border border-[#d6e5d8] rounded-3xl overflow-hidden mb-8 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="p-8 md:p-12 md:col-span-7">
              <span className="inline-block uppercase tracking-widest text-[11px] font-black text-emerald-800 bg-emerald-100/80 px-3 py-1 rounded-full mb-3">
                A little closer · A lot more connected
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#173f35] tracking-tight leading-tight">
                Your neighbourhood.<br />
                <span className="text-emerald-700">More to share.</span>
              </h1>
              <p className="mt-3 text-base text-[#476054] max-w-lg leading-relaxed">
                Discover holiday activities for your kids, borrow useful items around the corner, or bring the neighbours together. It all starts close to home.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={activitiesPath}
                  className="px-6 py-3 rounded-xl bg-[#175244] hover:bg-[#114035] text-white font-bold text-sm shadow-md transition-all transform hover:-translate-y-0.5 inline-flex items-center gap-2"
                >
                  Explore activities
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  to="/library"
                  className="px-5 py-3 rounded-xl bg-white/90 hover:bg-white text-[#173f35] border border-[#ccdacf] font-semibold text-sm transition-all shadow-xs"
                >
                  Browse library
                </Link>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Summer school holidays & weekend community gatherings
              </div>
            </div>

            {/* Hero Graphic / Upcoming Preview */}
            <div className="p-6 md:p-8 md:col-span-5 flex justify-center items-center">
              <div className="w-full max-w-sm bg-white/70 backdrop-blur-xs rounded-2xl p-4 border border-white/60 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2 flex items-center justify-between">
                  <span>Happening in {displayClubName}</span>
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full text-[10px]">Upcoming</span>
                </div>
                {activitiesLoading ? (
                  <div className="space-y-2.5">
                    <div className="h-16 bg-white/80 rounded-xl animate-pulse" />
                    <div className="h-16 bg-white/80 rounded-xl animate-pulse" />
                  </div>
                ) : activities.length > 0 ? (
                  <div className="space-y-2.5">
                    {activities.slice(0, 2).map(act => {
                      const cat = inferCategory(act);
                      const goingCount = Object.values(act.rsvps || {}).filter(r => r?.status === 'going').length;
                      return (
                        <div
                          key={act.eventId}
                          onClick={() => setSelectedActivity(act)}
                          className="cursor-pointer bg-white p-3 rounded-xl border border-gray-100 hover:border-emerald-300 transition-all flex items-center gap-3 shadow-2xs group"
                        >
                          <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center text-lg flex-shrink-0 group-hover:scale-105 transition-transform">
                            {categoryEmoji(cat)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-gray-900 truncate">{act.title}</h4>
                            <p className="text-[11px] text-gray-500 truncate">
                              {formatDate(act.dateTime)} · {formatTime(act.dateTime)}
                            </p>
                          </div>
                          {goingCount > 0 && (
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md whitespace-nowrap">
                              {goingCount} going
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white p-4 rounded-xl border border-gray-100 text-center">
                    <p className="text-xs font-semibold text-gray-700">No upcoming activities yet</p>
                    <Link
                      to={activitiesPath}
                      className="mt-2 inline-block text-xs font-bold text-emerald-700 hover:underline"
                    >
                      View activities →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Quick Actions Grid (3 cards) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <Link
            to={activitiesPath}
            className="bg-white border border-[#dfe6dc] rounded-2xl p-5 hover:border-emerald-400 hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
              ☀️
            </div>
            <h3 className="font-bold text-gray-900 text-base group-hover:text-emerald-700 transition-colors">
              Make an activity plan
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Creative workshops, sports, and holiday fun for your little adventurers.
            </p>
          </Link>

          <Link
            to="/library"
            className="bg-white border border-[#dfe6dc] rounded-2xl p-5 hover:border-emerald-400 hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
              ♻️
            </div>
            <h3 className="font-bold text-gray-900 text-base group-hover:text-emerald-700 transition-colors">
              Borrow around the corner
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Books, toys, tools, and board games shared by your neighbours.
            </p>
          </Link>

          <Link
            to="/library/lost-found"
            className="bg-white border border-[#dfe6dc] rounded-2xl p-5 hover:border-emerald-400 hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
              🔎
            </div>
            <h3 className="font-bold text-gray-900 text-base group-hover:text-emerald-700 transition-colors">
              Find something familiar
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Help lost scooters, toys, and keys find their way back home.
            </p>
          </Link>
        </section>

        {/* SECTION 1: ACTIVITIES (Highlighted First!) */}
        <section className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-5 gap-2">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-emerald-800">
                Good times nearby
              </span>
              <h2 className="text-2xl font-black text-gray-900 tracking-tight mt-0.5">
                Happening in your neighbourhood
              </h2>
            </div>
            <Link
              to={activitiesPath}
              className="text-sm font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 transition-colors"
            >
              All activities →
            </Link>
          </div>

          {activitiesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map(n => (
                <div key={n} className="bg-white border border-[#dfe6dc] rounded-2xl overflow-hidden h-72 animate-pulse">
                  <div className="h-36 bg-gray-100" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-24 bg-gray-100 rounded" />
                    <div className="h-5 w-48 bg-gray-100 rounded" />
                    <div className="h-3 w-36 bg-gray-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {activities.map((act) => {
                const cat = inferCategory(act);
                const goingCount = Object.values(act.rsvps || {}).filter(r => r?.status === 'going').length;
                return (
                  <article
                    key={act.eventId}
                    className="bg-white border border-[#dfe6dc] rounded-2xl overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col group cursor-pointer"
                    onClick={() => setSelectedActivity(act)}
                  >
                    <div className="relative">
                      <CategoryArt category={cat} />
                      <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-emerald-900 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                        {cat}
                      </span>
                      {goingCount > 0 && (
                        <span className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs text-gray-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs">
                          {goingCount} going
                        </span>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        {act.ageGroups && act.ageGroups.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-1.5">
                            {act.ageGroups.slice(0, 2).map(g => (
                              <span key={g} className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full">
                                {ageGroupLabel(g)}
                              </span>
                            ))}
                          </div>
                        )}
                        <h3 className="text-lg font-bold text-gray-900 mt-1 line-clamp-1 group-hover:text-emerald-700 transition-colors">
                          {act.title}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-2 font-medium">
                          <CalendarDaysIcon className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                          <span>{formatDate(act.dateTime)} · {formatTime(act.dateTime)}</span>
                        </div>
                        {act.location && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-1 flex items-center gap-1.5">
                            <MapPinIcon className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                            <span className="truncate">{act.location}</span>
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-500 truncate max-w-[55%]">
                          {(() => {
                            const meta = getEventMeta(act);
                            if (meta.isExternal && meta.organizerName) return `Run by ${meta.organizerName}`;
                            return meta.organizerName ? `By ${meta.organizerName}` : displayClubName;
                          })()}
                        </span>
                        <button
                          type="button"
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors"
                        >
                          View activity ↗
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-[#dfe6dc] rounded-2xl p-8 text-center">
              <span className="text-3xl mb-2 inline-block">☀️</span>
              <h3 className="font-bold text-gray-800 text-base">No activities scheduled in {displayClubName} yet</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                {activeClub
                  ? 'Bring your neighbours together by hosting a local park meetup, workshop, or playdate.'
                  : 'Explore public neighbourhood activities happening nearby.'}
              </p>
              <Link
                to={activitiesPath}
                state={activeClub ? { openCreate: true } : undefined}
                className="mt-4 inline-block px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors"
              >
                {activeClub ? 'Host an activity' : 'Explore activities'}
              </Link>
            </div>
          )}
        </section>

        {/* SECTION 2: COMMUNITY LIBRARY */}
        <section className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-5 gap-2">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-emerald-800">
                Community library
              </span>
              <h2 className="text-2xl font-black text-gray-900 tracking-tight mt-0.5">
                Borrow around the corner
              </h2>
            </div>
            <Link
              to="/library"
              className="text-sm font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 transition-colors"
            >
              Browse library →
            </Link>
          </div>

          {libraryBooks.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {libraryBooks.map((book) => (
                <div key={book.bookId} className="h-full">
                  <PublicBookCard book={book} />
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#dfe6dc] rounded-2xl p-8 text-center">
              <span className="text-3xl mb-2 inline-block">📚</span>
              <h3 className="font-bold text-gray-800 text-base">Community items ready to borrow</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                Explore books, toys, sports gear, and games shared by local families in your neighbourhood.
              </p>
              <Link
                to="/library"
                className="mt-4 inline-block px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors"
              >
                Browse all library items
              </Link>
            </div>
          )}
        </section>

        {/* SECTION 3: LOST & FOUND CALLOUT BANNER */}
        <section className="bg-gradient-to-r from-[#eef4ea] to-[#e4ede0] border border-[#d3e3cf] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800">
              Little things · Big connections
            </span>
            <h3 className="text-xl font-black text-gray-900 mt-0.5">
              {lostFoundCount > 0 ? `${lostFoundCount} local Lost & Found item${lostFoundCount !== 1 ? 's' : ''}` : 'Neighbourhood Lost & Found'}
            </h3>
            <p className="text-xs text-gray-600 mt-1 max-w-md">
              Help a neighbour recover something they love, or report something found in the park or street.
            </p>
          </div>
          <Link
            to="/library/lost-found"
            className="px-5 py-2.5 rounded-xl bg-white border border-[#cfddcc] text-[#173f35] font-bold text-xs hover:bg-[#175244] hover:text-white hover:border-[#175244] transition-all shadow-xs whitespace-nowrap"
          >
            View Lost & Found →
          </Link>
        </section>
      </div>

      {/* Activity Details Modal */}
      {selectedActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="relative">
              <CategoryArt category={inferCategory(selectedActivity)} className="h-44 w-full" />
              <button
                onClick={() => setSelectedActivity(null)}
                className="absolute top-3 right-3 bg-white/90 hover:bg-white text-gray-600 p-1.5 rounded-full shadow-md transition-colors"
                aria-label="Close dialog"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
              <span className="absolute bottom-3 left-3 bg-white/95 text-emerald-900 font-bold text-xs px-3 py-1 rounded-full shadow-xs">
                {inferCategory(selectedActivity)}
              </span>
            </div>

            <div className="p-6">
              {selectedActivity.ageGroups && selectedActivity.ageGroups.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {selectedActivity.ageGroups.map(g => (
                    <span key={g} className="text-xs font-bold bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-md">
                      {ageGroupLabel(g)}
                    </span>
                  ))}
                </div>
              )}

              <h2 className="text-2xl font-black text-gray-900 mt-2">
                {selectedActivity.title}
              </h2>

              {selectedActivity.description && (
                <p className="text-sm text-gray-600 mt-3 leading-relaxed whitespace-pre-line">
                  <LinkifiedText text={selectedActivity.description} />
                </p>
              )}

              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 mt-5 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-gray-700 font-semibold">
                  <CalendarDaysIcon className="h-4 w-4 text-emerald-700 flex-shrink-0" />
                  <span>{formatDate(selectedActivity.dateTime)} · {formatTime(selectedActivity.dateTime)}</span>
                </div>
                {selectedActivity.location && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPinIcon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    <span>{selectedActivity.location}</span>
                  </div>
                )}
                {(() => {
                  const meta = getEventMeta(selectedActivity);
                  if (!meta.organizerName) return null;
                  return (
                    <div className="flex items-center gap-2 text-gray-600">
                      <UsersIcon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      <span>
                        {meta.isExternal ? `Run by ${meta.organizerName}` : `Organised by ${meta.organizerName}`}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedActivity(null)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Close
                </button>
                {(() => {
                  const meta = getEventMeta(selectedActivity);
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => openActivityOnPage(selectedActivity)}
                        className={meta.isExternal && meta.bookingUrl
                          ? 'px-4 py-2.5 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold text-xs transition-colors'
                          : 'px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors shadow-sm'}
                      >
                        View activity details →
                      </button>
                      {meta.isExternal && meta.bookingUrl && (
                        <a
                          href={meta.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors shadow-sm"
                        >
                          {meta.bookingButtonLabel} ↗
                        </a>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
