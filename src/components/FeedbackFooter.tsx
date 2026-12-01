import { buttonClasses } from "./ui";
import { FEEDBACK_URL } from "@/lib/feedback";

/** The quiet "send feedback" line at the bottom of the overview and the notifications screen. Opens the Google Form in a new tab. */
export default function FeedbackFooter() {
  return (
    <footer className="mt-4 flex flex-col items-center gap-3 border-t border-line pt-5 text-center sm:flex-row sm:justify-center">
      <p className="text-sm text-muted">Something missing or confusing? We&apos;d love to hear.</p>
      <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "text-sm")}>
        💬 Send feedback
      </a>
    </footer>
  );
}
