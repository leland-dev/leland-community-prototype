import { Routes, Route, Navigate, useLocation, useNavigationType } from "react-router-dom";
import { useEffect } from "react";
import { VersionProvider } from "./contexts/VersionContext";
import { DarkModeProvider } from "./contexts/DarkModeContext";
import { BookmarksProvider } from "./contexts/BookmarksContext";
import { SavedToastProvider } from "./contexts/SavedToastContext";
import { ExpertModeProvider } from "./contexts/ExpertModeContext";
import { TeamProvider } from "./contexts/TeamContext";
import { TeamPrototypeProvider } from "./contexts/TeamPrototypeContext";
import { TopNavStyleProvider } from "./contexts/TopNavStyleContext";
import { SelectedCategoryProvider } from "./contexts/SelectedCategoryContext";
import { DisplayNameProvider } from "./contexts/DisplayNameContext";
import { ProfileBarModeProvider } from "./contexts/ProfileBarModeContext";
import { FeedDemoProvider } from "./contexts/FeedDemoContext";
import { PageExitProvider } from "./contexts/PageExitContext";
import { GoalsProvider } from "./contexts/GoalsContext";
import { GoalsProvider as FullGoalsProvider } from "./full/contexts/GoalsContext";
import { GoalsVersionProvider } from "./contexts/GoalsVersionContext";
import PageExitOverlay from "./components/PageExitOverlay";
import Layout from "./components/Layout";
import { ContextLayout } from "./components/Layout";

// Remembers each route's scroll position and restores it (smoothly) when the
// user navigates back to it — but only on a "POP" (back/forward or
// navigate(-1)), so forward navigation still lands at the top of the page.
function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  // The app-promo takeover embeds pages in a ?mini=1 iframe, which shares this
  // tab's sessionStorage — skip restore/save there so the demo neither
  // inherits nor pollutes the real tab's scroll positions.
  const isMini = new URLSearchParams(window.location.search).has("mini");

  useEffect(() => {
    if (isMini) {
      // Chrome restores per-URL scroll on iframe reloads; opt out entirely.
      try {
        window.history.scrollRestoration = "manual";
      } catch {
        /* noop */
      }
      window.scrollTo(0, 0);
      return;
    }
    const saved = sessionStorage.getItem(`scrollY:${pathname}`);
    if (navigationType === "POP" && saved !== null) {
      window.scrollTo({ top: Number(saved), behavior: "smooth" });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, navigationType, isMini]);

  useEffect(() => {
    if (isMini) return;
    const onScroll = () => sessionStorage.setItem(`scrollY:${pathname}`, String(window.scrollY));
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname, isMini]);

  // The mini stylesheet (scrollbar hiding, nav head-room, entrance cascade) is
  // injected synchronously by the inline script in index.html so the page never
  // paints un-animated content for a frame.

  return null;
}

