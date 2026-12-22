import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { FormError } from "../../components/auth/AuthForm";
import ModalDialog from "../../components/modal/ModalDialog";
import MainLayout from "../../layout/MainLayout";
import api from "../../lib/axios";
import type { SafeUser } from "../../interface/user.dto";
import { cx, FOCUS_RING, INPUT } from "../../utils/authUi";

interface OfficerFormValues {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

const fetchOfficers = async (): Promise<SafeUser[]> => {
  const { data } = await api.get<{ data: SafeUser[] }>(
    "/auth/timetable-officers",
  );
  return data.data;
};

const TimetableOfficers = () => {
  const [officers, setOfficers] = useState<SafeUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OfficerFormValues>({
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });

  const loadOfficers = useCallback(async () => {
    try {
      setOfficers(await fetchOfficers());
      setLoadError(null);
    } catch {
      setLoadError("Could not load timetable officers. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const openCreateForm = () => {
    reset();
    setCreateOpen(true);
  };

  const closeCreateForm = () => {
    if (isSubmitting) return;
    reset();
    setCreateOpen(false);
  };

  useEffect(() => {
    let active = true;
    fetchOfficers()
      .then((result) => {
        if (active) setOfficers(result);
      })
      .catch(() => {
        if (active)
          setLoadError("Could not load timetable officers. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const createOfficer = handleSubmit(async (values) => {
    try {
      await api.post("/auth/timetable-officers", {
        ...values,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        ...(values.password ? { password: values.password } : {}),
      });
      toast.success("Timetable officer added");
      reset();
      setCreateOpen(false);
      await loadOfficers();
    } catch (error: unknown) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof error.response === "object" &&
        error.response !== null &&
        "data" in error.response &&
        typeof error.response.data === "object" &&
        error.response.data !== null &&
        "message" in error.response.data &&
        typeof error.response.data.message === "string"
          ? error.response.data.message
          : "Could not add the timetable officer.";
      setError("root.server", { message });
    }
  });

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-5xl space-y-space-xl">
        <header className="flex flex-col gap-space-md sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-space-xs">
            <h1 className="font-heading text-2xl font-bold text-on-surface">
              Timetable officers
            </h1>
            <p className="text-sm text-on-surface-variant">
              Manage the timetable officers for your school.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className={cx(
              "w-fit rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover",
              FOCUS_RING,
            )}
          >
            Add timetable officer
          </button>
        </header>

        <section
          aria-labelledby="officer-list-heading"
          className="space-y-space-md rounded-lg border border-outline-variant/40 bg-surface p-space-lg"
        >
          <h2
            id="officer-list-heading"
            className="text-base font-semibold text-on-surface"
          >
            Existing officers
          </h2>
          {loading ? (
            <p role="status" className="text-sm text-on-surface-variant">
              Loading timetable officers…
            </p>
          ) : loadError ? (
            <div className="space-y-space-sm">
              <p role="alert" className="text-sm text-error">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadOfficers();
                }}
                className={cx(
                  "rounded-sm border border-outline-variant px-space-md py-space-sm text-sm text-on-surface hover:bg-surface-container",
                  FOCUS_RING,
                )}
              >
                Try again
              </button>
            </div>
          ) : officers.length === 0 ? (
            <p className="rounded-sm bg-surface-container-low p-space-md text-sm text-on-surface-variant">
              No timetable officers have been added yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="sr-only">
                  Timetable officers at this school
                </caption>
                <thead className="border-b border-outline-variant/50 text-xs text-on-surface-variant">
                  <tr>
                    <th scope="col" className="px-space-md py-space-sm">
                      Name
                    </th>
                    <th scope="col" className="px-space-md py-space-sm">
                      Email
                    </th>
                    <th scope="col" className="px-space-md py-space-sm">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {officers.map((officer) => (
                    <tr key={officer.id}>
                      <td className="px-space-md py-space-md font-medium text-on-surface">
                        {officer.firstName} {officer.lastName}
                      </td>
                      <td className="px-space-md py-space-md text-on-surface-variant">
                        {officer.email}
                      </td>
                      <td className="px-space-md py-space-md text-on-surface-variant">
                        {officer.isActive ? "Active" : "Inactive"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {createOpen && (
          <ModalDialog
            title="Add timetable officer"
            onClose={closeCreateForm}
            isBusy={isSubmitting}
          >
            <form
              onSubmit={createOfficer}
              noValidate
              className="space-y-space-lg p-space-lg"
            >
              <p className="text-sm text-on-surface-variant">
                The new account will be assigned to your school.
              </p>
              <FormError message={errors.root?.server?.message} />
              <div className="grid gap-space-lg sm:grid-cols-2">
                <div className="space-y-space-xs">
                  <label
                    htmlFor="officer-first-name"
                    className="text-sm font-medium text-on-surface"
                  >
                    First name
                  </label>
                  <input
                    id="officer-first-name"
                    autoComplete="given-name"
                    aria-invalid={Boolean(errors.firstName)}
                    className={cx(INPUT, "border-(--input-border)")}
                    {...register("firstName", {
                      required: "Enter a first name",
                      maxLength: {
                        value: 100,
                        message: "Use 100 characters or fewer",
                      },
                    })}
                  />
                  {errors.firstName && (
                    <p role="alert" className="text-xs text-error">
                      {errors.firstName.message}
                    </p>
                  )}
                </div>
                <div className="space-y-space-xs">
                  <label
                    htmlFor="officer-last-name"
                    className="text-sm font-medium text-on-surface"
                  >
                    Last name
                  </label>
                  <input
                    id="officer-last-name"
                    autoComplete="family-name"
                    aria-invalid={Boolean(errors.lastName)}
                    className={cx(INPUT, "border-(--input-border)")}
                    {...register("lastName", {
                      required: "Enter a last name",
                      maxLength: {
                        value: 100,
                        message: "Use 100 characters or fewer",
                      },
                    })}
                  />
                  {errors.lastName && (
                    <p role="alert" className="text-xs text-error">
                      {errors.lastName.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="space-y-space-xs">
                <label
                  htmlFor="officer-email"
                  className="text-sm font-medium text-on-surface"
                >
                  Email
                </label>
                <input
                  id="officer-email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  className={cx(INPUT, "border-(--input-border)")}
                  {...register("email", {
                    required: "Enter an email",
                    pattern: {
                      value: /^\S+@\S+\.\S+$/,
                      message: "Enter a valid email address",
                    },
                  })}
                />
                {errors.email && (
                  <p role="alert" className="text-xs text-error">
                    {errors.email.message}
                  </p>
                )}
              </div>
              <div className="space-y-space-xs">
                <label
                  htmlFor="officer-password"
                  className="text-sm font-medium text-on-surface"
                >
                  Password (optional)
                </label>
                <input
                  id="officer-password"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  className={cx(INPUT, "border-(--input-border)")}
                  {...register("password", {
                    validate: (value) =>
                      !value ||
                      (value.length >= 8 && value.length <= 128) ||
                      "Use 8–128 characters, or leave blank to generate a password",
                  })}
                />
                {errors.password && (
                  <p role="alert" className="text-xs text-error">
                    {errors.password.message}
                  </p>
                )}
              </div>
              <p className="rounded-sm bg-surface-container-low p-space-md text-sm text-on-surface-variant">
                If left blank, a secure password will be generated. Email
                delivery will be added in a later development phase.
              </p>
              <div className="flex flex-wrap justify-end gap-space-sm border-t border-outline-variant/30 pt-space-lg">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={closeCreateForm}
                  className={cx(
                    "rounded-sm px-space-lg py-space-sm text-sm font-medium text-on-surface transition-colors hover:bg-surface-container disabled:opacity-60",
                    FOCUS_RING,
                  )}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={cx(
                    "rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60",
                    FOCUS_RING,
                  )}
                >
                  {isSubmitting ? "Adding…" : "Add officer"}
                </button>
              </div>
            </form>
          </ModalDialog>
        )}
      </div>
    </MainLayout>
  );
};

export default TimetableOfficers;
