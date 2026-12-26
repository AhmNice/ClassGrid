import { BellRing } from "lucide-react";
import MainLayout from "../../layout/MainLayout";

const OPTIONS = [
  {
    title: "Email affected teachers",
    description:
      "Notify teachers when a published timetable change affects their lessons.",
  },
  {
    title: "Attach updated timetable",
    description: "Include a copy of the teacher’s new timetable in the email.",
  },
];

const NotificationSettings = () => (
  <MainLayout>
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-space-xl">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-on-surface">
          Notifications
        </h1>
        <p className="text-sm text-on-surface-variant">
          Choose what happens when a timetable changes.
        </p>
      </header>

      <div className="flex items-start gap-space-md rounded-xl border border-primary/30 bg-surface-container-low p-space-lg">
        <BellRing
          size={20}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-primary"
        />
        <div>
          <p className="font-semibold text-on-surface">Coming soon</p>
          <p className="text-sm text-on-surface-variant">
            Email notifications aren’t available yet. No emails are sent when a
            timetable changes.
          </p>
        </div>
      </div>

      <fieldset
        disabled
        className="divide-y divide-outline-variant/30 rounded-xl border border-outline-variant/40 bg-surface"
      >
        <legend className="sr-only">
          Timetable change notifications (coming soon)
        </legend>
        {OPTIONS.map(({ title, description }) => (
          <label
            key={title}
            className="flex cursor-not-allowed items-center justify-between gap-space-lg p-space-lg opacity-60"
          >
            <span>
              <span className="block text-sm font-medium text-on-surface">
                {title}
              </span>
              <span className="block text-xs text-on-surface-variant">
                {description}
              </span>
            </span>
            <input type="checkbox" className="size-4 accent-primary" />
          </label>
        ))}
      </fieldset>
    </div>
  </MainLayout>
);

export default NotificationSettings;
