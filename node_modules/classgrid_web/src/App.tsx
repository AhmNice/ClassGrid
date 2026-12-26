import { Suspense } from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Outlet,
  Route,
  RouterProvider,
} from "react-router-dom";
import { Toaster, type ToasterProps } from "react-hot-toast";
import RootLayout from "./layout/RootLayout";
import ErrorElement from "./components/error/ErrorElement";
import ProtectedRoute from "./hooks/Protected";
import GuestRoute from "./hooks/Guest";
import { lazyWithRetry } from "./utils/lazyWithRetry.tsx";
import PageLoader from "./components/Loader/PageLoader.tsx";
import { useAuthStore } from "./store/auth.store";
import NetworkBanner from "./components/NetworkBanner.tsx";
import { PublicLayout } from "./components/public/PublicLayout.tsx";

// Pages are loaded on demand, one chunk per route
const RootIndex = lazyWithRetry(() => import("./Pages/index/RootIndex.tsx"));
const FeaturesPage = lazyWithRetry(() =>
  import("./Pages/public/PublicPages.tsx").then((module) => ({
    default: module.FeaturesPage,
  })),
);
const DemoPage = lazyWithRetry(() =>
  import("./Pages/public/PublicPages.tsx").then((module) => ({
    default: module.DemoPage,
  })),
);
const AboutPage = lazyWithRetry(() =>
  import("./Pages/public/PublicPages.tsx").then((module) => ({
    default: module.AboutPage,
  })),
);
const ContactPage = lazyWithRetry(() =>
  import("./Pages/public/PublicPages.tsx").then((module) => ({
    default: module.ContactPage,
  })),
);
const PrivacyPage = lazyWithRetry(() =>
  import("./Pages/public/PublicPages.tsx").then((module) => ({
    default: module.PrivacyPage,
  })),
);
const TermsPage = lazyWithRetry(() =>
  import("./Pages/public/PublicPages.tsx").then((module) => ({
    default: module.TermsPage,
  })),
);
const Login = lazyWithRetry(() => import("./Pages/auth/Login"));
const ForgotPassword = lazyWithRetry(
  () => import("./Pages/auth/ForgotPassword"),
);
const ResetPassword = lazyWithRetry(() => import("./Pages/auth/ResetPassword"));
const DashBoard = lazyWithRetry(() => import("./Pages/dashboard/Dashboard"));
const Sessions = lazyWithRetry(() => import("./Pages/sessions/Sessions"));
const PastSessions = lazyWithRetry(
  () => import("./Pages/sessions/PastSessions"),
);
const SessionDetails = lazyWithRetry(
  () => import("./Pages/sessions/SessionDetails"),
);
const Classes = lazyWithRetry(() => import("./Pages/classes/ClassArms"));
const ClassLevel = lazyWithRetry(() => import("./Pages/classes/ClassLevels"));
const Rooms = lazyWithRetry(() => import("./Pages/rooms/Rooms"));
const Teachers = lazyWithRetry(() => import("./Pages/teachers/Teachers"));
const TeacherAvailability = lazyWithRetry(
  () => import("./Pages/teachers/TeacherAvailability"),
);
const AssignTeachers = lazyWithRetry(
  () => import("./Pages/assignments/TeacherAssignments"),
);
const Subjects = lazyWithRetry(() => import("./Pages/subjects/Subjects"));
const Period = lazyWithRetry(() => import("./Pages/periods/Periods"));
const Assignments = lazyWithRetry(
  () => import("./Pages/assignments/Assignments"),
);
const AssignSubjects = lazyWithRetry(
  () => import("./Pages/assignments/SubjectAssignments"),
);
const AssignTeacherSubjects = lazyWithRetry(
  () => import("./Pages/assignments/TeacherSubjectAssignments"),
);
const Timetables = lazyWithRetry(() => import("./Pages/timetable/Timetables"));
const TimetableView = lazyWithRetry(
  () => import("./Pages/timetable/TimetableView"),
);
const TimetableExport = lazyWithRetry(
  () => import("./Pages/timetable/TimetableExport"),
);
const TimetableEditor = lazyWithRetry(
  () => import("./Pages/timetable/TimetableEditor"),
);
const GeneratorIndex = lazyWithRetry(
  () => import("./Pages/generator/GeneratorIndex.tsx"),
);
const GeneratorPrevious = lazyWithRetry(
  () => import("./Pages/generator/GeneratorPrevious.tsx"),
);
const Profile = lazyWithRetry(() => import("./Pages/profile/Profile"));
const ProfileSettings = lazyWithRetry(
  () => import("./Pages/profile/ProfileSettings"),
);
const TimetableOfficers = lazyWithRetry(
  () => import("./Pages/system/TimetableOfficers"),
);
const GeneralConfiguration = lazyWithRetry(
  () => import("./Pages/system/GeneralConfiguration"),
);
const AcademicTracks = lazyWithRetry(
  () => import("./Pages/system/AcademicTracks"),
);
const NotImplemented = lazyWithRetry(
  () => import("./Pages/system/NotImplemented"),
);
const NotificationsSettings = lazyWithRetry(
  () => import("./Pages/notification/NotificationSettings"),
);
const SubjectCatalogue = lazyWithRetry(
  () => import("./Pages/subjects/SubjectCatalogue.tsx"),
);
const NotFound = lazyWithRetry(() => import("./Pages/system/NotFound"));