import Home from "./pages/Home";
import Topic from "./pages/Topic";
import Hashtag from "./pages/Hashtag";
import Browse from "./pages/Browse";
import Search from "./pages/Search";
import Notifications from "./pages/Notifications";
import Messaging from "./pages/Messaging";
import AnswerQuestions from "./pages/AnswerQuestions";
import PostVariants from "./pages/PostVariants";
import ConversationDetail from "./pages/ConversationDetail";
import { CaptureDashboard, CaptureInbox, LelandThread } from "./components/promo/AppPromo";
import ConversationRelationship from "./pages/ConversationRelationship";
import Profile from "./pages/Profile";
import ProfileV2 from "./pages/ProfileV2";
import ProfileTemplate from "./pages/ProfileTemplate";
import ProfileOfferingsPage from "./pages/ProfileOfferingsPage";
import CoachBadgeMockups from "./pages/CoachBadgeMockups";
import CoachAgent from "./pages/CoachAgent";
import CoachAgentEdit from "./pages/CoachAgentEdit";
import Group from "./pages/Group";
import GroupCommunity from "./pages/GroupCommunity";
import Events from "./pages/Events";
import Courses from "./pages/Courses";
import LelandPlus from "./pages/LelandPlus";
import Jobs from "./pages/Jobs";
import Dashboard from "./pages/Dashboard";
import { GoalsIndexSwitch, GoalDetailSwitch, GoalNewSwitch } from "./components/GoalsRouteSwitch";
import FullTaskList from "./full/pages/TaskList";
import PostDetail, { CommentDetail } from "./pages/PostDetail";
import QuestionDetail from "./pages/QuestionDetail";
import ReplyCompose from "./pages/ReplyCompose";
import ReplayViewer from "./pages/ReplayViewer";
import AccountSettings from "./pages/AccountSettings";
import Calendar from "./pages/Calendar";
import MyCourses from "./pages/MyCourses";
import Site from "./pages/Site";
import B2BDashboard from "./pages/B2BDashboard";
import B2BDashboardV2 from "./pages/B2BDashboardV2";
import SessionCardTest from "./pages/SessionCardTest";
import SidebarCardsTest from "./pages/SidebarCardsTest";
import OfferingCardTest from "./pages/OfferingCardTest";
import CourseBlockTest from "./pages/CourseBlockTest";
import PostTest from "./pages/PostTest";
import TopicsPlayground from "./pages/TopicsPlayground";
import SearchResults from "./pages/SearchResults";
import ProfileCardTest from "./pages/ProfileCardTest";
import GroupCardTest from "./pages/GroupCardTest";
import Components from "./pages/Components";
import StorefrontCardsTest from "./pages/StorefrontCardsTest";
import ProgramHub from "./pages/ProgramHub";
import ProgramHubAlt from "./pages/ProgramHubAlt";
import CourseDetail from "./pages/CourseDetail";
import CourseBuilder from "./pages/CourseBuilder";
import CoachLayout from "./components/CoachLayout";
import CoachHome from "./pages/CoachHome";
import CoachProducts from "./pages/CoachProducts";
import CoachInbox from "./pages/CoachInbox";
import CoachManage from "./pages/CoachManage";
import CoachProfileNew from "./pages/CoachProfileNew";
import MyLelandProfile from "./pages/MyLelandProfile";
import MyLelandProfileInline from "./pages/MyLelandProfileInline";
import MyLelandProfileInline2 from "./pages/MyLelandProfileInline2";
import MyLelandProfileEdit2 from "./pages/MyLelandProfileEdit2";
import MyLelandGoals from "./pages/MyLelandGoals";
import CoachOpportunities from "./pages/CoachOpportunities";
import CoachLivestreams from "./pages/CoachLivestreams";
import CoachWorkshops from "./pages/CoachWorkshops";
import CoachContent from "./pages/CoachContent";
import CoachPricing from "./pages/CoachPricing";
import CoachCalendar from "./pages/CoachCalendar";
import CoachEarnings from "./pages/CoachEarnings";
import CoachAnalytics from "./pages/CoachAnalytics";
import CoachMyContent from "./pages/CoachMyContent";
import CoachReviews from "./pages/CoachReviews";
import CoachOutcomes from "./pages/CoachOutcomes";
import CoachReviewsOutcomes from "./pages/CoachReviewsOutcomes";
import CoachDiscountCodes from "./pages/CoachDiscountCodes";
import Account from "./pages/Account";
import ReferFriend from "./pages/ReferFriend";
import TeamLayout from "./components/TeamLayout";
import { TeamOverview, TeamMembers, TeamAdmins, TeamBilling, TeamReportsPage, TeamAdsPage, TeamRecruitingPage } from "./pages/Team";
import AltNavLivestreams from "./pages/AltNavLivestreams";
import AltNavContent from "./pages/AltNavContent";
import CoachCategoryEdit from "./pages/CoachCategoryEdit";
import CoachProductNew from "./pages/CoachProductNew";
import CoachProductTypeSelect from "./pages/CoachProductTypeSelect";
import CoachOfferingGuided from "./pages/CoachOfferingGuided";
import CoachEventTypeSelect from "./pages/CoachEventTypeSelect";
import CoachContentTypeSelect from "./pages/CoachContentTypeSelect";
import CoachMembershipDetails from "./pages/CoachMembershipDetails";
import OfferingPage from "./pages/OfferingPage";
import GroupSessionPage from "./pages/GroupSessionPage";
import LiveSession from "./pages/program/session/LiveSession";
import IncredibleHomePage from "./pages/IncredibleHomePage";
import IncredibleHomePageBU from "./pages/IncredibleHomePageBU";
import IncredibleOnboarding from "./pages/IncredibleOnboarding";
import Onboarding from "./pages/onboarding/Onboarding";
import MinimalOnboarding from "./pages/onboarding/MinimalOnboarding";
import MinimalOnboardingV2 from "./pages/onboarding/MinimalOnboardingV2";
import MinimalOnboardingV4 from "./pages/onboarding/MinimalOnboardingV4";
import AiOnboarding from "./pages/ai-onboarding/AiOnboarding";
import ContentViewer from "./pages/ContentViewer";
import LelandKitTest from "./pages/LelandKitTest";
import LessonBlocksGallery from "./pages/LessonBlocksGallery";
import VideoMode from "./pages/VideoMode";
import AssessmentSummary from "./pages/AssessmentSummary";
import AssessmentPlan from "./pages/AssessmentPlan";
import AssessmentPlanAdmin from "./pages/AssessmentPlanAdmin";
import AssessmentAdminReport from "./pages/assessment-admin/AssessmentAdminReport";
import AdminPages from "./pages/assessment-admin/AdminPages";
import AiAdmin from "./pages/AiAdmin";
import Waitlist from "./pages/waitlist/Waitlist";
import WaitlistOnboarding from "./pages/waitlist/WaitlistOnboarding";
import { FeedAdminProvider } from "./contexts/FeedAdminContext";
import { ProfileBoxedModeProvider } from "./contexts/ProfileBoxedModeContext";

