import { motion } from 'framer-motion';
import { Download, Mail, Instagram, Linkedin, Github, Youtube, Facebook } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePersonalInfo, useSocialLinks } from '@/hooks/useCMSData';
import { Skeleton } from '@/components/ui/skeleton';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Instagram,
  Linkedin,
  Github,
  Youtube,
  Facebook,
};

const ProfileCard = () => {
  const { data: personalInfo, isLoading: loadingInfo } = usePersonalInfo();
  const { data: socialLinks, isLoading: loadingSocial } = useSocialLinks();

  if (loadingInfo) {
    return (
      <div className="glass-card rounded-2xl p-6 space-y-6">
        <Skeleton className="w-full aspect-square rounded-xl" />
        <Skeleton className="h-6 w-32 mx-auto" />
        <Skeleton className="h-8 w-48 mx-auto" />
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="w-10 h-10 rounded-full" />
          ))}
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-12 flex-1" />
          <Skeleton className="h-12 flex-1" />
        </div>
      </div>
    );
  }

  if (!personalInfo) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6 }}
      className="glass-panel rounded-[2rem] p-6 space-y-6"
    >
      <div className="amber-orb -top-20 -right-16 h-48 w-48" />

      {/* Profile Image */}
      <div className="relative z-10">
        <div className="absolute -inset-2 rounded-[1.75rem] bg-primary/20 blur-2xl" />
        <img
          src={personalInfo.profile_image || '/placeholder.svg'}
          alt={personalInfo.name}
          className="relative w-full aspect-square min-h-[16rem] sm:min-h-[20rem] lg:min-h-0 object-cover rounded-[1.5rem] ring-1 ring-foreground/10"
        />
      </div>

      {/* Available Badge */}
      <div className="relative z-10 flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span className="text-[0.65rem] uppercase tracking-[0.2em] text-primary text-center">
            {personalInfo.availability_status || 'Available for work'}
          </span>
        </div>
      </div>

      {/* Name */}
      <h2 className="relative z-10 text-2xl font-display font-bold text-center tracking-tight text-foreground">
        {personalInfo.name}
      </h2>

      {/* Social Links */}
      {!loadingSocial && socialLinks && (
        <div className="relative z-10 flex justify-center gap-2">
          {socialLinks.map((link) => {
            const Icon = iconMap[link.icon] || Instagram;
            return (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.platform}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/10 bg-foreground/[0.03] text-muted-foreground/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                <Icon className="w-4 h-4" />
              </a>
            );
          })}
        </div>
      )}

      {/* CTA Buttons */}
      <div className="relative z-10 grid grid-cols-2 gap-2 w-full overflow-hidden">
        <Button
          variant="outline"
          size="sm"
          className="w-full rounded-full border-foreground/15 bg-transparent px-2 py-2 text-[10px] lg:text-xs hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          asChild
        >
          <a
            href={personalInfo.cv_url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1"
          >
            <Download className="w-3 h-3 lg:w-4 lg:h-4 shrink-0" />
            <span className="truncate">Download CV</span>
          </a>
        </Button>
        <Button
          size="sm"
          className="w-full rounded-full bg-primary px-2 py-2 text-[10px] lg:text-xs text-primary-foreground hover:bg-primary/90"
          onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
        >
          <Mail className="w-3 h-3 lg:w-4 lg:h-4 shrink-0" />
          <span className="truncate">Contact Me</span>
        </Button>
      </div>
    </motion.div>
  );
};

export default ProfileCard;

