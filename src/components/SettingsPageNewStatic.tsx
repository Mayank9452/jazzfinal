import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ChevronRight, Bell, Shield, FileText,
    LogOut, Check, Phone, Calendar, Zap, Trophy,
    ArrowLeft, MessageSquare, Pencil, Gamepad2, Coins, Clock
} from "lucide-react";
import { useTheme } from "next-themes";
import { TopBar } from "./TopBar";
import { BottomNavBar } from "./BottomNavBar";
import { useLanguage } from "./context/LanguageContext";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { getProfileInfo, unsubscribeUser } from "@/features/bidProfile/profileSlice";
import {
    fetchJazzProfileThunk,
    changeJazzProfileImageThunk,
} from "@/features/jazzProfile/jazzProfileSlice";
import WaitLoader from "./GameLoader";
import { HexagonalAvatarFrame } from "./HexagonalAvatarFrame";
import PopupAvatarSelector from "./PopupAvatarSelector";
import PopupBannerUnsubscribe from "./PopupBannerUnsubscribe";
import { TopBarUpdated } from "./TopBarUpdated";
import { TopBarUpdatedNew } from "./TopBarUpdatedNew";
import { BottomNavBarNew } from "./BottomNavBarNew";
import PopupAvatarSelectorNew, { AvatarSaveResult } from "./PopupAvatarSelectorNew";
// Helper function to format phone number
const phoneShowFormat = (phone: string | undefined): string => {
    if (!phone) return "";
    if (phone.length <= 6) return phone;
    const first = phone.slice(0, 3);
    const last = phone.slice(-3);
    const masked = "•".repeat(phone.length - 6);
    return `${first}${masked}${last}`;
};
const formatJoinedDate = (dateStr?: string | null): string => {
    if (!dateStr) return "-";
    const normalized = String(dateStr).replace(" ", "T");
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) return String(dateStr);
    return parsed.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

