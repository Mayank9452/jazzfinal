import { useState, useEffect } from "react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useNavigate } from "react-router-dom";
import { Calendar, Play } from "lucide-react";
import { useTheme } from "next-themes";
import { useAppDispatch } from "@/app/hooks";
import { fetchJazzLiveTournamentThunk } from "@/features/jazzTournament/jazzTournamentSlice";
import { getTournamentPrizePoolInfo, RewardIcon } from "@/utils/rewardUtils";

interface PremiumTournament {
  tournament_id: string;
  tournament_name: string;
  tournament_game_id: string;
  tournament_description?: string;
  tournament_type?: string;
  tournament_section?: string;
  tournament_start: string;
  tournament_end: string;
  fee_reward_type?: string;
  fee_prize_1?: string;
  fee_prize_2?: string;
  fee_prize_3?: string;
  fee_prize_4?: string;
  fee_prize_5?: string;
  fee_prize_6?: string;
  fee_prize_7?: string;
  fee_prize_8?: string;
  fee_prize_9?: string;
  fee_prize_10?: string | null;
  fee_prize_11?: string | null;
  fee_prize_12?: string | null;
  game_image?: string;
  tournament_game_image?: string;
  players_joined?: string;
  current_rank?: string;
}

interface JazzPremiumZoneNewProps {
  premiumZoneTournaments: PremiumTournament[];
  onCountdownChange?: (countdown: string) => void;
  onTournamentClick?: (tournament: any, extraState?: any) => void;
}

const getPortraitGameImage = (game: PremiumTournament): string => {
  let raw = game?.game_image || "";
  if (!raw && game?.tournament_game_image) {
    const parts = String(game.tournament_game_image)
      .replace(/\\/g, "")
      .split("/");
    raw = parts[parts.length - 1] || "";
  }
  if (!raw && game?.tournament_game_id) {
    raw = `${String(game.tournament_game_id).split("_")[0]}.webp`;
  }

  const cleaned = String(raw).replace(/\\/g, "").trim();
  if (cleaned) {
    const filename = (cleaned.includes("/") ? cleaned.split("/").pop() || cleaned : cleaned).split("?")[0];
    if (filename) {
      return `http://jazzgplapi.gamenow.com.pk/uploads/3Dwebp/character/${filename}`;
    }
  }

  return "/assets/images/knideNinja-portrait.png";
};

const formatTournamentDate = (dateStr?: string): string => {
  if (!dateStr) return "-";
  try {
    const parsed = new Date(String(dateStr).replace(/-/g, "/"));
    if (isNaN(parsed.getTime())) {
      return String(dateStr).split(" ")[0] || String(dateStr);
    }
    return parsed.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(dateStr);
  }
};