// One Suspense boundary: the layout (sidebar/header) stays mounted
// while a page chunk loads.
function SuspenseLayout() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  );
}

function ProtectedLayout() {
  return (
    <ProtectedRoute>
      <Outlet />
    </ProtectedRoute>
  );
}

function AdminLayout() {
  const role = useAuthStore((state) => state.user?.role);
  return role === "ADMIN" ? <Outlet /> : <Navigate to="/overview" replace />;
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" errorElement={<ErrorElement />} element={<RootLayout />}>
      <Route element={<SuspenseLayout />}>
        <Route element={<PublicLayout />}>
          <Route index element={<RootIndex />} />
          <Route path="features" element={<FeaturesPage />} />
          <Route path="demo" element={<DemoPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
        </Route>

        <Route
          path="/auth/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />
        <Route path="/auth/forgot-password" element={<ForgotPassword />} />
        <Route path="/auth/reset-password" element={<ResetPassword />} />

        <Route element={<ProtectedLayout />}>
          <Route path="/overview" element={<DashBoard />} />
          <Route path="/sessions" element={<Sessions />} />
          <Route path="/sessions/past" element={<PastSessions />} />
          <Route path="/sessions/:id" element={<SessionDetails />} />
          <Route path="/classes" element={<Classes />} />
          <Route path="/classes/level" element={<ClassLevel />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/teachers" element={<Teachers />} />
          <Route
            path="/teacher-availability"
            element={<TeacherAvailability />}
          />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/subjects/catalogue" element={<SubjectCatalogue />} />
          <Route path="/periods" element={<Period />} />
          <Route path="/assignments" element={<Assignments />} />
          <Route path="/assignments/subjects" element={<AssignSubjects />} />
          <Route path="/assignments/teachers" element={<AssignTeachers />} />
          <Route
            path="/assignments/teacher-subjects"
            element={<AssignTeacherSubjects />}
          />
          <Route path="/timetables" element={<Timetables />} />
          <Route path="/timetables/:id" element={<TimetableView />} />
          <Route path="/timetables/:id/export" element={<TimetableExport />} />
          <Route path="/timetable-editor" element={<TimetableEditor />} />
          <Route
            path="/timetable-editor/:id/edit"
            element={<TimetableEditor />}
          />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/settings" element={<ProfileSettings />} />
          <Route element={<AdminLayout />}>
            <Route
              path="/settings/timetable-officer"
              element={<TimetableOfficers />}
            />
            <Route
              path="/settings/general"
              element={<GeneralConfiguration />}
            />
            <Route
              path="/settings/academic-tracks"
              element={<AcademicTracks />}
            />
            <Route
              path="/settings/subject-configuration"
              element={
                <NotImplemented
                  feature="Subject configuration"
                  note="Subject configuration is under development. This space will bring subject setup options together for your school."
                />
              }
            />
            <Route
              path="/settings/notifications"
              element={<NotificationsSettings />}
            />
          </Route>
        </Route>
        <Route path="/generator" element={<GeneratorIndex />} />
        <Route path="/generator/previous" element={<GeneratorPrevious />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Route>,
  ),
);

// Defined once at module level so the object isn't recreated on every render
const toasterOptions: ToasterProps["toastOptions"] = {
  duration: 3000,
  style: {
    background: "var(--color-surface)",
    color: "var(--color-on-surface)",
    border: "1px solid var(--color-outline-variant)",
    borderRadius: "0.25rem",
    padding: "var(--spacing-space-md, 0.75rem) var(--spacing-space-lg, 1rem)",
    fontFamily: "var(--font-body)",
    fontSize: "0.875rem",
    lineHeight: "1.25rem",
    maxWidth: "26rem",
    boxShadow: "0 4px 12px rgb(0 0 0 / 0.12)",
  },
  success: {
    iconTheme: {
      primary: "var(--color-success)",
      secondary: "var(--color-surface)",
    },
  },
  error: {
    // Errors stay longer and are announced immediately by screen readers.
    duration: 6000,
    iconTheme: {
      primary: "var(--color-error)",
      secondary: "var(--color-surface)",
    },
    ariaProps: { role: "alert", "aria-live": "assertive" },
  },
};

function App() {
  return (
    <>
      <Toaster
        position="bottom-right"
        gutter={8}
        toastOptions={toasterOptions}
      />

      <NetworkBanner />
      <RouterProvider router={router} />
    </>
  );
}

export default App;
