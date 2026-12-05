import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowLeft,
    Target,
    Play,
    HelpCircle,
    Lightbulb,
    BookOpen,
    Trophy,
    Sparkles,
    X,
    AlertTriangle,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
    fetchJazzTargetInfoThunk,
    fetchJazzPlayerTargetsThunk,
    resetJazzExitTarget,
} from "@/features/jazzTarget/jazzTargetSlice";
import { playJazzGameThunk } from "@/features/jazzGame/jazzGameSlice";
import { getRewardDisplayInfo, RewardIcon } from "@/utils/rewardUtils";
import { BottomNavBarNew } from "./BottomNavBarNew";
import GameViewerNew from "./GameViewerNew";

const decodePhpText = (raw?: string | null): string => {
    if (!raw) return "";
    try {
        return decodeURIComponent(String(raw).replace(/\+/g, " "))
            .replace(/\\/g, "")
            .trim();
    } catch {
        return String(raw).replace(/\+/g, " ").replace(/\\/g, "").trim();
    }
};

const getBannerImageUrl = (rawImage?: string | null, fallback?: string): string => {
    if (rawImage) {
        const cleaned = String(rawImage).replace(/\\/g, "").trim();
        if (
            cleaned.startsWith("http://") ||
            cleaned.startsWith("https://") ||
            cleaned.startsWith("/")
        ) {
            return cleaned;
        }
        return `http://jazzgplapi.gamenow.com.pk/uploads/webp/640X360/${cleaned}`;
    }
    return fallback || "/assets/images/knideNinja-portrait.png";
};

const TargetInfoPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const { targetInfoData, targetInfoStatus, exitTargetResult } = useAppSelector(
        (state) => state.jazzTarget
    );
    const { data: jazzHomeData } = useAppSelector((state) => state.jazzHome);
    const avatar =
        useAppSelector((state) => state.auth.user?.profile_image) ||
        (jazzHomeData as any)?.userInfo?.user_image ||
        localStorage.getItem("selectedAvatarImg") ||
        "9.png";

    const [isDarkTheme, setIsDarkTheme] = useState(true);
    useEffect(() => {
        const isDark = document.documentElement.classList.contains("dark");
        setIsDarkTheme(isDark);
        const observer = new MutationObserver(() => {
            setIsDarkTheme(document.documentElement.classList.contains("dark"));
        });
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["class"],
        });
        return () => observer.disconnect();
    }, []);

    const stateData = (location.state as {
        game_id?: string | number;
        gameboost_id?: string | number;
        target_score?: string | number;
        target_reward?: string | number;
        target_reward_type?: string | number;
        bannerImage?: string;
        gameTitle?: string;
    } | null) || null;

    const gameId =
        stateData?.game_id ||
        targetInfoData?.gameInfo?.game_id ||
        targetInfoData?.userTargets?.player_game_id;

    const [loading, setLoading] = useState<boolean>(false);
    const [launchingGame, setLaunchingGame] = useState<boolean>(false);
    const [playUrl, setPlayUrl] = useState<string>("");
    const [targetSaveScoreTime, setTargetSaveScoreTime] = useState<string>("");
    const [isPlayingFrame, setIsPlayingFrame] = useState<boolean>(false);

    // Result / Status Modals matching target_game_info.php
    const [showAlreadyAchievedModal, setShowAlreadyAchievedModal] = useState<boolean>(false);
    const [exitModalData, setExitModalData] = useState<any | null>(null);

    // Fetch target game info if needed
    useEffect(() => {
        if (stateData?.game_id) {
            const currentId =
                targetInfoData?.gameInfo?.game_id ||
                targetInfoData?.userTargets?.player_game_id;
            if (!targetInfoData || String(currentId) !== String(stateData.game_id)) {
                setLoading(true);
                dispatch(
                    fetchJazzTargetInfoThunk({ gameId: stateData.game_id, type: "target" })
                ).finally(() => setLoading(false));
            }
        }
    }, [stateData?.game_id, dispatch]);

    useEffect(() => {
        if (targetInfoData?.authToken) {
            localStorage.setItem("authToken", targetInfoData.authToken);
        }
        if (targetInfoStatus === "success" || targetInfoStatus === "failed") {
            setLoading(false);
        }
    }, [targetInfoData, targetInfoStatus]);

    useEffect(() => {
        if (exitTargetResult) {
            setExitModalData(exitTargetResult);
        }
    }, [exitTargetResult]);

    const gameInfo = targetInfoData?.gameInfo || {};
    const userTargets = targetInfoData?.userTargets || {};
    const targetAchieved = Number(targetInfoData?.target_achieved || 0);
    const targetGameId = String(targetInfoData?.target_game_id || "");

    const resolvedGameId = gameInfo?.game_id || userTargets?.player_game_id || gameId;
    const resolvedGameboostId =
        gameInfo?.game_gameboost_id ||
        userTargets?.player_gameboost_id ||
        stateData?.gameboost_id ||
        resolvedGameId;

    const gameTitle =
        decodePhpText(gameInfo?.game_name || userTargets?.player_game_name) ||
        stateData?.gameTitle ||
        "Target Challenge";
    const categoryName = decodePhpText(gameInfo?.category_name);
    const bannerImage = getBannerImageUrl(
        gameInfo?.game_image,
        stateData?.bannerImage
    );

    const targetScore =
        userTargets?.player_target ?? stateData?.target_score ?? "0";
    const formattedTargetScore = !Number.isNaN(
        Number(String(targetScore).replace(/,/g, ""))
    )
        ? Number(String(targetScore).replace(/,/g, "")).toLocaleString()
        : String(targetScore);

    const rewardType =
        userTargets?.player_target_reward_type ?? stateData?.target_reward_type ?? "1";
    const rewardAmount =
        userTargets?.player_target_reward ?? stateData?.target_reward ?? "0";

    const rewardInfo = getRewardDisplayInfo({
        fee_reward_type: rewardType,
        fee_prize_1: rewardAmount,
    });

    const gameDescription = decodePhpText(gameInfo?.game_description);
    const gameHelp = decodePhpText(gameInfo?.game_help);
    const gameTip = decodePhpText(gameInfo?.game_tip);

    const handlePlayTargetGame = async () => {
        if (launchingGame) return;

        if (targetAchieved === 1) {
            setShowAlreadyAchievedModal(true);
            return;
        }

        if (!resolvedGameId) return;

        setLaunchingGame(true);
        try {
            const playRes: any = await dispatch(
                playJazzGameThunk({ gameId: resolvedGameId, type: "target" })
            ).unwrap();
            const data = playRes?.data || playRes || {};
            if (data?.authToken) {
                localStorage.setItem("authToken", data.authToken);
            }

            const scoreTime =
                playRes?.saveScoreTime ?? data?.saveScoreTime ?? "";
            setTargetSaveScoreTime(scoreTime);

            const playerProfileId =
                data?.playerProfileId ||
                data?.player_profile_id ||
                (jazzHomeData as any)?.userInfo?.user_skillpod_player_id ||
                localStorage.getItem("userId") ||
                "test-player";

            const gameboostId =
                data?.gameInfo?.game_gameboost_id || resolvedGameboostId;

            const resolvedUrl =
                data?.game_play_link ||
                data?.play_link ||
                `https://games.igpl.pro/xml-api/play-game?partnercode=test-001&playerid=${playerProfileId}&gameid=${gameboostId}`;

            setPlayUrl(resolvedUrl);
            setIsPlayingFrame(true);
        } catch (err) {
            console.error("Failed to start target game:", err);
        } finally {
            setLaunchingGame(false);
        }
    };

    const handleExitTargetFrame = (exitRes?: any) => {
        setIsPlayingFrame(false);
        setPlayUrl("");

        if (exitRes) {
            const normalized = exitRes?.data
                ? { status: exitRes.status, message: exitRes.message, ...exitRes.data }
                : exitRes;
            setExitModalData(normalized);
        }

        // Refresh target info and player targets list
        if (resolvedGameId) {
            dispatch(
                fetchJazzTargetInfoThunk({ gameId: resolvedGameId, type: "target" })
            );
        }
        dispatch(fetchJazzPlayerTargetsThunk());
    };

    const handleCloseExitModal = () => {
        setExitModalData(null);
        dispatch(resetJazzExitTarget());
    };

    const isLoadingInitial = loading || (targetInfoStatus === "loading" && !targetInfoData);

    return (
        <>
            <div
                className={`transition-colors duration-300 max-w-[480px] mx-auto min-h-screen w-full relative shadow-2xl overflow-y-auto overflow-x-hidden ${isDarkTheme ? "bg-[#191919] text-white" : "bg-[#f8f9fa] text-slate-800"
                    }`}
            >
                {/* Ambient Blur Background */}
                {!isLoadingInitial && isDarkTheme && (
                    <div className="absolute inset-0 z-0 pointer-events-none">
                        <img
                            src="/assets/images/02.png"
                            alt=""
                            className="w-full h-full object-cover blur-3xl opacity-15"
                        />
                    </div>
                )}

                {/* Loading Skeleton */}
                <AnimatePresence>
                    {isLoadingInitial && (
                        <motion.div
                            initial={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className={`absolute inset-0 z-50 flex flex-col p-4 space-y-6 ${isDarkTheme ? "bg-[#191919]" : "bg-[#f8f9fa]"
                                }`}
                        >
                            <div className="relative aspect-[16/10] bg-muted/40 rounded-2xl animate-pulse flex items-center justify-between p-4">
                                <div className="w-10 h-10 bg-muted/50 rounded-xl" />
                                <div className="w-24 h-6 bg-muted/50 rounded-lg" />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="h-24 bg-muted/20 border border-border/20 rounded-2xl animate-pulse" />
                                <div className="h-24 bg-muted/20 border border-border/20 rounded-2xl animate-pulse" />
                            </div>
                            <div className="h-32 bg-muted/20 rounded-2xl animate-pulse" />
                            <div className="h-12 bg-muted/40 rounded-full animate-pulse" />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Main Content */}
                {!isLoadingInitial && (
                    <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                        className="w-full flex flex-col relative z-10 pb-8"
                    >
                        {/* 1. Banner Image Header */}
                        <div
                            className={`relative w-full aspect-[16/10] flex items-center justify-center overflow-hidden ${isDarkTheme ? "bg-[#191919]" : "bg-[#fffbeb]"
                                }`}
                        >
                            <img
                                src={bannerImage}
                                alt={gameTitle}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                    if (
                                        stateData?.bannerImage &&
                                        (e.target as HTMLImageElement).src !== stateData.bannerImage
                                    ) {
                                        (e.target as HTMLImageElement).src = stateData.bannerImage;
                                    } else {
                                        (e.target as HTMLImageElement).src =
                                            "/assets/images/knideNinja-portrait.png";
                                    }
                                }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/30 pointer-events-none" />

                            {/* Top Strip Controls */}
                            <div className="absolute inset-x-0 top-0 p-3 pr-2 flex items-center justify-between z-20 w-full">
                                <button
                                    onClick={() => navigate(-1)}
                                    className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md active:scale-95 transition-all pointer-events-auto cursor-pointer shrink-0 ${isDarkTheme
                                        ? "bg-[#32323299] backdrop-blur-md border border-white/10 text-white hover:bg-black/75"
                                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                                        }`}
                                    aria-label="Back"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>

                                <div
                                    onClick={() => navigate("/settingsStatic")}
                                    className="w-14 h-14 -my-1 flex-shrink-0 flex items-center justify-center cursor-pointer active:scale-95 transition-all hover:scale-105"
                                >
                                    <img
                                        src={`/assets/users/${avatar}`}
                                        className="w-full h-full object-cover rounded-full"
                                        alt="Avatar"
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).src = "/assets/users/9.png";
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Overlapping Glassmorphic Detail Card */}
                        <div className="px-2 -mt-10 relative z-20 space-y-5">
                            <div
                                className={`rounded-3xl border shadow-xl p-5 space-y-5 relative ${isDarkTheme
                                    ? "bg-[#252525]/40 border-white/[0.08] text-white"
                                    : "bg-[#ebebebcc] border-slate-100 text-slate-800"
                                    }`}
                            >
                                {/* Floating Play Button */}
                                <motion.button
                                    disabled={launchingGame}
                                    onClick={handlePlayTargetGame}
                                    className="absolute -top-6 right-6 h-11 px-5 rounded-full bg-gradient-to-r from-[#ffca20] to-[#dfa208] text-[#191919] hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5 z-30 border-2 border-white font-bold text-base shadow-lg cursor-pointer disabled:opacity-70"
                                    animate={{ scale: [0.97, 1.04, 0.97] }}
                                    transition={{
                                        duration: 1.6,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                    }}
                                >
                                    <Play className="w-4 h-4 fill-current stroke-[2.5]" />
                                    <span>Play</span>
                                </motion.button>

                                {/* Game Title & Category */}
                                {/* <div className="pt-1 text-start">
                                    {categoryName && (
                                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-[#FFCA20]/15 text-[#dfa208] dark:text-[#FFCA20] border border-[#FFCA20]/30 mb-1.5">
                                            {categoryName}
                                        </span>
                                    )}
                                    <h1 className="text-xl font-black tracking-tight leading-tight">
                                        {gameTitle}
                                    </h1>
                                </div> */}

                                {/* Target Score & Win Up To Grid */}
                                <div
                                    className={`grid grid-cols-2 gap-2 rounded-2xl p-2 text-center border ${isDarkTheme
                                        ? "bg-[#1f1f1fd9] border-white/[0.05]"
                                        : "bg-[#f8f9fa] border-slate-200/60 shadow-sm"
                                        }`}
                                >
                                    {/* Target Score */}
                                    <div className="flex flex-col items-center justify-center">
                                        <div className="w-10 h-10 rounded-xl bg-[#FFCA20]/15 border border-[#FFCA20]/30 flex items-center justify-center mb-1.5">
                                            <Target className="w-5 h-5 text-[#dfa208] dark:text-[#ffca20]" />
                                        </div>
                                        <span
                                            className={`text-base font-bold ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"
                                                }`}
                                        >
                                            {formattedTargetScore}
                                        </span>
                                        <span
                                            className={`text-sm font-semibold mt-0.5 ${isDarkTheme ? "text-white/55" : "text-slate-500"
                                                }`}
                                        >
                                            Target Score
                                        </span>
                                    </div>

                                    {/* Win Up To */}
                                    <div
                                        className={`flex flex-col items-center justify-center border-l ${isDarkTheme ? "border-white/10" : "border-slate-200/80"
                                            }`}
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-[#FFCA20]/15 border border-[#FFCA20]/30 flex items-center justify-center mb-1.5">
                                            <RewardIcon
                                                kind={rewardInfo.kind}
                                                className="w-5 h-5 text-[#dfa208] dark:text-[#ffca20]"
                                            />
                                        </div>
                                        <span
                                            className={`text-base font-bold ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"
                                                }`}
                                        >
                                            {rewardInfo.label}
                                        </span>
                                        <span
                                            className={`text-sm font-semibold mt-0.5 ${isDarkTheme ? "text-white/55" : "text-slate-500"
                                                }`}
                                        >
                                            Win up to
                                        </span>
                                    </div>
                                </div>

                                {/* Target Achieved Status Badge (if achieved) */}
                                {targetAchieved === 1 && (
                                    <div className="rounded-2xl p-3 bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2.5 text-emerald-400 text-xs font-bold">
                                        <Trophy className="w-4 h-4 shrink-0" />
                                        <span>
                                            Target already achieved! Come back tomorrow to win more.
                                        </span>
                                    </div>
                                )}

                                {/* How to Play? */}
                                <div className="space-y-1.5 text-start">
                                    <h3
                                        className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"
                                            }`}
                                    >
                                        <BookOpen className="w-3.5 h-3.5" />
                                        How to Play?
                                    </h3>
                                    <div className={`text-xs leading-relaxed font-medium border rounded-2xl p-3.5 ${isDarkTheme ? "bg-[#1f1f1f]/50 border-white/[0.05] text-white/70" : "bg-white border-slate-100 text-slate-600 shadow-sm"}`}>
                                        <div className="">
                                            <p className={isDarkTheme ? "text-white/70 text-sm" : "text-slate-600 text-xs"}>
                                                {gameDescription || "Play the game and reach the target score to win exciting rewards!"}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Help */}
                                {gameHelp && (
                                    <div className="space-y-1.5 text-start">
                                        <h3
                                            className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"
                                                }`}
                                        >
                                            <HelpCircle className="w-3.5 h-3.5" />
                                            Help
                                        </h3>
                                        <div className={`text-xs leading-relaxed font-medium border rounded-2xl p-3.5 ${isDarkTheme ? "bg-[#1f1f1f]/50 border-white/[0.05] text-white/70" : "bg-white border-slate-100 text-slate-600 shadow-sm"}`}>
                                            <p className={isDarkTheme ? "text-white/70 text-sm" : "text-slate-600 text-xs"}>
                                                {gameHelp}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Tips */}
                                {gameTip && (
                                    <div className="space-y-1.5 text-start">
                                        <h3
                                            className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDarkTheme ? "text-[#ffca20]" : "text-[#dfa208]"
                                                }`}
                                        >
                                            <Lightbulb className="w-3.5 h-3.5" />
                                            Tips
                                        </h3>
                                        <div
                                            className={`text-xs sm:text-sm leading-relaxed font-medium border rounded-2xl p-3.5 ${isDarkTheme
                                                ? "bg-[#1f1f1f]/50 border-white/[0.05] text-white/75"
                                                : "bg-slate-50 border-slate-100 text-slate-600 shadow-sm"
                                                }`}
                                        >
                                            {gameTip}
                                        </div>
                                    </div>
                                )}

                                {/* Primary Play Game Button */}
                                <button
                                    disabled={launchingGame}
                                    onClick={handlePlayTargetGame}
                                    className="w-full py-3.5 rounded-2xl bg-brand-gradient hover:brightness-110 text-brand-black-100 font-bold text-base shadow-lg border-2 border-white active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                                >
                                    <Play className="w-4 h-4 fill-current" />
                                    <span>Play Game</span>
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </div>

            {!isPlayingFrame && <BottomNavBarNew />}

            {/* Target Game Viewer Overlay */}
            {isPlayingFrame && playUrl && (
                <GameViewerNew
                    isTarget={true}
                    url={playUrl}
                    name={gameTitle}
                    orientation={gameInfo?.game_screen === "1" ? "Portrait" : "Landscape"}
                    game={{
                        game_id: resolvedGameId,
                        gameboost_id: resolvedGameboostId,
                        gameInfo,
                        saveScoreTime: targetSaveScoreTime,
                        type: "target",
                    }}
                    onClose={handleExitTargetFrame}
                />
            )}

            {/* Already Achieved Modal */}
            <AnimatePresence>
                {showAlreadyAchievedModal && (
                    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowAlreadyAchievedModal(false)}
                            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.85, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.85, opacity: 0, y: 20 }}
                            className="border-2 bg-[#282828c2] dark:bg-[#0000002b]  border-white/30 w-full max-w-sm rounded-[28px] p-6 shadow-2xl relative overflow-hidden text-white z-10 flex flex-col items-center text-center"
                        >
                            <button
                                onClick={() => setShowAlreadyAchievedModal(false)}
                                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center border border-white/20 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-[#FFCA20]/15 border border-[#FFCA20]/40 flex items-center justify-center">
                                <Trophy className="w-8 h-8 text-[#FFCA20]" />
                            </div>
                            <h3 className="text-xl font-black text-[#FFCA20] mb-2">
                                {targetGameId && String(targetGameId) === String(resolvedGameId)
                                    ? "Game Target Achieved!"
                                    : "Daily Target Achieved!"}
                            </h3>
                            <p className="text-sm text-white/80 leading-relaxed">
                                {targetGameId && String(targetGameId) === String(resolvedGameId)
                                    ? `You have already achieved this target and won ${rewardInfo.label}. Please come back tomorrow to win more!`
                                    : "You have already achieved today's target challenge. Come back tomorrow to win more!"}
                            </p>
                            <button
                                onClick={() => setShowAlreadyAchievedModal(false)}
                                className="mt-5 w-full py-3 rounded-2xl bg-brand-gradient text-brand-black-100 font-black text-sm border-2 border-white cursor-pointer active:scale-95"
                            >
                                Got It
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Target Exit Result Modal (Achieved vs Not Achieved) */}
            <AnimatePresence>
                {exitModalData && (
                    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={handleCloseExitModal}
                            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.85, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.85, opacity: 0, y: 20 }}
                            className="border-2 bg-[#282828c2] dark:bg-[#0000002b]  border-white/30 w-full max-w-sm rounded-[28px] p-6 shadow-2xl relative overflow-hidden text-white z-10 flex flex-col items-center text-center"
                        >
                            <button
                                onClick={handleCloseExitModal}
                                className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center border border-white/20 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>

                            {Number(exitModalData?.target_achieved) === 1 ? (
                                <div className="flex flex-col items-center">
                                    <div className="w-20 h-20 rounded-full bg-[#FFCA20]/15 border-2 border-[#FFCA20]/60 flex items-center justify-center mb-3">
                                        <Trophy className="w-10 h-10 text-[#FFCA20]" />
                                    </div>
                                    <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFCA20]/15 border border-[#FFCA20]/40 text-[#FFCA20] text-[11px] font-black uppercase tracking-widest mb-2">
                                        <Sparkles className="w-3.5 h-3.5" />
                                        Task Challenge Completed!
                                    </div>
                                    <h3 className="text-xl font-black text-white mb-2">
                                        Great Job!
                                    </h3>
                                    <p className="text-sm text-white/85">
                                        You scored{" "}
                                        <span className="font-bold text-[#FFCA20]">
                                            {Number(exitModalData?.current_score || 0).toLocaleString()}
                                        </span>{" "}
                                        and won{" "}
                                        <span className="font-bold text-[#FFCA20]">
                                            {(() => {
                                                if (exitModalData?.reward?.reward_value) {
                                                    const val = exitModalData.reward.reward_value;
                                                    const rType = String(exitModalData.reward.reward_type || "").toLowerCase();
                                                    if (rType.includes("coin")) return `${val} Reward Coins`;
                                                    if (rType.includes("data") || rType.includes("gb")) return `${val} GB Data`;
                                                    if (rType.includes("topup") || rType.includes("talktime")) return `Rs ${val} Topup`;
                                                    if (rType.includes("voucher") || rType.includes("coupon")) return `Rs ${val} Voucher`;
                                                    return getRewardDisplayInfo({
                                                        fee_reward_type: rewardType,
                                                        fee_prize_1: val,
                                                    }).label;
                                                }
                                                return rewardInfo.label;
                                            })()}
                                        </span>
                                        !
                                    </p>
                                    {(String(rewardType) === "2" || String(rewardType) === "3") && (
                                        <p className="text-xs text-white/65 mt-2">
                                            You will receive a confirmation message soon from operator.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center">
                                    <div className="w-16 h-16 rounded-full bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mb-3">
                                        <AlertTriangle className="w-8 h-8 text-amber-400" />
                                    </div>
                                    <h3 className="text-lg font-bold text-white mb-2">
                                        Target Not Achieved
                                    </h3>
                                    <p className="text-sm text-white/80 leading-relaxed">
                                        You scored{" "}
                                        <span className="font-bold text-white">
                                            {Number(exitModalData?.current_score || 0).toLocaleString()}
                                        </span>
                                        . Keep going to reach Target Score{" "}
                                        <span className="font-bold text-[#FFCA20]">
                                            {Number(
                                                exitModalData?.target_score || targetScore || 0
                                            ).toLocaleString()}
                                        </span>{" "}
                                        and win{" "}
                                        <span className="font-bold text-[#FFCA20]">
                                            {rewardInfo.label}
                                        </span>
                                        !
                                    </p>
                                </div>
                            )}

                            <button
                                onClick={handleCloseExitModal}
                                className="mt-5 w-full py-3 rounded-2xl bg-brand-gradient text-brand-black-100 font-semibold text-base border-2 border-white cursor-pointer active:scale-95"
                            >
                                {Number(exitModalData?.target_achieved) === 1 ? "Awesome!" : "Try Again"}
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
};

export default TargetInfoPage;
