import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Briefcase, GraduationCap, ArrowUpRight, ChevronDown } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePersonalInfo, useProjects, useExperiences, useSkills } from "@/hooks/useCMSData";
import { Skeleton } from "@/components/ui/skeleton";
import ContactSection from "@/components/ContactSection";

// First project renders as a full-width feature tile; the rest sit in a
// 2-column grid, so we always keep the non-feature count even.
const INITIAL_PROJECTS_SHOWN = 5;
const PROJECTS_STEP = 4;

const TypewriterText = ({ texts }: { texts: string[] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentWord = texts[currentIndex];

    const timeout = setTimeout(
      () => {
        if (!isDeleting) {
          if (displayText.length < currentWord.length) {
            setDisplayText(currentWord.slice(0, displayText.length + 1));
          } else {
            setTimeout(() => setIsDeleting(true), 2000);
          }
        } else {
          if (displayText.length > 0) {
            setDisplayText(displayText.slice(0, -1));
          } else {
            setIsDeleting(false);
            setCurrentIndex((prev) => (prev + 1) % texts.length);
          }
        }
      },
      isDeleting ? 50 : 100,
    );

    return () => clearTimeout(timeout);
  }, [displayText, isDeleting, currentIndex, texts]);

  return (
    <span className="text-amber-gradient">
      {displayText}
      <span className="animate-pulse text-primary">|</span>
    </span>
  );
};

const getIcon = (iconName: string | null): React.ComponentType<{ className?: string }> => {
  if (!iconName) return Briefcase;
  const icons = LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>;
  return icons[iconName] || Briefcase;
};

const SectionHeader = ({
  eyebrow,
  title,
  accent,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  subtitle?: string;
}) => (
  <div className="space-y-4">
    <span className="eyebrow">{eyebrow}</span>
    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold tracking-tight leading-[1.1] text-foreground">
      {title} {accent && <span className="text-amber-gradient">{accent}</span>}
    </h2>
    {subtitle && <p className="text-muted-foreground/80 max-w-xl text-sm sm:text-base">{subtitle}</p>}
  </div>
);

