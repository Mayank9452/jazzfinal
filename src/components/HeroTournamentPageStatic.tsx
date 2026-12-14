import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
    fetchJazzLiveTournamentThunk,
    fetchJazzTournamentLeaderboardThunk,
} from "@/features/jazzTournament/jazzTournamentSlice";
import {
    ArrowLeft,
    HelpCircle,
    Clock,
    ChevronRight,
    AlertCircle,
    X,
    Play,
    Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import { fetchLiveTournament, playLiveTournament } from "@/apiServices/igplApi";
import { postJazzPlayLiveTournament } from "@/features/jazzTournament/jazzTournamentAPI";
import GameViewerNew from "./GameViewerNew";
import { TopBar } from "./TopBar";
import { BottomNavBar } from "./BottomNavBar";
import LeaderboardJoinPopup from "./LeaderboardJoinPopup";
import { BottomNavBarNew } from "./BottomNavBarNew";
import { getRewardDisplayInfo, getTournamentPrizePoolInfo, RewardIcon } from "@/utils/rewardUtils";
import { resolveUserAvatar } from "@/utils/userUtils";

const HeroTournamentPageStatic: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { theme } = useTheme();
    const { profileInfo } = useAppSelector((state) => state.jazzProfile);
    const { data: jazzHomeData } = useAppSelector((state) => state.jazzHome);
    const avatar = resolveUserAvatar(profileInfo, jazzHomeData);

    const [isDarkTheme, setIsDarkTheme] = useState(true);

    useEffect(() => {
        const isDark = document.documentElement.classList.contains("dark");
        setIsDarkTheme(isDark);

        const observer = new MutationObserver(() => {
            setIsDarkTheme(document.documentElement.classList.contains("dark"));
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        return () => observer.disconnect();
    }, []);

    const dispatch = useAppDispatch();
    const { liveTournament, liveTournamentStatus } = useAppSelector((state) => state.jazzTournament);

    // Retrieve tournament ID and dynamic banner from router state
    const stateData = location.state as {
        tournament_id: any;
        fromMixedTesting2?: boolean;
        fromUpcoming?: boolean;
        bannerImage?: string;
        gameTitle?: string;
    } | null;
    const tournament_id = stateData?.tournament_id || liveTournament?.tournamentInfo?.tournament_id || liveTournament?.tournament_id;
    const fromMixedTesting2 = stateData?.fromMixedTesting2 || false;
    const fromUpcoming = stateData?.fromUpcoming || false;
    const rawBannerImage = stateData?.bannerImage || "/assets/images/knideNinja-portrait.png";
    const initialGameTitle = stateData?.gameTitle || "Knife Ninja";

    // Local state variables
    const [loading, setLoading] = useState<boolean>(true);
    const [liveTournamentData, setLiveTournamentData] = useState<any | null>(null);
    const [showModal, setShowModal] = useState<boolean>(false);
    const [playURL, setPlayURL] = useState<string>("");
    const [gamePlayData, setGamePlayData] = useState<any | null>(null);
    const [selectedGame, setSelectedGame] = useState<any | null>(null);
    const [leaderboardMessage, setLeaderboardMessage] = useState<string>("");
    const [launchingGame, setLaunchingGame] = useState<boolean>(false);
    const [joined, setJoined] = useState<boolean>(false);
    const [isLeaderboardPopupOpen, setIsLeaderboardPopupOpen] = useState<boolean>(false);

    // Countdown timer state
    const [timeLeft, setTimeLeft] = useState({
        days: "00",
        hours: "00",
        minutes: "00",
        seconds: "00",
    });

    // Modal Handlers
    const handleShowModal = () => setShowModal(true);
    const handleCloseModal = () => setShowModal(false);

    // Fetch and Sync Live Tournament Data with Redux (always refreshes on mount unless already loading)
    useEffect(() => {
        if (!tournament_id) return;
        const currentLiveId = liveTournament?.tournamentInfo?.tournament_id || liveTournament?.tournament_id;
        if (!liveTournament || String(currentLiveId) !== String(tournament_id)) {
            setLoading(true);
        }
        if (liveTournamentStatus !== "loading") {
            dispatch(fetchJazzLiveTournamentThunk(tournament_id));
        }
    }, [tournament_id, dispatch]);

    const parseJoinedStatus = (statusValue: any): boolean => {
        if (typeof statusValue === "string") {
            const normalized = statusValue.trim().toLowerCase();
            return normalized !== "" && normalized !== "false" && normalized !== "0";
        }
        return Boolean(statusValue);
    };

    useEffect(() => {
        const currentLiveId = liveTournament?.tournamentInfo?.tournament_id || liveTournament?.tournament_id;
        if (liveTournament && (!tournament_id || String(currentLiveId) === String(tournament_id))) {
            setLiveTournamentData(liveTournament);
            setJoined(parseJoinedStatus(liveTournament.joinedStatus ?? liveTournament.joined));
            setLoading(false);
        } else if (liveTournamentStatus === "failed") {
            setLoading(false);
        }
    }, [liveTournament, liveTournamentStatus, tournament_id]);

    // Countdown Timer Hook
    useEffect(() => {
        const endString = liveTournamentData?.tournamentInfo?.tournament_end;
        if (!endString) return;

        const endTime = new Date(endString).getTime();
        if (isNaN(endTime)) return;

        const updateCountdown = () => {
            const now = new Date().getTime();
            const diff = endTime - now;

            if (diff <= 0) {
                setTimeLeft({ days: "00", hours: "00", minutes: "00", seconds: "00" });
                return;
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            setTimeLeft({
                days: String(days).padStart(2, "0"),
                hours: String(hours).padStart(2, "0"),
                minutes: String(minutes).padStart(2, "0"),
                seconds: String(seconds).padStart(2, "0"),
            });
        };

        updateCountdown();
        const timer = setInterval(updateCountdown, 1000);

        return () => clearInterval(timer);
    }, [liveTournamentData?.tournamentInfo?.tournament_end]);

    // Format the game rules/instructions text
    const formatGameHelp = (helpText: string | undefined) => {
        if (!helpText) return "Loading instructions...";
        try {
            return decodeURIComponent(helpText)
                .replace(/[^a-zA-Z0-9.,!?:\-\s]/g, " ") // Clean up layout strings safely
                .replace(/\s+/g, " ")
                .trim();
        } catch (e) {
            return helpText.replace(/\s+/g, " ").trim();
        }
    };

    // Launch live tournament gameplay API
    const handlePlayLiveTournament = async () => {
        if (launchingGame || fromUpcoming) return;
        setLaunchingGame(true);
        try {
            const tournamentId =
                tournament_id ||
                liveTournamentData?.tournamentInfo?.tournament_id ||
                "1";

            // 1. Call postJazzPlayLiveTournament API
            let playRes: any = null;
            try {
                playRes = await postJazzPlayLiveTournament(tournamentId);
            } catch (apiErr) {
                console.warn("postJazzPlayLiveTournament API error:", apiErr);
            }

            const playData = playRes?.data || playRes || {};
            const playerProfileId =
                playData?.player_profile_id ||
                liveTournamentData?.userInfo?.user_id ||
                (profileInfo as any)?.userInfo?.user_id ||
                (jazzHomeData as any)?.userInfo?.user_id ||
                sessionStorage.getItem("userId") ||
                "static-player-123";

            const gameId =
                info?.game_gameboost_id ||
                info?.tournament_game_id ||
                info?.game_id ||
                "4";

            const resolvedGameTitle =
                info?.game_name ||
                info?.tournament_name ||
                gameTitle ||
                "Tournament Game";

            const gameUrl =
                playData?.game_play_link ||
                playData?.play_link ||
                `https://games.igpl.pro/xml-api/play-game?partnercode=test-001&playerid=${playerProfileId}&gameid=${gameId}`;

            // Navigate to PlayGamesUpdatedNew with tournament metadata in state
            navigate(`/games/${gameId}`, {
                state: {
                    isTournament: true,
                    tournament_id: tournamentId,
                    game_id: gameId,
                    player_profile_id: playerProfileId,
                    gameLink: gameUrl,
                    gameTitle: resolvedGameTitle,
                    tournament_end: info?.tournament_end,
                    orientation: info?.game_screen === "1" ? "Portrait" : "Landscape",
                },
            });
        } catch (error) {
            console.error("Error starting tournament game:", error);
        } finally {
            setLaunchingGame(false);
        }
    };

    // Leaderboard redirection logic
    const navigateToLeaderBoard = () => {
        const rawJoinedStatus =
            liveTournament?.joinedStatus ??
            liveTournamentData?.joinedStatus ??
            liveTournament?.joined ??
            liveTournamentData?.joined ??
            joined;

        if (!parseJoinedStatus(rawJoinedStatus) || fromUpcoming) {
            setIsLeaderboardPopupOpen(true);
            return;
        }

        setLeaderboardMessage("");
        if (tournament_id) {
            dispatch(fetchJazzTournamentLeaderboardThunk(tournament_id));
        }
        navigate("/leaderboardStatic", {
            state: {
                tournament_id,
                game: tournament_id,
                gameTitle,
                bannerImage,
            },
        });
    };

    // Back action navigation
    const handleClickBack = () => {
        navigate(-1);
    };

    // Safe checks for metadata fields
    const info = liveTournamentData?.tournamentInfo;
    const bannerImage = info?.game_image_url || rawBannerImage;
    const gameTitle = info?.game_name || info?.tournament_name || initialGameTitle;
    const rewardTypeLabel = () => {
        if (!info) return "Rewards";
        switch (String(info.fee_reward_type)) {
            case "1":
                return "Reward Coins";
            case "2":
                return "GB";
            case "3":
                return "Top Up";
            case "4":
                return "Coupons";
            case "5":
                return "Mixed Prize";
            default:
                return "Rewards";
        }
    };

    const prizePoolReward = getTournamentPrizePoolInfo(
        info,
        liveTournamentData?.rewardRanksList
    );

    return (
        <>
            {/* <TopBar /> */}
            <div className={`transition-colors duration-300 max-w-[480px] mx-auto min-h-screen w-full relative shadow-2xl overflow-y-auto overflow-x-hidden ${isDarkTheme ? "bg-[#191919] text-white" : "bg-[#f8f9fa] text-slate-800"}`}>
                {/* Full Screen Background Ambient Blur */}
                {!loading && isDarkTheme && (
                    <div className="absolute inset-0 z-0 pointer-events-none">
                        <img
                            src="/assets/images/02.png"
                            alt="Background ambient blur"
                            className="w-full h-full object-cover blur-3xl opacity-15"
                        />
                    </div>
                )}

                {/* ─── LOADING SKELETON STATE ─── */}
                <AnimatePresence>
                    {loading && (
                        <motion.div
                            initial={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className={`absolute inset-0 z-50 flex flex-col p-4 space-y-6 ${isDarkTheme ? "bg-[#191919]" : "bg-[#f8f9fa]"}`}
                        >
                            {/* Header placeholder */}
                            <div className="relative aspect-[16/10] bg-muted/40 rounded-2xl animate-pulse flex items-center justify-between p-4">
                                <div className="w-10 h-10 bg-muted/50 rounded-xl" />
                                <div className="w-24 h-6 bg-muted/50 rounded-lg" />
                            </div>
                            {/* Timer placeholder */}
                            <div className="h-28 bg-muted/20 border border-border/30 rounded-2xl p-4 flex flex-col items-center justify-center space-y-3">
                                <div className="w-32 h-4 bg-muted/40 rounded animate-pulse" />
                                <div className="flex gap-3 justify-center w-full">
                                    {[1, 2, 3, 4].map((i) => (
                                        <div key={i} className="w-14 h-12 bg-muted/30 rounded-xl" />
                                    ))}
                                </div>
                            </div>
                            {/* Button placeholder */}
                            <div className="w-56 h-12 bg-muted/40 rounded-full animate-pulse mx-auto" />
                            {/* Cards placeholder */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="h-20 bg-muted/20 border border-border/20 rounded-2xl" />
                                <div className="h-20 bg-muted/20 border border-border/20 rounded-2xl" />
                            </div>
                            {/* Leaderboard panel placeholder */}
                            <div className="h-16 bg-muted/25 rounded-2xl" />
                            {/* Table placeholder */}
                            <div className="h-40 bg-muted/20 rounded-2xl" />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* ─── MAIN CONTENT VIEW ─── */}
                {!loading && (
                    <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                        className="w-full flex flex-col relative z-10"
                    >
                        {/* 1. Complete Image Banner Header - Full Width, Native Aspect ratio */}
                        <div
                            className={`relative w-full flex items-center justify-center  ${isDarkTheme ? "border-white/10" : "bg-[#fffbeb] border-slate-100"}`}
                            style={{ background: isDarkTheme ? "" : "radial-gradient(circle, rgba(254,203,19,0.15) 0%, rgba(255,255,255,1) 70%)" }}
                        >
                            {/* Complete Image */}
                            <img
                                src={bannerImage}
                                alt={gameTitle}
                                className="object-cover"
                                onError={(e) => {
                                    if (rawBannerImage && (e.target as HTMLImageElement).src !== rawBannerImage) {
                                        (e.target as HTMLImageElement).src = rawBannerImage;
                                    }
                                }}
                            />
                            {/* Floating control buttons */}
                            <div className="absolute inset-x-0 top-0 p-3 pr-1 flex items-center justify-between z-20 w-full">
                                <button
                                    onClick={handleClickBack}
                                    className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md active:scale-95 transition-all pointer-events-auto cursor-pointer shrink-0 ${isDarkTheme ? "bg-[#32323299] backdrop-blur-md border border-white/10 text-white hover:bg-black/75" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`}
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>

                                {/* <h2 className={`text-base font-black text-center px-2 truncate max-w-[200px] select-none ${isDarkTheme ? "text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]" : "text-slate-800"}`}>
                                    {gameTitle}
                                </h2> */}

                                <div
                                    onClick={() => navigate("/settingsStatic")}
                                    className="w-16 h-16 -my-2 flex-shrink-0 flex items-center justify-center cursor-pointer active:scale-95 transition-all hover:scale-105"
                                >
                                    <img
                                        src={`/assets/users/${avatar}`}
                                        className="w-full h-full object-cover"
                                        alt="Avatar"
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).src = "/assets/users/9.png";
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Glassmorphic Content overlapping the bottom 20% of the image header container */}
                        <div className="px-2 -mt-[40%] relative z-20 space-y-5">
                            <div className={`rounded-3xl border shadow-xl p-5 space-y-5 relative ${isDarkTheme ? "bg-[#252525]/40 border-white/[0.08] text-white" : "bg-[#ebebebcc] border-slate-100 text-slate-800"}`}>
                                {/* Play Button floating on top right, overlapping bottom of image banner header */}
                                <motion.button
                                    disabled={fromUpcoming}
                                    onClick={handlePlayLiveTournament}
                                    className={`absolute -top-6 right-6 h-10 px-5 rounded-full bg-gradient-to-r from-[#ffca20] to-[#dfa208] text-[#191919] hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5 z-30 border-2 font-bold text-base shadow-md ${isDarkTheme ? "border-white" : "border-white"} ${fromUpcoming ? "opacity-70 pointer-events-none cursor-not-allowed" : "cursor-pointer"}`}
                                    animate={fromUpcoming ? {} : {
                                        scale: [0.95, 1.05, 0.95]
                                    }}
                                    transition={fromUpcoming ? {} : {
                                        duration: 1.6,
                                        repeat: Infinity,
                                        ease: "easeInOut"
                                    }}
                                // style={{
                                //     transformPerspective: 1000,
                                //     backfaceVisibility: "hidden",
                                //     WebkitFontSmoothing: "subpixel-antialiased"
                                // }}
                                >
                                    <Play className="w-4 h-4 fill-current stroke-[2.5]" />
                                    <span>Play</span>
                                </motion.button>

                                {/* Title (Centered) */}
                                {/* <div className="flex justify-center items-center border-b border-white/5 pb-3">
                                    <h2 className="text-xl font-black text-white text-center drop-shadow-md">
                                        {info?.game_name || "Pistol Bottle Battle"}
                                    </h2>
                                </div> */}

                                {/* Stats Grid row (Prize Pool, Leaderboard, Players Joined) */}
                                <div className={`grid grid-cols-3 items-stretch gap-1 rounded-2xl p-2 text-center border ${isDarkTheme ? "bg-[#1f1f1fd9] border-white/[0.05]" : "bg-[#f8f9fa] border-slate-200/50 shadow-sm"}`}>
                                    {/* Prize Pool Column */}
                                    <div className="flex flex-col items-center justify-between h-full min-w-0 px-1 py-1">
                                        <div className="flex-1 flex flex-col items-center justify-center w-full min-w-0">
                                            <div className="h-7 flex items-center justify-center mb-1 shrink-0">
                                                <RewardIcon kind={prizePoolReward.kind} className="w-5 h-5 text-[#dfa208]" />
                                            </div>
                                            <span className={`text-sm font-bold leading-tight break-words w-full ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"}`}>
                                                {prizePoolReward.label}
                                            </span>
                                        </div>
                                        <span className={`text-sm font-medium mt-2 shrink-0 whitespace-nowrap ${isDarkTheme ? "text-white/50" : "text-slate-500"}`}>
                                            Prize Pool
                                        </span>
                                    </div>
                                    {/* Leaderboard Column */}
                                    <button
                                        onClick={navigateToLeaderBoard}
                                        className={`flex flex-col items-center justify-between h-full w-full active:scale-95 transition-all px-1 py-1 border-none bg-transparent cursor-pointer ${isDarkTheme ? "hover:bg-white/5" : "hover:bg-slate-200/50"} rounded-xl`}
                                    >
                                        <div className="flex-1 flex items-center justify-center w-full">
                                            <img src="/assets/images/trophy.png" className="w-9 h-9 object-contain" alt="Leaderboard" />
                                        </div>
                                        <span className={`text-sm font-medium mt-2 shrink-0 whitespace-nowrap ${isDarkTheme ? "text-white/50" : "text-slate-500"}`}>
                                            Leaderboard
                                        </span>
                                    </button>
                                    {/* Players Joined Column */}
                                    <div className="flex flex-col items-center justify-between h-full min-w-0 px-1 py-1">
                                        <div className="flex-1 flex flex-col items-center justify-center w-full">
                                            <div className="h-7 flex items-center justify-center mb-1 shrink-0">
                                                <Users className={`w-4 h-4 ${isDarkTheme ? "text-white" : "text-slate-700"}`} />
                                            </div>
                                            <span className={`text-sm font-black leading-tight ${isDarkTheme ? "text-white" : "text-slate-800"}`}>
                                                {liveTournamentData?.totalPlayersCount || liveTournamentData?.playersInfo?.length || info?.players_joined || "2"}
                                            </span>
                                        </div>
                                        <span className={`text-sm sm:text-xs font-medium mt-2 shrink-0 whitespace-nowrap ${isDarkTheme ? "text-white/50" : "text-slate-500"}`}>
                                            Players Joined
                                        </span>
                                    </div>
                                </div>

                                {/* Full-width Tournament Timer Badge */}
                                <div className={`border rounded-2xl p-3.5 flex flex-col items-center justify-center gap-2.5 ${isDarkTheme ? "bg-[#1f1f1fd9] border-white/[0.05]" : "bg-[#f8f9fa] border-slate-200/50 shadow-sm"}`}>
                                    <div className="flex items-center gap-1 text-sm font-bold">
                                        <Clock className="w-4 h-4 text-[#dfa208]" />
                                        <span className={`${isDarkTheme ? "text-white/80" : "text-slate-700"} ${fromUpcoming ? "animate-pulse" : ""}`}>
                                            {fromUpcoming ? "Starts In" : "Ends In"}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-0.5 text-base font-bold">
                                        <span className={`px-2.5 py-1.5 rounded border ${isDarkTheme ? "bg-white/5 border-white/5 text-white" : "bg-white border-slate-200/80 text-slate-800"}`}>{timeLeft.days}d</span>
                                        <span className={isDarkTheme ? "text-white/40 mx-0.5" : "text-slate-400 mx-0.5"}>:</span>
                                        <span className={`px-2.5 py-1.5 rounded border ${isDarkTheme ? "bg-white/5 border-white/5 text-white" : "bg-white border-slate-200/80 text-slate-800"}`}>{timeLeft.hours}h</span>
                                        <span className={isDarkTheme ? "text-white/40 mx-0.5" : "text-slate-400 mx-0.5"}>:</span>
                                        <span className={`px-2.5 py-1.5 rounded border ${isDarkTheme ? "bg-white/5 border-white/5 text-white" : "bg-white border-slate-200/80 text-slate-800"}`}>{timeLeft.minutes}m</span>
                                        <span className={isDarkTheme ? "text-white/40 mx-0.5" : "text-slate-400 mx-0.5"}>:</span>
                                        <span className={`animate-pulse px-2.5 py-1.5 rounded border-2 ${isDarkTheme ? "bg-white/5 border-yellow-main/50 text-[#ffca20]" : "bg-[#fff9e6] border-[#dfa208]/30 text-[#dfa208]"}`}>{timeLeft.seconds}s</span>
                                    </div>
                                </div>

                                {/* About Tournament Description & How to Play */}
                                <div className="space-y-1.5">
                                    <h3 className={`text-xs font-bold uppercase tracking-wider ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"}`}>How to Play</h3>
                                    <div className={`text-xs leading-relaxed font-medium border rounded-2xl p-3.5 ${isDarkTheme ? "bg-[#1f1f1f]/50 border-white/[0.05] text-white/70" : "bg-white border-slate-100 text-slate-600 shadow-sm"}`}>
                                        <div className="">
                                            <p className={isDarkTheme ? "text-white/70 text-sm" : "text-slate-600 text-xs"}>
                                                {(info?.game_description !== "" && formatGameHelp(info?.game_description)) || "Tap to aim at the target bottles. Release to shoot. Hit golden bottles to get double points. Avoid shooting the bombs! You have 60 seconds to score as high as possible."}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Standings rankings card */}
                                <div className="space-y-1.5">
                                    <h3 className={`text-xs font-bold uppercase tracking-wider ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"}`}>Your Rank</h3>
                                    <div className={`border rounded-2xl p-3 flex items-center justify-between ${isDarkTheme ? "bg-[#1f1f1f]/50 border-white/[0.05]" : "bg-white border-slate-100 shadow-sm"}`}>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl flex items-center justify-center">
                                                <img src="/assets/images/trophy.png" className="w-10 h-10 object-contain" alt="Leaderboard" />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkTheme ? "text-white/50" : "text-slate-400"}`}>Your Position</span>
                                                <span className={`text-xs font-black mt-0.5 ${isDarkTheme ? "text-white" : "text-slate-800"}`}>
                                                    {fromMixedTesting2 ? (liveTournamentData?.myRank ? `Rank #${liveTournamentData.myRank}` : "Rank #4") : (joined ? `Rank #${liveTournamentData?.myRank || 1}` : "Not Joined")}
                                                </span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={navigateToLeaderBoard}
                                            className={`px-4 py-2 border rounded-xl text-sm font-semibold tracking-[0.5px] flex items-center gap-1.5 transition-all cursor-pointer ${isDarkTheme ? "bg-white/10 border-transparent hover:bg-white/20 text-[#ffca20]" : "bg-[#fffbeb] border-[#dfa208]/30 hover:bg-[#fff7d6] text-[#dfa208]"}`}
                                        >
                                            Leaderboard
                                            <ChevronRight className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                {/* Rewards Rank payouts */}
                                {liveTournamentData?.rewardRanksList?.length > 0 && (
                                    <div className="space-y-1.5">
                                        <h3 className={`text-xs font-bold uppercase tracking-wider ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"}`}>Rewards</h3>
                                        <div className={`border rounded-2xl overflow-hidden ${isDarkTheme ? "bg-[#1f1f1f]/45 border-white/[0.05] divide-y divide-white/5" : "bg-white border-slate-100 divide-y divide-slate-100 shadow-sm"}`}>
                                            {liveTournamentData.rewardRanksList.map((item: any, idx: number) => {
                                                const isTopThree = idx < 3;
                                                const rankTextClass =
                                                    idx === 0 ? (isDarkTheme ? "text-[#ffca20] font-bold" : "text-[#dfa208] font-bold") :
                                                        idx === 1 ? (isDarkTheme ? "text-slate-300 font-bold" : "text-slate-500 font-bold") :
                                                            idx === 2 ? (isDarkTheme ? "text-amber-600 font-bold" : "text-amber-700 font-bold") :
                                                                (isDarkTheme ? "text-white/80 font-semibold" : "text-slate-700 font-semibold");

                                                const itemReward = getRewardDisplayInfo({
                                                    fee_reward_type: item?.reward_type,
                                                    fee_prize_1: item?.prize,
                                                });

                                                return (
                                                    <div
                                                        key={idx}
                                                        className={`px-4 py-2.5 flex items-center justify-between transition-colors duration-150 ${isDarkTheme ? "hover:bg-white/5" : "hover:bg-slate-50"}`}
                                                    >
                                                        <div className="flex items-center gap-0">
                                                            {isTopThree && (
                                                                <span className={`text-xs ${idx === 0 ? (isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]") :
                                                                    idx === 1 ? (isDarkTheme ? "text-slate-300" : "text-slate-400") :
                                                                        (isDarkTheme ? "text-amber-600" : "text-amber-700")
                                                                    }`}>
                                                                </span>
                                                            )}
                                                            <span className={`text-sm ${rankTextClass}`}>
                                                                Rank {item?.rank}
                                                            </span>
                                                        </div>

                                                        <div className="flex items-center gap-1.5">
                                                            <RewardIcon
                                                                kind={itemReward.kind}
                                                                className={`w-4 h-4 flex-shrink-0 ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"}`}
                                                            />
                                                            <span className={`text-sm font-bold ${isDarkTheme ? "text-white" : "text-slate-800"}`}>
                                                                {itemReward.label}
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* ─── CUSTOM INSTRUCTION MODAL ─── */}
                <AnimatePresence>
                    {showModal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                            {/* Blurred dark backdrop overlay */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={handleCloseModal}
                                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                            />

                            {/* Modal Box */}
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                                animate={{ scale: 1, opacity: 1, y: 0 }}
                                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                                transition={{ type: "spring", damping: 25, stiffness: 350 }}
                                className="bg-card border border-border w-full max-w-sm rounded-3xl p-5 shadow-2xl relative overflow-hidden text-foreground z-10 flex flex-col"
                            >
                                {/* Glow accent decoration */}
                                <div className="absolute -top-12 -right-12 w-28 h-28 bg-primary/10 rounded-full blur-2xl pointer-events-none" />

                                <div className="flex justify-between items-center border-b border-border/50 pb-3 mb-3 relative z-10">
                                    <div className="flex items-center gap-1.5">
                                        <HelpCircle className="w-5 h-5 text-primary" />
                                        <h3 className="text-sm font-black uppercase tracking-wider text-foreground">
                                            How to Play
                                        </h3>
                                    </div>
                                    <button
                                        onClick={handleCloseModal}
                                        className="w-8 h-8 rounded-lg bg-muted/40 hover:bg-muted/80 flex items-center justify-center border border-border text-foreground/80 hover:text-foreground transition-all"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Instructions text */}
                                <div className="text-xs font-semibold leading-relaxed max-h-60 overflow-y-auto pr-1 text-foreground/90 relative z-10">
                                    {(info?.game_description !== "" &&
                                        formatGameHelp(info?.game_description)) ||
                                        (info?.game_description !== "" &&
                                            formatGameHelp(info?.game_description)) ||
                                        "No rules specified. Start playing to learn!"}
                                </div>

                                {/* Footer action */}
                                <div className="mt-5 relative z-10">
                                    <button
                                        onClick={handleCloseModal}
                                        className="w-full py-2.5 bg-primary text-primary-foreground font-extrabold uppercase rounded-xl hover:bg-primary/95 text-xs transition-all shadow-md active:scale-98"
                                    >
                                        Understood
                                    </button>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>

                {/* ─── LEADERBOARD JOIN POPUP ─── */}
                <LeaderboardJoinPopup
                    isOpen={isLeaderboardPopupOpen}
                    onClose={() => setIsLeaderboardPopupOpen(false)}
                    disabled={fromUpcoming}
                    onJoin={() => {
                        if (fromUpcoming) return;
                        setIsLeaderboardPopupOpen(false);
                        handlePlayLiveTournament();
                    }}
                />

                {/* ─── LIVE GAMEPLAY VIEWER MODAL ─── */}
                {selectedGame && (
                    <GameViewerNew
                        fromGame={false}
                        url={playURL}
                        name={selectedGame?.tournamentInfo?.game_name}
                        orientation={
                            selectedGame?.tournamentInfo?.game_screen === "1"
                                ? "Portrait"
                                : "Landscape"
                        }
                        onClose={() => {
                            getLiveTournamentData(false); // Refresh silently on close
                            setSelectedGame(null);
                        }}
                        game={gamePlayData}
                    />
                )}
            </div>
            <BottomNavBarNew />
        </>
    );
};

export default HeroTournamentPageStatic;