export default function SettingsPageNewStatic() {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { t } = useLanguage();
    const { theme, setTheme, resolvedTheme } = useTheme();
    const { data: jazzHomeData } = useAppSelector((state) => state.jazzHome);
    const { profileInfo, profileStatus } = useAppSelector((state) => state.jazzProfile);
    const activeProfile = (profileInfo as any) || (jazzHomeData as any);
    const user = activeProfile?.userInfo;
    const [showModal, setShowModal] = useState(false);
    const [showUnsubscribeModal, setShowUnsubscribeModal] = useState(false);
    const [selectedAvatar, setSelectedAvatar] = useState<string>("1.png");
    const [currentAvatar, setCurrentAvatar] = useState<string>("1.png");
    const [userCoins, setUserCoins] = useState<number>(0);
    const [showUnsubscribePopup, setShowUnsubscribePopup] = useState(false);

    useEffect(() => {
        dispatch(fetchJazzProfileThunk());
    }, [dispatch]);

    useEffect(() => {
        if (activeProfile?.authToken) {
            sessionStorage.setItem("authToken", activeProfile.authToken);
            localStorage.setItem("authToken", activeProfile.authToken);
        }
    }, [activeProfile?.authToken]);

    const confirmUnsubscribe = async () => {
        try {
            await dispatch(unsubscribeUser() as any).unwrap();
            setSubStatus("Unsubscribed");
        } catch (e) {
            console.error("Unsubscribe error:", e);
            setSubStatus("Unsubscribed");
        }
    };
    const [loading, setLoading] = useState(false);
    // Cover image URL state & error handling (285x380 portrait gaming banner)
    const [coverImg, setCoverImg] = useState<string>("https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&h=800&q=80");

    // Account Information details (Daily or Weekly pack, Subscribed or Unsubscribed status)
    const [subPack, setSubPack] = useState<"Daily" | "Weekly">("Daily");
    const [subStatus, setSubStatus] = useState<"Subscribed" | "Unsubscribed">("Subscribed");
    const isDark = resolvedTheme === "dark";
    useEffect(() => {
        const userImg = user?.user_image || user?.user_profile_img;
        if (userImg) {
            const imgWithExt = userImg.endsWith(".png") ? userImg : `${userImg}.png`;
            setSelectedAvatar(imgWithExt);
            setCurrentAvatar(imgWithExt);
            localStorage.setItem("selectedAvatarImg", imgWithExt);
        } else {
            const localImg = localStorage.getItem("selectedAvatarImg") || "9.png";
            setSelectedAvatar(localImg);
            setCurrentAvatar(localImg);
        }

        if (user?.user_play_coins !== undefined && user?.user_play_coins !== null) {
            const coinsNum = Number(String(user.user_play_coins).replace(/,/g, ""));
            if (!Number.isNaN(coinsNum)) {
                setUserCoins(coinsNum);
                localStorage.setItem("playCoins", String(coinsNum));
            }
        }

        const plan = String(activeProfile?.subscriptionPlan || "").toLowerCase();
        if (plan) {
            setSubPack(plan.includes("week") ? "Weekly" : "Daily");
        }

        const rawSubStatus = String(user?.user_subscription_status || "").toLowerCase();
        if (rawSubStatus) {
            setSubStatus(
                rawSubStatus === "sub" || user?.is_subscribed === "1"
                    ? "Subscribed"
                    : "Unsubscribed"
            );
        }
    }, [user, activeProfile?.subscriptionPlan]);

    const handleSaveAvatar = async (
        imgUrlName: string,
        cost: number,
        imageId?: string | number
    ): Promise<AvatarSaveResult> => {
        try {
            const imgName = imageId ?? imgUrlName.split(".")[0];
            const res: any = await dispatch(changeJazzProfileImageThunk(imgName)).unwrap();
            const isSuccess =
                res?.status === "success" || res?.status === true || res?.status === 1;

            if (!isSuccess) {
                return {
                    success: false,
                    message: res?.message || "Failed to update profile image.",
                };
            }

            if (res?.authToken) {
                sessionStorage.setItem("authToken", res.authToken);
                localStorage.setItem("authToken", res.authToken);
            }

            const rawImg = res?.user_image || imgUrlName;
            const finalImg = String(rawImg).endsWith(".png")
                ? String(rawImg)
                : `${rawImg}.png`;

            setSelectedAvatar(finalImg);
            setCurrentAvatar(finalImg);
            localStorage.setItem("selectedAvatarImg", finalImg);

            if (res?.user_play_coins !== undefined && res?.user_play_coins !== null) {
                const updatedCoins = Number(String(res.user_play_coins).replace(/,/g, ""));
                if (!Number.isNaN(updatedCoins)) {
                    setUserCoins(updatedCoins);
                    localStorage.setItem("playCoins", String(updatedCoins));
                }
            } else {
                setUserCoins((prev) => Math.max(0, prev - cost));
            }

            dispatch(fetchJazzProfileThunk());

            return {
                success: true,
                description:
                    res?.user_image_description ||
                    res?.message ||
                    "Your profile avatar has been updated.",
            };
        } catch (e: any) {
            console.error("Failed to update profile image:", e);
            return {
                success: false,
                message: e?.message || "Failed to update profile image.",
            };
        }
    };
    const avatars = Array.from({ length: 22 }, (_, i) => `${i + 1}.png`);
    return (
        <>
            <TopBarUpdatedNew />
            <div className="relative bg-[#F8F9FA] dark:bg-black text-foreground overflow-x-hidden min-h-screen pb-8 transition-colors duration-300">
                {/* Glow effects for glassmorphism backdrop (hidden in dark mode) */}
                <div className="absolute top-[300px] -left-20 w-80 h-80 bg-purple-600/10 rounded-full blur-[120px] pointer-events-none z-0 dark:hidden" />
                <div className="absolute top-[600px] -right-20 w-80 h-80 bg-yellow-main/5 rounded-full blur-[120px] pointer-events-none z-0 dark:hidden" />

                {/* Absolute Banner Background (285x380 portrait aspect ratio template) */}
                <div className="absolute top-0 left-0 w-full aspect-[285/380] min-h-[300px] max-h-[460px] bg-neutral-900 overflow-hidden z-0">
                    <img
                        src={coverImg}
                        onError={() => {
                            // Fallback to secondary internet gaming banner if primary fails
                            setCoverImg("https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=600&h=800&q=80");
                        }}
                        alt="Cover banner"
                        className="w-full h-full object-cover opacity-60"
                    />
                    {/* Theme-aware overlay over cover image */}
                    <div className={`absolute inset-0 z-10 ${isDark
                        ? "bg-[#000000b8]"
                        : "bg-gradient-to-b from-white/20 via-white/50 to-[#F8F9FA]"
                        }`}
                    />
                </div>

                {/* Foreground Content Container */}
                <div className="relative z-10">
                    {/* Navigation and Top Bar Icons */}
                    <div className="pt-4 px-4 flex items-center justify-center">
                        <h1 className="font-bold text-lg tracking-wider select-none text-slate-800 text-white relative flex flex-col items-center">
                            {t?.myProfile || "My Profile"}
                            <span className="w-8 h-1 bg-[#fecb13] mt-1.5 rounded-full" />
                        </h1>
                    </div>

                    {/* Profile Picture Section */}
                    <div className="mt-4 flex flex-col items-center">
                        <HexagonalAvatarFrame
                            imageUrl={`/assets/users/${selectedAvatar}`}
                            onEditClick={() => {
                                setSelectedAvatar(currentAvatar);
                                setShowModal(true);
                            }}
                            isDark={isDark}
                        />
                    </div>

                    {/* User Name & Details Section */}
                    <div className="mt-4 text-center flex flex-col items-center px-4 relative z-10">
                        <div className="px-5 py-2 rounded-2xl bg-gradient-to-r from-[#FFCA20] to-[#DFA208] border-2 border-white dark:shadow-md flex items-center gap-2.5">
                            {/* <Phone className="w-3.5 h-3.5 text-black fill-current" /> */}
                            <span className="text-[14px] font-black tracking-wider text-black select-none">
                                {phoneShowFormat(user?.user_phone) || "959xxxx879"}
                            </span>
                        </div>
                    </div>
                    {/* Statistics Section */}
                    <div className="px-4 mt-6 max-w-md mx-auto grid grid-cols-2 gap-2.5">
                        {/* Total Reward Coins */}
                        <div className={`p-3 rounded-2xl border flex items-center gap-3 transition-all duration-200 relative z-10 ${isDark
                            ? "bg-[#ffffff14] backdrop-blur-md border-[#ffffff52] shadow-[0_4px_24px_rgba(0,0,0,0.2)]"
                            : "bg-white border-slate-100 shadow-[0_1px_2px_rgba(0,0,0,0.26)]"
                            }`}>
                            <div className={`p-2 shrink-0 ${isDark ? "rounded-xl bg-yellow-main/10 text-yellow-main" : "rounded-full text-yellow-main"}`}>
                                {/* <img
                                    src="/assets/images/img/gold-coin.png"
                                    alt="coin"
                                    className="w-5 h-5 object-contain"
                                /> */}
                                <Coins className="h-5 w-5" />
                            </div>
                            <div className="text-left flex flex-col justify-center leading-none">
                                <p className="text-sm font-bold text-muted-foreground tracking-wide">Coins</p>
                                <p className="text-base font-bold text-foreground">{userCoins}</p>
                            </div>
                        </div>

                        {/* Joined Date */}
                        <div className={`p-3 rounded-2xl border flex items-center gap-3 transition-all duration-200 relative z-10 ${isDark
                            ? "bg-[#ffffff14] backdrop-blur-md border-[#ffffff52] shadow-[0_4px_24px_rgba(0,0,0,0.2)]"
                            : "bg-white border-slate-100 shadow-[0_1px_2px_rgba(0,0,0,0.26)]"
                            }`}>
                            <div className={`p-2 shrink-0 ${isDark ? "rounded-xl bg-yellow-main/10 text-yellow-main" : "rounded-full bg-[#FFF9E6] text-yellow-main"}`}>
                                <Calendar className="w-4 h-4" />
                            </div>
                            <div className="text-left flex flex-col justify-center leading-none">
                                <p className="text-sm font-bold text-muted-foreground tracking-wide">Joined Date</p>
                                <p className="text-base font-bold text-foreground whitespace-nowrap">
                                    {formatJoinedDate(user?.added_on)}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Account Information Card */}
                    <div className="px-4 mt-6 max-w-md mx-auto">
                        <div className={`p-5 rounded-3xl border relative z-10 transition-all duration-200 ${isDark
                            ? "bg-[#ffffff14] backdrop-blur-md border-[#ffffff52] shadow-[0_4px_30px_rgba(0,0,0,0.2)]"
                            : "bg-white border-slate-100 shadow-[0_1px_2px_rgba(0,0,0,0.26)]"
                            }`}>
                            <h3 className="text-center text-base font-bold tracking-[1px] text-muted-foreground mb-4">
                                Account Information
                            </h3>

                            <div className="flex flex-col gap-4">
                                {/* Subscription Pack */}
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <p className="text-sm font-semibold text-foreground">Subscription Pack</p>
                                        <p className="text-xs font-medium text-muted-foreground mt-0.5">Your active billing cycle</p>
                                    </div>
                                    {/* Pack Selection Buttons */}
                                    <div className={`flex p-1 rounded-full border border-slate-200/50 dark:border-white/5 flex-shrink-0 ${isDark ? "bg-black" : "bg-[#f4f4f5]"}`}>
                                        <button
                                            // onClick={() => setSubPack("Daily")}
                                            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold tracking-wide transition-all ${subPack === "Daily"
                                                ? "bg-yellow-main text-black shadow-md"
                                                : "text-muted-foreground hover:text-foreground"
                                                }`}
                                        >
                                            Daily
                                        </button>
                                        <button
                                            // onClick={() => setSubPack("Weekly")}
                                            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold tracking-wide transition-all ${subPack === "Weekly"
                                                ? "bg-yellow-main text-black shadow-md"
                                                : "text-muted-foreground hover:text-foreground"
                                                }`}
                                        >
                                            Weekly
                                        </button>
                                    </div>
                                </div>
                                {/* Decorative Divider */}
                                <div className="h-px bg-slate-200/60 dark:bg-neutral-800" />
                                {/* Subscription Status */}
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <p className="text-sm font-semibold text-foreground">Subscription Status</p>
                                        <p className="text-xs font-medium text-muted-foreground mt-0.5">Current access status</p>
                                    </div>
                                    {/* Status Toggle Badge */}
                                    <button
                                        onClick={() => setSubStatus(subStatus === "Subscribed" ? "Unsubscribed" : "Subscribed")}
                                        className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider border transition-all flex-shrink-0 ${subStatus === "Subscribed"
                                            ? (isDark ? "bg-yellow-main/10 border-yellow-main/20 text-yellow-main" : "bg-white border-[#fecb13] text-[#fecb13] shadow-sm")
                                            : (isDark ? "bg-neutral-500/10 border-neutral-500/20 text-neutral-500" : "bg-white border-slate-300 text-slate-500 shadow-sm")
                                            }`}
                                    >
                                        {subStatus}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Menu Links */}
                    <div className="px-4 mt-6 max-w-md mx-auto flex flex-col gap-3">

                        {/* Unsubscribe */}
                        <button
                            onClick={() => setShowUnsubscribePopup(true)}
                            className={`w-full p-4 flex items-center justify-between rounded-2xl border transition-all duration-200 active:scale-[0.98] group relative z-10 ${isDark
                                ? "bg-[#ffffff14] backdrop-blur-md border-[#ffffff52] hover:bg-red-500/[0.08]"
                                : "bg-white border-slate-100 hover:bg-slate-50 shadow-[0_1px_2px_rgba(0,0,0,0.26)]"
                                }`}
                        >
                            <div className="flex items-center gap-3.5">
                                <div className={`p-2 rounded-xl transition-colors duration-200 ${isDark ? "bg-yellow-main/10 text-yellow-main" : "bg-[#FFF9E6] text-[#fecb13]"}`}>
                                    <LogOut className="w-5 h-5" />
                                </div>
                                <div className="text-left">
                                    <p className={`text-base font-semibold tracking-wide transition-colors duration-200 ${isDark ? "text-yellow-main" : "text-slate-800"}`}>Unsubscribe</p>
                                    <p className={`text-sm font-medium mt-0.5 ${isDark ? "text-yellow-main/70" : "text-muted-foreground"}`}>Leave the gaming service</p>
                                </div>
                            </div>
                            <ChevronRight className={`w-5 h-5 transition-transform duration-200 group-hover:translate-x-0.5 ${isDark ? "text-yellow-main/70" : "text-slate-400"}`} />
                        </button>

                        {/* Notifications */}
                        <button
                            onClick={() => navigate("/notification")}
                            className={`w-full p-4 flex items-center justify-between rounded-2xl border transition-all duration-200 active:scale-[0.98] group relative z-10 ${isDark
                                ? "bg-[#ffffff14] backdrop-blur-md border-[#ffffff52] shadow-[0_4px_24px_rgba(0,0,0,0.15)] hover:bg-white/[0.08] hover:border-white/10"
                                : "bg-white border-slate-100 hover:bg-slate-50 shadow-[0_1px_2px_rgba(0,0,0,0.26)]"
                                }`}
                        >
                            <div className="flex items-center gap-3.5">
                                <div className={`p-2 rounded-xl transition-colors duration-200 ${isDark ? "bg-yellow-main/5 text-yellow-main group-hover:bg-yellow-main/10" : "bg-[#FFF9E6] text-[#fecb13]"
                                    }`}>
                                    <Bell className="w-5 h-5" />
                                </div>
                                <div className="text-left">
                                    <p className="text-base font-semibold tracking-wide text-foreground">Notifications</p>
                                    <p className="text-sm font-medium text-muted-foreground mt-0.5">Rewards and winnings</p>
                                </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-slate-400 dark:text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>
                        {/* Tournament History */}
                        <button
                            onClick={() => navigate("/tournament-history")}
                            className={`w-full p-4 flex items-center justify-between rounded-2xl border transition-all duration-200 active:scale-[0.98] group relative z-10 ${isDark
                                ? "bg-[#ffffff14] backdrop-blur-md border-[#ffffff52] shadow-[0_4px_24px_rgba(0,0,0,0.15)] hover:bg-white/[0.08] hover:border-white/10"
                                : "bg-white border-slate-100 hover:bg-slate-50 shadow-[0_1px_2px_rgba(0,0,0,0.26)]"
                                }`}
                        >
                            <div className="flex items-center gap-3.5">
                                <div className={`p-2 rounded-xl transition-colors duration-200 ${isDark ? "bg-yellow-main/5 text-yellow-main group-hover:bg-yellow-main/10" : "bg-[#FFF9E6] text-[#fecb13]"
                                    }`}>
                                    <Trophy className="w-5 h-5" />
                                </div>
                                <div className="text-left">
                                    <p className="text-base font-semibold tracking-wide text-foreground">Tournament History</p>
                                    <p className="text-sm font-medium text-muted-foreground mt-0.5">Your past match records</p>
                                </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-slate-400 dark:text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>
                        {/* Privacy Policy */}
                        <button
                            onClick={() => navigate("/privacy-policy")}
                            className={`w-full p-4 flex items-center justify-between rounded-2xl border transition-all duration-200 active:scale-[0.98] group relative z-10 ${isDark
                                ? "bg-[#ffffff14] backdrop-blur-md border-[#ffffff52] shadow-[0_4px_24px_rgba(0,0,0,0.15)] hover:bg-white/[0.08] hover:border-white/10"
                                : "bg-white border-slate-100 hover:bg-slate-50 shadow-[0_1px_2px_rgba(0,0,0,0.26)]"
                                }`}
                        >
                            <div className="flex items-center gap-3.5">
                                <div className={`p-2 rounded-xl transition-colors duration-200 ${isDark ? "bg-yellow-main/5 text-yellow-main group-hover:bg-yellow-main/10" : "bg-[#FFF9E6] text-[#fecb13]"
                                    }`}>
                                    <Shield className="w-5 h-5" />
                                </div>
                                <div className="text-left">
                                    <p className="text-base font-semibold tracking-wide text-foreground">Privacy Policy</p>
                                    <p className="text-sm font-medium text-muted-foreground mt-0.5">Guidelines & user rules</p>
                                </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-slate-400 dark:text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>
                        {/* Terms & Conditions */}
                        <button
                            onClick={() => navigate("/terms")}
                            className={`w-full p-4 flex items-center justify-between rounded-2xl border transition-all duration-200 active:scale-[0.98] group relative z-10 ${isDark
                                ? "bg-[#ffffff14] backdrop-blur-md border-[#ffffff52] shadow-[0_4px_24px_rgba(0,0,0,0.15)] hover:bg-white/[0.08] hover:border-white/10"
                                : "bg-white border-slate-100 hover:bg-slate-50 shadow-[0_1px_2px_rgba(0,0,0,0.26)]"
                                }`}
                        >
                            <div className="flex items-center gap-3.5">
                                <div className={`p-2 rounded-xl transition-colors duration-200 ${isDark ? "bg-yellow-main/5 text-yellow-main group-hover:bg-yellow-main/10" : "bg-[#FFF9E6] text-[#fecb13]"
                                    }`}>
                                    <FileText className="w-5 h-5" />
                                </div>
                                <div className="text-left">
                                    <p className="text-base font-semibold tracking-wide text-foreground">Terms & Conditions</p>
                                    <p className="text-sm font-medium text-muted-foreground mt-0.5">User agreement documentation</p>
                                </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>

                    </div>

                </div>
            </div>
            {/* Avatar Modal */}
            <PopupAvatarSelectorNew
                isShow={showModal}
                onClose={() => setShowModal(false)}
                selectedAvatar={selectedAvatar}
                currentAvatar={currentAvatar}
                onSelect={(avatar) => setSelectedAvatar(avatar)}
                onSave={handleSaveAvatar}
                userCoins={userCoins}
                userImages={activeProfile?.userImages}
            />
            <PopupBannerUnsubscribe
                isShow={showUnsubscribePopup}
                onClose={() => setShowUnsubscribePopup(false)}
                onConfirm={confirmUnsubscribe}
                confirmText="Confirm Unsubscribe"
                data={{
                    title: "Unsubscribe",
                    description: "Do you really want to unsubscribe? You will lose access to all your play coins and leaderboard benefits.",
                }}
            />
            {(loading || (profileStatus === "loading" && !profileInfo)) && <WaitLoader isOverlay />}
            <BottomNavBarNew />
        </>
    );
}
