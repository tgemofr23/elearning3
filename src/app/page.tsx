import Link from "next/link";
import { Zap, Brain, MessageSquare, Trophy, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center gap-6 p-6 text-center">
        {/* Logo / Mascot */}
        <div
          className="w-24 h-24 rounded-3xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #ff7b03 0%, #ffc940 100%)' }}
        >
          <Brain className="h-12 w-12 text-white" />
        </div>

        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Adaptive Learning
          </h1>
          <p className="text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Maîtrise ChatGPT avec un coach IA qui s&apos;adapte à ton rythme
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-2 gap-3 w-full max-w-sm mt-2">
          <FeatureCard
            icon={Zap}
            label="Sessions de 3 min"
            color="#ff7b03"
            bg="linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)"
          />
          <FeatureCard
            icon={Brain}
            label="Coach IA personnel"
            color="#7ab8f2"
            bg="linear-gradient(135deg, #e3f0ff 0%, #c7dff7 100%)"
          />
          <FeatureCard
            icon={Trophy}
            label="Progression adaptée"
            color="#69e094"
            bg="linear-gradient(135deg, #e0f9ea 0%, #c5f0d5 100%)"
          />
          <FeatureCard
            icon={MessageSquare}
            label="Feedback intelligent"
            color="#b177ed"
            bg="linear-gradient(135deg, #f0e6ff 0%, #e1d5f5 100%)"
          />
        </div>

        {/* CTA */}
        <div className="flex flex-col gap-3 w-full max-w-sm mt-4">
          <Link
            href="/register"
            className="w-full rounded-2xl h-12 text-base font-semibold bg-brand-orange hover:bg-brand-orange/90 text-white inline-flex items-center justify-center"
          >
            Commencer gratuitement <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
          <Link
            href="/login"
            className="w-full rounded-2xl h-12 text-base font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground inline-flex items-center justify-center"
          >
            J&apos;ai déjà un compte
          </Link>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 text-center">
        <p className="text-xs text-muted-foreground">
          Apprentissage adaptatif propulsé par l&apos;IA
        </p>
      </div>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  label,
  color,
  bg,
}: {
  icon: React.ElementType;
  label: string;
  color: string;
  bg: string;
}) {
  return (
    <div className="rounded-2xl p-3 flex items-center gap-2.5" style={{ background: bg }}>
      <Icon className="h-5 w-5 flex-shrink-0" style={{ color }} />
      <span className="text-xs font-medium text-gray-800">{label}</span>
    </div>
  );
}