export default function App() {
  return (
    <VersionProvider>
    <DarkModeProvider>
    <ExpertModeProvider>
    <TeamProvider>
    <TeamPrototypeProvider>
    <TopNavStyleProvider>
    <SelectedCategoryProvider>
    <DisplayNameProvider>
    <BookmarksProvider>
    <SavedToastProvider>
    <ProfileBarModeProvider>
    <GoalsVersionProvider>
    <GoalsProvider>
    <FullGoalsProvider>
    <FeedDemoProvider>
    <FeedAdminProvider>
    <ProfileBoxedModeProvider>
    <ScrollToTop />
    <PageExitProvider>
    <Routes>
      <Route path="/b2b-dashboard" element={<B2BDashboard />} />
      <Route path="/partner-dashboard" element={<B2BDashboardV2 />} />
      <Route path="/incredible-home-page" element={<IncredibleHomePage />} />
      <Route path="/incredible-home-page-bu" element={<IncredibleHomePageBU />} />
      <Route path="/incredible-onboarding" element={<IncredibleOnboarding />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/onboarding-minimal" element={<MinimalOnboarding />} />
      <Route path="/onboarding-minimal-v2" element={<MinimalOnboardingV2 />} />
      <Route path="/onboarding-v4" element={<MinimalOnboardingV4 />} />
      <Route path="/ai-onboarding" element={<AiOnboarding />} />
      <Route path="/assessment-summary" element={<AssessmentSummary />} />
      {/* Throwaway — port of the AI assessment results artifact. Standalone: it has its own co-branded top bar. */}
      <Route path="/assessment-plan" element={<AssessmentPlan />} />
      {/* Throwaway — the admin (company roll-up) view of the same assessment. */}
      <Route path="/assessment-plan/admin" element={<AssessmentAdminReport key="measured" />} />
      <Route path="/assessment-plan/admin/sentiment" element={<AssessmentAdminReport key="voice" part="voice" />} />
      <Route path="/assessment-plan/admin/plan" element={<AssessmentAdminReport key="start" part="start" />} />
      <Route path="/assessment-plan/admin/departments" element={<AdminPages tab="departments" />} />
      <Route path="/assessment-plan/admin/people" element={<AdminPages tab="people" />} />
      <Route path="/assessment-plan/admin/campaigns" element={<AdminPages tab="campaigns" />} />
      <Route path="/assessment-plan/admin/campaigns/:campaign" element={<AdminPages tab="campaign" />} />
      <Route path="/assessment-plan/admin/settings" element={<AdminPages tab="settings" />} />
      {/* The earlier hand-built roll-up, kept for reference. */}
      <Route path="/assessment-plan/admin-rollup" element={<AssessmentPlanAdmin />} />
      <Route path="/video" element={<VideoMode />} />
      <Route path="/waitlist" element={<Waitlist />} />
      <Route path="/waitlist-onboarding" element={<WaitlistOnboarding />} />
      <Route path="/reply/:postId" element={<ReplyCompose />} />
      <Route path="/replay/:postId" element={<ReplayViewer />} />
      <Route path="/capture/inbox" element={<CaptureInbox />} />
      <Route path="/capture/dashboard" element={<CaptureDashboard />} />
      <Route path="/messages/leland" element={<LelandThread />} />
      <Route path="/messages/:conversationId" element={<ConversationDetail />} />
      <Route path="/messages/:conversationId/relationship" element={<ConversationRelationship />} />
      <Route path="/content-viewer/:lessonId?/:sectionId?" element={<ContentViewer />} />
      {/* Product-creation flow — standalone full-screen surface (no app chrome).
          Lives under /my-leland so it stays in the My Leland shell's context. */}
      <Route path="/my-leland/manage/:category/new" element={<CoachProductTypeSelect />} />
      {/* Alternate guided ("select all that apply") creation flow — for team testing. */}
      <Route path="/my-leland/manage/:category/new-guided" element={<CoachOfferingGuided />} />
      <Route path="/my-leland/manage/:category/new-event" element={<CoachEventTypeSelect />} />
      <Route path="/my-leland/manage/:category/new-content" element={<CoachContentTypeSelect />} />
      <Route path="/my-leland/manage/:category/new-product" element={<CoachProductNew />} />
      <Route path="/my-leland/manage/:category/new-product/:type" element={<CoachProductNew />} />
      {/* Course builder — standalone full-screen editor (no app chrome) */}
      <Route path="/coach/content/course/new" element={<CourseBuilder />} />
      <Route path="/coach/content/course/:courseId" element={<CourseBuilder />} />
      <Route element={<Layout />}>
        {/* Standalone pages using PageShell directly */}
        <Route path="/profile-v2" element={<ProfileV2 />} />
        {/* Customer-facing offering page — uses the default customer top nav */}
        <Route path="/offering/:slug" element={<OfferingPage />} />
        <Route path="/offering/:slug/session/:sessionId" element={<GroupSessionPage />} />
        <Route path="/profile-badges" element={<CoachBadgeMockups />} />
        <Route path="/profile/:slug" element={<ProfileTemplate />} />
        {/* Full "all offerings" storefront linked from the Offerings tab. Static
            segment outranks the :category route below. */}
        <Route path="/profile/:slug/offerings" element={<ProfileOfferingsPage />} />
        <Route path="/profile/:slug/:category" element={<ProfileTemplate />} />
        <Route path="/coach-profile" element={<ProfileV2 coach coachId="samantha" />} />
        <Route path="/coach-profile-john" element={<ProfileV2 coach coachId="john" />} />
        <Route path="/agent/:agentSlug" element={<CoachAgent />} />
        <Route path="/agent/:agentSlug/edit" element={<CoachAgentEdit />} />
        <Route path="/groups/:groupId" element={<Group />} />
        <Route path="/site" element={<Site />} />
        <Route path="/search-results" element={<SearchResults />} />
        <Route path="/settings" element={<AccountSettings />} />
        {/* Standalone team dashboard — separate from the My Leland shell */}
        <Route path="/team" element={<TeamLayout />}>
          <Route index element={<Navigate to="/team/overview" replace />} />
          <Route path="overview" element={<TeamOverview />} />
          <Route path="members" element={<TeamMembers />} />
          <Route path="admins" element={<TeamAdmins />} />
          <Route path="billing" element={<TeamBilling />} />
          <Route path="reports" element={<TeamReportsPage />} />
          <Route path="ads" element={<TeamAdsPage />} />
          <Route path="recruiting" element={<TeamRecruitingPage />} />
          <Route path="*" element={<Navigate to="/team" replace />} />
        </Route>
        {/* AI Transformation admin — the team dashboard's shell, centered on the AI program and assessment. */}
        <Route path="/ai-admin/*" element={<AiAdmin />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/my-programs" element={<MyCourses />} />
        <Route path="/program/ai-builder" element={<ProgramHub />} />
        <Route path="/program/ai-builder-alt/*" element={<ProgramHubAlt />} />
        <Route path="/course/:courseId" element={<CourseDetail />} />
        <Route path="/program/session/:urn" element={<LiveSession />} />
        <Route element={<CoachLayout />}>
          <Route path="/coach/home" element={<CoachHome />} />
          <Route path="/coach/inbox" element={<CoachInbox />} />
          <Route path="/coach/manage" element={<CoachManage />} />
          <Route path="/coach/profile" element={<CoachProfileNew />} />
          <Route path="/coach/products" element={<CoachProducts />} />
          <Route path="/coach/manage/:category" element={<CoachCategoryEdit />} />
          <Route path="/coach/opportunities" element={<CoachOpportunities />} />
          <Route path="/coach/livestreams" element={<CoachLivestreams />} />
          <Route path="/coach/workshops" element={<CoachWorkshops />} />
          <Route path="/coach/content" element={<CoachContent />} />
          <Route path="/coach/pricing" element={<CoachPricing />} />
          <Route path="/coach/calendar" element={<CoachCalendar />} />
          <Route path="/coach/my-content" element={<CoachMyContent />} />
          <Route path="/coach/earnings" element={<CoachEarnings />} />
          <Route path="/coach/analytics" element={<CoachAnalytics />} />
          <Route path="/coach/reviews" element={<CoachReviews />} />
          <Route path="/coach/outcomes" element={<CoachOutcomes />} />
          <Route path="/coach/reviews-outcomes" element={<CoachReviewsOutcomes />} />
          <Route path="/coach/discount-codes" element={<CoachDiscountCodes />} />
        </Route>
        {/* "My Store" — the coach dashboard recreated inside the LinkedIn-nav
            shell (LinkedIn top nav via TopNav's path dispatch, coach sidebar via
            CoachLayout's base-path awareness). Reuses the coach page components;
            reachable from the expert-only "My Store" top-nav item. */}
        <Route element={<CoachLayout />}>
          <Route path="/my-leland" element={<Dashboard shell />} />
          <Route path="/my-leland/messages" element={<Messaging />} />
          <Route path="/my-leland/inbox" element={<CoachInbox />} />
          <Route path="/my-leland/manage" element={<CoachManage />} />
          {/* Profile — the signed-in user's own profile rendered with the real
              public template (ProfileV2, own-profile/editable) in embedded mode,
              so it keeps the My Leland sidebar like every other tab. */}
          {/* Profile tab default — Edit mode 2 (two-column editor + right rail). */}
          <Route path="/my-leland/profile" element={<MyLelandProfileEdit2 />} />
          {/* Original Edit mode — no longer the default; reached from the admin
              tool's "Mode" switcher. */}
          <Route path="/my-leland/profile/edit" element={<MyLelandProfile />} />
          {/* Inline — the faithful public-template variant. Not a sidebar tab;
              reached from the profile admin tool's "Mode" switcher. Nested under
              /profile so the "Profile" tab stays highlighted. */}
          <Route path="/my-leland/profile/inline" element={<MyLelandProfileInline />} />
          {/* Inline 2 — the faithful two-column template, editable inline.
              Also nested under /profile so the "Profile" tab stays highlighted. */}
          <Route path="/my-leland/profile/inline-2" element={<MyLelandProfileInline2 />} />
          <Route path="/my-leland/products" element={<CoachProducts />} />
          <Route path="/my-leland/manage/:category" element={<CoachCategoryEdit />} />
          <Route path="/my-leland/manage/:category/membership/:slug" element={<CoachMembershipDetails />} />
          <Route path="/my-leland/opportunities" element={<CoachOpportunities />} />
          <Route path="/my-leland/livestreams" element={<CoachLivestreams />} />
          <Route path="/my-leland/workshops" element={<CoachWorkshops />} />
          <Route path="/my-leland/content" element={<CoachContent />} />
          <Route path="/my-leland/pricing" element={<CoachPricing />} />
          <Route path="/my-leland/calendar" element={<Calendar shell />} />
          <Route path="/my-leland/goals" element={<MyLelandGoals />} />
          <Route path="/my-leland/my-content" element={<CoachMyContent />} />
          <Route path="/my-leland/earnings" element={<CoachEarnings />} />
          <Route path="/my-leland/analytics" element={<CoachAnalytics />} />
          <Route path="/my-leland/reviews" element={<CoachReviews />} />
          <Route path="/my-leland/outcomes" element={<CoachOutcomes />} />
          <Route path="/my-leland/reviews-outcomes" element={<CoachReviewsOutcomes />} />
          <Route path="/my-leland/discount-codes" element={<CoachDiscountCodes />} />
          <Route path="/my-leland/refer" element={<ReferFriend />} />
          <Route path="/my-leland/account" element={<Account />} />
        </Route>
        <Route path="/components" element={<Components />} />
        <Route path="/components/leland" element={<LelandKitTest />} />
        <Route path="/components/lesson-blocks" element={<LessonBlocksGallery />} />
        <Route path="/components/session-card" element={<SessionCardTest />} />
        <Route path="/components/sidebar-cards" element={<SidebarCardsTest />} />
        <Route path="/components/offering-card" element={<OfferingCardTest />} />
        <Route path="/components/course-block" element={<CourseBlockTest />} />
        <Route path="/components/post" element={<PostTest />} />
        <Route path="/topics-playground" element={<TopicsPlayground />} />
        <Route path="/components/profile-card" element={<ProfileCardTest />} />
        <Route path="/components/group-card" element={<GroupCardTest />} />
        <Route path="/components/storefront-cards" element={<StorefrontCardsTest />} />

        {/* Context-driven pages (sidebar/variant via hooks) */}
        <Route element={<ContextLayout />}>
          <Route path="/groups/law" element={<GroupCommunity />} />
          <Route path="/" element={<Home />} />
          <Route path="/questions" element={<AnswerQuestions />} />
          <Route path="/post-variants" element={<PostVariants />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/search" element={<Search />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/goals" element={<GoalsIndexSwitch />} />
          <Route path="/goals/new" element={<GoalNewSwitch />} />
          <Route path="/goals/:goalId" element={<GoalDetailSwitch />} />
          <Route path="/tasks" element={<FullTaskList />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/messages" element={<Messaging />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/post/:postId" element={<PostDetail />} />
          <Route path="/post/:postId/comment/:commentId" element={<CommentDetail />} />
          <Route path="/question/:id" element={<QuestionDetail />} />
          {/* Topic pages — hashtag-like filtered feeds (Trending topics sidebar) */}
          <Route path="/topic/:slug" element={<Topic />} />
          {/* Hashtag browse pages — all posts tagged with a given hashtag */}
          <Route path="/hashtag/:slug" element={<Hashtag />} />
          {/* Isolated LinkedIn-nav experience — feed, post detail, and the
              destinations behind the top-nav items. */}
          {/* /alt-nav feed is a duplicate of the home feed — redirect to /. */}
          <Route path="/alt-nav" element={<Navigate to="/" replace />} />
          <Route path="/alt-nav/questions" element={<AnswerQuestions />} />
          <Route path="/alt-nav/post/:postId" element={<PostDetail />} />
          <Route path="/alt-nav/post/:postId/comment/:commentId" element={<CommentDetail />} />
          <Route path="/alt-nav/question/:id" element={<QuestionDetail />} />
          <Route path="/alt-nav/dashboard" element={<Dashboard />} />
          <Route path="/alt-nav/browse" element={<Browse />} />
          <Route path="/alt-nav/jobs" element={<Jobs />} />
          <Route path="/alt-nav/livestreams" element={<AltNavLivestreams />} />
          <Route path="/alt-nav/content" element={<AltNavContent />} />
          <Route path="/alt-nav/plus" element={<LelandPlus />} />
          <Route path="/alt-nav/messages" element={<Messaging />} />
          <Route path="/alt-nav/notifications" element={<Notifications />} />
          <Route path="/events" element={<Events />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/plus" element={<LelandPlus />} />
          <Route path="/jobs" element={<Jobs />} />
        </Route>
      </Route>
    </Routes>
    <PageExitOverlay />
    </PageExitProvider>
    </ProfileBoxedModeProvider>
    </FeedAdminProvider>
    </FeedDemoProvider>
    </FullGoalsProvider>
    </GoalsProvider>
    </GoalsVersionProvider>
    </ProfileBarModeProvider>
    </SavedToastProvider>
    </BookmarksProvider>
    </DisplayNameProvider>
    </SelectedCategoryProvider>
    </TopNavStyleProvider>
    </TeamPrototypeProvider>
    </TeamProvider>
    </ExpertModeProvider>
    </DarkModeProvider>
    </VersionProvider>
  );
}
