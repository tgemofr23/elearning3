import { LearnerNav } from "@/components/learner/learner-nav";
import { CourseProvider } from "@/hooks/use-course";
import { CourseSwitcher } from "@/components/learner/course-switcher";

export default function LearnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CourseProvider>
      <div className="min-h-dvh flex flex-col bg-background">
        <CourseSwitcher />
        <main className="flex-1">{children}</main>
        <LearnerNav />
      </div>
    </CourseProvider>
  );
}
