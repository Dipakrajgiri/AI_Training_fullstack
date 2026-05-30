interface FeedbackBannerProps {
  variant: 'error' | 'success' | 'info';
  children: React.ReactNode;
}

export default function FeedbackBanner({ variant, children }: FeedbackBannerProps) {
  const classes = {
    error: 'border-red-500/30 bg-red-500/10 text-red-300',
    success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    info: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  };

  return <div className={`rounded-lg border px-4 py-3 text-sm ${classes[variant]}`}>{children}</div>;
}
