import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { FormError, PasswordInput } from "../../components/auth/AuthForm";
import MainLayout from "../../layout/MainLayout";
import { useAuthStore } from "../../store/auth.store";
import { useThemeStore, type Theme } from "../../store/theme.store";
import { cx, FOCUS_RING, INPUT } from "../../utils/authUi";

interface ProfileFormValues {
  firstName: string;
  lastName: string;
  email: string;
}

interface PasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const ProfileSettings = () => {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const changePassword = useAuthStore((state) => state.changePassword);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const profileForm = useForm<ProfileFormValues>({
    defaultValues: {
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
      email: user?.email ?? "",
    },
  });
  const passwordForm = useForm<PasswordFormValues>({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (!user) return;
    profileForm.reset({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    });
  }, [user, profileForm]);

  if (!user) return null;

  const saveProfile = profileForm.handleSubmit(async (values) => {
    const result = await updateProfile({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
    });
    if (result.success) return;
    profileForm.setError("root.server", {
      message: result.message || "Could not update your profile.",
    });
  });

  const savePassword = passwordForm.handleSubmit(async (values) => {
    const result = await changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });
    if (result.success) {
      passwordForm.reset();
      return;
    }
    passwordForm.setError("root.server", {
      message: result.message || "Could not update your password.",
    });
  });

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-3xl space-y-space-xl">
        <header className="space-y-space-xs">
          <h1 className="font-heading text-2xl font-bold text-on-surface">
            Profile settings
          </h1>
          <p className="text-sm text-on-surface-variant">
            Update your personal details, password, and display preference.
          </p>
        </header>

        <section
          aria-labelledby="personal-details-heading"
          className="space-y-space-lg rounded-lg border border-outline-variant/40 bg-surface p-space-lg"
        >
          <div>
            <h2
              id="personal-details-heading"
              className="text-base font-semibold text-on-surface"
            >
              Personal details
            </h2>
            <p className="mt-space-xs text-sm text-on-surface-variant">
              Your name and email are used for your account.
            </p>
          </div>
          <form onSubmit={saveProfile} noValidate className="space-y-space-lg">
            <FormError
              message={profileForm.formState.errors.root?.server?.message}
            />
            <div className="grid gap-space-lg sm:grid-cols-2">
              <div className="space-y-space-xs">
                <label
                  htmlFor="profile-first-name"
                  className="text-sm font-medium text-on-surface"
                >
                  First name
                </label>
                <input
                  id="profile-first-name"
                  autoComplete="given-name"
                  aria-invalid={Boolean(profileForm.formState.errors.firstName)}
                  className={cx(INPUT, "border-(--input-border)")}
                  {...profileForm.register("firstName", {
                    required: "Enter your first name",
                    maxLength: {
                      value: 100,
                      message: "Use 100 characters or fewer",
                    },
                  })}
                />
                {profileForm.formState.errors.firstName && (
                  <p role="alert" className="text-xs text-error">
                    {profileForm.formState.errors.firstName.message}
                  </p>
                )}
              </div>
              <div className="space-y-space-xs">
                <label
                  htmlFor="profile-last-name"
                  className="text-sm font-medium text-on-surface"
                >
                  Last name
                </label>
                <input
                  id="profile-last-name"
                  autoComplete="family-name"
                  aria-invalid={Boolean(profileForm.formState.errors.lastName)}
                  className={cx(INPUT, "border-(--input-border)")}
                  {...profileForm.register("lastName", {
                    required: "Enter your last name",
                    maxLength: {
                      value: 100,
                      message: "Use 100 characters or fewer",
                    },
                  })}
                />
                {profileForm.formState.errors.lastName && (
                  <p role="alert" className="text-xs text-error">
                    {profileForm.formState.errors.lastName.message}
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-space-xs">
              <label
                htmlFor="profile-email"
                className="text-sm font-medium text-on-surface"
              >
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                aria-invalid={Boolean(profileForm.formState.errors.email)}
                className={cx(INPUT, "border-(--input-border)")}
                {...profileForm.register("email", {
                  required: "Enter your email",
                  maxLength: {
                    value: 254,
                    message: "Email must be 254 characters or fewer",
                  },
                  pattern: {
                    value: /^\S+@\S+\.\S+$/,
                    message: "Enter a valid email address",
                  },
                })}
              />
              {profileForm.formState.errors.email && (
                <p role="alert" className="text-xs text-error">
                  {profileForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={profileForm.formState.isSubmitting}
                className={cx(
                  "rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60",
                  FOCUS_RING,
                )}
              >
                {profileForm.formState.isSubmitting
                  ? "Saving…"
                  : "Save details"}
              </button>
            </div>
          </form>
        </section>

        <section
          aria-labelledby="password-heading"
          className="space-y-space-lg rounded-lg border border-outline-variant/40 bg-surface p-space-lg"
        >
          <div>
            <h2
              id="password-heading"
              className="text-base font-semibold text-on-surface"
            >
              Change password
            </h2>
            <p className="mt-space-xs text-sm text-on-surface-variant">
              Choose a new password you do not use elsewhere.
            </p>
          </div>
          <form onSubmit={savePassword} noValidate className="space-y-space-lg">
            <FormError
              message={passwordForm.formState.errors.root?.server?.message}
            />
            <PasswordInput
              label="Current password"
              autoComplete="current-password"
              error={passwordForm.formState.errors.currentPassword?.message}
              {...passwordForm.register("currentPassword", {
                required: "Enter your current password",
              })}
            />
            <PasswordInput
              label="New password"
              autoComplete="new-password"
              hint="Use at least 8 characters."
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register("newPassword", {
                required: "Enter a new password",
                minLength: {
                  value: 8,
                  message: "Use at least 8 characters",
                },
                validate: (value) =>
                  value !== passwordForm.getValues("currentPassword") ||
                  "Choose a password different from your current one",
              })}
            />
            <PasswordInput
              label="Confirm new password"
              autoComplete="new-password"
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register("confirmPassword", {
                required: "Confirm your new password",
                validate: (value) =>
                  value === passwordForm.getValues("newPassword") ||
                  "Passwords do not match",
              })}
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={passwordForm.formState.isSubmitting}
                className={cx(
                  "rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60",
                  FOCUS_RING,
                )}
              >
                {passwordForm.formState.isSubmitting
                  ? "Updating…"
                  : "Update password"}
              </button>
            </div>
          </form>
        </section>

        <section
          aria-labelledby="appearance-heading"
          className="space-y-space-md rounded-lg border border-outline-variant/40 bg-surface p-space-lg"
        >
          <div>
            <h2
              id="appearance-heading"
              className="text-base font-semibold text-on-surface"
            >
              Appearance
            </h2>
            <p className="mt-space-xs text-sm text-on-surface-variant">
              Choose a theme or follow your device preference.
            </p>
          </div>
          <label
            htmlFor="profile-theme"
            className="block text-sm font-medium text-on-surface"
          >
            Color theme
          </label>
          <select
            id="profile-theme"
            value={theme}
            onChange={(event) => setTheme(event.target.value as Theme)}
            className={cx(
              INPUT,
              "max-w-sm border-(--input-border)",
              FOCUS_RING,
            )}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </section>
      </div>
    </MainLayout>
  );
};

export default ProfileSettings;