const JazzPremiumZoneNew: React.FC<JazzPremiumZoneNewProps> = ({
  premiumZoneTournaments,
  onCountdownChange,
  onTournamentClick,
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [countdowns, setCountdowns] = useState<Record<string, string>>({});
  const [activeIndex, setActiveIndex] = useState(0);

  const handleGameClick = (game: PremiumTournament) => {
    const portraitImage = getPortraitGameImage(game);
    if (onTournamentClick) {
      onTournamentClick(game, {
        bannerImage: portraitImage,
        gameTitle: game?.tournament_name,
      });
    } else {
      if (game?.tournament_id) {
        dispatch(fetchJazzLiveTournamentThunk(game.tournament_id));
      }
      navigate("/tournamentPageStatic", {
        state: {
          tournament_id: game?.tournament_id,
          bannerImage: portraitImage,
          gameTitle: game?.tournament_name,
        },
      });
    }
  };

  const calculateCountdown = (endTime: string) => {
    const end = new Date(String(endTime).replace(/-/g, "/")).getTime();
    const now = Date.now();
    const diff = end - now;

    if (isNaN(diff) || diff <= 0) return "00d:00h:00m:00s";

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    return `${String(days).padStart(2, "0")}d:${String(hours).padStart(
      2,
      "0"
    )}h:${String(minutes).padStart(2, "0")}m:${String(seconds).padStart(
      2,
      "0"
    )}s`;
  };

  useEffect(() => {
    const updateAll = () => {
      const updated: Record<string, string> = {};
      premiumZoneTournaments?.forEach((game) => {
        updated[game.tournament_id] = calculateCountdown(game.tournament_end);
      });
      setCountdowns(updated);
    };

    updateAll();
    const timer = setInterval(updateAll, 1000);
    return () => clearInterval(timer);
  }, [premiumZoneTournaments]);

  useEffect(() => {
    if (onCountdownChange) {
      const activeGame = premiumZoneTournaments?.[activeIndex];
      const activeCountdown = activeGame
        ? countdowns[activeGame.tournament_id]
        : "";
      onCountdownChange(activeCountdown || "Loading...");
    }
  }, [activeIndex, countdowns, premiumZoneTournaments, onCountdownChange]);

  if (!premiumZoneTournaments || premiumZoneTournaments.length === 0) {
    return null;
  }

  return (
    <div className="mb-0">
      <div className="rounded-2xl">
        <Swiper
          loop={premiumZoneTournaments.length > 1}
          centeredSlides={true}
          slidesPerView={1}
          spaceBetween={20}
          autoplay={
            premiumZoneTournaments.length > 1
              ? {
                delay: 2500,
                disableOnInteraction: false,
              }
              : false
          }
          pagination={{
            el: ".tns-nav",
            clickable: true,
          }}
          modules={[Pagination, Navigation, Autoplay]}
          onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
          className="tiny-slider-one rounded-2xl"
        >
          {premiumZoneTournaments.map((game, index) => {
            const reward = getTournamentPrizePoolInfo(game);
            const portraitImageUrl = getPortraitGameImage(game);
            const startDateText = formatTournamentDate(game?.tournament_start);
            const endDateText = formatTournamentDate(game?.tournament_end);

            return (
              <SwiperSlide
                key={game?.tournament_id || game?.tournament_game_id || index}
                onClick={() => handleGameClick(game)}
                className="overflow-hidden cursor-pointer"
              >
                <div
                  className={`w-full rounded-[24px] p-3 border transition-all duration-200 active:scale-[0.98] flex items-center gap-1 ${isDark
                    ? "bg-[#1f1f1f]/90 border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
                    : "bg-gradient-to-br from-[#FFFDF2] via-white to-[#FFF7D6] border-[#dfa208]/35 shadow-[0_8px_24px_rgba(255,202,32,0.14)]"
                    }`}
                >
                  {/* Left: 285x380 Portrait Character Image */}
                  <div className="relative w-[156px] aspect-[285/380] shrink-0 flex items-center justify-center overflow-visible">
                    {/* Soft ambient golden spotlight behind 3D character */}
                    <div className="absolute w-[85%] aspect-square rounded-full bg-[#FFCA20]/25 dark:bg-[#FFCA20]/20 blur-[20px] pointer-events-none z-0" />

                    <img
                      src={portraitImageUrl}
                      alt={game?.tournament_name || "Jazz Premium Tournament"}
                      loading="eager"
                      decoding="async"
                      className="relative z-10 w-full h-full object-contain transition-transform duration-500 hover:scale-105"
                      style={{
                        filter: isDark
                          ? "drop-shadow(0 6px 14px rgba(255, 202, 32, 0.35))"
                          : "drop-shadow(0 8px 14px rgba(0, 0, 0, 0.2))",
                      }}
                      onError={(e) => {
                        const imgEl = e.target as HTMLImageElement;
                        if (
                          game?.tournament_game_image &&
                          imgEl.src !== game.tournament_game_image
                        ) {
                          imgEl.src = game.tournament_game_image;
                        } else {
                          imgEl.src = "/assets/images/knideNinja-portrait.png";
                        }
                      }}
                    />

                    {/* Floating My Rank card (only shown when user has joined / rank > 0) */}
                    {Number(game?.current_rank) > 0 && (
                      <div className="absolute bottom-1.5 left-1.5 z-20 p-1.5 px-2.5 rounded-[10px] bg-slate-900/75 dark:bg-black/65 border border-slate-200/10 dark:border-white/10 shadow-lg min-w-[58px] flex flex-col justify-center">
                        <div className="text-[9px] text-slate-300 dark:text-white font-bold uppercase tracking-wider leading-none">
                          My Rank
                        </div>
                        <div className="text-[10px] font-bold text-brand-gold-100 dark:text-brand-yellow-100 mt-1 leading-none">
                          #{game?.current_rank}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: JazzCash Exclusivity, Dates, Prize Pool & Play CTA */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2 py-0.5">
                    {/* Exclusive for [jazz-cash.png] users */}
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#18181b] border border-[#FFCA20]/35 text-white text-xs font-semibold w-fit max-w-full whitespace-nowrap shadow-sm">
                      <span>Exclusive for</span>
                      <img
                        src="/assets/images/jazz-cash.png"
                        alt="JazzCash"
                        className="h-4 w-auto object-cover shrink-0"
                      />
                      <span>users</span>
                    </div>

                    {/* Start Date & End Date */}
                    <div
                      className={`rounded-xl px-2.5 py-2 border flex flex-col gap-1.5 text-[11px] sm:text-xs font-medium ${isDark
                        ? "bg-white/[0.04] border-white/[0.06] text-white/85"
                        : "bg-white/85 border-slate-200/70 text-slate-700"
                        }`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <Calendar className="w-3.5 h-3.5 text-[#dfa208] dark:text-[#ffca20] shrink-0" />
                        <span className="text-muted-foreground dark:text-white/55">
                          Start:
                        </span>
                        <span className="font-bold truncate">{startDateText}</span>
                      </div>
                      <div className="flex items-center gap-1.5 truncate">
                        <Calendar className="w-3.5 h-3.5 text-[#dfa208] dark:text-[#ffca20] shrink-0" />
                        <span className="text-muted-foreground dark:text-white/55">
                          End:
                        </span>
                        <span className="font-bold truncate">{endDateText}</span>
                      </div>
                    </div>

                    {/* Prize Pool */}
                    <div
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border ${isDark
                        ? "bg-[#FFCA20]/10 border-[#FFCA20]/20"
                        : "bg-[#FFF8DB] border-[#dfa208]/25"
                        }`}
                    >
                      <RewardIcon
                        kind={reward.kind}
                        className="w-5 h-5 shrink-0 text-[#dfa208] dark:text-[#ffca20]"
                      />
                      <div className="min-w-0 leading-tight">
                        <div className="text-xs font-semibold tracking-wider text-slate-500 dark:text-white/60">
                          Prize Pool
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-[#ffca20]">
                          {reward.label}
                        </div>
                      </div>
                    </div>

                    {/* Play Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleGameClick(game);
                      }}
                      className="w-full py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 bg-brand-gradient hover:brightness-110 text-brand-black-100 text-sm font-bold shadow-md active:scale-95 transition-all cursor-pointer dark:border-2 border-white"
                      aria-label="Play Game"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play</span>
                    </button>
                  </div>
                </div>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </div>
    </div>
  );
};

export default JazzPremiumZoneNew;