const MainContent = () => {
  const { data: personalInfo, isLoading: loadingInfo } = usePersonalInfo();
  const { data: projects, isLoading: loadingProjects } = useProjects();
  const { data: experiences, isLoading: loadingExperiences } = useExperiences();
  const { data: skills, isLoading: loadingSkills } = useSkills();
  const [projectsToShow, setProjectsToShow] = useState(INITIAL_PROJECTS_SHOWN);

  const workExperiences = experiences?.filter((exp) => exp.type === "work") || [];
  const education = experiences?.filter((exp) => exp.type === "education") || [];
  const visibleProjects = projects?.filter((p) => !p.coming_soon) || [];

  // Feature card + an even number of grid cards, unless everything is shown.
  const shownCount = (() => {
    const cap = Math.min(projectsToShow, visibleProjects.length);
    if (cap >= visibleProjects.length) return visibleProjects.length;
    return cap > 1 && (cap - 1) % 2 !== 0 ? cap - 1 : cap;
  })();

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="relative"
      >
        <div className="glass-panel rounded-[2rem] sm:rounded-[2.5rem] p-7 sm:p-10 lg:p-14">
          <div className="amber-orb -top-28 -left-20 h-72 w-72" />
          <div className="amber-orb-soft -bottom-28 -right-16 h-72 w-72" />

          <div className="relative z-10">
            <span className="eyebrow">Say hello</span>

            {loadingInfo ? (
              <div className="space-y-4 mt-8">
                <Skeleton className="h-14 w-3/4" />
                <Skeleton className="h-10 w-1/2" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : (
              personalInfo && (
                <>
                  <h1 className="mt-7 text-3xl sm:text-5xl lg:text-6xl font-display font-bold leading-[1.05] tracking-tight text-foreground">
                    I'm {personalInfo.name},
                    <br />
                    <TypewriterText texts={personalInfo.roles || ["Data Scientist"]} />
                    <br />
                    <span className="text-muted-foreground/70">Based in {personalInfo.location}</span>
                  </h1>

                  <p className="mt-7 max-w-2xl text-base sm:text-lg leading-relaxed text-muted-foreground/80">
                    {personalInfo.bio}
                  </p>
                </>
              )
            )}
          </div>
        </div>
      </motion.section>

      {/* Domains */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
        id="experience"
        className="space-y-8 scroll-mt-24"
      >
        <SectionHeader eyebrow="Experience" title="Where I've" accent="worked." />

        {loadingExperiences ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="relative space-y-5 pl-6 sm:pl-10">
            <span className="absolute left-1 sm:left-3 top-2 bottom-2 w-px bg-gradient-to-b from-primary/60 via-primary/20 to-transparent" />
            {workExperiences.map((exp, i) => {
              const Icon = getIcon(exp.icon);
              return (
                <motion.div
                  key={exp.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.06 }}
                  className="relative"
                >
                  <span className="absolute -left-[1.35rem] sm:-left-[1.9rem] top-7 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-primary/15" />
                  <div className="glass-tile rounded-3xl p-5 sm:p-7 space-y-4 hover:-translate-y-0.5">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-semibold text-foreground break-words text-base sm:text-lg">
                            {exp.role}
                          </h3>
                          <p className="text-sm text-muted-foreground/80 break-words">{exp.company}</p>
                        </div>
                      </div>
                      <span className="self-start shrink-0 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[0.65rem] uppercase tracking-[0.15em] text-primary whitespace-nowrap">
                        {exp.period}
                      </span>
                    </div>
                    {exp.description && (
                      <p className="text-sm leading-relaxed text-muted-foreground/75">{exp.description}</p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.section>

      {/* Projects */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
        id="projects"
        className="space-y-8 scroll-mt-24"
      >
        <SectionHeader
          eyebrow="Selected work"
          title="Projects worth"
          accent="a look."
          subtitle="Data products, dashboards and models built end to end."
        />

        {loadingProjects ? (
          <div className="grid md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-64 w-full rounded-3xl" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 gap-5">
              {visibleProjects.slice(0, shownCount).map((project, index) => {
                const isFeature = index === 0;
                return (
                  <motion.a
                    key={project.id}
                    href={project.live_url || project.github_url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: (index % 4) * 0.06 }}
                    whileHover={{ y: -4 }}
                    className={`glass-tile group rounded-3xl overflow-hidden ${isFeature ? "md:col-span-2" : ""}`}
                  >
                    <div className={`relative overflow-hidden ${isFeature ? "aspect-[16/7]" : "aspect-video"}`}>
                      <img
                        src={project.thumbnail || "/placeholder.svg"}
                        alt={project.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
                    </div>
                    <div className="p-5 sm:p-6 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display font-semibold text-foreground text-base sm:text-lg group-hover:text-primary transition-colors">
                          {project.title}
                        </h3>
                        <ArrowUpRight className="h-5 w-5 shrink-0 text-muted-foreground/60 transition-all duration-300 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-sm leading-relaxed text-muted-foreground/75 line-clamp-2">
                        {project.description}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {project.tech_stack?.slice(0, isFeature ? 5 : 3).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-full border border-primary/15 bg-primary/5 px-3 py-1 text-[0.65rem] uppercase tracking-[0.12em] text-primary/90"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.a>
                );
              })}
            </div>

            {visibleProjects.length > shownCount && (
              <div className="flex justify-center pt-2">
                <Button
                  variant="outline"
                  onClick={() => setProjectsToShow((prev) => prev + PROJECTS_STEP)}
                  className="rounded-full border-primary/25 bg-transparent px-6 text-primary hover:bg-primary/10 hover:text-primary"
                >
                  <ChevronDown className="mr-2 h-4 w-4" />
                  Load More Projects
                </Button>
              </div>
            )}
          </>
        )}
      </motion.section>

      {/* Education */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
        id="education"
        className="space-y-8 scroll-mt-24"
      >
        <SectionHeader eyebrow="Education" title="How I" accent="learned it." />

        {loadingExperiences ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="relative space-y-5 pl-6 sm:pl-10">
            <span className="absolute left-1 sm:left-3 top-2 bottom-2 w-px bg-gradient-to-b from-primary/60 via-primary/20 to-transparent" />
            {education.map((edu, i) => (
              <motion.div
                key={edu.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.06 }}
                className="relative"
              >
                <span className="absolute -left-[1.35rem] sm:-left-[1.9rem] top-7 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-primary/15" />
                <div className="glass-tile rounded-3xl p-5 sm:p-7">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
                        <GraduationCap className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-semibold text-foreground break-words text-base sm:text-lg">
                          {edu.role}
                        </h3>
                        <p className="text-sm text-muted-foreground/80 break-words">{edu.company}</p>
                        {edu.description && (
                          <p className="mt-2 text-sm leading-relaxed text-muted-foreground/75">{edu.description}</p>
                        )}
                      </div>
                    </div>
                    <span className="self-start shrink-0 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[0.65rem] uppercase tracking-[0.15em] text-primary whitespace-nowrap">
                      {edu.period}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.section>

      {/* Skills */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
        id="skills"
        className="space-y-8 scroll-mt-24"
      >
        <SectionHeader
          eyebrow="Toolkit"
          title="Skills &"
          accent="tools."
          subtitle="The stack I reach for across analysis, modelling and delivery."
        />

        {loadingSkills ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {skills?.map((skill, i) => {
              const Icon = getIcon(skill.icon);
              return (
                <motion.div
                  key={skill.id}
                  initial={{ opacity: 0, scale: 0.94 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: (i % 8) * 0.04 }}
                  whileHover={{ y: -4 }}
                  className="glass-tile group rounded-3xl p-4 sm:p-5 flex flex-col gap-3"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20 transition-transform duration-300 group-hover:scale-105">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-medium text-sm text-foreground break-words">{skill.name}</h3>
                    {skill.description && (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground/70 line-clamp-2">
                        {skill.description}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.section>

      {/* Contact */}
      <ContactSection />
    </div>
  );
};

export default MainContent;
