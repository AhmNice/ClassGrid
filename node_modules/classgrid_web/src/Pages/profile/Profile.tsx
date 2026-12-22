import { Building2, Clock3, Mail, ShieldCheck, UserRound } from "lucide-react";
import MainLayout from "../../layout/MainLayout";
import { useAuthStore } from "../../store/auth.store";

const Profile = () => {
  const user = useAuthStore((state) => state.user);

  if (!user) return null;

  const fullName = `${user.firstName} ${user.lastName}`;
  const roleLabel =
    user.role === "ADMIN" ? "Administrator" : "Timetable Officer";

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-3xl space-y-space-xl">
        <header className="space-y-space-xs">
          <h1 className="font-heading text-2xl font-bold text-on-surface">
            Your profile
          </h1>
          <p className="text-sm text-on-surface-variant">
            View the account details associated with your ClassGrid access.
          </p>
        </header>

        <section
          aria-labelledby="profile-details-heading"
          className="rounded-lg border border-outline-variant/40 bg-surface p-space-lg"
        >
          <h2
            id="profile-details-heading"
            className="mb-space-lg text-base font-semibold text-on-surface"
          >
            Account details
          </h2>
          <dl className="grid gap-space-lg sm:grid-cols-2">
            <div className="flex items-start gap-space-md">
              <UserRound
                size={18}
                aria-hidden="true"
                className="mt-0.5 text-on-surface-variant"
              />
              <div>
                <dt className="text-xs text-on-surface-variant">Name</dt>
                <dd className="text-sm font-medium text-on-surface">
                  {fullName}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-space-md">
              <Mail
                size={18}
                aria-hidden="true"
                className="mt-0.5 text-on-surface-variant"
              />
              <div>
                <dt className="text-xs text-on-surface-variant">Email</dt>
                <dd className="break-all text-sm font-medium text-on-surface">
                  {user.email}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-space-md">
              <ShieldCheck
                size={18}
                aria-hidden="true"
                className="mt-0.5 text-on-surface-variant"
              />
              <div>
                <dt className="text-xs text-on-surface-variant">Role</dt>
                <dd className="text-sm font-medium text-on-surface">
                  {roleLabel}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-space-md">
              <Building2
                size={18}
                aria-hidden="true"
                className="mt-0.5 text-on-surface-variant"
              />
              <div>
                <dt className="text-xs text-on-surface-variant">
                  School reference
                </dt>
                <dd className="break-all text-sm font-medium text-on-surface">
                  {user.schoolId}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-space-md sm:col-span-2">
              <Clock3
                size={18}
                aria-hidden="true"
                className="mt-0.5 text-on-surface-variant"
              />
              <div>
                <dt className="text-xs text-on-surface-variant">
                  Last sign in
                </dt>
                <dd className="text-sm font-medium text-on-surface">
                  {user.lastLoginAt
                    ? new Date(user.lastLoginAt).toLocaleString()
                    : "Not recorded"}
                </dd>
              </div>
            </div>
          </dl>
        </section>
      </div>
    </MainLayout>
  );
};

export default Profile;
