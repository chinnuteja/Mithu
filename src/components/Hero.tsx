import { Journey } from "./Journey";

export function Hero() {
  return (
    <div className="hero-copy">
      <p className="eyebrow flex items-center gap-2 text-coral-deep">
        <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
          <path d="M12 4q6 5 0 8-6-3 0-8Zm8 8q-5 6-8 0 3-6 8 0Zm-8 8q-6-5 0-8 6 3 0 8Zm-8-8q5-6 8 0-3 6-8 0Z" fill="currentColor" />
          <circle cx="12" cy="12" r="1.8" fill="#F2B705" /><circle cx="12" cy="1.5" r="1" fill="currentColor" /><circle cx="12" cy="22.5" r="1" fill="currentColor" />
        </svg>
        India Runs on Voice · Education
      </p>

      <h1 className="font-display">
        Your child teaches.
        <br />
        <span>Mithu learns.</span>
      </h1>

      <p className="hero-description">
        A 5-minute voice homework call. Mithu memorised the textbook but understands nothing, so your child has to explain it in their own words.
      </p>

      <div className="hero-journey"><Journey /></div>

      <div className="hero-hint">
        <p><strong>Answer the call</strong> to see a real homework session <span className="whitespace-nowrap">(90 sec)</span></p>
        <svg viewBox="0 0 100 32" className="hero-arrow" fill="none" aria-hidden="true">
          <path d="M3 22c26-19 59-20 91-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray=".2 5" />
          <path d="m83 7 12 11-15 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
