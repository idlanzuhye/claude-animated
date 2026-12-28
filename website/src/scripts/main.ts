import { initAnalytics } from './analytics';
import { initBookingToast } from './booking-toast';
import { initCountdown } from './countdown';
import { initFrames } from './frames';
import { initHeroVideo } from './hero-video';
import { initLanguage } from './language';
import { initNavigation } from './navigation';

initNavigation();
initLanguage();
initHeroVideo();
initFrames();
initCountdown();
initBookingToast();
initAnalytics();

// GSAP is only downloaded for visitors who accept motion.
if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  void import('./motion').then((m) => m.initMotion());
}
